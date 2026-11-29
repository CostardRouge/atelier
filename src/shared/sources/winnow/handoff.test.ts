import { describe, expect, it } from 'vitest';
import {
  handoffDocName,
  handoffPath,
  handoffTarget,
  initialTool,
  isSafeRoute,
  parseHandoffQuery,
  parseWinnowTime,
  preselectedTarget,
  registerSignature,
  toolFit,
  winnowIdsBySource,
} from './handoff';

const ID = '0b8c8f9e-2a1d-4c3e-9f6a-1b2c3d4e5f60';

describe('the hand-off link', () => {
  it('reads a host and a uuid, and nothing else', () => {
    expect(parseHandoffQuery(`source=Winnow.Steeve.Website&id=${ID}`)).toEqual({ source: 'winnow.steeve.website', id: ID });
    expect(parseHandoffQuery(`source=localhost%3A3000&id=${ID}`)).toEqual({ source: 'localhost:3000', id: ID });
    expect(parseHandoffQuery(`source=https://evil.example&id=${ID}`)).toBeNull();
    expect(parseHandoffQuery(`source=evil.example/path&id=${ID}`)).toBeNull();
    expect(parseHandoffQuery('source=winnow.steeve.website&id=42')).toBeNull();
    expect(parseHandoffQuery(`id=${ID}`)).toBeNull();
  });

  it('round-trips through the path #/sources returns to', () => {
    const link = { source: 'localhost:3000', id: ID };
    const path = handoffPath(link);
    expect(path.startsWith('/handoff?')).toBe(true);
    expect(parseHandoffQuery(path.slice(path.indexOf('?') + 1))).toEqual(link);
  });
});

describe('what Winnow answers', () => {
  it('parses Postgres timestamps', () => {
    expect(parseWinnowTime('2026-11-28 12:00:24.38259+00')).toBe(Date.UTC(2026, 10, 28, 12, 0, 24, 382));
    expect(parseWinnowTime('2025-03-14T06:12:00Z')).toBe(Date.UTC(2025, 2, 14, 6, 12));
    expect(parseWinnowTime('soon')).toBeNull();
    expect(parseWinnowTime(null)).toBeNull();
  });

  it('accepts only a route of ours as a claim', () => {
    expect(isSafeRoute('/develop/noosa-3b52')).toBe(true);
    expect(isSafeRoute('//evil.example')).toBe(false);
    expect(isSafeRoute('https://evil.example')).toBe(false);
    expect(isSafeRoute('/a b')).toBe(false);
    expect(handoffTarget('roll', 'r-1', '  Noosa   edits ', '/develop/r-1')).toEqual({
      kind: 'roll',
      id: 'r-1',
      title: 'Noosa edits',
      route: '/develop/r-1',
    });
    expect(handoffTarget('Roll', 'r-1', 'x', '/develop/r-1')).toBeNull();
    expect(handoffTarget('roll', 'r 1', 'x', '/develop/r-1')).toBeNull();
    expect(handoffTarget('roll', 'r-1', ' ', '/develop/r-1')).toBeNull();
  });
});

describe('the confirmation', () => {
  it('lands only in a wired tool, and says why another cannot', () => {
    expect(toolFit('develop', { photo: 2, video: 1 })).toEqual({ ok: true, note: null });
    expect(toolFit('studio', { photo: 2, video: 1 })).toEqual({ ok: false, why: 'not yet' });
    expect(toolFit('develop', { photo: 0, video: 0 })).toEqual({ ok: false, why: 'nothing left to develop' });
    expect(initialTool({ tool_hint: 'studio', counts: { photo: 0, video: 1 } })).toBe('develop');
    expect(initialTool({ tool_hint: 'ask', counts: { photo: 1, video: 0 } })).toBe('develop');
    expect(initialTool({ tool_hint: 'develop', counts: { photo: 0, video: 0 } })).toBeNull();
  });

  it('names a new roll after the session, else the day, else the folder', () => {
    const asset = { id: 1, media_type: 'photo' as const, filename: 'A.ARW', captured_at: '2025-03-14 06:12:00+00', ready: true };
    const session = { id: 1, name: 'Noosa', folder: '2025-03-14 Noosa', captured_from: null, captured_to: null };
    expect(handoffDocName({ scope: 'session', session, assets: [asset] })).toBe('Noosa');
    expect(handoffDocName({ scope: 'day', session: null, assets: [asset] })).toBe('Roll · 14 Mar 2025');
    expect(handoffDocName({ scope: 'day', session: { ...session, name: ' ' }, assets: [] })).toBe('2025-03-14 Noosa');
  });

  it('pre-selects the document Winnow chose to continue, of the right kind', () => {
    const roll = { kind: 'roll', id: 'r1', title: 'Noosa edits', route: '/develop/r1' };
    const project = { kind: 'project', id: 'p1', title: 'Reel', route: '/studio/open/p1' };
    expect(preselectedTarget({ continues: { id: 'x', target: roll }, target: null }, 'roll')).toEqual(roll);
    expect(preselectedTarget({ continues: null, target: roll }, 'roll')).toEqual(roll);
    expect(preselectedTarget({ continues: { id: 'x', target: project }, target: null }, 'roll')).toBeNull();
  });
});

describe('register', () => {
  it('groups a document’s Winnow media per instance, each once, in order', () => {
    const map = winnowIdsBySource(['a.example/3', 'a.example/1', 'b.example:8080/9', 'a.example/3', null, 'local-hash']);
    expect([...map.entries()]).toEqual([
      ['a.example', [3, 1]],
      ['b.example:8080', [9]],
    ]);
  });

  it('says nothing new when neither the pointer nor the media changed', () => {
    const t = { kind: 'roll', id: 'r1', title: 'Noosa', route: '/develop/noosa-r1' };
    expect(registerSignature(t, [3, 1])).toBe(registerSignature(t, [1, 3]));
    expect(registerSignature(t, [1, 3])).not.toBe(registerSignature({ ...t, title: 'Noosa edits' }, [1, 3]));
    expect(registerSignature(t, [1, 3])).not.toBe(registerSignature(t, [1, 3, 4]));
  });
});

import { describe, expect, it } from 'vitest';
import {
  canSplit,
  coverSpan,
  handoffDays,
  handoffDocName,
  handoffPath,
  handoffTarget,
  initialTool,
  isSafeRoute,
  leftOutLine,
  parseHandoffQuery,
  parseWinnowTime,
  preselectedTarget,
  registerSignature,
  splitByKind,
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
  it('lands in Develop, the Studio or Trips, and says why one cannot', () => {
    const dated = [{ id: 1, media_type: 'photo' as const, filename: 'A', captured_at: null, capture_date: '2025-03-14', ready: true }];
    const undated = [{ ...dated[0], capture_date: null }];
    expect(toolFit('develop', { counts: { photo: 2, video: 1 } })).toEqual({
      ok: true,
      note: '1 video joins as a clip: colour, look and crop',
    });
    expect(toolFit('develop', { counts: { photo: 0, video: 7 } })).toEqual({
      ok: true,
      note: '7 videos join as clips: colour, look and crop',
    });
    expect(toolFit('develop', { counts: { photo: 2, video: 0 } })).toEqual({ ok: true, note: null });
    expect(toolFit('studio', { counts: { photo: 2, video: 1 } })).toEqual({ ok: true, note: null });
    expect(toolFit('roadtrip', { counts: { photo: 1, video: 0 }, assets: dated })).toEqual({ ok: true, note: null });
    expect(toolFit('roadtrip', { counts: { photo: 1, video: 0 }, assets: undated })).toEqual({
      ok: false,
      why: 'no capture day to make a trip of',
    });
    expect(toolFit('develop', { counts: { photo: 0, video: 0 } })).toEqual({ ok: false, why: 'nothing left to open' });
    expect(initialTool({ tool_hint: 'studio', counts: { photo: 0, video: 1 } })).toBe('studio');
    expect(initialTool({ tool_hint: 'roadtrip', counts: { photo: 1, video: 0 }, assets: undated })).toBe('develop');
    expect(initialTool({ tool_hint: 'ask', counts: { photo: 1, video: 0 } })).toBe('develop');
    expect(initialTool({ tool_hint: 'develop', counts: { photo: 0, video: 0 } })).toBeNull();
  });

  it('reads the days a trip covers: the local day first, else the UTC one', () => {
    const a = (captured_at: string | null, capture_date?: string | null) => ({ captured_at, capture_date });
    expect(
      handoffDays([a('2025-03-13 21:00:00+00', '2025-03-14'), a('2025-03-16T08:00:00Z'), a(null, null), a('2025-03-14T02:00:00Z', '2025-03-14')]),
    ).toEqual(['2025-03-14', '2025-03-16']);
    expect(coverSpan({ startDate: '2025-03-15', endDate: '2025-03-15' }, ['2025-03-14', '2025-03-16'])).toEqual({
      startDate: '2025-03-14',
      endDate: '2025-03-16',
    });
    expect(coverSpan({ startDate: '2025-03-01', endDate: '2025-03-31' }, ['2025-03-14'])).toEqual({
      startDate: '2025-03-01',
      endDate: '2025-03-31',
    });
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

describe('what stayed in Winnow', () => {
  it('says what the document had and what the filter kept back, or nothing', () => {
    expect(leftOutLine({ already: 46, of: 'Noosa edits', filtered: 534, filter: 'Picks' })).toBe(
      'Left in Winnow: 46 already in «Noosa edits» · 534 outside Picks',
    );
    expect(leftOutLine({ already: 0, of: null, filtered: 1200, filter: 'Picks + Starred · ★3+' })).toBe(
      'Left in Winnow: 1,200 outside Picks + Starred · ★3+',
    );
    expect(leftOutLine({ already: 3, of: null, filtered: 0, filter: '' })).toBe('Left in Winnow: 3 already there');
    expect(leftOutLine({ already: 0, of: null, filtered: 0, filter: '' })).toBeNull();
    expect(leftOutLine(null)).toBeNull();
    expect(leftOutLine(undefined)).toBeNull();
  });
});

describe('a split', () => {
  const frame = (id: number, media_type: 'photo' | 'video') => ({
    id,
    media_type,
    filename: `F${id}`,
    captured_at: null,
    ready: true,
  });

  it('is offered only when stills and videos came together', () => {
    expect(canSplit({ counts: { photo: 3, video: 2 } })).toBe(true);
    expect(canSplit({ counts: { photo: 3, video: 0 } })).toBe(false);
    expect(canSplit({ counts: { photo: 0, video: 2 } })).toBe(false);
  });

  it('cuts by kind, in order, each half counted from its own frames', () => {
    const h = {
      id: 'x',
      app: 'atelier',
      scope: 'session' as const,
      tool_hint: 'develop' as const,
      created_at: '',
      claimed_at: null,
      target: null,
      continues: null,
      session: null,
      counts: { photo: 3, video: 2 },
      assets: [frame(1, 'photo'), frame(2, 'video'), frame(3, 'photo'), frame(4, 'video'), frame(5, 'photo')],
      gone: 0,
    };
    const { photos, videos } = splitByKind(h);
    expect(photos.assets.map((a) => a.id)).toEqual([1, 3, 5]);
    expect(photos.counts).toEqual({ photo: 3, video: 0 });
    expect(videos.assets.map((a) => a.id)).toEqual([2, 4]);
    expect(videos.counts).toEqual({ photo: 0, video: 2 });
    expect(videos.id).toBe('x');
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

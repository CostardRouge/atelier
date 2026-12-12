import { describe, expect, it } from 'vitest';
import { DEFAULT_RHYTHM } from '../postiz/rhythm';
import {
  EMPTY_BOOK,
  NOTHING_HERE,
  mergeBooks,
  planFor,
  readBook,
  sameBook,
  stampDevice,
  type ConnectionBook,
  type DeviceConnections,
} from './connections';

const HOST = 'winnow.example.org';
const URL_ = `https://${HOST}`;
const winnow = (since: number): DeviceConnections['winnows'] => ({ [HOST]: { baseUrl: URL_, since } });
const postiz = (over: Partial<NonNullable<DeviceConnections['postiz']>> = {}): DeviceConnections['postiz'] => ({
  apiBase: 'https://postiz.example.org/api/public/v1',
  channelId: null,
  collaborator: '',
  rhythm: DEFAULT_RHYTHM,
  since: 100,
  ...over,
});
const here = (over: Partial<DeviceConnections>): DeviceConnections => ({ ...NOTHING_HERE, ...over });

describe('the connections book', () => {
  it('brings a Winnow connected on one device to another, without a token', () => {
    const book = stampDevice(EMPTY_BOOK, NOTHING_HERE, here({ winnows: winnow(100) }), 500);
    expect(book.winnows[HOST]).toEqual({ baseUrl: URL_, at: 100 });
    const plan = planFor(book, NOTHING_HERE, 'atelier.example.org');
    expect(plan.connect).toEqual([{ baseUrl: URL_, at: 100 }]);
    expect(plan.needToken).toEqual([]);
  });

  it('offers rather than connects a Winnow this page’s site cannot sign in to', () => {
    const book = stampDevice(EMPTY_BOOK, NOTHING_HERE, here({ winnows: winnow(100) }), 500);
    const plan = planFor(book, NOTHING_HERE, 'localhost');
    expect(plan.connect).toEqual([]);
    expect(plan.needToken).toHaveLength(1);
  });

  it('remembers a forget, against an older connection met later, and lets a new one win', () => {
    const had = here({ winnows: winnow(100) });
    const forgotten = stampDevice(stampDevice(EMPTY_BOOK, NOTHING_HERE, had, 200), had, NOTHING_HERE, 300);
    expect(forgotten.winnows[HOST]).toMatchObject({ gone: true, at: 300 });
    expect(planFor(forgotten, NOTHING_HERE, HOST).connect).toEqual([]);
    // Another device, connected before the forget, syncs for the first time.
    const old = stampDevice(forgotten, NOTHING_HERE, here({ winnows: winnow(150) }), 400);
    expect(old.winnows[HOST].gone).toBe(true);
    // Connected again on purpose.
    const anew = stampDevice(forgotten, NOTHING_HERE, here({ winnows: winnow(350) }), 400);
    expect(anew.winnows[HOST].gone).toBeUndefined();
  });

  it('never takes a missing connection for a forgotten one', () => {
    const book = stampDevice(EMPTY_BOOK, NOTHING_HERE, here({ winnows: winnow(100) }), 200);
    // A device that never had it looks at the book and has done nothing.
    expect(sameBook(stampDevice(book, NOTHING_HERE, NOTHING_HERE, 900), book)).toBe(true);
  });

  it('keeps a rhythm set on one device when a second one has just connected the same Postiz', () => {
    const mine = { ...DEFAULT_RHYTHM, perWeek: 5 };
    const mac = stampDevice(EMPTY_BOOK, NOTHING_HERE, here({ postiz: postiz({ rhythm: mine, since: 100 }) }), 200);
    const phone = here({ postiz: postiz({ since: 900 }) });
    const merged = mergeBooks(stampDevice(EMPTY_BOOK, NOTHING_HERE, phone, 901), mac);
    expect(merged.postiz?.rhythm.perWeek).toBe(5);
    expect(planFor(merged, phone, 'x.example.org').postiz?.rhythm.perWeek).toBe(5);
  });

  it('carries a changed setting, and offers the Postiz where there is none', () => {
    const before = here({ postiz: postiz() });
    const after = here({ postiz: postiz({ collaborator: 'someone' }) });
    const book = stampDevice(stampDevice(EMPTY_BOOK, NOTHING_HERE, before, 200), before, after, 300);
    expect(book.postiz).toMatchObject({ collaborator: 'someone', at: 300 });
    expect(planFor(book, NOTHING_HERE, 'x.example.org').offerPostiz?.collaborator).toBe('someone');
    expect(planFor(book, after, 'x.example.org')).toMatchObject({ postiz: null, offerPostiz: null });
  });

  it('never puts another Postiz’s settings on the one connected here', () => {
    const book = stampDevice(EMPTY_BOOK, NOTHING_HERE, here({ postiz: postiz({ collaborator: 'a' }) }), 200);
    const other = here({ postiz: postiz({ apiBase: 'https://other.example.org/api/public/v1' }) });
    expect(planFor(book, other, 'x.example.org').postiz).toBeNull();
  });

  it('merges the same way whichever side it starts from', () => {
    const a: ConnectionBook = { winnows: { [HOST]: { baseUrl: URL_, at: 5 } }, postiz: { ...postiz({ collaborator: 'a' })!, at: 7 } };
    const b: ConnectionBook = { winnows: { [HOST]: { baseUrl: URL_, at: 5, gone: true } }, postiz: { ...postiz({ collaborator: 'b' })!, at: 7 } };
    expect(sameBook(mergeBooks(a, b), mergeBooks(b, a))).toBe(true);
    expect(mergeBooks(a, b).winnows[HOST].gone).toBe(true);
  });

  it('reads back only addresses an instance can have, and never a secret', () => {
    const book = readBook({
      winnows: {
        'nice.example.org': { baseUrl: 'https://evil.example.org', at: 1, token: 'wnw_x' },
        plain: { baseUrl: 'http://insecure.example.org', at: 1 },
        junk: { baseUrl: 'javascript:alert(1)', at: 1 },
      },
      postiz: { apiBase: 'https://postiz.example.org/api/public/v1', apiKey: 'secret', at: 3 },
    });
    // Keyed by where it really goes.
    expect(Object.keys(book.winnows)).toEqual(['evil.example.org']);
    expect(JSON.stringify(book)).not.toMatch(/wnw_x|secret/);
    expect(readBook('nope')).toEqual(EMPTY_BOOK);
  });
});

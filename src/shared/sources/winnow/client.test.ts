import { describe, expect, it, vi } from 'vitest';
import {
  WinnowClient,
  WinnowError,
  canWriteBack,
  chapterDays,
  chapterFromWire,
  bucketHolds,
  hasTimeline,
  normalizeBaseUrl,
  sameSite,
  searchPaging,
  sourceIdFor,
  takesQueryToken,
  type WinnowCapabilities,
  type WinnowChapter,
} from './client';
import { forgetHealedUrls } from './cache-heal';
import { TIMELINE_SYNC_ENABLED } from './features';
import type { TimelineChapter } from '../../roadtrip/timeline-import';

const BASE = 'https://winnow.example';
type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;
const ok = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

function client(fetchImpl: (url: string, init?: RequestInit) => Promise<Response>) {
  return new WinnowClient({ baseUrl: BASE, auth: { mode: 'cookie' } }, fetchImpl);
}

describe('normalizeBaseUrl', () => {
  it('keeps the origin only, lowercased, no trailing slash', () => {
    expect(normalizeBaseUrl(' https://Winnow.Example/ ')).toBe('https://winnow.example');
  });
  it('refuses a path or a query — an instance is an origin', () => {
    expect(() => normalizeBaseUrl('https://winnow.example/library')).toThrow(/origin only/);
    expect(() => normalizeBaseUrl('https://winnow.example/?x=1')).toThrow(/origin only/);
  });
  it('refuses plain http except on localhost', () => {
    expect(() => normalizeBaseUrl('http://winnow.example')).toThrow(/https/);
    expect(normalizeBaseUrl('http://localhost:3000')).toBe('http://localhost:3000');
  });
  it('names a source by its host', () => {
    expect(sourceIdFor('https://winnow.steeve.website')).toBe('winnow.steeve.website');
  });
});

describe('WinnowClient URLs', () => {
  const c = client(() => Promise.reject(new Error('unused')));
  it('builds the file routes Winnow actually serves', () => {
    expect(c.thumbUrl(12)).toBe(`${BASE}/api/assets/12/thumb`);
    expect(c.proxyUrl(12)).toBe(`${BASE}/api/assets/12/proxy`);
    expect(c.originalUrl(12)).toBe(`${BASE}/api/assets/12/download`);
    expect(c.sidecarUrl(7)).toBe(`${BASE}/api/sidecars/7/download`);
    expect(c.loginUrl()).toBe(`${BASE}/login`);
    // A PAGE, not an API route: where "Open in Winnow" sends you.
    expect(c.sessionUrl(31)).toBe(`${BASE}/sessions/31`);
  });
  it('keeps the first thumbnail request plain, so it stays cacheable', () => {
    expect(c.thumbRetryUrl(12, 0)).toBe(`${BASE}/api/assets/12/thumb`);
    expect(c.thumbRetryUrl(12, -1)).toBe(`${BASE}/api/assets/12/thumb`);
  });

  it('asks the PLAIN url again on the first retry — the heal replaced the entry', () => {
    expect(c.thumbRetryUrl(12, 1)).toBe(`${BASE}/api/assets/12/thumb`);
  });

  it('discriminates the LATER retries, for a request that was merely shed', () => {
    expect(c.thumbRetryUrl(12, 2)).toBe(`${BASE}/api/assets/12/thumb?retry=2`);
    expect(c.thumbRetryUrl(12, 3)).toBe(`${BASE}/api/assets/12/thumb?retry=3`);
  });

  it('drops empty query values instead of sending "undefined"', () => {
    expect(c.url('/api/x', { a: 1, b: undefined, c: null, d: '' })).toBe(`${BASE}/api/x?a=1`);
  });
});

describe('the timeline chapter, normalised at the boundary', () => {
  // One chapter of `GET /api/assets/timeline`, exactly as Winnow's
  // `lib/timeline.ts` assembles it — instants, a dominance-ordered list of
  // bare place names, and the offset to read the days by.
  const wire = {
    key: '2025-11-04T22:00:00.000Z',
    name: 'Kalbarri',
    started_at: '2025-11-04T22:00:00.000Z',
    ended_at: '2025-11-08T09:30:00.000Z',
    count: 120,
    places: ['Kalbarri', 'Northampton'],
    devices: ['DJI Mini 4 Pro'],
    sessions: [{ id: 3, name: 'nov-kalbarri' }],
    tz_offset_hours: 8,
    place_inferred: false,
    ungeotagged: 4,
    absorbed: 0,
    override_id: null,
    place_label: null,
    place_lat: null,
    place_lon: null,
    break_id: null,
    cover_id: 9001,
    sample_ids: [1, 2, 3],
  };

  it('reads the wire keys Winnow really sends into Atelier’s own shape', () => {
    expect(chapterFromWire(wire)).toEqual({
      id: '2025-11-04T22:00:00.000Z',
      // Derived, so the name is only the dominant place: not a title.
      title: null,
      // 22:00 UTC is already the 5th at UTC+8.
      startDate: '2025-11-05',
      endDate: '2025-11-08',
      places: [{ name: 'Kalbarri', region: null, lat: null, lon: null }],
      revision: '2025-11-04T22:00:00.000Z|2025-11-08T09:30:00.000Z|120',
      assetCount: 120,
      photoCount: null,
      videoCount: null,
      coverId: 9001,
      tzOffsetHours: 8,
      placeInferred: false,
      authored: false,
    });
  });

  it('turns an instant into the day it was LIVED, with the chapter’s own offset', () => {
    // The trap this exists for: 23:00 UTC on the 11th is the 12th in Perth,
    // and reading it at UTC walks a third of an Australian trip back a day.
    const perth = chapterFromWire({ ...wire, started_at: '2026-02-11T23:00:00Z' });
    expect(perth?.startDate).toBe('2026-02-12');
    // With no position there is no offset to apply: UTC, and the null says so.
    const nowhere = chapterFromWire({
      ...wire,
      started_at: '2026-02-11T23:00:00Z',
      tz_offset_hours: null,
    });
    expect(nowhere?.startDate).toBe('2026-02-11');
    expect(nowhere?.tzOffsetHours).toBeNull();
  });

  it('carries one place: Winnow orders them by weight, and a route would be invented', () => {
    // `places[0]` and the last are a stage's start and end. Winnow's order is
    // "most media first", so importing the list could reverse the leg.
    expect(chapterFromWire(wire)?.places.map((p) => p.name)).toEqual(['Kalbarri']);
  });

  it('takes an authored chapter as a decision: its title, and the located place', () => {
    const named = chapterFromWire({
      ...wire,
      name: 'The Red Centre',
      override_id: 4,
      places: ['Uluru'],
      place_label: 'Uluru-Kata Tjuta',
      place_lat: -25.34,
      place_lon: 131.03,
    });
    expect(named?.authored).toBe(true);
    expect(named?.title).toBe('The Red Centre');
    expect(named?.places).toEqual([
      { name: 'Uluru-Kata Tjuta', region: null, lat: -25.34, lon: 131.03 },
    ]);
  });

  it('is null without a key, and empty-handed but sound with nothing else', () => {
    expect(chapterFromWire({ name: 'x' })).toBeNull();
    expect(chapterFromWire(null)).toBeNull();
    expect(chapterFromWire({ key: 'a' })).toEqual({
      id: 'a',
      title: null,
      startDate: null,
      endDate: null,
      places: [],
      revision: '||0',
      assetCount: 0,
      photoCount: null,
      videoCount: null,
      coverId: null,
      tzOffsetHours: null,
      placeInferred: false,
      authored: false,
    });
  });

  it('is what the Road Trip import takes, unchanged', () => {
    // Structural, not nominal: neither module imports the other.
    const chapter = chapterFromWire(wire) as WinnowChapter;
    const asImport: TimelineChapter = chapter;
    expect(asImport.startDate).toBe('2025-11-05');
  });

  it('offers no leg anywhere while the timeline switch is off', () => {
    // The switch is the first word: Winnow's timeline is young and Atelier
    // does not lean on it (`features.ts`). Every entry point asks this
    // function, so an instance that would answer is still not asked.
    const caps = (media: Record<string, unknown>) =>
      ({ media }) as unknown as WinnowCapabilities;
    expect(TIMELINE_SYNC_ENABLED).toBe(false);
    expect(hasTimeline(caps({ timeline: true }))).toBe(false);
    expect(hasTimeline(caps({}))).toBe(false);
    expect(hasTimeline(null)).toBe(false);
    expect(hasTimeline(caps({ timeline: false }))).toBe(false);
  });

  it('asks for a leg by its calendar days — there is no chapter filter', () => {
    expect(chapterDays(chapterFromWire(wire) as WinnowChapter)).toEqual({
      dateFrom: '2025-11-05',
      dateTo: '2025-11-08',
    });
    expect(chapterDays(chapterFromWire({ key: 'a' }) as WinnowChapter)).toBeNull();
  });
});

describe('WinnowClient requests', () => {
  it('sends the cookie same-site and asks for JSON', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ api: { version: 1 } }));
    await client(fetchImpl).capabilities();
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/api/capabilities`);
    expect(init.credentials).toBe('include');
    expect(new Headers(init.headers).get('accept')).toBe('application/json');
  });

  it('sends a bearer token, and no cookie, in token mode', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({}));
    const c = new WinnowClient({ baseUrl: BASE, auth: { mode: 'token', token: 'abc' } }, fetchImpl);
    await c.capabilities();
    const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(init.credentials).toBe('omit');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer abc');
  });

  it('asks the calendar and the day list the way Winnow filters', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ assets: [], next_cursor: null }));
    const c = client(fetchImpl);
    await c.calendar('2025-07-01', '2025-07-31');
    await c.assets({ dateFrom: '2025-07-09', dateTo: '2025-07-09', cursor: 'abc' });
    const urls = fetchImpl.mock.calls.map((call) => new URL(call[0]));
    expect(urls[0].pathname).toBe('/api/assets/calendar');
    expect(Object.fromEntries(urls[0].searchParams)).toEqual({
      from: '2025-07-01',
      to: '2025-07-31',
      collapse: '1',
    });
    expect(urls[1].pathname).toBe('/api/assets');
    expect(Object.fromEntries(urls[1].searchParams)).toEqual({
      date_from: '2025-07-09',
      date_to: '2025-07-09',
      cursor: 'abc',
      limit: '200',
      collapse: '1',
      sort_dir: 'asc',
    });
  });

  it('asks the image index in Winnow’s words, and says when it is off', async () => {
    const fetchImpl = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(ok({ items: [{ id: 4, distance: 0.21 }], enabled: true, indexed: 90, library: 100 }))
      .mockResolvedValueOnce(ok({ items: [], enabled: false, reason: 'pgvector is not installed' }));
    const c = client(fetchImpl);
    const on = await c.search('a koala in a tree', { half: 'final', limit: 30 });
    const off = await c.search('sunset');
    const url = new URL(fetchImpl.mock.calls[0][0]);
    expect(url.pathname).toBe('/api/search');
    expect(Object.fromEntries(url.searchParams)).toEqual({ q: 'a koala in a tree', limit: '30', source: 'gallery' });
    expect(on).toMatchObject({ enabled: true, indexed: 90, library: 100, items: [{ id: 4, distance: 0.21 }] });
    expect(off).toEqual({ enabled: false, reason: 'pgvector is not installed on this Winnow', indexed: null, library: null, model: null, items: [], nextOffset: null });
  });

  it('pages a description when the instance says it can, and reads where the next page starts', async () => {
    const fetchImpl = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(ok({ items: [{ id: 9, distance: 0.7 }], enabled: true, next_offset: 1000 }))
      .mockResolvedValueOnce(ok({ items: [], enabled: true, next_offset: null }))
      .mockResolvedValueOnce(ok({ items: [], enabled: true }));
    const c = client(fetchImpl);
    expect((await c.search('dog', { limit: 1000, offset: 1000 })).nextOffset).toBe(1000);
    expect((await c.search('dog', { limit: 1000 })).nextOffset).toBeNull();
    expect((await c.search('dog')).nextOffset).toBeNull();
    const asked = fetchImpl.mock.calls.map((call) => Object.fromEntries(new URL(call[0]).searchParams));
    expect(asked[0]).toEqual({ q: 'dog', limit: '1000', offset: '1000' });
    expect(asked[1]).toEqual({ q: 'dog', limit: '1000' });
    // Paging is the capability's word, never a guess: an older instance hands one page of 200.
    expect(searchPaging(null)).toEqual({ pageSize: 200, pages: false });
    expect(searchPaging({ search: { maxLimit: 1000 } } as unknown as WinnowCapabilities)).toEqual({ pageSize: 200, pages: false });
    expect(searchPaging({ search: { maxLimit: 1000, offset: true } } as unknown as WinnowCapabilities)).toEqual({ pageSize: 1000, pages: true });
    expect(searchPaging({ search: { offset: true } } as unknown as WinnowCapabilities)).toEqual({ pageSize: 200, pages: true });
  });

  it('says WHY the index cannot rank — ML off, the feature off, the ML container failing — and keeps other errors errors', async () => {
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    const fetchImpl = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(ok({ items: [], enabled: false, model: 'ViT-B-32__openai' }))
      .mockResolvedValueOnce(json(404, { error: 'The "search" feature is disabled on this instance' }))
      .mockResolvedValueOnce(json(502, { error: 'embedding failed', detail: 'connect ECONNREFUSED' }))
      .mockResolvedValueOnce(json(401, { error: 'unauthenticated' }));
    const c = client(fetchImpl);
    expect((await c.search('dog')).reason).toMatch(/ML or CLIP is off/);
    expect(await c.search('dog')).toMatchObject({ enabled: false, reason: expect.stringMatching(/Search feature is off/) });
    expect((await c.search('dog')).reason).toBe('its ML container could not read the words — embedding failed');
    await expect(c.search('dog')).rejects.toMatchObject({ kind: 'unauthenticated' });
  });

  it('sends words to the listing as Winnow’s q', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ assets: [], next_cursor: null }));
    await client(fetchImpl).assets({ words: 'Uluru' });
    expect(new URL(fetchImpl.mock.calls[0][0]).searchParams.get('q')).toBe('Uluru');
  });

  it('carries the same filters to the calendar, the day and the sessions', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ assets: [], next_cursor: null, sessions: [] }));
    const c = client(fetchImpl);
    const filter = { mediaType: 'video' as const, ext: 'mp4', device: 'DJI Mini 4 Pro' };
    await c.calendar('2025-07-01', '2025-07-31', filter);
    await c.assets({ sessionId: 9, ...filter });
    await c.sessions(filter);
    const params = fetchImpl.mock.calls.map((call) => Object.fromEntries(new URL(call[0]).searchParams));
    for (const p of params) {
      expect(p).toMatchObject({ media_type: 'video', ext: 'mp4', device: 'DJI Mini 4 Pro' });
    }
    expect(params[1].session_id).toBe('9');
    expect(new URL(fetchImpl.mock.calls[2][0]).pathname).toBe('/api/sessions');
  });

  it('sends the half of the library as Winnow\'s `kind`, everywhere the filters go', async () => {
    // `half` is renamed on the wire on purpose: `kind` is also what a Winnow
    // root's own column is called, so the two words are kept apart here and
    // nowhere else.
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ assets: [], next_cursor: null, sessions: [] }));
    const c = client(fetchImpl);
    await c.calendar('2025-07-01', '2025-07-31', { half: 'final' });
    await c.assets({ dateFrom: '2025-07-09', dateTo: '2025-07-09', half: 'incoming' });
    await c.assets({ dateFrom: '2025-07-09', dateTo: '2025-07-09' });
    const params = fetchImpl.mock.calls.map((call) => Object.fromEntries(new URL(call[0]).searchParams));
    expect(params[0].kind).toBe('final');
    expect(params[1].kind).toBe('incoming');
    // No half asked for is BOTH halves: the parameter must be absent, not empty.
    expect(params[2].kind).toBeUndefined();
  });

  it('collapses an empty span to null — a filter matching nothing crashed the picker', async () => {
    // Winnow's min()/max() over no rows answer with a row of NULLs, so the
    // wire carries a bounds OBJECT with null fields. Left as-is it reached
    // monthKeyOf(null) during render and took the whole library down.
    const c = client(async () => ok({ days: [], bounds: { min: null, max: null } }));
    expect(await c.calendar('2026-09-01', '2026-09-30')).toEqual({ days: [], bounds: null });
  });

  it('keeps a real span, and survives a body missing days or bounds', async () => {
    const full = client(async () => ok({ days: [{ date: '2025-07-09', count: 3, cover_id: 1 }], bounds: { min: '2010-11-05', max: '2026-08-15' } }));
    expect(await full.calendar('2025-07-01', '2025-07-31')).toEqual({
      days: [{ date: '2025-07-09', count: 3, cover_id: 1 }],
      bounds: { min: '2010-11-05', max: '2026-08-15' },
    });
    const empty = client(async () => ok({}));
    expect(await empty.calendar('2025-07-01', '2025-07-31')).toEqual({ days: [], bounds: null });
  });

  it('reads the facet slice it offers, tolerating a missing key', async () => {
    const c = client(async () => ok({ extensions: [{ value: 'hif', count: 3 }] }));
    expect(await c.facets()).toEqual({
      media_types: [],
      extensions: [{ value: 'hif', count: 3 }],
      devices: [],
      lenses: [],
      place_countries: [],
      place_regions: [],
      place_cities: [],
      place_pois: [],
    });
  });

  it('follows next_cursor so a 300-media day is not shown two-thirds full', async () => {
    const pages: Record<string, unknown> = {
      '': { assets: [{ id: 1 }, { id: 2 }], next_cursor: 'p2' },
      p2: { assets: [{ id: 3 }], next_cursor: null },
    };
    const fetchImpl = vi.fn<FetchLike>(async (url) =>
      ok(pages[new URL(url).searchParams.get('cursor') ?? '']),
    );
    const rows = await client(fetchImpl).allAssets({ dateFrom: '2025-07-09', dateTo: '2025-07-09' });
    expect(rows.map((r) => r.id)).toEqual([1, 2, 3]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('stops at the cap even when the server keeps offering a cursor', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ assets: [{ id: 1 }, { id: 2 }], next_cursor: 'more' }));
    const rows = await client(fetchImpl).allAssets({}, 3);
    expect(rows).toHaveLength(4);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("sends an explicit id set the way Winnow's intList reads it: comma-separated", async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ assets: [], next_cursor: null }));
    await client(fetchImpl).assets({ ids: [42, 7] });
    const params = Object.fromEntries(new URL(fetchImpl.mock.calls[0][0]).searchParams);
    expect(params.ids).toBe('42,7');
    // An empty set sends nothing — `ids=` would be "match nothing" server-side.
    await client(fetchImpl).assets({ ids: [] });
    expect(new URL(fetchImpl.mock.calls[1][0]).searchParams.has('ids')).toBe(false);
  });

  it('re-resolves a set of ids in the order asked, fetching a collapsed-away one on its own', async () => {
    const fetchImpl = vi.fn<FetchLike>(async (url) => {
      const u = new URL(url);
      if (u.pathname === '/api/assets') return ok({ assets: [{ id: 7 }], next_cursor: null });
      if (u.pathname === '/api/assets/42') return ok({ asset: { id: 42 } });
      return new Response('', { status: 404 });
    });
    const rows = await client(fetchImpl).assetsByIds([42, 7, 99]);
    expect(rows.map((r) => r.id)).toEqual([42, 7]);
    const paths = fetchImpl.mock.calls.map((call) => new URL(call[0]).pathname);
    expect(paths).toEqual(['/api/assets', '/api/assets/42', '/api/assets/99']);
  });

  it('reads a single asset as { asset }, and a 404 as gone rather than an error', async () => {
    expect(await client(async () => ok({ asset: { id: 3 } })).asset(3)).toEqual({ id: 3 });
    expect(await client(async () => new Response('', { status: 404 })).asset(3)).toBeNull();
    await expect(
      client(async () => new Response('', { status: 500 })).asset(3),
    ).rejects.toMatchObject({ kind: 'protocol', status: 500 });
  });

  it('maps 401 to unauthenticated — the user must sign in on the instance', async () => {
    const c = client(async () => new Response('', { status: 401 }));
    await expect(c.capabilities()).rejects.toMatchObject({ kind: 'unauthenticated', status: 401 });
  });

  it('maps 403 to forbidden, 404 to notfound and other failures to protocol', async () => {
    await expect(client(async () => new Response('', { status: 403 })).capabilities())
      .rejects.toMatchObject({ kind: 'forbidden' });
    await expect(client(async () => new Response('', { status: 404 })).capabilities())
      .rejects.toMatchObject({ kind: 'notfound', status: 404 });
    await expect(client(async () => new Response('', { status: 500 })).capabilities())
      .rejects.toMatchObject({ kind: 'protocol', status: 500 });
  });

  it('carries the instance’s own reason into the message, clamped', async () => {
    // What a pack push actually got, and what the panel could not show until
    // this: the status alone sent the maintainer to the network tab.
    const refused = new Response(JSON.stringify({ error: 'the body does not hash to that id' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
    const err = await client(async () => refused)
      .capabilities()
      .catch((e: unknown) => e as WinnowError);
    expect((err as WinnowError).message).toContain('the body does not hash to that id');
    expect((err as WinnowError).status).toBe(400);

    // A proxy's HTML page, a bare body and a blank reason say nothing: the
    // status stands alone rather than dragging markup into a sentence.
    const quiet = async (body: string, type = 'text/html') =>
      (
        (await client(async () => new Response(body, { status: 502, headers: { 'content-type': type } }))
          .capabilities()
          .catch((e: unknown) => e)) as WinnowError
      ).message;
    expect(await quiet('<html>Bad gateway</html>')).toBe(`${BASE}/api/capabilities answered 502.`);
    expect(await quiet('')).toBe(`${BASE}/api/capabilities answered 502.`);
    expect(await quiet('{"error":"  "}', 'application/json')).toBe(
      `${BASE}/api/capabilities answered 502.`,
    );

    const long = await client(
      async () => new Response(JSON.stringify({ error: 'x'.repeat(400) }), { status: 400 }),
    )
      .capabilities()
      .catch((e: unknown) => e as WinnowError);
    expect((long as WinnowError).message.length).toBeLessThan(260);
  });

  it('maps a thrown fetch (CORS refusal, offline, bad host) to unreachable', async () => {
    const c = client(async () => {
      throw new TypeError('Failed to fetch');
    });
    const err = await c.capabilities().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(WinnowError);
    expect((err as WinnowError).kind).toBe('unreachable');
    expect((err as WinnowError).message).toContain(BASE);
  });

  it('rejects a 200 that is not JSON as a protocol error', async () => {
    const c = client(async () => new Response('<html>', { status: 200 }));
    await expect(c.capabilities()).rejects.toMatchObject({ kind: 'protocol' });
  });

  // A thrown fetch is also what a cache entry stored without its CORS headers
  // looks like, and that one never heals on its own (`cache-heal.ts`).
  describe('a read that throws is asked again past the cache', () => {
    it('replays it with cache: reload, and the answer stands', async () => {
      const seen: (RequestCache | undefined)[] = [];
      const c = client(async (_url, init) => {
        seen.push(init?.cache);
        if (seen.length === 1) throw new TypeError('Failed to fetch');
        return ok({ api: { version: 1 } });
      });
      await expect(c.capabilities()).resolves.toMatchObject({ api: { version: 1 } });
      expect(seen).toEqual([undefined, 'reload']);
    });

    it('says so when even that fails, so a report is not ambiguous', async () => {
      const c = client(async () => {
        throw new TypeError('Failed to fetch');
      });
      const err = (await c.capabilities().catch((e: unknown) => e)) as WinnowError;
      expect(err.kind).toBe('unreachable');
      expect(err.message).toContain('past this browser');
    });

    it('never replays a WRITE — it may have landed', async () => {
      const calls: string[] = [];
      const c = client(async (url) => {
        calls.push(url);
        throw new TypeError('Failed to fetch');
      });
      await expect(c.reconcile()).rejects.toMatchObject({ kind: 'unreachable' });
      expect(calls).toHaveLength(1);
    });

    it('does not replay an ANSWER — a 401 is not a cache to bypass', async () => {
      const calls: string[] = [];
      const c = client(async (url) => {
        calls.push(url);
        return new Response('', { status: 401 });
      });
      await expect(c.capabilities()).rejects.toMatchObject({ kind: 'unauthenticated' });
      expect(calls).toHaveLength(1);
    });
  });

  describe('heal — for the URLs an <img> reads, outside this client', () => {
    it('asks past the cache, with the instance’s credentials', async () => {
      forgetHealedUrls();
      const seen: RequestInit[] = [];
      const c = client(async (_url, init) => {
        seen.push(init ?? {});
        return new Response('', { status: 200 });
      });
      expect(await c.heal(c.thumbUrl(9))).toBe(true);
      expect(seen[0].cache).toBe('reload');
      expect(seen[0].credentials).toBe('include');
    });
  });

  describe('the document bucket', () => {
    const row = { id: 't1', kind: 'trip', version: 10, updated_at: '2026-09-06T10:00:00Z', etag: 'e1', doc: { name: 'A' } };

    it('lists one kind under the app namespace, with the cookie', async () => {
      const fetchImpl = vi.fn<FetchLike>(async () => ok({ docs: [row] }));
      const docs = await client(fetchImpl).listDocs('atelier', 'trip');
      expect(docs).toEqual([row]);
      const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
      const u = new URL(url);
      expect(u.pathname).toBe('/api/apps/atelier/docs');
      expect(u.searchParams.get('kind')).toBe('trip');
      expect(init.credentials).toBe('include');
    });

    it('lists nothing when the body has no docs', async () => {
      expect(await client(async () => ok({})).listDocs('atelier', 'trip')).toEqual([]);
    });

    it('gets a row and trusts the ETag header over the body', async () => {
      const fetchImpl = vi.fn<FetchLike>(
        async () => new Response(JSON.stringify(row), { status: 200, headers: { etag: '"e2"' } }),
      );
      const r = await client(fetchImpl).getDoc('atelier', 't1', '"e1"');
      expect(r).toEqual({ row: { ...row, etag: '"e2"' } });
      const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
      expect(new URL(url).pathname).toBe('/api/apps/atelier/docs/t1');
      expect(new Headers(init.headers).get('if-none-match')).toBe('"e1"');
    });

    it('sends no If-None-Match when it holds no etag', async () => {
      const fetchImpl = vi.fn<FetchLike>(async () => ok(row));
      await client(fetchImpl).getDoc('atelier', 't1');
      const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
      expect(new Headers(init.headers).has('if-none-match')).toBe(false);
    });

    it('reads a 304 as "ours is current" — nothing downloaded', async () => {
      const c = client(async () => new Response(null, { status: 304 }));
      expect(await c.getDoc('atelier', 't1', 'e1')).toBe('not-modified');
    });

    it('a row that is not ours is notfound, never forbidden', async () => {
      const c = client(async () => new Response('{"error":"Not found"}', { status: 404 }));
      await expect(c.getDoc('atelier', 'someone-elses')).rejects.toMatchObject({ kind: 'notfound' });
    });

    it('PUTs JSON with If-Match and returns the acknowledged revision', async () => {
      const fetchImpl = vi.fn<FetchLike>(
        async () =>
          new Response(JSON.stringify({ etag: 'e2', updated_at: '2026-09-06T10:01:00Z' }), {
            status: 200,
            headers: { etag: 'e2' },
          }),
      );
      const r = await client(fetchImpl).putDoc('atelier', 't1', { kind: 'trip', version: 10, doc: { name: 'A' } }, 'e1');
      expect(r).toEqual({ etag: 'e2', updatedAt: '2026-09-06T10:01:00Z' });
      const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
      expect(init.method).toBe('PUT');
      const h = new Headers(init.headers);
      expect(h.get('if-match')).toBe('e1');
      expect(h.get('content-type')).toBe('application/json');
      expect(JSON.parse(init.body as string)).toEqual({ kind: 'trip', version: 10, doc: { name: 'A' } });
    });

    it('a first push carries no If-Match — the server refuses if a row exists', async () => {
      const fetchImpl = vi.fn<FetchLike>(async () => ok({ etag: 'e1', updated_at: 'x' }));
      await client(fetchImpl).putDoc('atelier', 't1', { kind: 'trip', version: 10, doc: {} }, null);
      const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
      expect(new Headers(init.headers).has('if-match')).toBe(false);
    });

    it('maps a 412 to conflict, carrying the server’s revision', async () => {
      const c = client(
        async () =>
          new Response(JSON.stringify({ error: 'stale', etag: 'e9', updated_at: '2026-09-06T14:02:00Z' }), {
            status: 412,
          }),
      );
      const err = await c.putDoc('atelier', 't1', { kind: 'trip', version: 10, doc: {} }, 'e1').catch((e: unknown) => e);
      expect(err).toBeInstanceOf(WinnowError);
      expect(err).toMatchObject({
        kind: 'conflict',
        status: 412,
        theirs: { etag: 'e9', updatedAt: '2026-09-06T14:02:00Z' },
      });
    });

    it('refuses an oversize body BEFORE any bytes travel', async () => {
      const fetchImpl = vi.fn<FetchLike>(async () => ok({}));
      const big = { kind: 'trip', version: 10, doc: { pad: 'x'.repeat(2000) } };
      await expect(client(fetchImpl).putDoc('atelier', 't1', big, null, 1024)).rejects.toMatchObject({
        kind: 'protocol',
        status: 413,
      });
      expect(fetchImpl).not.toHaveBeenCalled();
    });

    it('maps the server’s own 413 to protocol', async () => {
      const c = client(async () => new Response('', { status: 413 }));
      await expect(c.putDoc('atelier', 't1', { kind: 'trip', version: 10, doc: {} }, null)).rejects.toMatchObject({
        kind: 'protocol',
        status: 413,
      });
    });

    it('a PUT acknowledged without an etag is a protocol error — nothing to guard the next write with', async () => {
      const c = client(async () => ok({ updated_at: 'x' }));
      await expect(c.putDoc('atelier', 't1', { kind: 'trip', version: 10, doc: {} }, null)).rejects.toMatchObject({
        kind: 'protocol',
      });
    });

    it('DELETEs with If-Match; a row already gone is notfound', async () => {
      const fetchImpl = vi.fn<FetchLike>(async () => new Response(null, { status: 204 }));
      await client(fetchImpl).deleteDoc('atelier', 't1', 'e1');
      const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
      expect(init.method).toBe('DELETE');
      expect(new URL(url).pathname).toBe('/api/apps/atelier/docs/t1');
      expect(new Headers(init.headers).get('if-match')).toBe('e1');
      const gone = client(async () => new Response('', { status: 404 }));
      await expect(gone.deleteDoc('atelier', 't1', 'e1')).rejects.toMatchObject({ kind: 'notfound' });
    });
  });

  it('asks for one position per day, and never narrows to what is already placed', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ days: [] }));
    await client(fetchImpl).geoDays({ from: '2025-11-02', to: '2026-02-11' });
    const url = new URL(fetchImpl.mock.calls[0][0]);
    expect(url.pathname).toBe('/api/assets/geo');
    // `has_gps` is a legal filter here and would drop the DECLARED GAPS — the
    // days holding media and no position, which are the whole reason one
    // request answers the question. Pinning the entire query is what keeps a
    // later "just narrow it a bit" from silently making a trip look placed.
    expect(Object.fromEntries(url.searchParams)).toEqual({
      date_from: '2025-11-02',
      date_to: '2026-02-11',
      by: 'day',
    });
  });

  it('hands the day rows on as the instance sent them', async () => {
    const c = client(async () =>
      ok({
        days: [
          { date: '2025-11-02', lat: -31.95, lon: 115.86, count: 120, measured: 40, source: 'measured' },
          { date: '2025-11-03', lat: null, lon: null, count: 84, measured: 0, source: null },
        ],
      }),
    );
    const days = await c.geoDays({ from: '2025-11-02', to: '2025-11-03' });
    expect(days).toHaveLength(2);
    expect(days[1]).toMatchObject({ date: '2025-11-03', lat: null, source: null });
  });

  it('asks the real timeline route, under the same filters', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ chapters: [] }));
    await client(fetchImpl).timeline({ mediaType: 'video' });
    const url = new URL(fetchImpl.mock.calls[0][0]);
    expect(url.pathname).toBe('/api/assets/timeline');
    expect(Object.fromEntries(url.searchParams)).toEqual({ media_type: 'video' });
  });

  it('drops a chapter it cannot read rather than half-showing it', async () => {
    const c = client(async () =>
      ok({ chapters: [{ key: '2026-02-12T00:00:00Z' }, { name: 'no key' }, 'junk'] }),
    );
    const chapters = await c.timeline();
    expect(chapters.map((ch) => ch.id)).toEqual(['2026-02-12T00:00:00Z']);
  });

  it('reads a chapter as Winnow really sends one: key, instants, dominant place', async () => {
    const c = client(async () =>
      ok({
        chapters: [
          {
            key: '2026-02-11T23:10:00.000Z',
            name: 'Kalbarri',
            started_at: '2026-02-11T23:10:00.000Z',
            ended_at: '2026-02-14T08:00:00.000Z',
            count: 214,
            // Ordered by how much media each holds, NOT by lived order.
            places: ['Kalbarri', 'Northampton'],
            tz_offset_hours: 8,
            place_inferred: false,
            override_id: null,
            cover_id: 91,
          },
        ],
      }),
    );
    const [ch] = await c.timeline();
    // 23:10 UTC is already the 12th where the photographer stood.
    expect(ch.startDate).toBe('2026-02-12');
    expect(ch.endDate).toBe('2026-02-14');
    expect(ch.tzOffsetHours).toBe(8);
    // A derived name is the dominant place, not a decision: no title.
    expect(ch.title).toBeNull();
    expect(ch.authored).toBe(false);
    // One place: the order Winnow gives is dominance, and a stage's first and
    // last places are its start and end — a route here would be invented.
    expect(ch.places).toEqual([{ name: 'Kalbarri', region: null, lat: null, lon: null }]);
    expect(ch.assetCount).toBe(214);
    expect(ch.photoCount).toBeNull();
    expect(ch.coverId).toBe(91);
    expect(ch.revision).toBe('2026-02-11T23:10:00.000Z|2026-02-14T08:00:00.000Z|214');
  });

  it('takes a human-named chapter as a title, with the location they chose', async () => {
    const c = client(async () =>
      ok({
        chapters: [
          {
            key: 'k',
            name: 'The Red Centre',
            started_at: '2026-03-01T02:00:00.000Z',
            ended_at: '2026-03-02T02:00:00.000Z',
            count: 12,
            places: ['Uluru'],
            place_label: 'Uluru-Kata Tjuta',
            place_lat: -25.34,
            place_lon: 131.03,
            tz_offset_hours: 9,
            override_id: 4,
          },
        ],
      }),
    );
    const [ch] = await c.timeline();
    expect(ch.authored).toBe(true);
    expect(ch.title).toBe('The Red Centre');
    expect(ch.places).toEqual([
      { name: 'Uluru-Kata Tjuta', region: null, lat: -25.34, lon: 131.03 },
    ]);
  });

  it('reads a chapter with no position at UTC, and says the offset is unknown', async () => {
    const c = client(async () =>
      ok({
        chapters: [
          {
            key: 'k',
            started_at: '2026-02-11T23:10:00.000Z',
            ended_at: '2026-02-11T23:40:00.000Z',
            count: 3,
            places: ['Kalbarri'],
            tz_offset_hours: null,
            place_inferred: true,
          },
        ],
      }),
    );
    const [ch] = await c.timeline();
    expect(ch.tzOffsetHours).toBeNull();
    expect(ch.startDate).toBe('2026-02-11');
    expect(ch.placeInferred).toBe(true);
  });

  it('uploads finals as multipart files + parallel paths, with the capture id alongside', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ staged: 2 }));
    const c = client(fetchImpl);
    const a = new File([new Uint8Array(3)], 'a.mp4', { type: 'video/mp4' });
    const b = new File([new Uint8Array(4)], 'b.mp4', { type: 'video/mp4' });
    const answer = await c.upload(
      [{ file: a, path: '7/a.mp4' }, { file: b, path: '7/b.mp4' }],
      { originalAssetId: 42, chapterId: '7' },
    );
    expect(answer).toEqual({ staged: 2 });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/api/upload`);
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('include');
    const form = init.body as FormData;
    expect(form.getAll('files').map((f) => (f as File).name)).toEqual(['a.mp4', 'b.mp4']);
    expect(form.getAll('paths')).toEqual(['7/a.mp4', '7/b.mp4']);
    expect(form.get('original_asset_id')).toBe('42');
    expect(form.get('chapter_id')).toBe('7');
  });

  it('sends no capture id or chapter it does not have', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => new Response(null, { status: 204 }));
    const c = client(fetchImpl);
    const answer = await c.upload([{ file: new File([], 'a.mp4'), path: 'a.mp4' }]);
    expect(answer).toBeNull();
    const form = (fetchImpl.mock.calls[0] as [string, RequestInit])[1].body as FormData;
    expect(form.has('original_asset_id')).toBe(false);
    expect(form.has('chapter_id')).toBe(false);
  });

  it('reconciles with an empty JSON body', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ linked: 1 }));
    expect(await client(fetchImpl).reconcile()).toEqual({ linked: 1 });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/api/reconcile`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{}');
  });

  it('knows a viewer cannot write back', () => {
    const caps = (role: string | null) =>
      ({ viewer: role ? { id: 1, username: 'x', role } : null }) as unknown as WinnowCapabilities;
    expect(canWriteBack(caps('admin'))).toBe(true);
    expect(canWriteBack(caps('editor'))).toBe(true);
    expect(canWriteBack(caps('viewer'))).toBe(false);
    expect(canWriteBack(caps(null))).toBe(false);
    expect(canWriteBack(null)).toBe(false);
  });

  it('turns a body into a File with the name, type and date it was told', async () => {
    const c = client(async () => new Response(new Uint8Array([1, 2, 3])));
    const file = await c.fetchFile(c.proxyUrl(1), 'DJI_0001.mp4', 'video/mp4', 1234);
    expect(file.name).toBe('DJI_0001.mp4');
    expect(file.type).toBe('video/mp4');
    expect(file.size).toBe(3);
    expect(file.lastModified).toBe(1234);
  });
});

describe('bucketHolds — which document kinds an instance keeps', () => {
  const withDocs = (documents: unknown) => ({ documents }) as unknown as Parameters<typeof bucketHolds>[0];

  it('keeps only the kinds its bucket lists', () => {
    const caps = withDocs({ bucket: true, kinds: ['trip', 'project', 'roll'] });
    expect(bucketHolds(caps, 'roll')).toBe(true);
    expect(bucketHolds(caps, 'presets')).toBe(false);
  });

  it('reads a bucket that predates the list as the first two kinds', () => {
    const caps = withDocs({ bucket: true });
    expect(bucketHolds(caps, 'trip')).toBe(true);
    expect(bucketHolds(caps, 'project')).toBe(true);
    expect(bucketHolds(caps, 'roll')).toBe(false);
  });

  it('keeps nothing without a bucket or capabilities', () => {
    expect(bucketHolds(withDocs({ bucket: false, kinds: ['roll'] }), 'roll')).toBe(false);
    expect(bucketHolds(null, 'trip')).toBe(false);
  });
});

describe('a list read can be aborted', () => {
  it('hands the signal to every page, and asks for no page once it is aborted', async () => {
    const controller = new AbortController();
    const seen: (AbortSignal | null | undefined)[] = [];
    const fetchImpl = vi.fn<FetchLike>(async (_url, init) => {
      seen.push(init?.signal);
      // The walk is abandoned while the second page is on its way.
      if (seen.length === 2) controller.abort();
      return ok({ assets: [{ id: seen.length }], next_cursor: `c${seen.length}` });
    });
    const walk = client(fetchImpl).allAssets({ dateFrom: '2026-01-01', dateTo: '2026-01-01' }, 2000, controller.signal);
    await expect(walk).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(seen.every((s) => s === controller.signal)).toBe(true);
  });

  it('the calendar, the sessions and the timeline carry the signal too', async () => {
    const controller = new AbortController();
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ days: [], sessions: [], chapters: [] }));
    const c = client(fetchImpl);
    await c.calendar('2026-01-01', '2026-01-31', {}, controller.signal);
    await c.sessions({}, controller.signal);
    await c.timeline({}, controller.signal);
    for (const call of fetchImpl.mock.calls) expect(call[1]?.signal).toBe(controller.signal);
  });
});

describe('app token mode', () => {
  const tokenClient = new WinnowClient({ baseUrl: 'https://winnow.example', auth: { mode: 'token', token: 'wnw_abc' } });
  const cookieClient = new WinnowClient({ baseUrl: 'https://winnow.example', auth: { mode: 'cookie' } });

  it('puts the token on the byte routes an element loads, and nowhere else', () => {
    expect(tokenClient.thumbUrl(7)).toBe('https://winnow.example/api/assets/7/thumb?access_token=wnw_abc');
    expect(tokenClient.proxyUrl(7)).toContain('access_token=wnw_abc');
    expect(tokenClient.originalUrl(7)).toContain('access_token=wnw_abc');
    expect(tokenClient.sidecarUrl(3)).toContain('access_token=wnw_abc');
    expect(tokenClient.thumbRetryUrl(7, 2)).toContain('access_token=wnw_abc');
    expect(tokenClient.faceThumbUrl(4)).not.toContain('access_token');
    expect(tokenClient.url('/api/assets', { q: 'x' })).not.toContain('access_token');
    expect(cookieClient.thumbUrl(7)).toBe('https://winnow.example/api/assets/7/thumb');
  });

  it('knows which paths Winnow reads a query token on', () => {
    expect(takesQueryToken('/api/assets/12/proxy')).toBe(true);
    expect(takesQueryToken('/api/sidecars/12/download')).toBe(true);
    expect(takesQueryToken('/api/assets/12')).toBe(false);
    expect(takesQueryToken('/api/faces/12/thumb')).toBe(false);
  });

  it('tells a sibling subdomain from another site', () => {
    expect(sameSite('atelier.steeve.website', 'winnow.steeve.website')).toBe(true);
    expect(sameSite('localhost', 'localhost')).toBe(true);
    expect(sameSite('localhost', 'winnow.steeve.website')).toBe(false);
    expect(sameSite('127.0.0.1', 'winnow.steeve.website')).toBe(false);
    expect(sameSite('atelier.example.org', 'winnow.other.org')).toBe(false);
  });
});

describe('the hand-off calls (Winnow #364)', () => {
  const ID = '0b8c8f9e-2a1d-4c3e-9f6a-1b2c3d4e5f60';
  const target = { kind: 'roll', id: 'r1', title: 'Noosa edits', route: '/develop/noosa-edits-r1' };

  it('reads a hand-off, and a foreign id is notfound', async () => {
    const row = { id: ID, scope: 'session', assets: [], counts: { photo: 0, video: 0 } };
    const fetchImpl = vi.fn<FetchLike>(async () => ok(row));
    expect(await client(fetchImpl).handoff(ID)).toEqual(row);
    expect(fetchImpl.mock.calls[0][0]).toBe(`${BASE}/api/handoffs/${ID}`);
    await expect(client(async () => new Response('', { status: 404 })).handoff(ID)).rejects.toMatchObject({
      kind: 'notfound',
    });
  });

  it('claims with the pointer as JSON, which forces the preflight', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ claimed_at: 'now' }));
    await client(fetchImpl).claimHandoff(ID, target);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/api/handoffs/${ID}/claim`);
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(target);
  });

  it('registers a document of ours with its ids and the tool', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok({ id: 'h', count: 2, added: 2, skipped: 0 }));
    expect(await client(fetchImpl).registerDocument([3, 1], target, 'develop')).toEqual({
      id: 'h',
      count: 2,
      added: 2,
      skipped: 0,
    });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/api/handoffs/register`);
    expect(JSON.parse(init.body as string)).toEqual({ asset_ids: [3, 1], target, tool_hint: 'develop' });
  });

  it('never replays a claim the network lost — it may have landed', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(client(fetchImpl).claimHandoff(ID, target)).rejects.toMatchObject({ kind: 'unreachable' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

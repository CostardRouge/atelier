import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Two devices over one storage: each device is its own `localStorage` and its
 * own copy of the modules, the storage a Map behind `fetch` that keeps the
 * bucket's `If-Match` rules.
 */

class MemoryStorage {
  readonly m = new Map<string, string>();
  getItem = (k: string) => this.m.get(k) ?? null;
  setItem = (k: string, v: string) => void this.m.set(k, v);
  removeItem = (k: string) => void this.m.delete(k);
}

let row: { etag: string; version: number; doc: unknown } | null = null;
let revision = 0;
let puts: string[] = [];
let beforePut: (() => void) | null = null;

const json = (status: number, body: unknown, etag?: string) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...(etag ? { ETag: `"${etag}"` } : {}) } });

async function store(input: string, init: RequestInit = {}): Promise<Response> {
  expect(input).toMatch(/\/api\/apps\/atelier\/docs\/connections$/);
  expect(new Headers(init.headers).get('Authorization')).toBe('Bearer token');
  if ((init.method ?? 'GET') === 'GET') return row ? json(200, { id: 'connections', kind: 'connections', ...row }, row.etag) : json(404, {});
  beforePut?.();
  beforePut = null;
  const match = new Headers(init.headers).get('If-Match')?.replace(/"/g, '') ?? null;
  if ((row?.etag ?? null) !== match) return json(412, { etag: row?.etag, updated_at: null });
  puts.push(String(init.body));
  const body = JSON.parse(String(init.body)) as { version: number; doc: unknown };
  row = { etag: `r${++revision}`, version: body.version, doc: body.doc };
  return json(200, { etag: row.etag }, row.etag);
}

async function device(host = 'atelier.example.org') {
  vi.resetModules();
  const storage = new MemoryStorage();
  storage.setItem('atelier.sesame.v1', JSON.stringify({ sub: 'person', accessToken: 'token', expiresAt: Date.now() + 3_600_000 }));
  const use = () => {
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('location', { hostname: host });
  };
  use();
  const sync = await import('./connections-sync');
  const winnow = await import('../winnow/store');
  const postiz = await import('../postiz/store');
  return {
    storage,
    winnow,
    postiz,
    state: sync.connectionsState,
    sync: () => {
      use();
      return sync.syncConnections();
    },
    at: (fn: () => void) => {
      use();
      fn();
    },
  };
}

const connect = (d: Awaited<ReturnType<typeof device>>, id: string, connectedAt = 1000) =>
  d.at(() => d.winnow.putWinnowConnection({ id, baseUrl: `https://${id}`, auth: { mode: 'token', token: 'wnw_secret' }, capabilities: null, connectedAt }));

beforeEach(() => {
  row = null;
  puts = [];
  beforePut = null;
  vi.stubGlobal('fetch', store);
});
afterEach(() => vi.unstubAllGlobals());

describe('connections between two devices', () => {
  it('arrive on a new device, and no secret is sent', async () => {
    const mac = await device();
    connect(mac, 'winnow.example.org');
    mac.at(() =>
      mac.postiz.putPostiz({ apiBase: 'https://postiz.example.org/api/public/v1', apiKey: 'pz_secret', channels: [], channelId: null, collaborator: 'someone', rhythm: mac.postiz.DEFAULT_RHYTHM, connectedAt: 1000 }),
    );
    await mac.sync();
    expect(mac.state().state).toBe('synced');
    expect(puts.join()).not.toMatch(/secret/);

    const phone = await device();
    await phone.sync();
    phone.at(() => {
      expect(phone.winnow.listWinnowConnections()).toMatchObject([{ id: 'winnow.example.org', auth: { mode: 'cookie' } }]);
      expect(phone.postiz.getPostiz()).toBeNull();
    });
    expect(phone.state().offerPostiz).toMatchObject({ collaborator: 'someone' });
    // Nothing new to say: the phone wrote nothing.
    expect(puts).toHaveLength(1);
  });

  it('a forget made while the storage was out of reach is kept, and disconnects nobody else', async () => {
    const mac = await device();
    connect(mac, 'winnow.example.org');
    await mac.sync();
    const phone = await device();
    await phone.sync();

    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
    phone.at(() => phone.winnow.removeWinnowConnection('winnow.example.org'));
    await phone.sync();
    expect(phone.state()).toMatchObject({ state: 'failed' });
    vi.stubGlobal('fetch', store);
    await phone.sync();
    phone.at(() => expect(phone.winnow.listWinnowConnections()).toEqual([]));

    await mac.sync();
    mac.at(() => expect(mac.winnow.listWinnowConnections()).toHaveLength(1));
    const third = await device();
    await third.sync();
    third.at(() => expect(third.winnow.listWinnowConnections()).toEqual([]));
  });

  it('merges again when another device wrote first', async () => {
    const mac = await device();
    connect(mac, 'one.example.org');
    beforePut = () => {
      row = { etag: 'theirs', version: 1, doc: { winnows: { 'two.example.org': { baseUrl: 'https://two.example.org', at: 5 } }, postiz: null } };
    };
    await mac.sync();
    expect(mac.state().state).toBe('synced');
    expect(Object.keys((row!.doc as { winnows: object }).winnows)).toEqual(['one.example.org', 'two.example.org']);
    mac.at(() => expect(mac.winnow.listWinnowConnections().map((c) => c.id)).toEqual(['one.example.org', 'two.example.org']));
  });

  it('leaves a document written by a newer Atelier alone', async () => {
    row = { etag: 'new', version: 2, doc: {} };
    const mac = await device();
    connect(mac, 'one.example.org');
    await mac.sync();
    expect(mac.state()).toMatchObject({ state: 'failed', problem: expect.stringContaining('newer Atelier') });
    expect(puts).toEqual([]);
  });
});

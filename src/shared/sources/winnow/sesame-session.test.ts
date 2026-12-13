import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WINNOW_URL } from '../stockage/config';
import { WinnowClient } from './client';
import { forgetWinnowTrades, openWinnowSession } from './sesame-session';

const token = vi.hoisted(() => vi.fn<(api: string) => Promise<string | null>>());
vi.mock('../stockage/session', () => ({ sesameApiToken: token, sesameAccessToken: async () => null }));

const EXCHANGE = `${WINNOW_URL}/api/auth/sesame/exchange`;

/** A Winnow that is signed out until a trade it accepts. */
function winnow(accepts = true) {
  let open = false;
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl = async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url === EXCHANGE) {
      open = accepts;
      return new Response('{}', { status: accepts ? 200 : 403 });
    }
    return new Response('{"ok":true}', { status: open ? 200 : 401 });
  };
  return { calls, fetchImpl, trades: () => calls.filter((c) => c.url === EXCHANGE).length };
}

beforeEach(() => {
  forgetWinnowTrades();
  token.mockReset();
  token.mockResolvedValue('jwt');
});

describe('a Winnow opened by the Sésame sign-in', () => {
  it('trades the token for the cookie on a 401, then repeats the call', async () => {
    const there = winnow();
    const client = new WinnowClient({ baseUrl: WINNOW_URL, auth: { mode: 'cookie' } }, there.fetchImpl);
    await expect(client.capabilities()).resolves.toEqual({ ok: true });
    expect(token).toHaveBeenCalledWith(WINNOW_URL);
    const trade = there.calls.find((c) => c.url === EXCHANGE);
    expect(trade?.init).toMatchObject({ method: 'POST', credentials: 'include', headers: { Authorization: 'Bearer jwt' } });
    expect(there.calls).toHaveLength(3);
  });

  it('shares one trade between the calls refused together', async () => {
    const there = winnow();
    const client = new WinnowClient({ baseUrl: WINNOW_URL, auth: { mode: 'cookie' } }, there.fetchImpl);
    await Promise.all([client.capabilities(), client.me(), client.capabilities()]);
    expect(there.trades()).toBe(1);
  });

  it('leaves the 401 standing when Winnow refuses, and does not ask again at once', async () => {
    const there = winnow(false);
    const client = new WinnowClient({ baseUrl: WINNOW_URL, auth: { mode: 'cookie' } }, there.fetchImpl);
    await expect(client.capabilities()).rejects.toMatchObject({ kind: 'unauthenticated' });
    await expect(client.capabilities()).rejects.toMatchObject({ kind: 'unauthenticated' });
    expect(there.trades()).toBe(1);
    await openWinnowSession(WINNOW_URL, there.fetchImpl, Date.now() + 61_000);
    expect(there.trades()).toBe(2);
  });

  it('asks nothing when signed out, of another Winnow, or with an app token', async () => {
    token.mockResolvedValue(null);
    const there = winnow();
    await expect(openWinnowSession(WINNOW_URL, there.fetchImpl)).resolves.toBe(false);
    token.mockResolvedValue('jwt');
    // Signing in right after is not held back by the refusal above.
    await expect(openWinnowSession(WINNOW_URL, there.fetchImpl)).resolves.toBe(true);

    const other = winnow();
    const elsewhere = new WinnowClient({ baseUrl: 'https://winnow.example', auth: { mode: 'cookie' } }, other.fetchImpl);
    await expect(elsewhere.capabilities()).rejects.toMatchObject({ kind: 'unauthenticated' });
    const withToken = new WinnowClient({ baseUrl: WINNOW_URL, auth: { mode: 'token', token: 'wnw_x' } }, other.fetchImpl);
    await expect(withToken.capabilities()).rejects.toMatchObject({ kind: 'unauthenticated' });
    expect(other.trades()).toBe(0);
  });

  it('a Sésame that cannot be reached leaves the 401 standing', async () => {
    token.mockRejectedValue(new TypeError('Failed to fetch'));
    const there = winnow();
    const client = new WinnowClient({ baseUrl: WINNOW_URL, auth: { mode: 'cookie' } }, there.fetchImpl);
    await expect(client.capabilities()).rejects.toMatchObject({ kind: 'unauthenticated' });
  });
});

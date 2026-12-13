import { WINNOW_URL } from '../stockage/config';
import { sesameApiToken } from '../stockage/session';
import { sameSite, sourceIdFor } from './client';
import { getWinnowConnection, putWinnowConnection } from './store';

/**
 * Opening a Winnow's session with the Sésame sign-in made in Atelier, so one
 * sign-in brings both: Sésame hands a token made for that Winnow, and Winnow
 * trades it for its ordinary cookie (`POST /api/auth/sesame/exchange`,
 * CostardRouge/winnow `docs/memory/auth.md`). Asked by `WinnowClient` on a 401
 * and nowhere else — never at boot, never while the cookie still answers.
 *
 * A trade that failed (an account not linked there, a Winnow that does not
 * take it yet) is not asked again for a minute: every call of a page would
 * otherwise cost a round trip to Sésame. The 401 then stands, and Sources
 * offers Winnow's own sign-in as before.
 */

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const AGAIN_MS = 60_000;

const asked = new Map<string, { at: number; opened: Promise<boolean> }>();

/** Only the Winnow Sésame knows as an API. (pure) */
export function opensWithSesame(baseUrl: string): boolean {
  return baseUrl === WINNOW_URL;
}

/**
 * Whether a sign-in granted these APIs brings the Winnow Sésame knows to a
 * page on `pageHost`: it was granted, and its cookie can reach that page — a
 * page on another site (localhost) keeps an app token. (pure)
 */
export function bringsWinnow(apis: readonly string[] | null | undefined, pageHost: string): boolean {
  return Boolean(apis?.includes(WINNOW_URL)) && sameSite(pageHost, new URL(WINNOW_URL).hostname);
}

/**
 * Whether a sign-in made here leaves out the Winnow it could bring: one made
 * while Sésame did not offer it yet, or before Atelier asked for it. Signing
 * in again is the way over to one sign-in for both. (pure)
 */
export function missesWinnow(apis: readonly string[] | null | undefined, pageHost: string): boolean {
  return !bringsWinnow(apis, pageHost) && sameSite(pageHost, new URL(WINNOW_URL).hostname);
}

/**
 * Right after a Sésame sign-in (`main.tsx`): the Winnow it opens is connected
 * here, as if added on Sources — one sign-in brings the storage and Winnow
 * alike, and the sync then carries it to the other devices, over a Forget
 * made BEFORE this sign-in (the later decision wins). A Forget made after
 * stands until the next sign-in. A connection already here, by hand or by
 * token, is left as it is. Answers whether one was added.
 */
export function connectSignedInWinnow(apis: readonly string[] | null, pageHost = location.hostname, now = Date.now()): boolean {
  if (!bringsWinnow(apis, pageHost)) return false;
  const id = sourceIdFor(WINNOW_URL);
  if (getWinnowConnection(id)) return false;
  putWinnowConnection({ id, baseUrl: WINNOW_URL, auth: { mode: 'cookie' }, capabilities: null, connectedAt: now });
  return true;
}

/**
 * True when the session is open and the refused call is worth repeating. The
 * calls refused together share one trade, and those refused just after it
 * share its answer.
 */
export function openWinnowSession(baseUrl: string, fetchImpl: FetchLike, now = Date.now()): Promise<boolean> {
  if (!opensWithSesame(baseUrl)) return Promise.resolve(false);
  const held = asked.get(baseUrl);
  if (held && now - held.at < AGAIN_MS) return held.opened;
  const opened = trade(baseUrl, fetchImpl).catch(() => false);
  asked.set(baseUrl, { at: now, opened });
  return opened;
}

async function trade(baseUrl: string, fetchImpl: FetchLike): Promise<boolean> {
  const token = await sesameApiToken(baseUrl);
  if (!token) {
    // Signed out: nothing was asked of anyone, so nothing to wait for.
    asked.delete(baseUrl);
    return false;
  }
  const res = await fetchImpl(`${baseUrl}/api/auth/sesame/exchange`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    // The cookie it answers with is kept only when credentials are asked for.
    credentials: 'include',
  });
  return res.ok;
}

/** For the specs. */
export function forgetWinnowTrades(): void {
  asked.clear();
}

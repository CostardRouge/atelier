import { WINNOW_URL } from '../stockage/config';
import { sesameApiToken } from '../stockage/session';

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

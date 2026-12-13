import type * as OAuth from 'oauth4webapi';
import { APIS, SESAME_CLIENT_ID, SESAME_ISSUER, STOCKAGE_URL, scopeFor } from './config';

/**
 * Signing in to Sésame from the page. Atelier has no server (GitHub Pages),
 * so it is a PUBLIC client: authorization code + PKCE, the code exchanged by
 * the page itself — Sésame allows its token endpoint from the origin of a
 * public app's redirect address. The protocol is `oauth4webapi`'s (panva,
 * OpenID-certified), never written here. Sketchbook does the same
 * (CostardRouge/p5-templates, `src/lib/stockage/session.ts`); a fix to one
 * belongs in the other.
 *
 * Three things the flow needs, or Sésame silently answers with its opaque
 * `/me` token instead of one the store reads: `resource` on the authorization
 * request AND on every token request (the code and each refresh), the scope
 * `stockage`, and `offline_access` with `prompt=consent` for a refresh token.
 *
 * One sign-in asks for SEVERAL APIs (`APIS`: the store, and Winnow): one
 * `resource` each on the authorization request, then one token request per
 * API — the store's with the code, another's with the refresh token when it
 * is needed (`sesameApiToken`). A Sésame that does not know one of them
 * refuses the whole request (`invalid_target`), so a refused sign-in starts
 * again for the store alone.
 *
 * The redirect address is the site's ROOT (the base path), with the code in
 * the query: a hash route cannot be a redirect address (an OAuth redirect
 * carries no fragment). `main.tsx` finishes the sign-in before the app draws,
 * then puts the hash route back.
 *
 * Kept in `localStorage` (`atelier.sesame.v1`). The refresh token ROTATES and
 * a reused one makes Sésame revoke the grant, so a refresh runs under a Web
 * Lock and re-reads storage inside it — two tabs never refresh at once.
 */

const KEY = 'atelier.sesame.v1';
const PENDING_KEY = 'atelier.sesame.pending';
const LEAVING_KEY = 'atelier.sesame.leaving';
const LOCK = 'atelier-sesame-refresh';
const MARGIN_MS = 60_000;

export interface SesameSession {
  sub: string;
  name: string | null;
  accessToken: string;
  /** Epoch ms. */
  expiresAt: number;
  refreshToken: string | null;
  signedInAt: number;
  /** The APIs this sign-in was granted, by origin; null for one made before they were kept. */
  apis: string[] | null;
}

interface Pending {
  verifier: string;
  state: string;
  /** The hash route to land on afterwards. */
  returnTo: string;
  /** The APIs asked for. */
  apis: string[];
}

const client: OAuth.Client = { client_id: SESAME_CLIENT_ID };

/**
 * The protocol's library, fetched on the first sign-in, refresh or sign-out:
 * this module is read at boot (`main.tsx`) and by the shell, and imported
 * statically it put ~20 kB on the entry chunk for a page load that, nine
 * times in ten, never speaks to Sésame (pass D).
 */
let library: Promise<typeof OAuth> | null = null;
const oauthLibrary = (): Promise<typeof OAuth> =>
  (library ??= import('oauth4webapi').catch((err: unknown) => {
    // A chunk that did not come (offline, a deploy) is asked again next time.
    library = null;
    throw err;
  }));
const listeners = new Set<() => void>();
let server: Promise<OAuth.AuthorizationServer> | null = null;
let cache: SesameSession | null | undefined;
let lastProblem: string | null = null;

function storage(kind: 'local' | 'session'): Storage | null {
  try {
    return kind === 'local' ? localStorage : sessionStorage;
  } catch {
    return null;
  }
}

/** A stored session read back, or null when it is not one. (pure) */
export function readSession(raw: unknown): SesameSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.sub !== 'string' || !r.sub || typeof r.accessToken !== 'string' || typeof r.expiresAt !== 'number') {
    return null;
  }
  return {
    sub: r.sub,
    name: typeof r.name === 'string' ? r.name : null,
    accessToken: r.accessToken,
    expiresAt: r.expiresAt,
    refreshToken: typeof r.refreshToken === 'string' ? r.refreshToken : null,
    signedInAt: typeof r.signedInAt === 'number' ? r.signedInAt : 0,
    apis: Array.isArray(r.apis) ? r.apis.filter((api): api is string => typeof api === 'string') : null,
  };
}

/** Where to land after a sign-in: a hash route of ours, never another origin. (pure) */
export function safeReturn(raw: string | null | undefined): string {
  return typeof raw === 'string' && /^#\/[^/]/.test(raw) ? raw : '#/sources';
}

function load(): SesameSession | null {
  try {
    return readSession(JSON.parse(storage('local')?.getItem(KEY) ?? 'null'));
  } catch {
    return null;
  }
}

function save(next: SesameSession | null): void {
  cache = next;
  try {
    if (next) storage('local')?.setItem(KEY, JSON.stringify(next));
    else storage('local')?.removeItem(KEY);
  } catch {
    // A private window keeps the session for this visit only.
  }
  for (const listener of listeners) listener();
}

export function getSesameSession(): SesameSession | null {
  if (cache === undefined) cache = load();
  return cache;
}

export function subscribeSesameSession(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) {
      cache = load();
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function authorizationServer(): Promise<OAuth.AuthorizationServer> {
  if (!server) {
    const issuer = new URL(SESAME_ISSUER);
    server = oauthLibrary().then((oauth) =>
      oauth.discoveryRequest(issuer, { algorithm: 'oidc' }).then((response) => oauth.processDiscoveryResponse(issuer, response)),
    );
    // A failed discovery (Sésame down) must not stick for the page's life.
    server.catch(() => {
      server = null;
    });
  }
  return server;
}

/** The site's root, where Sésame sends the person back: registered in Sésame as is. */
export function redirectUri(): string {
  return new URL(import.meta.env.BASE_URL, location.origin).toString();
}

const resource = (api: string): Record<string, string> => ({ resource: api });

function sessionFrom(
  oauth: typeof OAuth,
  tokens: OAuth.TokenEndpointResponse,
  previous: SesameSession | null,
  apis: string[] | null,
): SesameSession {
  const claims = oauth.getValidatedIdTokenClaims(tokens);
  const sub = claims?.sub ?? previous?.sub;
  if (!sub) throw new Error('Sésame answered without saying who signed in');
  return {
    sub,
    name: typeof claims?.name === 'string' ? claims.name : (previous?.name ?? null),
    accessToken: tokens.access_token,
    expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000,
    refreshToken: tokens.refresh_token ?? previous?.refreshToken ?? null,
    signedInAt: previous?.signedInAt ?? Date.now(),
    apis,
  };
}

/** Leave for Sésame; it sends the person back to the site's root, then `returnTo`. */
export async function signInWithSesame(
  returnTo: string = location.hash,
  apis: string[] = Object.keys(APIS),
): Promise<void> {
  const as = await authorizationServer();
  if (!as.authorization_endpoint) throw new Error('Sésame does not say where to sign in');
  const oauth = await oauthLibrary();
  const verifier = oauth.generateRandomCodeVerifier();
  const state = oauth.generateRandomState();
  const pending: Pending = { verifier, state, returnTo: safeReturn(returnTo), apis };
  storage('session')?.setItem(PENDING_KEY, JSON.stringify(pending));
  const url = new URL(as.authorization_endpoint);
  const query = new URLSearchParams({
    client_id: SESAME_CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: scopeFor(apis),
    code_challenge: await oauth.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
    state,
    prompt: 'consent',
  });
  for (const api of apis) query.append('resource', api);
  url.search = query.toString();
  location.assign(url.toString());
}

/**
 * Whether this page load is Sésame sending the person back: a `code` and a
 * `state` in the query, and a sign-in this tab started. (pure on its input)
 */
export function isSesameReturn(search: string, pending: string | null): boolean {
  const params = new URLSearchParams(search);
  return pending !== null && params.has('state') && (params.has('code') || params.has('error'));
}

/**
 * Whether Sésame refused the sign-in because of an API it does not know or
 * does not grant this app, and one asking for the store alone may pass. (pure)
 */
export function refusedForAnApi(search: string, asked: readonly string[] | undefined): boolean {
  return new URLSearchParams(search).get('error') === 'invalid_target' && (asked?.length ?? 0) > 1;
}

/**
 * At boot (`main.tsx`): finish a sign-in this tab started, then drop the
 * query and land on the hash route it started from. Does nothing on an
 * ordinary load; never throws — a failure lands on `#/sources` with the
 * reason kept for the row to show. Answers the session a sign-in just made,
 * null otherwise.
 */
export async function completeSesameReturn(): Promise<SesameSession | null> {
  const pendingRaw = storage('session')?.getItem(PENDING_KEY) ?? null;
  if (!isSesameReturn(location.search, pendingRaw)) return null;
  storage('session')?.removeItem(PENDING_KEY);
  let landing = '#/sources';
  let made: SesameSession | null = null;
  try {
    const pending = JSON.parse(pendingRaw ?? 'null') as Pending | null;
    if (!pending?.verifier) throw new Error('This sign-in was not started from this tab');
    landing = safeReturn(pending.returnTo);
    if (refusedForAnApi(location.search, pending.apis)) {
      await signInWithSesame(landing, [STOCKAGE_URL]);
      return null;
    }
    const as = await authorizationServer();
    const oauth = await oauthLibrary();
    const params = oauth.validateAuthResponse(as, client, new URL(location.href), pending.state);
    const response = await oauth.authorizationCodeGrantRequest(as, client, oauth.None(), params, redirectUri(), pending.verifier, {
      additionalParameters: resource(STOCKAGE_URL),
    });
    const tokens = await oauth.processAuthorizationCodeResponse(as, client, response);
    made = sessionFrom(oauth, tokens, null, pending.apis ?? [STOCKAGE_URL]);
    save(made);
    lastProblem = null;
  } catch (err) {
    lastProblem = err instanceof Error ? err.message : String(err);
    landing = '#/sources';
  }
  history.replaceState(null, '', `${location.pathname}${landing}`);
  return made;
}

/** Why the last sign-in did not finish, for the sources row; null when it did. */
export function sesameProblem(): string | null {
  return lastProblem;
}

async function refresh(): Promise<SesameSession | null> {
  const stored = load();
  if (!stored) {
    save(null);
    return null;
  }
  if (stored.expiresAt - MARGIN_MS > Date.now()) {
    cache = stored;
    return stored;
  }
  if (!stored.refreshToken) {
    save(null);
    return null;
  }
  const as = await authorizationServer();
  const oauth = await oauthLibrary();
  const response = await oauth.refreshTokenGrantRequest(as, client, oauth.None(), stored.refreshToken, {
    additionalParameters: resource(STOCKAGE_URL),
  });
  try {
    const next = sessionFrom(oauth, await oauth.processRefreshTokenResponse(as, client, response), stored, stored.apis);
    save(next);
    return next;
  } catch (err) {
    // Sésame refused (signed out there, membership removed, grant revoked): signed out here too.
    if (err instanceof oauth.ResponseBodyError) {
      save(null);
      return null;
    }
    throw err;
  }
}

/** One refresh at a time, across the tabs of this browser. */
function locked<T>(run: () => Promise<T>): Promise<T> {
  return typeof navigator !== 'undefined' && navigator.locks ? navigator.locks.request(LOCK, run) : run();
}

let refreshing: Promise<SesameSession | null> | null = null;

/** A valid access token for the store, refreshed when needed; null when signed out. */
export async function sesameAccessToken(): Promise<string | null> {
  const current = getSesameSession();
  if (!current) return null;
  if (current.expiresAt - MARGIN_MS > Date.now()) return current.accessToken;
  if (!refreshing) {
    refreshing = locked(refresh).finally(() => {
      refreshing = null;
    });
  }
  return (await refreshing)?.accessToken ?? null;
}

/**
 * An access token for ANOTHER of the APIs this sign-in was granted, asked of
 * Sésame each time (nothing of it is kept): the caller trades it for that
 * API's own session. Null when signed out, or when the sign-in was not granted
 * that API. The refresh token rotates here as in `refresh`, so it runs under
 * the same lock and the new one is saved before anything else.
 */
export function sesameApiToken(api: string): Promise<string | null> {
  if (!getSesameSession()?.apis?.includes(api)) return Promise.resolve(null);
  return locked(async () => {
    const stored = load();
    if (!stored?.refreshToken || !stored.apis?.includes(api)) return null;
    const as = await authorizationServer();
    const oauth = await oauthLibrary();
    const response = await oauth.refreshTokenGrantRequest(as, client, oauth.None(), stored.refreshToken, {
      additionalParameters: resource(api),
    });
    try {
      const tokens = await oauth.processRefreshTokenResponse(as, client, response);
      save({ ...stored, refreshToken: tokens.refresh_token ?? stored.refreshToken });
      return tokens.access_token;
    } catch (err) {
      if (!(err instanceof oauth.ResponseBodyError)) throw err;
      // No longer granted that API: the store's session is untouched. Any other
      // refusal is the sign-in itself, over there: signed out here too.
      save(err.error === 'invalid_target' ? { ...stored, apis: stored.apis.filter((a) => a !== api) } : null);
      return null;
    }
  });
}

interface Leaving {
  state: string;
  /** The hash route to land on when Sésame sends the person back. */
  returnTo: string;
}

/**
 * Sésame's page that closes its own sign-in, then sends the person back to
 * `postLogout` (registered in Sésame, as the redirect address is) with
 * `state`. No `id_token_hint`: Sésame takes the app's `client_id` instead, and
 * asks the person to confirm. (pure)
 */
export function endSessionUrl(endpoint: string, postLogout: string, state: string): string {
  const url = new URL(endpoint);
  url.searchParams.set('client_id', SESAME_CLIENT_ID);
  url.searchParams.set('post_logout_redirect_uri', postLogout);
  url.searchParams.set('state', state);
  return url.toString();
}

/**
 * Where to land on the load that follows a sign-out sent through Sésame: the
 * hash route it started from, when the query carries no code and either no
 * state or this one; null otherwise (a sign-in's return, another flow). (pure
 * on its input)
 */
export function signOutLanding(search: string, leavingRaw: string | null): string | null {
  if (!leavingRaw) return null;
  let leaving: Partial<Leaving> | null;
  try {
    leaving = JSON.parse(leavingRaw) as Partial<Leaving> | null;
  } catch {
    return null;
  }
  const params = new URLSearchParams(search);
  if (params.has('code') || params.has('error')) return null;
  const state = params.get('state');
  if (state !== null && state !== leaving?.state) return null;
  return safeReturn(leaving?.returnTo);
}

/**
 * Sign out: forget the session here, revoke its refresh token, then leave for
 * Sésame so its own sign-in closes too — the next Sign in with Sésame asks for
 * the passkey again. A Sésame that cannot be reached, or names no such page,
 * leaves the person signed out here only. Winnow's own session, opened by an
 * earlier exchange, is Winnow's and stays.
 */
export async function signOutOfSesame(returnTo: string = location.hash): Promise<void> {
  const current = getSesameSession();
  save(null);
  let as: OAuth.AuthorizationServer;
  try {
    as = await authorizationServer();
  } catch {
    return; // Signed out here all the same.
  }
  if (current?.refreshToken) {
    try {
      const oauth = await oauthLibrary();
      await oauth.processRevocationResponse(await oauth.revocationRequest(as, client, oauth.None(), current.refreshToken));
    } catch {
      // Signed out here all the same.
    }
  }
  if (!as.end_session_endpoint) return;
  const state = `signout.${crypto.randomUUID()}`;
  const leaving: Leaving = { state, returnTo: safeReturn(returnTo) };
  storage('session')?.setItem(LEAVING_KEY, JSON.stringify(leaving));
  location.assign(endSessionUrl(as.end_session_endpoint, redirectUri(), state));
}

/**
 * At boot (`main.tsx`), after `completeSesameReturn`: back from Sésame's
 * sign-out page, drop its query and land on the hash route the sign-out
 * started from. Does nothing on an ordinary load.
 */
export function completeSesameSignOut(): void {
  const leavingRaw = storage('session')?.getItem(LEAVING_KEY) ?? null;
  if (!leavingRaw) return;
  storage('session')?.removeItem(LEAVING_KEY);
  const landing = signOutLanding(location.search, leavingRaw);
  if (landing) history.replaceState(null, '', `${location.pathname}${landing}`);
}

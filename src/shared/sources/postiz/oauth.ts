import type * as OAuth from 'oauth4webapi';
import { redirectUri, safeReturn } from '../stockage/session';
import { PostizClient, PostizError, postizHome } from './client';
import { DEFAULT_RHYTHM, type Rhythm } from './rhythm';
import { getPostiz, putPostiz } from './store';

/**
 * Connecting a Postiz by signing in to it, instead of pasting an API key
 * (2026-12-13). Postiz is an OAuth server of its own (read in its 2.25.3):
 *
 * - `POST <home>/api/oauth/register` — any site registers itself as a public
 *   client (RFC 7591), by its redirect address;
 * - `<home>/oauth/authorize` — Postiz's own page: the person signs in there
 *   (with Sésame on his), reads what is asked and says Authorize;
 * - `POST <home>/api/oauth/token` — the code against a token (PKCE S256). The
 *   token opens the same public API as a key, in the same header, and never
 *   expires: it is kept where the key is and dies when the person revokes it
 *   in Postiz's Settings.
 *
 * The site registers on EVERY sign-in and keeps no client id: Postiz deletes,
 * after thirty days, a client nobody authorized, and a kept id would then
 * open an error page with no way out.
 *
 * Postiz allows other sites' pages on none of these itself, so a Postiz whose
 * proxy does not add them (CORS on `/api/oauth/`) refuses the first request:
 * `startPostizSignIn` says so and the row offers the key.
 *
 * The return comes back to the site's root like Sésame's, told apart by its
 * state (`postiz.…`): `main.tsx` asks this one first.
 */

const PENDING_KEY = 'atelier.postiz.pending';
const STATE_PREFIX = 'postiz.';

/** What the person had chosen for this Postiz, here or on another device. */
export interface PostizChoices {
  channelId: string | null;
  collaborator: string;
  rhythm: Rhythm;
}

interface Pending {
  home: string;
  clientId: string;
  verifier: string;
  state: string;
  returnTo: string;
  choices: PostizChoices | null;
}

let lastProblem: string | null = null;

function session(): Storage | null {
  try {
    return sessionStorage;
  } catch {
    return null;
  }
}

/** The Postiz itself from what the person typed: its page, or its API's address. (pure) */
export function postizHomeOf(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new PostizError('Type the address of your Postiz, with https://.');
  }
  if (url.protocol !== 'https:' && !isLoopback(url)) throw new PostizError('A Postiz must be reached over https.');
  return postizHome(`${url.origin}${url.pathname}`.replace(/\/+$/, ''));
}

const isLoopback = (url: URL) => url.hostname === 'localhost' || url.hostname === '127.0.0.1';

/** The OAuth server a Postiz is, from where its page is: it publishes no discovery document there. (pure) */
export function postizServer(home: string): OAuth.AuthorizationServer {
  return {
    issuer: home,
    registration_endpoint: `${home}/api/oauth/register`,
    authorization_endpoint: `${home}/oauth/authorize`,
    token_endpoint: `${home}/api/oauth/token`,
  };
}

/** Whether this page load is a Postiz sending the person back. (pure) */
export function isPostizReturn(search: string): boolean {
  const params = new URLSearchParams(search);
  return Boolean(params.get('state')?.startsWith(STATE_PREFIX)) && (params.has('code') || params.has('error'));
}

/** Leave for the person's Postiz; it sends them back to the site's root, then to `returnTo`. */
export async function startPostizSignIn(address: string, choices: PostizChoices | null, returnTo: string = location.hash): Promise<void> {
  const home = postizHomeOf(address);
  const oauth = await import('oauth4webapi');
  const as = postizServer(home);
  let registered: Response;
  try {
    registered = await oauth.dynamicClientRegistrationRequest(
      as,
      {
        client_name: 'Atelier',
        redirect_uris: [redirectUri()],
        token_endpoint_auth_method: 'none',
        grant_types: ['authorization_code'],
        response_types: ['code'],
      },
      insecure(oauth, home),
    );
  } catch {
    throw new PostizError('This Postiz did not answer a sign-in from here: it is down, or it does not allow this site (CORS on /api/oauth/). An API key works meanwhile.');
  }
  let clientId: string;
  try {
    clientId = (await oauth.processDynamicClientRegistrationResponse(registered)).client_id;
  } catch {
    throw new PostizError(
      registered.status === 404 ? 'No sign-in at that address: this Postiz is too old for it, or it is not one. An API key may still work.' : `This Postiz refused to let Atelier sign in (${registered.status}). An API key works meanwhile.`,
    );
  }
  const verifier = oauth.generateRandomCodeVerifier();
  const state = `${STATE_PREFIX}${oauth.generateRandomState()}`;
  // Only what was chosen travels: a connection handed in also holds its old key.
  const kept = choices && { channelId: choices.channelId, collaborator: choices.collaborator, rhythm: choices.rhythm };
  const pending: Pending = { home, clientId, verifier, state, returnTo: safeReturn(returnTo), choices: kept };
  session()?.setItem(PENDING_KEY, JSON.stringify(pending));
  const url = new URL(as.authorization_endpoint!);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: 'code',
    code_challenge: await oauth.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
    state,
  }).toString();
  location.assign(url.toString());
}

/** A Postiz on this machine answers over http, which the library refuses unless told. */
const insecure = (oauth: typeof OAuth, home: string) => (isLoopback(new URL(home)) ? { [oauth.allowInsecureRequests]: true } : {});

/**
 * At boot (`main.tsx`, before Sésame's own return): finish a sign-in to a
 * Postiz, then drop the query and land on the hash route it started from. Does
 * nothing on an ordinary load; never throws — a failure lands on `#/sources`
 * with the reason kept for the row.
 */
export async function completePostizReturn(): Promise<void> {
  if (!isPostizReturn(location.search)) return;
  let landing = '#/sources';
  try {
    const pending = JSON.parse(session()?.getItem(PENDING_KEY) ?? 'null') as Pending | null;
    session()?.removeItem(PENDING_KEY);
    if (!pending?.verifier) throw new PostizError('This sign-in was not started from this tab');
    const oauth = await import('oauth4webapi');
    const as = postizServer(pending.home);
    const client: OAuth.Client = { client_id: pending.clientId };
    if (new URLSearchParams(location.search).get('error') === 'access_denied') throw new PostizError('You said no in Postiz: nothing was connected.');
    const params = oauth.validateAuthResponse(as, client, new URL(location.href), pending.state);
    const response = await oauth.authorizationCodeGrantRequest(as, client, oauth.None(), params, redirectUri(), pending.verifier, insecure(oauth, pending.home));
    const { access_token: token } = await oauth.processAuthorizationCodeResponse(as, client, response);
    await keepPostiz(new PostizClient(`${pending.home}/api/public/v1`, token), token, pending.choices);
    lastProblem = null;
    landing = safeReturn(pending.returnTo);
  } catch (err) {
    lastProblem = err instanceof Error ? err.message : String(err);
  }
  history.replaceState(null, '', `${location.pathname}${landing}`);
}

/** Why the last sign-in to a Postiz did not finish, for its row; null when it did. */
export function postizProblem(): string | null {
  return lastProblem;
}

/** Ask a Postiz its accounts, then keep it with the key that opened it and what the person had chosen. */
export async function keepPostiz(client: PostizClient, key: string, choices: PostizChoices | null): Promise<void> {
  const channels = await client.channels();
  const here = getPostiz();
  const known = choices ?? (here?.apiBase === client.apiBase ? here : null);
  putPostiz({
    apiBase: client.apiBase,
    apiKey: key,
    channels,
    channelId: known?.channelId ?? (channels.length === 1 ? channels[0].id : null),
    collaborator: known?.collaborator ?? '',
    rhythm: known?.rhythm ?? DEFAULT_RHYTHM,
    connectedAt: Date.now(),
  });
}

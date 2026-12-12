/**
 * Keeping the connections book (`connections.ts`) in step with the person's
 * storage: read theirs, merge, connect here what is missing, write back what
 * changed. Run by the Sources page alone — on opening it, on signing in, and
 * after a change made there — because a request at boot is something Atelier
 * never makes.
 *
 * What this device last had, and its copy of the book, stay in `localStorage`
 * (`atelier.connections.v1`): a connection forgotten while the storage was
 * out of reach is still forgotten at the next sync. Kept per Sésame account,
 * so another person signing in here starts from their own.
 */

import { failureOf, remoteFor } from '../doc-remote';
import { getPostiz, updatePostiz } from '../postiz/store';
import { DOCS_APP, sourceIdFor, type WinnowClient } from '../winnow/client';
import { listWinnowConnections, putWinnowConnection } from '../winnow/store';
import { STOCKAGE_SOURCE_ID } from './config';
import {
  CONNECTIONS_ID,
  CONNECTIONS_KIND,
  CONNECTIONS_VERSION,
  EMPTY_BOOK,
  NOTHING_HERE,
  mergeBooks,
  planFor,
  readBook,
  sameBook,
  stampDevice,
  type ConnectionBook,
  type ConnectionPlan,
  type DeviceConnections,
} from './connections';
import { getSesameSession } from './session';

const KEY = 'atelier.connections.v1';
/** A write refused because another device wrote first is merged and sent again, this many times. */
const ATTEMPTS = 3;

interface Kept {
  sub: string;
  book: ConnectionBook;
  seen: DeviceConnections;
}

export interface ConnectionsState {
  state: 'off' | 'syncing' | 'synced' | 'failed';
  /** Why the last sync did not finish. */
  problem: string | null;
  needToken: ConnectionPlan['needToken'];
  offerPostiz: ConnectionPlan['offerPostiz'];
}

const OFF: ConnectionsState = { state: 'off', problem: null, needToken: [], offerPostiz: null };
let status: ConnectionsState = OFF;
const listeners = new Set<() => void>();

function publish(next: ConnectionsState): void {
  status = next;
  for (const listener of listeners) listener();
}

export const connectionsState = (): ConnectionsState => status;

export function subscribeConnections(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readKept(sub: string): Kept {
  const fresh: Kept = { sub, book: EMPTY_BOOK, seen: NOTHING_HERE };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Kept> | null;
    if (!raw || raw.sub !== sub || !raw.seen || typeof raw.seen.winnows !== 'object') return fresh;
    return { sub, book: readBook(raw.book), seen: { winnows: raw.seen.winnows ?? {}, postiz: raw.seen.postiz ?? null } };
  } catch {
    return fresh;
  }
}

function keep(next: Kept): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // A private window: merged again from the storage's copy next time.
  }
}

/** What this device has connected now. */
export function deviceConnections(): DeviceConnections {
  const postiz = getPostiz();
  return {
    winnows: Object.fromEntries(listWinnowConnections().map((c) => [c.id, { baseUrl: c.baseUrl, since: c.connectedAt }])),
    postiz: postiz && {
      apiBase: postiz.apiBase,
      channelId: postiz.channelId,
      collaborator: postiz.collaborator,
      rhythm: postiz.rhythm,
      since: postiz.connectedAt,
    },
  };
}

/** This device's doings since the last look, in its kept book. */
function takeStock(sub: string): Kept {
  const kept = readKept(sub);
  const here = deviceConnections();
  const next: Kept = { sub, book: stampDevice(kept.book, kept.seen, here, Date.now()), seen: here };
  keep(next);
  return next;
}

async function fetchBook(client: WinnowClient): Promise<{ book: ConnectionBook; etag: string | null }> {
  try {
    const got = await client.getDoc(DOCS_APP, CONNECTIONS_ID);
    if (got === 'not-modified') throw new Error('The storage sent no document.');
    if (got.row.version > CONNECTIONS_VERSION) {
      throw new Error('Your connections were saved by a newer Atelier — reload this page to read them.');
    }
    return { book: readBook(got.row.doc), etag: got.row.etag };
  } catch (err) {
    if (failureOf(err).kind === 'notfound') return { book: EMPTY_BOOK, etag: null };
    throw err;
  }
}

/** Bring the merged book to this device: the missing Winnows, the Postiz settings. */
function applyHere(sub: string, book: ConnectionBook): ConnectionPlan {
  const plan = planFor(book, deviceConnections(), location.hostname);
  for (const entry of plan.connect) {
    // No capabilities yet: the Sources page asks every connection it lists.
    putWinnowConnection({ id: sourceIdFor(entry.baseUrl), baseUrl: entry.baseUrl, auth: { mode: 'cookie' }, capabilities: null, connectedAt: entry.at });
  }
  if (plan.postiz) {
    const { channelId, collaborator, rhythm } = plan.postiz;
    updatePostiz({ channelId, collaborator, rhythm });
  }
  // What was just brought here is not something the person did here.
  keep({ sub, book, seen: deviceConnections() });
  return plan;
}

async function run(sub: string): Promise<void> {
  takeStock(sub);
  const remote = remoteFor(STOCKAGE_SOURCE_ID, CONNECTIONS_KIND);
  if (!remote) throw new Error('Your storage does not keep connections yet.');
  for (let attempt = 1; ; attempt++) {
    const theirs = await fetchBook(remote.client);
    // Signed out, or another account, while the request was out: nothing of it lands.
    if (getSesameSession()?.sub !== sub) return publish(OFF);
    const merged = mergeBooks(takeStock(sub).book, theirs.book);
    const plan = applyHere(sub, merged);
    try {
      if (!sameBook(merged, theirs.book)) {
        await remote.client.putDoc(DOCS_APP, CONNECTIONS_ID, { kind: CONNECTIONS_KIND, version: CONNECTIONS_VERSION, doc: merged }, theirs.etag, remote.maxBytes);
      }
      return publish({ state: 'synced', problem: null, needToken: plan.needToken, offerPostiz: plan.offerPostiz });
    } catch (err) {
      // Another device wrote in between (or deleted it): merging again loses nothing of either.
      const kind = failureOf(err).kind;
      if ((kind !== 'conflict' && kind !== 'notfound') || attempt >= ATTEMPTS) throw err;
    }
  }
}

let running: Promise<void> | null = null;
let again = false;

/** Sync now; a call made while one is out is answered by one more pass. Never throws. */
export function syncConnections(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  const sub = getSesameSession()?.sub;
  if (!sub) {
    publish(OFF);
    return Promise.resolve();
  }
  publish({ ...status, state: 'syncing', problem: null });
  running = run(sub)
    .catch((err: unknown) => publish({ ...status, state: 'failed', problem: failureOf(err).message }))
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        void syncConnections();
      }
    });
  return running;
}

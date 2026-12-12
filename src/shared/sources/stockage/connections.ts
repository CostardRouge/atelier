/**
 * The connections that follow the person from one device to the next: which
 * Winnows they connected and which Postiz publishes for them, with the
 * choices made about it — the ADDRESSES and the settings, never a token nor
 * an API key. Kept as one document in their storage (`connections-sync.ts`),
 * so a new phone signed in with Sésame lists them without typing a host.
 *
 * Every entry carries the moment it was last decided (`at`), and two copies
 * of the book merge entry by entry, the later decision winning — so the order
 * devices come online in never matters, and a refused write is simply merged
 * again. A forgotten connection stays as a TOMBSTONE: without it, the next
 * device to sync would bring it back.
 *
 * What a tombstone does NOT do is disconnect another device: forgetting a
 * Winnow on the phone must not cut the Mac off from documents that live on
 * it. It stops the address from being offered to a device that lacks it.
 *
 * Pure and DOM-free.
 */

import { readRhythm, DEFAULT_RHYTHM, type Rhythm } from '../postiz/rhythm';
import { normalizeBaseUrl, sameSite, sourceIdFor } from '../winnow/client';

export const CONNECTIONS_KIND = 'connections';
/** One per person and app: the id is fixed, not minted. */
export const CONNECTIONS_ID = 'connections';
export const CONNECTIONS_VERSION = 1;

export interface WinnowEntry {
  baseUrl: string;
  at: number;
  gone?: true;
}

export interface PostizSettings {
  /** The public API's base, as found on connect. */
  apiBase: string;
  channelId: string | null;
  collaborator: string;
  rhythm: Rhythm;
}

export interface PostizEntry extends PostizSettings {
  at: number;
  gone?: true;
}

export interface ConnectionBook {
  /** By host — the source id. */
  winnows: Record<string, WinnowEntry>;
  postiz: PostizEntry | null;
}

/** What this device has connected, as the book sees it. `since` = when it was connected. */
export interface DeviceConnections {
  winnows: Record<string, { baseUrl: string; since: number }>;
  postiz: (PostizSettings & { since: number }) | null;
}

export const EMPTY_BOOK: ConnectionBook = { winnows: {}, postiz: null };
export const NOTHING_HERE: DeviceConnections = { winnows: {}, postiz: null };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const moment = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

function readApiBase(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.hostname === 'localhost' || url.hostname === '127.0.0.1' ? raw : null;
  } catch {
    return null;
  }
}

function readPostiz(raw: unknown): PostizEntry | null {
  if (!isObject(raw)) return null;
  const apiBase = readApiBase(raw.apiBase);
  if (!apiBase) return null;
  return {
    apiBase,
    channelId: typeof raw.channelId === 'string' ? raw.channelId : null,
    collaborator: typeof raw.collaborator === 'string' ? raw.collaborator.slice(0, 60) : '',
    rhythm: readRhythm(raw.rhythm),
    at: moment(raw.at),
    ...(raw.gone === true ? { gone: true as const } : {}),
  };
}

/** A stored or fetched book read back; an entry that is not one is dropped, never repaired. */
export function readBook(raw: unknown): ConnectionBook {
  if (!isObject(raw)) return EMPTY_BOOK;
  const winnows: Record<string, WinnowEntry> = {};
  for (const entry of Object.values(isObject(raw.winnows) ? raw.winnows : {})) {
    if (!isObject(entry) || typeof entry.baseUrl !== 'string') continue;
    try {
      const baseUrl = normalizeBaseUrl(entry.baseUrl);
      // Keyed by the address itself, so a row can never name one host and reach another.
      winnows[sourceIdFor(baseUrl)] = { baseUrl, at: moment(entry.at), ...(entry.gone === true ? { gone: true as const } : {}) };
    } catch {
      // Not an address an instance can have.
    }
  }
  return { winnows, postiz: readPostiz(raw.postiz) };
}

function later<T extends { at: number; gone?: true }>(a: T | null | undefined, b: T | null | undefined): T | null {
  if (!a || !b) return a ?? b ?? null;
  if (a.at !== b.at) return a.at > b.at ? a : b;
  if (!!a.gone !== !!b.gone) return a.gone ? a : b;
  // Same instant, different words: any fixed order, so both devices settle on one.
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}

/** Two copies of the book as one. Commutative: which device merges does not matter. */
export function mergeBooks(a: ConnectionBook, b: ConnectionBook): ConnectionBook {
  const winnows: Record<string, WinnowEntry> = {};
  for (const id of [...new Set([...Object.keys(a.winnows), ...Object.keys(b.winnows)])].sort()) {
    winnows[id] = later(a.winnows[id], b.winnows[id])!;
  }
  return { winnows, postiz: later(a.postiz, b.postiz) };
}

const settingsOf = ({ apiBase, channelId, collaborator, rhythm }: PostizSettings): PostizSettings => ({
  apiBase,
  channelId,
  collaborator,
  rhythm: { timeZone: rhythm.timeZone, slots: rhythm.slots.map(({ day, time }) => ({ day, time })), perWeek: rhythm.perWeek },
});

export const samePostiz = (a: PostizSettings, b: PostizSettings): boolean => JSON.stringify(settingsOf(a)) === JSON.stringify(settingsOf(b));

export function sameBook(a: ConnectionBook, b: ConnectionBook): boolean {
  const flat = (book: ConnectionBook) =>
    JSON.stringify([
      Object.keys(book.winnows)
        .sort()
        .map((id) => [id, book.winnows[id].at, !!book.winnows[id].gone]),
      book.postiz && [settingsOf(book.postiz), book.postiz.at, !!book.postiz.gone],
    ]);
  return flat(a) === flat(b);
}

/** Whether the person chose anything about their Postiz, beyond connecting it. */
const chosen = (p: PostizSettings): boolean =>
  p.channelId !== null || p.collaborator !== '' || JSON.stringify(settingsOf(p).rhythm) !== JSON.stringify(DEFAULT_RHYTHM);

/**
 * What the person did on this device since `seen`, written into the book: a
 * connection made, one forgotten, a setting changed. Compared with what this
 * DEVICE last had and not with the book, which is what tells "forgotten here"
 * from "never connected here".
 *
 * A connection met for the first time keeps the date it was made — one from
 * last month must not undo a forget from yesterday. A Postiz met with nothing
 * chosen yet counts for nothing (0): connecting a second device must never
 * put the default rhythm over the one set on the first.
 */
export function stampDevice(book: ConnectionBook, seen: DeviceConnections, here: DeviceConnections, now: number): ConnectionBook {
  const mine: ConnectionBook = { winnows: {}, postiz: null };
  for (const [id, conn] of Object.entries(here.winnows)) {
    if (!seen.winnows[id]) mine.winnows[id] = { baseUrl: conn.baseUrl, at: conn.since };
  }
  for (const [id, conn] of Object.entries(seen.winnows)) {
    if (!here.winnows[id]) mine.winnows[id] = { baseUrl: conn.baseUrl, at: now, gone: true };
  }
  if (here.postiz && !seen.postiz) {
    mine.postiz = { ...settingsOf(here.postiz), at: chosen(here.postiz) ? here.postiz.since : 0 };
  } else if (here.postiz && seen.postiz && !samePostiz(here.postiz, seen.postiz)) {
    mine.postiz = { ...settingsOf(here.postiz), at: now };
  } else if (!here.postiz && seen.postiz) {
    mine.postiz = { ...settingsOf(seen.postiz), at: now, gone: true };
  }
  return mergeBooks(book, mine);
}

export interface ConnectionPlan {
  /** Winnows to connect here: on this page's own site, their sign-in is enough. */
  connect: WinnowEntry[];
  /** Winnows this page can only reach with an app token, which never travels: offered, not connected. */
  needToken: WinnowEntry[];
  /** Settings to bring to the Postiz already connected here. */
  postiz: PostizSettings | null;
  /** A Postiz connected elsewhere: only its key is missing here. */
  offerPostiz: PostizEntry | null;
}

/** What the book asks of this device. Never a disconnection. */
export function planFor(book: ConnectionBook, here: DeviceConnections, pageHost: string): ConnectionPlan {
  const missing = Object.entries(book.winnows)
    .filter(([id, entry]) => !entry.gone && !here.winnows[id])
    .map(([, entry]) => entry);
  const reachable = (entry: WinnowEntry) => sameSite(pageHost, new URL(entry.baseUrl).hostname);
  const postiz = book.postiz && !book.postiz.gone ? book.postiz : null;
  return {
    connect: missing.filter(reachable),
    needToken: missing.filter((entry) => !reachable(entry)),
    postiz: postiz && here.postiz && here.postiz.apiBase === postiz.apiBase && !samePostiz(postiz, here.postiz) ? settingsOf(postiz) : null,
    offerPostiz: here.postiz ? null : postiz,
  };
}

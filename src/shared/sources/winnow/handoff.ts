/**
 * "Open in Atelier" from a Winnow — the pure half (Winnow's
 * `docs/ATELIER-HANDOFF.md`; `docs/memory/architecture.md` here, « A hand-off
 * from a Winnow »).
 *
 * A Winnow writes a HAND-OFF row on the person's click and opens
 * `#/handoff?source=<host>&id=<uuid>`. The URL proposes, it never fetches:
 * `source` is resolved against the connections this browser already holds
 * (`sourceIdFor()`'s host), and an unknown one goes through `#/sources`'
 * Allow first. Atelier reads the row, the person confirms, a document is made
 * or added to, and Atelier CLAIMS the row with an opaque pointer — `{ kind,
 * id, title, route }` — so Winnow's "In Atelier" band can link back.
 *
 * The other direction is REGISTER: a roll that holds a Winnow's media it was
 * never handed (picked from Atelier's own picker) tells that Winnow so, keyed
 * by the document — one row there per document, the media joining as it
 * grows, the title refreshed on a rename.
 *
 * Pure and DOM-free.
 */

import { splitAssetId } from './finals';

// --- the link ----------------------------------------------------------------

/** A host, and only a host — no scheme, no path, no space (`trip-route.ts`'s rule). */
const HOST_RE = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?$/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const HANDOFF_BASE = '/handoff';

export interface HandoffLink {
  /** The instance's host, as `sourceIdFor()` mints it. */
  source: string;
  id: string;
}

/** `source=<host>&id=<uuid>` → the link, or null for anything else (never a fetch). */
export function parseHandoffQuery(query: string): HandoffLink | null {
  const params = new URLSearchParams(query);
  const source = (params.get('source') ?? '').trim().toLowerCase();
  const id = (params.get('id') ?? '').trim().toLowerCase();
  if (!source || !HOST_RE.test(source) || !UUID_RE.test(id)) return null;
  return { source, id };
}

/** The hash path of a hand-off — what `#/sources?return=` brings the person back to. */
export function handoffPath(link: HandoffLink): string {
  return `${HANDOFF_BASE}?${new URLSearchParams({ source: link.source, id: link.id }).toString()}`;
}

// --- what Winnow answers -------------------------------------------------------

export type HandoffTool = 'develop' | 'studio' | 'roadtrip' | 'ask';
export type HandoffScope = 'asset' | 'selection' | 'day' | 'session' | 'picks' | 'favourites' | 'atelier';

/** The opaque pointer a claim or a register sends: Winnow prints the title and links to the route. */
export interface HandoffTarget {
  kind: string;
  id: string;
  title: string;
  /** A hash path of OURS, one leading `/`: Winnow builds `ATELIER_URL + '#' + route`. */
  route: string;
}

export interface HandoffAsset {
  id: number;
  media_type: 'photo' | 'video';
  filename: string;
  captured_at: string | null;
  /** The capture's LOCAL day (`YYYY-MM-DD`); absent on an instance before Winnow #364's last commit. */
  capture_date?: string | null;
  /** Thumbnail and proxy ready on the instance. */
  ready: boolean;
}

/** `GET /api/handoffs/:id`. */
export interface WinnowHandoff {
  id: string;
  app: string;
  scope: HandoffScope;
  tool_hint: HandoffTool | null;
  created_at: string;
  claimed_at: string | null;
  target: HandoffTarget | null;
  /** "Add to «…»" chosen in Winnow: the document to pre-select. */
  continues: { id: string; target: HandoffTarget | null } | null;
  session: {
    id: number;
    name: string;
    folder: string;
    captured_from: string | null;
    captured_to: string | null;
    /** Only when the instance opted in: displayed, never acted on. */
    path?: string;
  } | null;
  counts: { photo: number; video: number };
  assets: HandoffAsset[];
  /** Frames trashed in Winnow since the hand-off. */
  gone: number;
  /**
   * What stayed in Winnow and why (Winnow's 0064): media the continued
   * document already had, and media the session filter kept back. Absent on an
   * older instance, null when nothing stayed.
   */
  left_out?: HandoffLeftOut | null;
}

export interface HandoffLeftOut {
  already: number;
  /** The document that already had them. */
  of: string | null;
  filtered: number;
  /** The filter in Winnow's words ("Picks", "Picks + Starred · ★3+"); empty for none. */
  filter: string;
}

/**
 * The line the landing prints under what came — "Left in Winnow: 46 already
 * on «Noosa edits» · 534 outside Picks" — so a short hand-off never reads as a
 * lost one. Null when nothing stayed.
 */
export function leftOutLine(left: HandoffLeftOut | null | undefined): string | null {
  if (!left) return null;
  const parts: string[] = [];
  const n = (v: number) => v.toLocaleString('en-GB');
  if (left.already > 0) parts.push(`${n(left.already)} already ${left.of ? `in «${left.of}»` : 'there'}`);
  if (left.filtered > 0) parts.push(`${n(left.filtered)} outside ${left.filter ? left.filter : 'the filter'}`);
  return parts.length ? `Left in Winnow: ${parts.join(' · ')}` : null;
}

const KIND_RE = /^[a-z][a-z0-9-]{0,31}$/;
const DOC_ID_RE = /^[A-Za-z0-9._-]{1,128}$/;

/** A route Winnow will accept (and will not turn into another host). */
export function isSafeRoute(route: string): boolean {
  if (route.length < 1 || route.length > 512) return false;
  if (!route.startsWith('/') || route.startsWith('//')) return false;
  // eslint-disable-next-line no-control-regex
  return !/[\s\u0000-\u001f\u007f\\]/.test(route);
}

/** The pointer as Winnow will take it, or null — checked here so a refusal is ours, not a 400. */
export function handoffTarget(kind: string, id: string, title: string, route: string): HandoffTarget | null {
  const t = title.trim().replace(/\s+/g, ' ').slice(0, 200);
  if (!KIND_RE.test(kind) || !DOC_ID_RE.test(id) || !t || !isSafeRoute(route)) return null;
  return { kind, id, title: t, route };
}

/**
 * Winnow's timestamps are Postgres text — `2026-11-28 12:00:24.38259+00`, a
 * space and a bare hour offset — which `Date.parse` refuses on some engines.
 * Null when it is not a time.
 */
export function parseWinnowTime(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const iso = raw
    .trim()
    .replace(' ', 'T')
    .replace(/([+-]\d{2})$/, '$1:00');
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
}

// --- the confirmation ----------------------------------------------------------

/** The tools a hand-off can land in today, and why one cannot take these media. */
export type ToolFit = { ok: true; note: string | null } | { ok: false; why: string };

export const HANDOFF_TOOLS: readonly { id: HandoffTool; label: string; blurb: string }[] = [
  { id: 'develop', label: 'Develop', blurb: 'A roll of these media, developed one by one.' },
  { id: 'studio', label: 'Studio', blurb: 'A project, these media in the Library, ready to cut.' },
  { id: 'roadtrip', label: 'Trips', blurb: 'A trip over these days; each day’s pictures come from Winnow.' },
];

/** Which tools are WIRED to take a hand-off; any other is drawn disabled with its blurb. */
export const WIRED_TOOLS: ReadonlySet<HandoffTool> = new Set(['develop', 'studio', 'roadtrip']);

/** The kind of document a hand-off becomes in each tool — what a claim names. */
export const TARGET_KIND: Readonly<Record<Exclude<HandoffTool, 'ask'>, string>> = {
  develop: 'roll',
  studio: 'project',
  roadtrip: 'trip',
};

type FitInput = Pick<WinnowHandoff, 'counts'> & { assets?: WinnowHandoff['assets'] };

export function toolFit(tool: HandoffTool, h: FitInput): ToolFit {
  if (!WIRED_TOOLS.has(tool)) return { ok: false, why: 'not yet' };
  const total = h.counts.photo + h.counts.video;
  if (total === 0) return { ok: false, why: 'nothing left to open' };
  // A trip is DAYS: a frame that knows no day cannot place one.
  if (tool === 'roadtrip' && h.assets && handoffDays(h.assets).length === 0) {
    return { ok: false, why: 'no capture day to make a trip of' };
  }
  // A roll takes a video as a CLIP (`isClipPicture`, `develop-roll.md`): the
  // colour, the look and one held crop, delivered as an MP4 — never the passes
  // over one still frame. Said before the click, so nobody looks for a mask.
  if (tool === 'develop' && h.counts.video > 0) {
    const v = h.counts.video;
    return { ok: true, note: `${v.toLocaleString('en-GB')} ${v === 1 ? 'video joins' : 'videos join'} as ${v === 1 ? 'a clip' : 'clips'}: colour, look and crop` };
  }
  return { ok: true, note: null };
}

/** The tool pre-selected: the hint when it is wired and fits, else the first that fits. */
export function initialTool(h: Pick<WinnowHandoff, 'tool_hint' | 'counts'> & { assets?: WinnowHandoff['assets'] }): HandoffTool | null {
  if (h.tool_hint && h.tool_hint !== 'ask' && toolFit(h.tool_hint, h).ok) return h.tool_hint;
  return HANDOFF_TOOLS.find((t) => toolFit(t.id, h).ok)?.id ?? null;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The days the frames were shot, sorted, each once: the LOCAL day Winnow
 * keeps (`capture_date`) when it sends one, else the UTC day of the capture
 * time — what an older instance can give.
 */
export function handoffDays(assets: readonly Pick<HandoffAsset, 'captured_at' | 'capture_date'>[]): string[] {
  const days = new Set<string>();
  for (const a of assets) {
    if (a.capture_date && ISO_DAY.test(a.capture_date)) {
      days.add(a.capture_date);
      continue;
    }
    const t = parseWinnowTime(a.captured_at);
    if (t !== null) days.add(new Date(t).toISOString().slice(0, 10));
  }
  return [...days].sort();
}

/** A trip's span stretched to cover `days` — the same span when it already does. */
export function coverSpan(span: { startDate: string; endDate: string }, days: readonly string[]): { startDate: string; endDate: string } {
  if (days.length === 0) return span;
  const first = days[0];
  const last = days[days.length - 1];
  return {
    startDate: first < span.startDate ? first : span.startDate,
    endDate: last > span.endDate ? last : span.endDate,
  };
}

const DAY_FORMAT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/**
 * What a new roll made from a hand-off is called: the session's name, else the
 * day its pictures were shot (a calendar day's hand-off spans no single
 * session), else the folder, else a dated default.
 */
export function handoffDocName(h: Pick<WinnowHandoff, 'session' | 'assets' | 'scope'>, now: number = Date.now()): string {
  if (h.session?.name?.trim()) return h.session.name.trim();
  const first = h.assets.map((a) => parseWinnowTime(a.captured_at)).find((t) => t !== null);
  if (first != null) return `Roll · ${DAY_FORMAT.format(first)}`;
  if (h.session?.folder?.trim()) return h.session.folder.trim();
  return `Roll · ${DAY_FORMAT.format(now)}`;
}

/**
 * A hand-off that holds stills AND videos can SPLIT when it goes to Develop:
 * the stills make (or join) the roll, the videos a Studio project of their own
 * — the person's choice on the screen, clips on the roll staying the default
 * (2026-11-29, his « go with A, then build B »).
 */
export function canSplit(h: Pick<WinnowHandoff, 'counts'>): boolean {
  return h.counts.photo > 0 && h.counts.video > 0;
}

/** The hand-off cut by kind, each half counted from its own frames. */
export function splitByKind(h: WinnowHandoff): { photos: WinnowHandoff; videos: WinnowHandoff } {
  const half = (video: boolean): WinnowHandoff => {
    const assets = h.assets.filter((a) => (a.media_type === 'video') === video);
    return {
      ...h,
      assets,
      counts: { photo: video ? 0 : assets.length, video: video ? assets.length : 0 },
    };
  };
  return { photos: half(false), videos: half(true) };
}

/** The document a claimed or continued hand-off points at, for the "Add to «…»" choice. */
export function preselectedTarget(h: Pick<WinnowHandoff, 'continues' | 'target'>, kind: string): HandoffTarget | null {
  const t = h.continues?.target ?? h.target;
  return t && t.kind === kind ? t : null;
}

// --- register ----------------------------------------------------------------

/**
 * A document's Winnow media, per instance: `host → ids`, in the document's
 * order, each id once. Refs of another kind (a local file) are not Winnow's.
 */
export function winnowIdsBySource(assetIds: readonly (string | null | undefined)[]): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const raw of assetIds) {
    const split = splitAssetId(raw);
    if (!split) continue;
    const list = out.get(split.host) ?? [];
    if (!list.includes(split.id)) list.push(split.id);
    out.set(split.host, list);
  }
  return out;
}

/**
 * What a register would SAY to one instance: the pointer and the ids. Equal
 * signatures mean the call has nothing new to tell, so it is not made — a
 * roll registers when it gains Winnow media or changes name, not on every save.
 */
export function registerSignature(target: HandoffTarget, ids: readonly number[]): string {
  return `${target.kind}:${target.id}:${target.title}:${target.route}:${[...ids].sort((a, b) => a - b).join(',')}`;
}

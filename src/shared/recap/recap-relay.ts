/**
 * RELAY (lab https://claude.ai/artifact/WRSi32v5n52qKJaqTZ1tTH, his «Construire
 * Relay» of 2026-12-24): every picture fills the page and hands it to the next
 * one tile by tile, the last back to the first, so the film loops.
 *
 * A pattern is a RANK per tile (`relayRanks`): a tile turns at
 * `at + rank × step`, tiles of one rank together. Between two pictures stands a
 * PASSAGE — its pattern, where it starts, how long it takes, and whether the
 * next one waits for it or chases it a few steps behind (three pictures on the
 * page at once: the reel's double wipe).
 *
 * A passage belongs to its PLACE in the film, not to its two pictures: a
 * picture moved keeps the rhythm. The document keeps a sequence, repeated to
 * the number of pictures, and only the passages changed by hand.
 *
 * Pure and DOM-free; the drawing is `recap-relay-paint.ts`'s.
 */

import { mulberry32 } from '../lib/prng';
import { BAR, upTo } from './recap-beat';
import { clipPlayOf, clipWindow } from './recap-clip-play';
import type { ClipLength, ClipWindow, FilmPlan, PagePlan } from './recap-motion';
import type { RecapLayout } from './recap-layout';

export const RELAY_KINDS = ['wipe', 'chevron', 'spiral', 'circle', 'diamond', 'snake', 'blinds', 'checker', 'noise'] as const;
export type RelayKind = (typeof RELAY_KINDS)[number];
export const RELAY_TILES = ['cut', 'fade', 'grow'] as const;
/** How a tile arrives. */
export type RelayTile = (typeof RELAY_TILES)[number];
export const RELAY_LINES = ['during', 'always', 'never'] as const;
export type RelayLine = (typeof RELAY_LINES)[number];
export const RELAY_SEQUENCES = ['varied', 'calm', 'restless', 'one'] as const;
/** The reel's own order of passages, two others, or `one` passage everywhere. */
export type RelaySequence = (typeof RELAY_SEQUENCES)[number];

export interface RelayPassage {
  kind: RelayKind;
  /** Where it starts, fractions of the page. */
  from: readonly [number, number];
  /** Seconds from its first tile to its last. */
  len: number;
  /** The last tile first. */
  back: boolean;
  /** Which way a spiral or a snake turns. */
  turn: 'left' | 'right';
  /** The next passage starts after this one, or `band` steps behind it. */
  next: 'after' | 'chase';
  /** How long the picture it brings stays whole, seconds (never while chased). */
  stay: number;
  band: number;
  tile: RelayTile;
}

export interface RecapRelay {
  /** Tiles across; the rows follow, so a tile is near square. */
  cols: number;
  line: RelayLine;
  /** The lines' darkness, %. */
  dark: number;
  sequence: RelaySequence;
  /** The passage of the sequence `one`. */
  one: RelayPassage;
  /** The passages set by hand, by their place in the film (0 = from the first picture to the second). */
  own: Record<string, RelayPassage>;
}

export const RELAY_RANGES = {
  cols: [3, 18],
  dark: [10, 100],
  len: [0.2, 6],
  stay: [0, 4],
  band: [1, 12],
} as const satisfies Record<string, readonly [number, number]>;

const CENTRE = [0.5, 0.5] as const;
const TOP_RIGHT = [1, 0] as const;
const LEFT = [0, 0.5] as const;
const RIGHT = [1, 0.5] as const;
const BOTTOM = [0.5, 1] as const;

const passage = (kind: RelayKind, from: readonly [number, number], len: number, more: Partial<RelayPassage> = {}): RelayPassage => ({ kind, from, len, back: false, turn: 'left', next: 'after', stay: 0, band: 3, tile: 'cut', ...more });

/** The passages of each sequence; `varied` is the reel's, read tile by tile. */
const SEQUENCES: Record<Exclude<RelaySequence, 'one'>, readonly RelayPassage[]> = {
  varied: [
    passage('snake', CENTRE, 2.3),
    passage('wipe', TOP_RIGHT, 1.4, { next: 'chase' }),
    passage('wipe', TOP_RIGHT, 1.4),
    passage('spiral', CENTRE, 3.5),
    passage('chevron', LEFT, 1),
    passage('diamond', BOTTOM, 1),
    passage('wipe', TOP_RIGHT, 1.4, { next: 'chase' }),
    passage('wipe', TOP_RIGHT, 1.4, { stay: 1 }),
  ],
  calm: [
    passage('wipe', LEFT, 1.6, { stay: 1.6, tile: 'fade' }),
    passage('circle', CENTRE, 1.6, { stay: 1.6, tile: 'fade' }),
    passage('wipe', TOP_RIGHT, 1.8, { stay: 1.6, tile: 'fade' }),
    passage('diamond', BOTTOM, 1.6, { stay: 1.6, tile: 'fade' }),
  ],
  restless: [
    passage('noise', CENTRE, 0.8, { stay: 0.3 }),
    passage('checker', LEFT, 0.7, { stay: 0.3 }),
    passage('blinds', LEFT, 0.4, { stay: 0.4 }),
    passage('chevron', RIGHT, 0.6, { next: 'chase', band: 2 }),
    passage('chevron', RIGHT, 0.6, { stay: 0.3 }),
    passage('circle', CENTRE, 0.5, { stay: 0.4, back: true }),
  ],
};

export const DEFAULT_RELAY: RecapRelay = { cols: 7, line: 'during', dark: 85, sequence: 'varied', one: passage('wipe', TOP_RIGHT, 1.4), own: {} };

/** How long the last picture stays before the film starts again, unless its passage was set by hand. */
const LAST_STAY = 1;
/** A picture alone has nothing to hand over: the page simply holds it. */
const ALONE = 3;
/** How long a tile takes to fade or grow in, seconds. */
export const TILE_SECONDS = 0.28;

/** The patterns that turn one tile after the other, so a turn is theirs to choose — and they need longer. */
export const relayTurns = (kind: RelayKind) => kind === 'spiral' || kind === 'snake';
/** The patterns that open around ONE tile: it may be any of the page's, clicked on the picture. */
export const relayAims = (kind: RelayKind) => kind === 'spiral' || kind === 'circle' || kind === 'diamond';

// ---- reading -----------------------------------------------------------------------

const record = (raw: unknown): Record<string, unknown> => (raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {});
const num = (v: unknown, [min, max]: readonly [number, number], fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const oneOf = <T extends string>(v: unknown, all: readonly T[], fallback: T): T => (typeof v === 'string' && (all as readonly string[]).includes(v) ? (v as T) : fallback);

/** A stored passage, or an agent's, over `base`. */
export function readPassage(raw: unknown, base: RelayPassage = DEFAULT_RELAY.one): RelayPassage {
  const r = record(raw);
  const R = RELAY_RANGES;
  const from = Array.isArray(r.from) ? r.from : [];
  return {
    kind: oneOf(r.kind, RELAY_KINDS, base.kind),
    from: [num(from[0], [0, 1], base.from[0]), num(from[1], [0, 1], base.from[1])],
    len: num(r.len, R.len, base.len),
    back: typeof r.back === 'boolean' ? r.back : base.back,
    turn: oneOf(r.turn, ['left', 'right'] as const, base.turn),
    next: oneOf(r.next, ['after', 'chase'] as const, base.next),
    stay: num(r.stay, R.stay, base.stay),
    band: Math.round(num(r.band, R.band, base.band)),
    tile: oneOf(r.tile, RELAY_TILES, base.tile),
  };
}

export function readRelay(raw: unknown): RecapRelay {
  const r = record(raw);
  const d = DEFAULT_RELAY;
  const own: Record<string, RelayPassage> = {};
  for (const [k, v] of Object.entries(record(r.own))) if (/^\d{1,2}$/.test(k) && v && typeof v === 'object') own[String(Number(k))] = readPassage(v);
  return {
    cols: Math.round(num(r.cols, RELAY_RANGES.cols, d.cols)),
    line: oneOf(r.line, RELAY_LINES, d.line),
    dark: num(r.dark, RELAY_RANGES.dark, d.dark),
    sequence: oneOf(r.sequence, RELAY_SEQUENCES, d.sequence),
    one: readPassage(r.one),
    own,
  };
}

// ---- the passages of a film -----------------------------------------------------------

/** The passages between `n` pictures, one each, the last back to the first: nothing follows it, and it lets the first picture be seen. */
export function relayPassages(relay: RecapRelay, n: number): RelayPassage[] {
  if (n < 2) return [];
  const cycle = relay.sequence === 'one' ? [relay.one] : SEQUENCES[relay.sequence];
  return Array.from({ length: n }, (_, i) => {
    const own = relay.own[String(i)];
    const p = own ?? cycle[i % cycle.length];
    if (i < n - 1) return p;
    return { ...p, next: 'after', stay: own ? p.stay : Math.max(LAST_STAY, p.stay) };
  });
}

/** Passage `i` changed: it is his from then on, whatever the sequence. */
export function withPassage(relay: RecapRelay, i: number, now: RelayPassage, patch: Partial<RelayPassage>): RecapRelay {
  return { ...relay, own: { ...relay.own, [String(i)]: { ...now, ...patch } } };
}

/** Another pattern for a passage: one tile at a time wants longer than a wave does. */
export function withKind(p: RelayPassage, kind: RelayKind): RelayPassage {
  return { ...p, kind, len: relayTurns(kind) === relayTurns(p.kind) ? p.len : relayTurns(kind) ? 2.5 : 1.2 };
}

/** A passage drawn at random («Surprise me»), its rhythm with the next one kept. */
export function surprisePassage(p: RelayPassage, random: () => number): RelayPassage {
  const pick = (n: number) => Math.min(n - 1, Math.floor(random() * n));
  const kind = RELAY_KINDS[pick(RELAY_KINDS.length)];
  const len = relayTurns(kind) ? 1.6 + random() * 1.6 : 0.6 + random();
  return { ...p, kind, from: [pick(3) / 2, pick(3) / 2], back: random() < 0.25, turn: random() < 0.5 ? 'left' : 'right', len: Math.round(len * 10) / 10 };
}

// ---- the grid ---------------------------------------------------------------------------

export interface RelayGrid {
  C: number;
  R: number;
}

export function relayGrid(cols: number, W: number, H: number): RelayGrid {
  return { C: cols, R: Math.max(2, Math.round((cols * H) / W)) };
}

export interface RelayRanks {
  /** Each tile's rank, row after row, from 0. */
  q: number[];
  max: number;
}

/** Which third of the page a start is in: −1 its far side, 0 its middle, 1 its near side (the way the pattern then goes). */
const side = (f: number) => (f < 0.34 ? 1 : f > 0.66 ? -1 : 0);

/** The order the tiles turn in. `seed` shuffles `noise`. */
export function relayRanks(p: Pick<RelayPassage, 'kind' | 'from' | 'turn' | 'back'>, { C, R }: RelayGrid, seed = 7): RelayRanks {
  const oc = Math.round(p.from[0] * (C - 1));
  const or = Math.round(p.from[1] * (R - 1));
  const sx = side(p.from[0]);
  const sy = side(p.from[1]);
  const right = p.turn === 'right';
  const q = new Array<number>(C * R).fill(0);
  const set = (c: number, r: number, v: number) => {
    q[r * C + c] = v;
  };
  const wipe = (c: number, r: number) => (!sx && !sy ? Math.abs(c - (C >> 1)) : (sx ? (sx > 0 ? c : C - 1 - c) : 0) + (sy ? (sy > 0 ? r : R - 1 - r) : 0));
  const each = (rank: (c: number, r: number) => number) => {
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) set(c, r, rank(c, r));
  };
  switch (p.kind) {
    case 'wipe':
      each(wipe);
      break;
    case 'circle':
      each((c, r) => Math.round(Math.hypot(c - oc, r - or)));
      break;
    case 'diamond':
      each((c, r) => Math.abs(c - oc) + Math.abs(r - or));
      break;
    case 'chevron':
      // The page's two edges lead, its middle closes.
      if (sx || !sy) each((c, r) => (sx < 0 ? C - 1 - c : c) + Math.round((R - 1) / 2 - Math.abs(r - (R - 1) / 2)));
      else each((c, r) => (sy < 0 ? R - 1 - r : r) + Math.round((C - 1) / 2 - Math.abs(c - (C - 1) / 2)));
      break;
    case 'blinds':
      each((c, r) => (sy && !sx ? (sy > 0 ? r % 3 : 2 - (r % 3)) : sx < 0 ? 2 - (c % 3) : c % 3));
      break;
    case 'checker':
      each((c, r) => Math.floor(((c + r) % 2) * Math.ceil((C + R) / 3) + wipe(c, r) * 0.6));
      break;
    case 'noise': {
      const random = mulberry32(seed);
      const order = q.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      order.forEach((tile, i) => {
        q[tile] = i;
      });
      break;
    }
    case 'spiral': {
      // Square turns outwards from its tile; what falls off the page takes no turn.
      const ways = right ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[1, 0], [0, -1], [-1, 0], [0, 1]];
      let c = oc;
      let r = or;
      let n = 0;
      const put = () => {
        if (c >= 0 && r >= 0 && c < C && r < R) set(c, r, n++);
      };
      put();
      for (let len = 1, way = 0; n < C * R; len++) {
        for (let k = 0; k < 2; k++, way++) {
          for (let i = 0; i < len; i++) {
            c += ways[way % 4][0];
            r += ways[way % 4][1];
            put();
          }
        }
      }
      break;
    }
    case 'snake':
      if (sy) {
        each((c, r) => {
          const k = sy > 0 ? r : R - 1 - r;
          const forward = ((k % 2 === 0) === sx >= 0) !== right;
          return k * C + (forward ? c : C - 1 - c);
        });
      } else {
        // From the middle row, up and down at once, the two mirrored.
        const m = R >> 1;
        const first = (C >> 1) + 1;
        each((c, r) => {
          const k = Math.abs(r - m);
          if (!k) return Math.abs(c - (C >> 1));
          const forward = ((k % 2 === 1) === r < m) !== right;
          return first + (k - 1) * C + (forward ? c : C - 1 - c);
        });
      }
      break;
  }
  const lo = Math.min(...q);
  const hi = Math.max(...q);
  return { q: q.map((v) => (p.back ? hi - v : v - lo)), max: hi - lo };
}

/** The seed of passage `i`'s noise: two of them never turn alike. */
export const relaySeed = (i: number) => 7 + i;

// ---- when --------------------------------------------------------------------------------

/** A passage on the film's clock. */
export interface RelayTurn {
  q: readonly number[];
  /** Seconds from a rank to the next. */
  step: number;
  /** Its first rank turns, its last one does. */
  at: number;
  end: number;
  tile: RelayTile;
}

export interface RelayTimes {
  turns: RelayTurn[];
  /** When the film ends: the first picture is whole again and has been seen. */
  end: number;
}

/** The turns from `from` on, `k` times as long as set; on the beat, each starts on the next one of `beats`. */
function timed(ps: readonly RelayPassage[], ranks: readonly RelayRanks[], from: number, k: number, beats: readonly number[] | null): RelayTimes {
  let at = from;
  let end = from;
  const turns = ps.map((p, i): RelayTurn => {
    const { q, max } = ranks[i];
    if (beats) at = upTo(beats, at);
    const step = (p.len * k) / (max + 1);
    const turn = { q, step, at, end: at + max * step, tile: p.tile };
    end = Math.max(end, turn.end + 0.05);
    at = p.next === 'chase' ? at + Math.min(p.band, max + 1) * step : turn.end + Math.max(step, p.stay * k);
    return turn;
  });
  return { turns, end: Math.max(at, end) };
}

/**
 * The turns of a film from `from` to `to` — the passages' own length when `to`
 * is null, else all of them stretched or squeezed alike. On the beat a passage
 * waits for the next one: the film then ends on a bar, or, `to` set, runs just
 * enough faster to fit; too short to hold its beats, it leaves them.
 */
export function relayTimes(ps: readonly RelayPassage[], ranks: readonly RelayRanks[], from: number, to: number | null, beats: readonly number[] | null = null): RelayTimes {
  const natural = timed(ps, ranks, from, 1, null);
  const k = to === null ? 1 : Math.max(0.01, (to - from) / Math.max(0.01, natural.end - from));
  if (beats && beats.length > 1) {
    if (to === null) {
      const { turns, end } = timed(ps, ranks, from, 1, beats);
      return { turns, end: beats.find((b, i) => i % BAR === 0 && b >= end - 0.02) ?? end };
    }
    for (let faster = k; faster > k * 0.35; faster *= 0.97) {
      const { turns, end } = timed(ps, ranks, from, faster, beats);
      if (end <= to + 1e-6) return { turns, end: to };
    }
  }
  const plain = timed(ps, ranks, from, k, null);
  return { turns: plain.turns, end: to ?? plain.end };
}

/** The natural length of a Relay over `layout`, seconds. */
export function relaySeconds(relay: RecapRelay, layout: RecapLayout): number {
  const { ps, ranks } = ranked(relay, layout);
  return ps.length ? relayTimes(ps, ranks, 0, null).end : ALONE;
}

function ranked(relay: RecapRelay, layout: RecapLayout): { ps: RelayPassage[]; ranks: RelayRanks[] } {
  const ps = relayPassages(relay, layout.pages.length);
  const page = layout.pages[0];
  const grid = page ? relayGrid(relay.cols, page.width, page.height) : { C: 1, R: 2 };
  return { ps, ranks: ps.map((p, i) => relayRanks(p, grid, relaySeed(i))) };
}

/**
 * The film of a Relay, from `lead` (its opener's seconds): a page per picture,
 * which begins as its first tile shows. Every page carries every clip's
 * windows — two or three pictures share the page while they pass.
 */
export function relayPlan(relay: RecapRelay, layout: RecapLayout, clipLength: ClipLength, lead: number, seconds: number | null, beats: readonly number[] | null): FilmPlan {
  const { ps, ranks } = ranked(relay, layout);
  const times: RelayTimes = ps.length ? relayTimes(ps, ranks, lead, seconds === null ? null : lead + seconds, beats) : { turns: [], end: lead + (seconds ?? ALONE) };
  const { turns, end: total } = times;
  const n = layout.pages.length;
  const cellOf = (i: number) => layout.pages[i].parts.find((p) => p.kind === 'cell')?.id;
  const clips = new Map<string, ClipWindow[]>();
  layout.pages.forEach((_, i) => {
    const id = cellOf(i);
    const length = id ? clipLength(id) : null;
    if (!id || !length || length <= 0) return;
    const play = clipPlayOf(clipLength.play?.(id));
    const gone = turns.length ? Math.min(total, turns[i].end + TILE_SECONDS) : total;
    if (i > 0 || !turns.length) {
      clips.set(id, [clipWindow(play, i ? turns[i - 1].at : lead, gone, length)]);
      return;
    }
    // The first picture comes back at the end: one run of its clip across the seam, so the loop never jumps.
    const back = turns[n - 1].at;
    const late = total - back;
    const w = clipWindow(play, back, back + late + (gone - lead), length);
    const rate = w.fit ? length / (late + gone - lead) : (w.rate ?? 1);
    const offset = w.fit ? 0 : (w.offset ?? 0);
    clips.set(id, [
      { from: lead, to: gone, offset: (offset + late * rate) % length, rate, hold: true },
      { from: back, to: total, offset, rate, hold: true },
    ]);
  });
  const pages = layout.pages.map((page, i): PagePlan => {
    const start = i ? turns[i - 1].at : lead;
    const until = i < n - 1 ? turns[i].at : total;
    const words = (role: string) => (page.parts.some((p) => p.kind === 'text' && p.role === role) ? { at: lead, dur: 0 } : null);
    const id = cellOf(i);
    // It rests where its last tile has landed — as a still it is drawn whole there, even one chased off before.
    const allOn = i ? Math.min(turns[i - 1].end, total) : lead;
    return { start, length: until - start, heading: words('heading'), subheading: words('subheading'), cta: null, cells: new Map(id ? [[id, { at: start, dur: 0 }]] : []), clips, allOn, whole: true };
  });
  return { pages, total, relay: turns };
}

/** What a passage seen alone plays: a breath before it, its end, and the one that chases it. */
export function relaySpan(film: Pick<FilmPlan, 'relay' | 'total' | 'lead'>, ps: readonly RelayPassage[], i: number): [number, number] | null {
  const turn = film.relay?.[i];
  if (!turn) return null;
  const chaser = ps[i]?.next === 'chase' ? film.relay?.[i + 1] : undefined;
  return [Math.max(film.lead ?? 0, turn.at - 0.35), Math.min(film.total, Math.max(turn.end + 0.6, chaser ? chaser.end + 0.5 : 0))];
}

/** The passage under way at `t`, the last to have started; −1 between two. */
export function relayNow(turns: readonly RelayTurn[] | undefined, t: number): number {
  if (turns) for (let i = turns.length - 1; i >= 0; i--) if (t >= turns[i].at && t <= turns[i].end) return i;
  return -1;
}

// ---- what a tile shows ---------------------------------------------------------------------

/** A tile at a moment: the picture it shows (0 the first, +1 a passage), the one it covers, and how far in it is. */
export interface RelayTileLook {
  on: number;
  under: number;
  /** 0–1; 1 = landed. */
  e: number;
}

const START: RelayTileLook = { on: 0, under: 0, e: 1 };

export function relayTile(turns: readonly RelayTurn[], tile: number, t: number): RelayTileLook {
  let i = turns.length - 1;
  const passed = (k: number) => t >= turns[k].at + turns[k].q[tile] * turns[k].step;
  while (i >= 0 && !passed(i)) i--;
  if (i < 0) return START;
  const on = i + 1;
  if (turns[i].tile === 'cut') return { on, under: on, e: 1 };
  const e = Math.min(1, (t - turns[i].at - turns[i].q[tile] * turns[i].step) / TILE_SECONDS);
  if (e >= 1) return { on, under: on, e: 1 };
  let under = i - 1;
  while (under >= 0 && !passed(under)) under--;
  return { on, under: under + 1, e };
}

/** The lines' strength at `t`, 0–1: there while a passage runs and a moment after, on the film's loop. */
export function relayLines(line: RelayLine, turns: readonly RelayTurn[], t: number, loop: number): number {
  if (line !== 'during') return line === 'always' ? 1 : 0;
  let away = Number.POSITIVE_INFINITY;
  for (const { at, end } of turns) for (const s of [0, loop, -loop]) away = Math.min(away, Math.max(0, at + s - t, t - end - s));
  return Math.max(0, Math.min(1, 1 - (away - 0.12) / 0.25));
}

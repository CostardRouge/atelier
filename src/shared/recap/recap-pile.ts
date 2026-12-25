/**
 * PILE (lab https://claude.ai/artifact/QvsuiQAPV2689bMLUnKHBS, his «Construire
 * Pile» of 2026-12-24): the pictures land one after the other over the title,
 * along a path down the page, faster and faster apart, the last ones large in
 * the middle — then leave as they came, down to the title alone, so the film
 * loops on its first frame.
 *
 * Every figure is a fraction read on the reel he sent: a film `T` long lands
 * its first picture at 2.2 % and its last at 51.9 %, lets the first go at
 * 55.3 % and the last at 96.3 % — whatever the length, so the seam is always
 * there and a length never leaves a pile half gone.
 *
 * Pure and DOM-free: the settings, where each picture lies, when each arrives
 * and leaves, the clicks. The drawing is `recap-paint.ts`'s.
 */

import type { SoundEvent } from '../audio/sound-event';
import { mulberry32 } from '../lib/prng';
import { TICK_KITS } from '../roadtrip/hooks/tick-kits';
import type { FilmPlan, PagePlan } from './recap-motion';
import type { RecapLayout } from './recap-layout';

export const PILE_PATHS = ['snake', 'rows', 'spiral', 'chance'] as const;
export type PilePath = (typeof PILE_PATHS)[number];
export const PILE_LEAVES = ['first', 'last', 'once'] as const;
/** First in first out, last in first out, or all at once. */
export type PileLeave = (typeof PILE_LEAVES)[number];
export const PILE_ENTRANCES = ['cut', 'pop', 'fade'] as const;
export type PileEntrance = (typeof PILE_ENTRANCES)[number];

export interface RecapPile {
  path: PilePath;
  /** The side the path begins on; `right` is the mirror of `left`. */
  from: 'left' | 'right';
  /** Every picture's size, % of the reel's own. */
  size: number;
  /** How many of the last ones land large, in the middle. */
  large: number;
  /** How much the arrivals bunch up at first and spread at the end, % — 0 is a steady beat. */
  slow: number;
  /** The most pictures on the page at once; at `PILE_RANGES.most`'s top, all of them. */
  most: number;
  leave: PileLeave;
  entrance: PileEntrance;
  /** A ratchet's click on each arrival and each departure. */
  clicks: boolean;
  /** The pictures pass over the title, or under it. */
  words: 'over' | 'under';
  seed: number;
}

export const DEFAULT_PILE: RecapPile = {
  path: 'snake',
  from: 'left',
  size: 100,
  large: 3,
  slow: 46,
  most: 60,
  leave: 'first',
  entrance: 'cut',
  clicks: false,
  words: 'over',
  seed: 7,
};

export const PILE_RANGES = {
  size: [60, 150],
  large: [0, 5],
  slow: [0, 85],
  most: [4, 60],
  seed: [1, 9999],
} as const satisfies Record<string, readonly [number, number]>;

/** The film's length when neither the author nor a sound sets one, in seconds — the reel's. */
export const PILE_SECONDS = 12;
/** How long a pop or a fade takes, in seconds. */
const LANDS = 0.16;

const num = (v: unknown, [min, max]: readonly [number, number], fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const oneOf = <T extends string>(v: unknown, all: readonly T[], fallback: T): T =>
  typeof v === 'string' && (all as readonly string[]).includes(v) ? (v as T) : fallback;

export function readPile(raw: unknown): RecapPile {
  const r = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_PILE;
  const R = PILE_RANGES;
  return {
    path: oneOf(r.path, PILE_PATHS, d.path),
    from: oneOf(r.from, ['left', 'right'] as const, d.from),
    size: num(r.size, R.size, d.size),
    large: Math.round(num(r.large, R.large, d.large)),
    slow: num(r.slow, R.slow, d.slow),
    most: Math.round(num(r.most, R.most, d.most)),
    leave: oneOf(r.leave, PILE_LEAVES, d.leave),
    entrance: oneOf(r.entrance, PILE_ENTRANCES, d.entrance),
    clicks: typeof r.clicks === 'boolean' ? r.clicks : d.clicks,
    words: oneOf(r.words, ['over', 'under'] as const, d.words),
    seed: Math.round(num(r.seed, R.seed, d.seed)),
  };
}

// ---- where ------------------------------------------------------------------------

/** The band of the page the small ones' centres run down. */
const TOP = 0.13;
const FOOT = 0.88;
/** The large ones' centres, left to right. */
const LARGE_X = [0.39, 0.66, 0.45, 0.6, 0.38];

/**
 * Each picture's box, in page pixels, in the order they land — at the
 * picture's own shape (`aspects`, width over height). The figures are a story
 * page's; on a shorter one the pictures shrink with it, so the pile keeps its
 * look instead of covering the page.
 */
export function pileBoxes(p: RecapPile, aspects: readonly number[], W: number, H: number): { x: number; y: number; w: number; h: number }[] {
  const n = aspects.length;
  const rnd = mulberry32(p.seed);
  // A picture alone is the pile's last: large, in the middle.
  const large = Math.min(n === 1 ? 1 : p.large, Math.max(1, n - 1));
  const small = n - large;
  const shrink = Math.min(1, Math.sqrt(H / W / (16 / 9))) * (p.size / 100);
  return aspects.map((raw, i) => {
    const aspect = Math.min(3, Math.max(1 / 3, raw > 0 ? raw : 1));
    // Drawn for every picture, large or not: a slider that changes how many are large never reshuffles the others.
    const [a, b, c, d, e] = [rnd() - 0.5, rnd() - 0.5, rnd(), rnd(), rnd()];
    let x: number;
    let y: number;
    let w: number;
    if (i >= small) {
      const k = i - small;
      x = large === 1 ? 0.5 : LARGE_X[k % LARGE_X.length];
      y = large === 1 ? 0.5 : 0.33 + (k / large) * 0.42;
      w = 0.5 * (aspect > 1.1 ? 1.2 : 1);
    } else {
      const u = small > 1 ? i / (small - 1) : 0;
      w = (0.29 + c * 0.2) * Math.sqrt(Math.max(0.85, Math.min(1.35, aspect)));
      if (p.path === 'snake') {
        x = 0.5 - 0.25 * Math.cos((Math.PI * i) / 3.8);
        y = TOP + u * (FOOT - TOP);
      } else if (p.path === 'rows') {
        x = 0.24 + ((i % 4) / 3) * 0.52;
        y = TOP + (Math.floor(i / 4) / Math.max(1, Math.floor((small - 1) / 4))) * (FOOT - TOP);
      } else if (p.path === 'spiral') {
        const turn = u * Math.PI * 6;
        const reach = 1 - u * 0.92;
        x = 0.5 - 0.3 * reach * Math.cos(turn);
        y = 0.5 - 0.39 * reach * Math.sin(turn + 0.6);
      } else {
        x = 0.2 + d * 0.6;
        y = TOP + e * (FOOT - TOP);
      }
      x += a * 0.05;
      y += b * 0.05;
    }
    if (p.from === 'right') x = 1 - x;
    const width = Math.round(w * shrink * W);
    const height = Math.round(width / aspect);
    return { x: Math.round(x * W - width / 2), y: Math.round(y * H - height / 2), w: width, h: height };
  });
}

// ---- when -------------------------------------------------------------------------

/** When each of `n` pictures lands and leaves in a film `seconds` long. */
export function pileTimes(p: RecapPile, n: number, seconds: number): { at: number; leave: number }[] {
  const s = p.slow / 100;
  // Measured on the reel, for arrivals and departures alike: a steady run, then a long wait before the last few.
  const curve = (u: number) => (1 - s) * u + s * u ** 7;
  const out = Array.from({ length: n }, (_, i) => {
    const u = n > 1 ? i / (n - 1) : 0;
    const back = p.leave === 'last' ? 1 - u : u;
    return {
      at: seconds * (0.022 + 0.497 * curve(u)),
      leave: seconds * (p.leave === 'once' ? 0.553 + 0.205 : 0.553 + 0.41 * curve(back)),
    };
  });
  // «Most on screen»: a picture gives its place to the one that would be too many.
  if (p.most < PILE_RANGES.most[1]) for (let i = 0; i + p.most < n; i++) out[i].leave = Math.min(out[i].leave, out[i + p.most].at);
  return out;
}

/** The film of a Pile, `seconds` long: one page, its title there from end to end, each picture arriving and leaving on it. */
export function pilePlan(p: RecapPile, layout: Pick<RecapLayout, 'pages'>, seconds: number): FilmPlan {
  const ids = layout.pages[0]?.parts.flatMap((x) => (x.kind === 'cell' ? [x.id] : [])) ?? [];
  const times = pileTimes(p, ids.length, seconds);
  const still = { at: 0, dur: 0 };
  const last = times.length ? times[times.length - 1].at : 0;
  // Landed before the first one goes, however short the film.
  const dur = p.entrance === 'cut' ? 0 : Math.min(LANDS, seconds * 0.02);
  const page: PagePlan = {
    start: 0,
    length: seconds,
    heading: still,
    subheading: still,
    cta: still,
    cells: new Map(ids.map((id, i) => [id, { at: times[i].at, dur }])),
    leaves: new Map(ids.map((id, i) => [id, times[i].leave])),
    clips: new Map(),
    allOn: last + dur,
  };
  return { pages: [page], total: seconds };
}

/** Whether the picture `id` is on the page at `t` — always, on a page whose pictures do not leave. */
export function pileShows(plan: Pick<PagePlan, 'cells' | 'leaves'>, id: string, t: number): boolean {
  if (!plan.leaves) return true;
  const span = plan.cells.get(id);
  return Boolean(span) && t >= span!.at && t < (plan.leaves.get(id) ?? Number.POSITIVE_INFINITY);
}

/** How a picture looks as it lands: whole at once, grown from a little smaller, or faded in. */
export function pileLook(entrance: PileEntrance, span: { at: number; dur: number }, t: number): { alpha: number; scale: number } {
  const u = span.dur > 0 ? Math.min(1, Math.max(0, (t - span.at) / span.dur)) : 1;
  return { alpha: entrance === 'fade' ? u : 1, scale: entrance === 'pop' ? 0.8 + 0.2 * (1 - (1 - u) ** 3) : 1 };
}

// ---- the clicks --------------------------------------------------------------------

/** Two clicks closer than this are heard as one. */
const APART = 0.012;

/** A ratchet's click per arrival and, softer, per departure; the seat on the last to land. */
export function pileClicks(film: Pick<FilmPlan, 'pages'>, volume = 0.6): SoundEvent[] {
  const plan = film.pages[0];
  if (!plan?.leaves) return [];
  const kit = TICK_KITS.ratchet;
  const landed = [...plan.cells.values()].map((s) => s.at).sort((a, b) => a - b);
  const all = [
    ...landed.map((at, i) => (i === landed.length - 1 ? { at, voice: kit.seat, gain: 0.8 * volume, rate: 1 } : { at, voice: kit.tick, gain: 0.7 * volume, rate: 1 })),
    ...[...plan.leaves.values()].map((at) => ({ at, voice: kit.tick, gain: 0.45 * volume, rate: 1 })),
  ].sort((a, b) => a.at - b.at || b.gain - a.gain);
  return all.filter((e, i) => i === 0 || e.at - all[i - 1].at > APART);
}

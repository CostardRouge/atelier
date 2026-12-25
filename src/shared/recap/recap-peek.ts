/**
 * PEEK (lab https://claude.ai/artifact/JQhLuz1JTeb59vubRMjDfa, his «Construire
 * Peek» of 2026-12-24): a fine grid lies over each picture, and near its right
 * edge the tiles blink on and off to let the NEXT picture through, in its
 * place, as if it lay behind.
 *
 * Two films of one recap:
 * - the CAROUSEL: each slide a silent loop of its own (`PEEK_LOOP`), the last
 *   one whole under its grid — nothing is left to swipe to;
 * - the REEL: the tiles come in from the edge, then take the whole page, and
 *   the picture they showed is the next one; the last hands back to the first.
 *
 * A tile's blinking is a noise of its own (`peekNoise`): knots at random round
 * the loop, eased from one to the next, so it closes on itself by construction.
 * How much of the time it is on (`peekShare`) grows towards the edge as the
 * reel he sent does, column by column; the noise's own distribution turns that
 * share into a threshold.
 *
 * Pure and DOM-free; the drawing is `recap-peek-paint.ts`'s.
 */

import { mulberry32 } from '../lib/prng';
import { clipPlayOf, clipWindow, seamWindows } from './recap-clip-play';
import type { CarouselSlide, RecapLayout } from './recap-layout';
import type { ClipLength, ClipWindow, FilmPlan, PagePlan } from './recap-motion';
import type { ResolvedRecap } from './recap-slots';

export const PEEK_MADE = ['carousel', 'reel'] as const;
/** What the stage plays: a slide on its own loop, or the film whose tiles take the page. */
export type PeekMade = (typeof PEEK_MADE)[number];
export const PEEK_SIDES = ['next', 'both'] as const;
export type PeekSides = (typeof PEEK_SIDES)[number];

export interface RecapPeek {
  made: PeekMade;
  /** How long a picture stays in the reel, seconds. */
  hold: number;
  /** How much of the page the tiles reach over, % of its width from the edge. */
  reach: number;
  /** How much of the time the tiles at the very edge are on, %. */
  edge: number;
  /** How long a tile stays, seconds (the middle one). */
  life: number;
  /** The next picture only, or the one before too, on the left (a carousel's). */
  sides: PeekSides;
  /** Tiles across; they are square. */
  cols: number;
  /** The lines, in pixels of a 1288-wide page (the reel's own size); 0 for none. */
  line: number;
  /** Their darkness, %. */
  dark: number;
  /** A faint light on each side of a line, as on glass. */
  glass: boolean;
  /** Another draw of the tiles. */
  seed: number;
}

export const DEFAULT_PEEK: RecapPeek = { made: 'carousel', hold: 3, reach: 63, edge: 90, life: 0.9, sides: 'next', cols: 30, line: 3, dark: 60, glass: true, seed: 4 };

export const PEEK_RANGES = {
  hold: [1, 6],
  reach: [5, 90],
  edge: [30, 100],
  life: [0.2, 2.5],
  cols: [8, 60],
  line: [0, 10],
  dark: [0, 100],
  seed: [1, 9999],
} as const satisfies Record<string, readonly [number, number]>;

/** A carousel slide's loop, seconds: the reel's own. */
export const PEEK_LOOP = 8;
/** How long the tiles take to cover the page, seconds. */
export const PEEK_TAKE = 1.6;
/** How long they take to come in from the edge, seconds. */
const ARRIVE = 0.9;
/** The moment of its loop a slide is shown at when nothing plays. */
export const PEEK_REST = 2;
/** A picture alone has nothing behind it: the reel simply holds it. */
const ALONE = 3;

export function readPeek(raw: unknown): RecapPeek {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_PEEK;
  const num = (k: keyof typeof PEEK_RANGES, whole = false): number => {
    const v = r[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) return d[k];
    const [min, max] = PEEK_RANGES[k];
    const held = Math.min(max, Math.max(min, v));
    return whole ? Math.round(held) : held;
  };
  return {
    made: r.made === 'reel' || r.made === 'carousel' ? r.made : d.made,
    hold: num('hold'),
    reach: num('reach'),
    edge: num('edge'),
    life: num('life'),
    sides: r.sides === 'both' || r.sides === 'next' ? r.sides : d.sides,
    cols: num('cols', true),
    line: num('line'),
    dark: num('dark'),
    glass: typeof r.glass === 'boolean' ? r.glass : d.glass,
    seed: num('seed', true),
  };
}

// ---- a tile's blinking ------------------------------------------------------------------

/** A number in [0, 1) for a tile's knot: the same one every time it is asked. */
function hash(col: number, row: number, knot: number, seed: number): number {
  let x = Math.imul(col + 1, 374761393) ^ Math.imul(row + 7, 668265263) ^ Math.imul(knot + 3, 1274126177) ^ Math.imul(seed + 11, 69069);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  x = Math.imul(x, 2246822519);
  return ((x ^ (x >>> 13)) >>> 0) / 4294967296;
}

const ease = (u: number) => u * u * (3 - 2 * u);

/** How many times a tile changes its mind over the loop, for it to stay `life` seconds. */
export const peekKnots = (life: number) => Math.max(2, Math.round(PEEK_LOOP / (life * 0.72)));

/** A tile's noise at `t`, 0–1, the same again `PEEK_LOOP` seconds later. */
export function peekNoise(col: number, row: number, t: number, knots: number, seed: number): number {
  const v = ((t / PEEK_LOOP + hash(col, row, 99, seed)) % 1) * knots;
  const i = Math.floor(v);
  const a = hash(col, row, i % knots, seed);
  return a + (hash(col, row, (i + 1) % knots, seed) - a) * ease(v - i);
}

const DRAWS = 20000;
let quantiles: Float32Array | null = null;
/** The noise under which a tile is `share` of the time: its own distribution, drawn once. −1 never, 2 always. */
export function peekThreshold(share: number): number {
  if (share <= 0) return -1;
  if (share >= 1) return 2;
  if (!quantiles) {
    const random = mulberry32(5);
    quantiles = Float32Array.from({ length: DRAWS }, () => {
      const e = ease(random());
      const a = random();
      return a + (random() - a) * e;
    }).sort();
  }
  return quantiles[Math.min(DRAWS - 1, Math.floor(share * DRAWS))];
}

/**
 * The share of the time a column is on: nothing before `start`, `edge` at the
 * far side, slowly then fast in between. `reach` is the width it grows over,
 * so a `start` pushed past the page's near side fills it.
 */
export function peekShare(u: number, start: number, reach: number, edge: number): number {
  const x = (u - start) / Math.max(0.01, reach);
  return x <= 0 ? 0 : Math.min(1, edge * x ** 2.5);
}

// ---- when ----------------------------------------------------------------------------------

/** What the painter reads on the film: which one it is, its pace, and what each page lets through. */
export interface PeekPlan {
  made: PeekMade;
  /** Seconds a picture stays, its tiles coming in for the first `arrive`; then the tiles cover it in `take`. */
  hold: number;
  take: number;
  arrive: number;
  /** The page seen through each page's right edge; null on a carousel's last slide. */
  next: (number | null)[];
  /** The one seen on the left, on a carousel that shows both. */
  before: (number | null)[];
}

/** Where the tiles begin, `u` seconds into a page of the reel: off the edge, at their reach, then past the near side. */
export function peekStart(plan: Pick<PeekPlan, 'hold' | 'take' | 'arrive'>, peek: Pick<RecapPeek, 'reach' | 'edge'>, u: number): number {
  const at = 1 - peek.reach / 100;
  if (u < plan.arrive) return 1 + (at - 1) * ease(Math.max(0, u / plan.arrive));
  if (u < plan.hold) return at;
  // Far enough for every column to be on, the nearest too.
  const far = -(peek.reach / 100) * (100 / peek.edge) ** 0.4 - 0.02;
  return at + (far - at) * ease(Math.min(1, (u - plan.hold) / plan.take));
}

/** A reel's own length, seconds. */
export const peekSeconds = (peek: Pick<RecapPeek, 'hold'>, pictures: number) => (pictures > 1 ? pictures * (peek.hold + PEEK_TAKE) : ALONE);

/**
 * The film of a Peek, from `lead`: a page per picture. The carousel's pages
 * are its slides one after the other, each a loop — the stage plays one at a
 * time, a carousel exports each on its own; `carried` is how many of them the
 * carousel holds, whose last shows nothing behind it.
 */
export function peekPlan(peek: RecapPeek, layout: RecapLayout, clipLength: ClipLength, lead: number, seconds: number | null, carried: number): FilmPlan {
  const n = layout.pages.length;
  const reel = peek.made === 'reel';
  const last = (i: number) => i === n - 1 || i === carried - 1;
  const next = layout.pages.map((_, i) => (reel ? (n > 1 ? (i + 1) % n : null) : last(i) ? null : i + 1));
  const before = layout.pages.map((_, i) => (!reel && peek.sides === 'both' && i > 0 ? i - 1 : null));
  const own = peekSeconds(peek, n);
  const k = reel && seconds !== null ? seconds / own : 1;
  const one = !reel ? PEEK_LOOP : n > 1 ? (peek.hold + PEEK_TAKE) * k : own * k;
  const total = lead + one * n;
  const startOf = (i: number) => lead + i * one;
  const idOf = (i: number) => layout.pages[i].parts.find((p) => p.kind === 'cell')?.id;
  const windowsOf = (i: number, of: (play: ReturnType<typeof clipPlayOf>, length: number) => ClipWindow[]): [string, ClipWindow[]][] => {
    const id = idOf(i);
    const length = id ? clipLength(id) : null;
    return id && length && length > 0 ? [[id, of(clipPlayOf(clipLength.play?.(id)), length)]] : [];
  };
  // In the reel a clip plays from the first tile that shows it to the last one that does; every page carries them all.
  const film = new Map(
    !reel
      ? []
      : layout.pages.flatMap((_, i) =>
          windowsOf(i, (play, length) =>
            n < 2 ? [clipWindow(play, lead, total, length)] : i ? [clipWindow(play, startOf(i - 1), startOf(i + 1), length)] : seamWindows(play, length, { from: lead, gone: startOf(1), back: startOf(n - 1), to: total }),
          ),
        ),
  );
  const pages = layout.pages.map((page, i): PagePlan => {
    const start = startOf(i);
    const words = (role: string) => (page.parts.some((p) => p.kind === 'text' && p.role === role) ? { at: lead, dur: 0 } : null);
    const id = idOf(i);
    // On its slide, each clip that shows — its own, those behind — runs once round the slide's loop.
    const slide = () => new Map([before[i], i, next[i]].flatMap((j) => (j === null ? [] : windowsOf(j, (play, length) => [clipWindow(play, start, start + one, length)]))));
    return { start, length: one, heading: words('heading'), subheading: words('subheading'), cta: null, cells: new Map(id ? [[id, { at: start, dur: 0 }]] : []), clips: reel ? film : slide(), allOn: start, whole: true };
  });
  return { pages, total, peek: { made: peek.made, hold: peek.hold * k, take: PEEK_TAKE * k, arrive: Math.min(ARRIVE, peek.hold) * k, next, before } };
}

// ---- the carousel's files ---------------------------------------------------------------------

/** Whether a slide of the carousel is a VIDEO: a clip's own; a Peek's whose tiles blink, or whose clip plays under the grid. */
export function slideIsVideo(slide: CarouselSlide, layout: RecapLayout, resolved: ResolvedRecap, film: Pick<FilmPlan, 'peek'> | null): boolean {
  if (slide.kind === 'clip') return true;
  if (slide.kind !== 'page' || !film?.peek) return false;
  if (film.peek.next[slide.page] !== null || film.peek.before[slide.page] !== null) return true;
  const id = layout.pages[slide.page]?.parts.find((p) => p.kind === 'cell')?.id;
  const pic = resolved.slots.find((s) => s.id === id)?.picture;
  return pic?.kind === 'video' && (pic.duration ?? 0) > 0 && clipPlayOf(pic.play).mode !== 'still';
}

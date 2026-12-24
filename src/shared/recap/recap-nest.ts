/**
 * NEST, the nested pull-back (lab https://claude.ai/artifact/2DP6uBzyUGQ38k4RGxQpn9,
 * his yes 2026-12-10 to a Recap template; the build calls settled by the lab's
 * recommendations): each picture shrinks into a spot of the next as the camera
 * pulls back — or the camera dives into the spot — and every picture stays
 * inside the one around it, so the reel is recursive and loops on its first.
 *
 * - A step is ONE similarity map `z → A z + B` (complex numbers, page pixels):
 *   the inset `M` puts the whole inner picture, frame-shaped, at its spot.
 * - The camera at a step's progress `e` is `M^(1−e)` — a power of the map, so
 *   the zoom is log-linear (its speed felt evenly at every scale) and a tilt
 *   spirals for free.
 * - Where a picture lands: COLOUR (the host's spot closest to the landing
 *   picture's dominant colour, calm areas preferred by a weight), BY HAND (a
 *   spot and size per pair of pictures, kept in the document) or CHANCE.
 *
 * Pure and DOM-free: the settings, the camera, the time, the colour measure
 * over a small RGBA grid and the placement. The drawing is `recap-nest-paint.ts`.
 */

import type { ClipLength, ClipWindow, FilmPlan, PagePlan } from './recap-motion';
import { clipMoments, clipPlayOf, clipWindow, loopingWindow, type ClipPlay } from './recap-clip-play';
import type { RecapLayout } from './recap-layout';
import { NEST_FALLOFFS, NEST_SHAPES, type NestFalloff, type NestShape } from './recap-nest-edge';

export type NestDirection = 'pull' | 'dive';
export type NestEase = 'expo' | 'smooth' | 'linear';
export type NestPlace = 'colour' | 'hand' | 'chance';
export type NestBorder = 'white' | 'paper' | 'black';
export type NestLevels = 'all' | 'last';

/** A spot in a host: its centre as fractions of the frame, its size as a fraction of the frame's width. */
export interface NestSpot {
  x: number;
  y: number;
  s: number;
  /**
   * Its angle in degrees, clockwise, in (−180, 180] — only on a spot placed BY
   * HAND (lab 3): it replaces Tilt for that pair. Absent, the pair keeps Tilt.
   */
  r?: number;
}

export interface RecapNest {
  direction: NestDirection;
  /** Seconds of a move, and of the hold on each picture before it. */
  move: number;
  hold: number;
  ease: NestEase;
  /** The first picture holds the last: the reel loops. */
  loop: boolean;
  /** The inset's final size, % of the width. */
  size: number;
  /** Its opacity at the end of the move, %, and where in the move the fade starts, %. */
  opacity: number;
  fadeFrom: number;
  /** Insets inside insets, or the last one only. */
  levels: NestLevels;
  /** Degrees, alternating from one step to the next. */
  tilt: number;
  /** Page pixels (1080 wide). */
  border: number;
  borderColour: NestBorder;
  /** Corners, % of half the shorter side. */
  radius: number;
  shadow: number;
  /**
   * The inset's outline and its fade (`recap-nest-edge.ts`, lab 2): the
   * rectangle as it was, a circle or a diamond — settling during the move —
   * and a fade reaching `fade` % inward along `falloff`, leaving
   * `edgeOpacity` % of the picture at its very edge. Defaults are the hard
   * rectangle every Nest made before 2026-12-15 has.
   */
  shape: NestShape;
  fade: number;
  falloff: NestFalloff;
  edgeOpacity: number;
  place: NestPlace;
  colourBy: 'dominant' | 'mean';
  /** Prefer calm areas, 0 = colour only. */
  calm: number;
  /** Margin from the edges, % of the frame. */
  margin: number;
  /** Clear of a Reel's buttons (story format only). */
  safe: boolean;
  /** Draws chance again. */
  seed: number;
  /** Softens the magnified picture, page pixels at the move's start. */
  defocus: number;
  /** Motion blur, % of a 1/30 s shutter. */
  blur: number;
  /** Spots placed by hand, by pair: `${inner key}>${outer key}`. */
  hand: Record<string, NestSpot>;
}

export const DEFAULT_NEST: RecapNest = {
  direction: 'pull',
  move: 0.85,
  hold: 0.25,
  ease: 'smooth',
  loop: true,
  size: 14,
  opacity: 100,
  fadeFrom: 60,
  levels: 'all',
  tilt: 0,
  border: 0,
  borderColour: 'white',
  radius: 0,
  shadow: 0,
  shape: 'rect',
  fade: 0,
  falloff: 'smooth',
  edgeOpacity: 0,
  place: 'colour',
  colourBy: 'dominant',
  calm: 20,
  margin: 6,
  safe: true,
  seed: 0,
  defocus: 6,
  blur: 30,
  hand: {},
};

/** Each number's range — the inspector's sliders and the reading's clamps. */
export const NEST_RANGES = {
  move: [0.3, 3],
  hold: [0, 2],
  size: [4, 45],
  opacity: [0, 100],
  fadeFrom: [0, 95],
  tilt: [0, 15],
  border: [0, 16],
  radius: [0, 30],
  shadow: [0, 100],
  fade: [0, 100],
  edgeOpacity: [0, 100],
  calm: [0, 100],
  margin: [0, 20],
  seed: [0, 9999],
  defocus: [0, 24],
  blur: [0, 100],
} as const satisfies Record<string, readonly [number, number]>;

export const SPOT_RANGE = { min: 0.03, max: 0.9 } as const;
const HAND_MAX = 400;

const num = (v: unknown, [min, max]: readonly [number, number], fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback);
const oneOf = <T extends string>(v: unknown, all: readonly T[], fallback: T): T => (typeof v === 'string' && (all as readonly string[]).includes(v) ? (v as T) : fallback);

/**
 * A spot's centre kept so the whole inset stays inside the frame. Given an
 * angle `r` (degrees) and the frame's `aspect` (height / width), it is the
 * TURNED inset that stays inside: shrunk if it cannot fit even centred, its
 * centre pushed in (lab 3: the turned outline butts against the edge).
 */
export function clampSpot(x: number, y: number, s: number, r?: number, aspect = 1): NestSpot {
  if (r === undefined) {
    const size = Math.min(SPOT_RANGE.max, Math.max(SPOT_RANGE.min, s));
    const h = size / 2;
    return { x: Math.min(1 - h, Math.max(h, x)), y: Math.min(1 - h, Math.max(h, y)), s: size };
  }
  const turn = wrapTurn(r);
  const size = Math.min(SPOT_RANGE.max, turnMaxSize(turn, aspect), Math.max(SPOT_RANGE.min, s));
  const { ex, ey } = turnedExtent(size, turn, aspect);
  return { x: Math.min(1 - ex, Math.max(ex, x)), y: Math.min(1 - ey, Math.max(ey, y)), s: size, r: turn };
}

// ---- an angle by hand (lab 3, his yes 2026-12-20) ---------------------------------

/** Where a turn by hand is pulled to, within `TURN_MAGNET` degrees. */
export const TURN_MAGNETS = [-180, -90, 0, 90, 180] as const;
export const TURN_MAGNET = 3;
/** The step a turn takes with Shift held, in degrees. */
export const TURN_STEP = 15;

/** An angle in degrees brought into (−180, 180], a tenth of a degree at most. */
export function wrapTurn(d: number): number {
  const v = (((d + 180) % 360) + 360) % 360 - 180;
  const w = v === -180 ? 180 : v;
  const t = Math.round(w * 10) / 10;
  return t === -180 ? 180 : t === 0 ? 0 : t;
}

/** A turn as the hand gives it: whole degrees pulled to 0, ±90 and 180 nearby — or, with Shift, steps of 15°. */
export function snapTurn(d: number, shift = false): number {
  const w = wrapTurn(d);
  if (shift) return wrapTurn(Math.round(w / TURN_STEP) * TURN_STEP);
  for (const m of TURN_MAGNETS) if (Math.abs(w - m) <= TURN_MAGNET) return wrapTurn(m);
  return wrapTurn(Math.round(w));
}

/** Half the turned inset's extent, as fractions of the frame's width (`ex`) and height (`ey`); `aspect` = height / width. */
export function turnedExtent(s: number, r: number, aspect: number): { ex: number; ey: number } {
  const t = (r * Math.PI) / 180;
  const c = Math.abs(Math.cos(t));
  const n = Math.abs(Math.sin(t));
  return { ex: (s * (c + n * aspect)) / 2, ey: (s * (n / aspect + c)) / 2 };
}

/** The largest inset that fits the frame turned by `r` degrees. */
export function turnMaxSize(r: number, aspect: number): number {
  const t = (r * Math.PI) / 180;
  const c = Math.abs(Math.cos(t));
  const n = Math.abs(Math.sin(t));
  return Math.min(1 / (c + n * aspect), 1 / (n / aspect + c));
}

/** Whether an inset of size `s` fits the frame turned by `r` — a turn the hand asks that cannot is refused. */
export const turnFits = (s: number, r: number, aspect: number) => s <= turnMaxSize(r, aspect) + 1e-9;

export function readNest(raw: unknown): RecapNest {
  const r = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_NEST;
  const hand: Record<string, NestSpot> = {};
  if (r.hand && typeof r.hand === 'object' && !Array.isArray(r.hand)) {
    for (const [k, v] of Object.entries(r.hand as Record<string, unknown>).slice(0, HAND_MAX)) {
      if (k.length > 600 || !v || typeof v !== 'object') continue;
      const s = v as Record<string, unknown>;
      if (typeof s.x !== 'number' || typeof s.y !== 'number' || typeof s.s !== 'number' || ![s.x, s.y, s.s].every(Number.isFinite)) continue;
      // The turned box is kept inside when it is drawn, on the frame of the day (`recap-nest-paint.ts`).
      const spot = clampSpot(s.x, s.y, s.s);
      hand[k] = typeof s.r === 'number' && Number.isFinite(s.r) ? { ...spot, r: wrapTurn(s.r) } : spot;
    }
  }
  const R = NEST_RANGES;
  return {
    direction: oneOf(r.direction, ['pull', 'dive'] as const, d.direction),
    move: num(r.move, R.move, d.move),
    hold: num(r.hold, R.hold, d.hold),
    ease: oneOf(r.ease, ['expo', 'smooth', 'linear'] as const, d.ease),
    loop: typeof r.loop === 'boolean' ? r.loop : d.loop,
    size: num(r.size, R.size, d.size),
    opacity: num(r.opacity, R.opacity, d.opacity),
    fadeFrom: num(r.fadeFrom, R.fadeFrom, d.fadeFrom),
    levels: oneOf(r.levels, ['all', 'last'] as const, d.levels),
    tilt: num(r.tilt, R.tilt, d.tilt),
    border: num(r.border, R.border, d.border),
    borderColour: oneOf(r.borderColour, ['white', 'paper', 'black'] as const, d.borderColour),
    radius: num(r.radius, R.radius, d.radius),
    shadow: num(r.shadow, R.shadow, d.shadow),
    shape: oneOf(r.shape, NEST_SHAPES, d.shape),
    fade: num(r.fade, R.fade, d.fade),
    falloff: oneOf(r.falloff, NEST_FALLOFFS, d.falloff),
    edgeOpacity: num(r.edgeOpacity, R.edgeOpacity, d.edgeOpacity),
    place: oneOf(r.place, ['colour', 'hand', 'chance'] as const, d.place),
    colourBy: oneOf(r.colourBy, ['dominant', 'mean'] as const, d.colourBy),
    calm: num(r.calm, R.calm, d.calm),
    margin: num(r.margin, R.margin, d.margin),
    safe: typeof r.safe === 'boolean' ? r.safe : d.safe,
    seed: Math.round(num(r.seed, R.seed, d.seed)),
    defocus: num(r.defocus, R.defocus, d.defocus),
    blur: num(r.blur, R.blur, d.blur),
    hand,
  };
}

/** The key a hand placement is kept under: the pair of pictures, so it follows them through a reorder. */
export const pairKey = (inner: string, outer: string) => `${inner}>${outer}`;

// ---- similarity maps as complex affine maps -----------------------------------

export type Cx = readonly [number, number];
/** `z → A z + B`. */
export interface Sim {
  A: Cx;
  B: Cx;
}

export const IDENTITY: Sim = { A: [1, 0], B: [0, 0] };
const mul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const div = (a: Cx, b: Cx): Cx => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
const add = (a: Cx, b: Cx): Cx => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Cx, b: Cx): Cx => [a[0] - b[0], a[1] - b[1]];
const pow = (a: Cx, u: number): Cx => {
  const r = Math.hypot(a[0], a[1]) ** u;
  const t = Math.atan2(a[1], a[0]) * u;
  return [r * Math.cos(t), r * Math.sin(t)];
};
/** `P ∘ Q`: Q first. */
export const compose = (P: Sim, Q: Sim): Sim => ({ A: mul(P.A, Q.A), B: add(mul(P.A, Q.B), P.B) });
export const scaleOf = (s: Sim) => Math.hypot(s.A[0], s.A[1]);
export const apply = (s: Sim, z: Cx): Cx => add(mul(s.A, z), s.B);

/** The inset: the whole `W × H` frame, scaled by the spot's size and turned by `tilt` radians, centred on the spot. */
export function insetMap(spot: NestSpot, tilt: number, W: number, H: number): Sim {
  const m: Cx = [spot.s * Math.cos(tilt), spot.s * Math.sin(tilt)];
  return { A: m, B: sub([spot.x * W, spot.y * H], mul(m, [W / 2, H / 2])) };
}

/** The camera at a step's progress `e` (0: the inner picture fills the frame, 1: the outer one does): `M^(e−1)`. */
export function cameraAt(M: Sim, e: number): Sim {
  const a = div([1, 0], M.A);
  const b = div([-M.B[0], -M.B[1]], M.A);
  const u = 1 - e;
  const au = pow(a, u);
  const dm = sub(a, [1, 0]);
  return { A: au, B: Math.hypot(dm[0], dm[1]) < 1e-9 ? [b[0] * u, b[1] * u] : mul(b, div(sub(au, [1, 0]), dm)) };
}

// ---- time ------------------------------------------------------------------------

export const NEST_EASE: Record<NestEase, (u: number) => number> = {
  expo: (u) => (u >= 1 ? 1 : (1 - 2 ** (-10 * u)) / (1 - 2 ** -10)),
  smooth: (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2),
  linear: (u) => u,
};

/** How many moves `n` pictures make. */
export const nestSteps = (n: number, loop: boolean) => (n < 2 ? 0 : loop ? n : n - 1);

/**
 * The CHAIN: which of the recap's pictures (in their order, the order they are
 * seen) sits at each depth — chain[j] is drawn inside chain[j + 1]. Pulling
 * back, a picture sits inside the next; diving in, the next sits inside it.
 */
export function nestChain(n: number, direction: NestDirection, loop: boolean): number[] {
  if (direction === 'pull') return Array.from({ length: n }, (_, j) => j);
  return Array.from({ length: n }, (_, j) => (loop ? (n - j) % n : n - 1 - j));
}

/** Where the camera is: step `k` of the chain (chain[k] inside chain[k + 1]), at progress `e`. */
export interface NestState {
  k: number;
  e: number;
}

/**
 * The state on the `p`-th picture's page (pictures in their seen order), `u`
 * (0 → 1) through its move. A page opens HOLDING its picture whole.
 */
export function nestState(p: number, u: number, n: number, nest: Pick<RecapNest, 'direction' | 'loop' | 'ease'>): NestState | null {
  const s = nestSteps(n, nest.loop);
  if (!s) return null;
  const ease = NEST_EASE[nest.ease];
  const v = Math.min(1, Math.max(0, u));
  if (nest.direction === 'pull') return !nest.loop && p >= n - 1 ? { k: n - 2, e: 1 } : { k: Math.min(p, s - 1), e: ease(v) };
  return !nest.loop && p >= n - 1 ? { k: 0, e: 0 } : { k: s - 1 - Math.min(p, s - 1), e: ease(1 - v) };
}

/** The step whose inset lies inside the picture held whole (e at 0 or 1), the one a hand places; −1 when none. */
export function placeableStep(st: NestState | null, n: number, loop: boolean): number {
  if (!st) return -1;
  if (st.e >= 1) return st.k;
  if (st.e <= 0) return st.k - 1 >= 0 ? st.k - 1 : loop ? n - 1 : -1;
  return -1;
}

/**
 * The film of a Nest: a page per picture in its seen order, `hold` then
 * `move` seconds; the move's span is kept as the page's cell span, so a length
 * set by the author, an opener and the beat move it like any other.
 */
export function nestPlan(nest: Pick<RecapNest, 'hold' | 'move' | 'loop' | 'direction'>, layout: RecapLayout, clipLength: ClipLength = () => null): FilmPlan {
  const n = layout.pages.length;
  const L = nest.hold + nest.move;
  const moves = nestSteps(n, nest.loop);
  // What the clips' own times add to the Nest's even pace — nothing, to the bit, when none has one.
  let extra = 0;
  const pages: PagePlan[] = layout.pages.map((page, i) => {
    const start = i * L + extra;
    const moving = i < moves;
    const id = page.parts.find((p) => p.kind === 'cell')?.id;
    const len = id ? clipLength(id) : null;
    const play = id && len !== null && len > 0 ? clipPlayOf(clipLength.play?.(id)) : null;
    // A clip's own time on screen: its move is the Nest's, its hold what is left of it.
    const own = play?.onScreen ?? null;
    const length = own !== null ? Math.max(0.5, own) : moving ? L : Math.max(0.5, nest.hold);
    const move = !moving ? 0 : own !== null ? Math.min(nest.move, length) : nest.move;
    const hold = own !== null ? length - move : nest.hold;
    const cells = new Map<string, { at: number; dur: number }>();
    for (const part of page.parts) if (part.kind === 'cell') cells.set(part.id, moving ? { at: start + hold, dur: move } : { at: start, dur: 0 });
    const heading = page.parts.some((p) => p.kind === 'text' && p.role === 'heading') ? { at: start, dur: Math.min(0.4, Math.max(0.1, hold)) } : null;
    const subheading = page.parts.some((p) => p.kind === 'text' && p.role === 'subheading') ? { at: start, dur: Math.min(0.4, Math.max(0.1, hold)) } : null;
    if (own !== null && moving) extra += length - L;
    return { start, length, heading, subheading, cta: null, cells, clips: new Map(), allOn: start };
  });
  const total = pages.length ? pages[pages.length - 1].start + pages[pages.length - 1].length : 0.5;
  return withNestClips({ pages, total: Math.max(0.5, total) }, nest, layout, clipLength);
}

/** A clip's passage over the film: `from` → `to` it moves, `core` the part of it that is not spent as an inset. */
export interface NestPassage {
  from: number;
  to: number;
  core: { from: number; to: number };
}

/**
 * When the clip of page `j` moves, read off the pages as they are laid
 * (`clipMoments`). Pulling back, a picture is uncovered by the move before
 * its page and is the inset of the page after; diving in, it is the inset of
 * the page before — from the move that lands on it — and gone after its own.
 * In a loop the pages go round: a passage may start before the film or end
 * after it (`withNestClips` lays its other turns).
 */
export function nestPassage(pages: readonly PagePlan[], layout: RecapLayout, nest: Pick<RecapNest, 'loop' | 'direction'>, j: number, play: ClipPlay): NestPassage {
  const n = pages.length;
  const loop = nest.loop && n > 1;
  const turn = pages[n - 1].start + pages[n - 1].length - pages[0].start;
  // Page `i` of the endless film: null past an end that does not loop.
  const at = (i: number) => {
    if (!loop && (i < 0 || i >= n)) return null;
    const k = ((i % n) + n) % n;
    const d = ((i - k) / n) * turn;
    const p = pages[k];
    const id = layout.pages[k]?.parts.find((x) => x.kind === 'cell')?.id;
    const span = id ? p.cells.get(id) : undefined;
    const end = p.start + p.length + d;
    return { start: p.start + d, end, moveAt: span && span.dur > 0 ? span.at + d : end };
  };
  const dive = nest.direction === 'dive';
  const m = clipMoments(play, dive);
  const own = at(j)!;
  const before = at(j - 1);
  const core = { from: m.revealed && before ? before.moveAt : own.start, to: m.shrinking ? own.end : own.moveAt };
  if (!m.nested) return { from: core.from, to: core.to, core };
  if (dive) return { from: before ? (at(j - 2)?.moveAt ?? before.start) : core.from, to: core.to, core };
  return { from: core.from, to: at(j + 1)?.end ?? core.to, core };
}

/**
 * The film with every clip's windows, by slot, on EVERY page: a Nest shows a
 * picture before and after its own page (the host being revealed, the inset
 * left behind). In a loop a passage that crosses the film's seam is laid at
 * both ends, so the clip runs on when the film comes round; where two turns
 * overlap the later one answers, hence the order.
 */
export function withNestClips(film: FilmPlan, nest: Pick<RecapNest, 'loop' | 'direction'>, layout: RecapLayout, clipLength: ClipLength): FilmPlan {
  const pages = film.pages;
  const clips = new Map<string, ClipWindow[]>();
  layout.pages.forEach((page, j) => {
    const id = page.parts.find((p) => p.kind === 'cell')?.id;
    const len = id && pages[j] ? clipLength(id) : null;
    if (!id || len === null || !(len > 0)) return;
    const play = clipPlayOf(clipLength.play?.(id));
    const p = nestPassage(pages, layout, nest, j, play);
    const inset = p.from < p.core.from || p.to > p.core.to;
    const w = inset ? loopingWindow(play, p.from, p.to, p.core, len) : clipWindow(play, p.from, p.to, len);
    const laid = [w];
    if (nest.loop && pages.length > 1) {
      const start = pages[0].start;
      const last = pages[pages.length - 1];
      const end = last.start + last.length;
      const turn = end - start;
      if (w.from + turn < end - 1e-6) laid.unshift({ ...w, from: w.from + turn, to: w.to + turn });
      if (w.to - turn > start + 1e-6) laid.push({ ...w, from: w.from - turn, to: w.to - turn });
    }
    clips.set(id, laid);
  });
  return { ...film, pages: pages.map((p) => ({ ...p, clips })) };
}

/** Where the film is at `t`: the page and how far through its move (the plan as laid, stretched or shifted). */
export function nestAt(film: FilmPlan, layout: RecapLayout, t: number): { p: number; u: number } {
  const pages = film.pages;
  if (!pages.length) return { p: 0, u: 0 };
  let p = 0;
  for (let i = 0; i < pages.length; i++) if (t >= pages[i].start) p = i;
  const id = layout.pages[p]?.parts.find((x) => x.kind === 'cell')?.id;
  const span = id ? pages[p].cells.get(id) : undefined;
  if (!span || span.dur <= 0) return { p, u: 0 };
  return { p, u: Math.min(1, Math.max(0, (t - span.at) / span.dur)) };
}

// ---- colour, measured on a small grid --------------------------------------------

/** The grid a picture is measured on: 32 wide, as tall as the frame. */
export const GRID_W = 32;
export const gridHeight = (W: number, H: number) => Math.max(10, Math.round((GRID_W * H) / W));

export type Lab = readonly [number, number, number];

const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** sRGB bytes to OKLab (L 0–1). */
export function oklab(r: number, g: number, b: number): Lab {
  const R = lin(r);
  const G = lin(g);
  const B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** A picture measured: summed-area tables of L, a, b and their squares; its mean and dominant colours; its mean as CSS. */
export interface NestGrid {
  gw: number;
  gh: number;
  sat: [Float64Array, Float64Array, Float64Array, Float64Array];
  mean: Lab;
  dominant: Lab;
  css: string;
}

export function measureGrid(rgba: ArrayLike<number>, gw: number, gh: number): NestGrid {
  const W1 = gw + 1;
  const sat = [0, 1, 2, 3].map(() => new Float64Array(W1 * (gh + 1))) as NestGrid['sat'];
  const pts: Lab[] = [];
  let rs = 0;
  let gs = 0;
  let bs = 0;
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const i = (y * gw + x) * 4;
      const L = oklab(rgba[i], rgba[i + 1], rgba[i + 2]);
      pts.push(L);
      rs += rgba[i];
      gs += rgba[i + 1];
      bs += rgba[i + 2];
      const v = [L[0], L[1], L[2], L[0] ** 2 + L[1] ** 2 + L[2] ** 2];
      for (let q = 0; q < 4; q++) sat[q][(y + 1) * W1 + x + 1] = v[q] + sat[q][y * W1 + x + 1] + sat[q][(y + 1) * W1 + x] - sat[q][y * W1 + x];
    }
  }
  const N = Math.max(1, gw * gh);
  const tot = (q: number) => sat[q][gh * W1 + gw];
  return {
    gw,
    gh,
    sat,
    mean: [tot(0) / N, tot(1) / N, tot(2) / N],
    dominant: dominantOf(pts),
    css: `rgb(${Math.round(rs / N)},${Math.round(gs / N)},${Math.round(bs / N)})`,
  };
}

/**
 * The dominant colour: the largest of five k-means clusters in OKLab, weighted
 * by chroma, so a grey mass does not win by default (a flower reads orange,
 * not its grey-green average).
 */
export function dominantOf(pts: readonly Lab[]): Lab {
  if (!pts.length) return [0.5, 0, 0];
  const K = 5;
  const byL = [...pts].sort((p, q) => p[0] - q[0]);
  let cs: number[][] = Array.from({ length: K }, (_, k) => [...byL[Math.floor(((k + 0.5) / K) * byL.length)]]);
  const label = new Array<number>(pts.length).fill(0);
  for (let it = 0; it < 10; it++) {
    pts.forEach((p, i) => {
      let b = 0;
      let bd = Infinity;
      cs.forEach((c, k) => {
        const dd = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (dd < bd) [bd, b] = [dd, k];
      });
      label[i] = b;
    });
    const acc = cs.map(() => [0, 0, 0, 0]);
    pts.forEach((p, i) => {
      const a = acc[label[i]];
      a[0] += p[0];
      a[1] += p[1];
      a[2] += p[2];
      a[3]++;
    });
    cs = acc.map((a, k) => (a[3] ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : cs[k]));
  }
  const count = cs.map(() => 0);
  label.forEach((k) => count[k]++);
  let best = 0;
  let bw = -1;
  cs.forEach((c, k) => {
    const w = count[k] * (0.35 + Math.min(1, Math.hypot(c[1], c[2]) / 0.08));
    if (w > bw) [bw, best] = [w, k];
  });
  return [cs[best][0], cs[best][1], cs[best][2]];
}

const rsum = (g: NestGrid, q: number, x0: number, y0: number, x1: number, y1: number) => {
  const W1 = g.gw + 1;
  const s = g.sat[q];
  return s[y1 * W1 + x1] - s[y0 * W1 + x1] - s[y1 * W1 + x0] + s[y0 * W1 + x0];
};

/** The mean colour of a spot of a host. */
export function spotColour(g: NestGrid, spot: NestSpot): Lab {
  const x0 = Math.max(0, Math.floor((spot.x - spot.s / 2) * g.gw));
  const y0 = Math.max(0, Math.floor((spot.y - spot.s / 2) * g.gh));
  const x1 = Math.min(g.gw, Math.max(x0 + 1, Math.round((spot.x + spot.s / 2) * g.gw)));
  const y1 = Math.min(g.gh, Math.max(y0 + 1, Math.round((spot.y + spot.s / 2) * g.gh)));
  const A = (x1 - x0) * (y1 - y0);
  return [rsum(g, 0, x0, y0, x1, y1) / A, rsum(g, 1, x0, y0, x1, y1) / A, rsum(g, 2, x0, y0, x1, y1) / A];
}

export interface SpotRules {
  /** The inset's size, fraction of the width. */
  size: number;
  /** Fractions of the frame kept clear at the edges, top and bottom. */
  margin: number;
  top: number;
  bottom: number;
  /** 0–100: how much a calm (flat) area is preferred over the closest colour. */
  calm: number;
}

/** The rules a recap's settings give, with a Reel's buttons kept clear in the story format. */
export function spotRules(nest: RecapNest, story: boolean): SpotRules {
  const m = nest.margin / 100;
  const safe = nest.safe && story;
  return { size: nest.size / 100, margin: m, top: safe ? Math.max(m, 0.12) : m, bottom: safe ? Math.max(m, 0.16) : m, calm: nest.calm };
}

export interface Candidate {
  x: number;
  y: number;
  dE: number;
  score: number;
}

/** Every spot of the inset's size inside the margins, scored: colour distance, and roughness weighed by `calm`. */
export function candidates(g: NestGrid, target: Lab, rules: SpotRules): Candidate[] {
  const rw = Math.max(1, Math.round(rules.size * g.gw));
  const rh = Math.max(1, Math.round(rules.size * g.gh));
  const x0 = Math.ceil(rules.margin * g.gw);
  const x1 = Math.max(x0, Math.floor(g.gw - rules.margin * g.gw) - rw);
  const y0 = Math.ceil(rules.top * g.gh);
  const y1 = Math.max(y0, Math.floor(g.gh - rules.bottom * g.gh) - rh);
  const out: Candidate[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (x + rw > g.gw || y + rh > g.gh) continue;
      const A = rw * rh;
      const L = rsum(g, 0, x, y, x + rw, y + rh) / A;
      const a = rsum(g, 1, x, y, x + rw, y + rh) / A;
      const b = rsum(g, 2, x, y, x + rw, y + rh) / A;
      const sq = rsum(g, 3, x, y, x + rw, y + rh) / A;
      const std = Math.sqrt(Math.max(0, sq - (L * L + a * a + b * b)));
      const dE = Math.hypot(L - target[0], a - target[1], b - target[2]);
      out.push({ x: (x + rw / 2) / g.gw, y: (y + rh / 2) / g.gh, dE, score: dE / 0.25 + (rules.calm / 100) * ((2 * std) / 0.12) });
    }
  }
  return out;
}

const rng = (seed: number) => {
  let s = (Math.abs(seed | 0) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
export const hashOf = (str: string) => {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
};

/** Where a picture lands by colour: the best-scored spot; the centre when the host leaves no room. */
export function colourSpot(host: NestGrid, target: Lab, rules: SpotRules): NestSpot {
  const cs = candidates(host, target, rules);
  if (!cs.length) return clampSpot(0.5, 0.5, rules.size);
  let best = cs[0];
  for (const c of cs) if (c.score < best.score) best = c;
  return clampSpot(best.x, best.y, rules.size);
}

/** Where a picture lands by chance: one of the spots inside the margins, drawn from the pair and the seed. */
export function chanceSpot(host: NestGrid, rules: SpotRules, key: string, seed: number): NestSpot {
  const cs = candidates(host, [0.5, 0, 0], rules);
  if (!cs.length) return clampSpot(0.5, 0.5, rules.size);
  const c = cs[Math.floor(rng(hashOf(key) + seed * 7919)() * cs.length)];
  return clampSpot(c.x, c.y, rules.size);
}

/** A step's tilt in radians: the setting, alternating left and right, a little different at each pair. */
export function tiltOf(tilt: number, k: number, key: string): number {
  if (!tilt) return 0;
  return ((tilt * Math.PI) / 180) * (k % 2 ? -1 : 1) * (0.55 + 0.45 * rng(hashOf(key) + 7)());
}

/**
 * A step's angle in radians: the pair's own angle when it was turned by hand
 * (By hand only — Colour and Chance have Tilt alone), else Tilt.
 */
export function nestTurn(nest: Pick<RecapNest, 'place' | 'hand' | 'tilt'>, k: number, key: string): number {
  const r = nest.place === 'hand' ? nest.hand[key]?.r : undefined;
  return r === undefined ? tiltOf(nest.tilt, k, key) : (r * Math.PI) / 180;
}

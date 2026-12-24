/**
 * A Nest DRAWN (`recap-nest.ts` is its model): the chain of pictures under
 * the camera, each level clipped to its inset, as deep as an inset stays
 * larger than a pixel and a half; the magnified picture softened, the move
 * blurred over a shutter. The stage, the strip and every export call this
 * through `paintRecap`, so what the stage shows is what a file holds.
 *
 * Where a picture lands is measured on its host's pixels (a 32-wide grid of
 * the host as it is framed), so a placement waits for the host's print: a
 * picture not in hand is a dark frame and lands at the centre until it is.
 * Grids and spots are kept per print, never per frame (`performance.md`).
 */

import type { Ctx2D, Drawable, PaintSources } from './recap-paint';
import type { RecapDoc, RecapPicture } from './recap-doc';
import type { RecapLayout } from './recap-layout';
import { clipTime, type FilmPlan } from './recap-motion';
import type { ResolvedRecap } from './recap-slots';
import { framedDraw, type Frame } from './recap-frame';
import {
  GRID_W,
  cameraAt,
  chanceSpot,
  clampSpot,
  colourSpot,
  compose,
  gridHeight,
  insetMap,
  measureGrid,
  nestAt,
  nestChain,
  nestState,
  nestTurn,
  pairKey,
  placeableStep,
  scaleOf,
  spotRules,
  type Lab,
  type NestGrid,
  type NestSpot,
  type NestState,
  type Sim,
} from './recap-nest';
import { holdsSharp } from './recap-rate';
import { edgeGeometry, edgeMorph, edgePolygon, fillEdgeMask, type EdgeGeometry, type EdgeSettings } from './recap-nest-edge';

const GROUND = '#100f0d';
const MISSING = '#1b1813';
const BORDERS = { white: '#ffffff', black: '#111111', paper: '#f4f0e7' } as const;
/**
 * Sub-frames of the motion blur: eight in a file; four on the editor's stage at
 * rest (a scrub, the strip). While the stage PLAYS a second render per frame
 * already cost a phone (`check-perf.mjs recap-nest` at ×4: p95 83 ms against
 * 50 without), so the shutter is made of the frames the stage shows anyway: each
 * one laid over the last at a weight from the time between them (`playTrail`).
 */
const BLUR_FRAMES = { still: 4, file: 8 } as const;

/** The playing stage's trail: the last frame laid, at which film time and weight, on which canvas size. */
let trail: { t: number; a: number; w: number; h: number } | null = null;

/**
 * The motion blur while the stage plays, at the cost of one render: the frame is
 * laid over the frames before it at weight `a`, an exponential shutter whose mean
 * delay (`dt (1 − a) / a`) is a box shutter's (`shut / 2`) — so `a = 2dt / (2dt + shut)`.
 * A jump (a seek, a loop, a dropped second) or a still camera starts it again sharp;
 * the same moment painted again (a clip running faster than a held film) keeps its weight.
 */
function playTrail(g: Ctx2D, base: Matrix, sc: Scene, st: NestState | null, t: number, shut: number, moving: boolean): void {
  const cw = g.canvas.width;
  const ch = g.canvas.height;
  const tmp = moving ? scratch('frame', cw, ch) : null;
  const acc = moving ? scratch('trail', cw, ch) : null;
  if (!tmp || !acc) {
    trail = null;
    render(g, base, sc, st);
    return;
  }
  const dt = trail && trail.w === cw && trail.h === ch ? t - trail.t : -1;
  const a = dt === 0 && trail ? trail.a : dt > 0 && dt < 0.25 ? Math.min(1, (2 * dt) / (2 * dt + shut)) : 1;
  tmp.g.setTransform(1, 0, 0, 1, 0, 0);
  tmp.g.globalAlpha = 1;
  render(tmp.g, base, sc, st);
  acc.g.setTransform(1, 0, 0, 1, 0, 0);
  acc.g.globalAlpha = a;
  acc.g.drawImage(tmp.canvas, 0, 0);
  acc.g.globalAlpha = 1;
  trail = { t, a, w: cw, h: ch };
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(acc.canvas, 0, 0);
  g.restore();
}

type Matrix = [number, number, number, number, number, number];

// ---- what is measured, kept per print ---------------------------------------------

const grids = new WeakMap<object, Map<string, NestGrid>>();

/** The host as it is framed, measured on a small grid; null when the canvas cannot read it back. */
function gridOf(d: Drawable, frame: Frame | undefined, W: number, H: number): NestGrid | null {
  const key = `${W}x${H}|${frame ? `${frame.x},${frame.y},${frame.zoom},${frame.rotate ?? 0}` : '-'}`;
  let kept = grids.get(d.image as object);
  const hit = kept?.get(key);
  if (hit) return hit;
  const gw = GRID_W;
  const gh = gridHeight(W, H);
  const c = scratch('grid', gw, gh);
  if (!c) return null;
  c.g.setTransform(1, 0, 0, 1, 0, 0);
  c.g.clearRect(0, 0, gw, gh);
  cover(c.g, d, gw, gh, frame);
  let grid: NestGrid;
  try {
    grid = measureGrid(c.g.getImageData(0, 0, gw, gh).data, gw, gh);
  } catch {
    return null;
  }
  if (!kept) grids.set(d.image as object, (kept = new Map()));
  kept.set(key, grid);
  return grid;
}

/**
 * A picture's dominant colour as the Nest measures it — the grid placement
 * reads, so an order proposed by colour and a placement by colour agree on
 * what a picture's colour IS. Null when the canvas cannot read it back.
 */
export function nestDominant(d: Drawable, frame: Frame | undefined, W: number, H: number): Lab | null {
  return gridOf(d, frame, W, H)?.dominant ?? null;
}

const spots = new WeakMap<NestGrid, Map<string, NestSpot>>();
const ids = new WeakMap<NestGrid, number>();
let nextId = 1;
const idOf = (g: NestGrid) => ids.get(g) ?? (ids.set(g, nextId), nextId++);

// ---- scratch canvases -------------------------------------------------------------

type Scratch = { canvas: OffscreenCanvas; g: OffscreenCanvasRenderingContext2D };
const scratches = new Map<string, Scratch>();

function scratch(name: string, w: number, h: number): Scratch | null {
  if (typeof OffscreenCanvas === 'undefined') return null;
  let s = scratches.get(name);
  if (!s) {
    const canvas = new OffscreenCanvas(Math.max(1, w), Math.max(1, h));
    const g = canvas.getContext('2d', { willReadFrequently: name === 'grid' });
    if (!g) return null;
    scratches.set(name, (s = { canvas, g }));
  } else if (s.canvas.width !== w || s.canvas.height !== h) {
    s.canvas.width = Math.max(1, w);
    s.canvas.height = Math.max(1, h);
  }
  return s;
}

let filterOk: boolean | null = null;
/** Whether a 2D canvas blurs through `filter` (Safari before 18 does not: the softening then goes through a smaller copy). */
function canFilter(): boolean {
  if (filterOk !== null) return filterOk;
  try {
    const g = new OffscreenCanvas(1, 1).getContext('2d');
    if (!g) return (filterOk = false);
    g.filter = 'blur(2px)';
    filterOk = g.filter === 'blur(2px)';
  } catch {
    filterOk = false;
  }
  return filterOk;
}

// ---- the scene ----------------------------------------------------------------------

/** The pictures a Nest shows, in the order they are seen: its pages' cells. */
export function nestPictures(layout: RecapLayout, resolved: ResolvedRecap): RecapPicture[] {
  const slots = new Map(resolved.slots.map((s) => [s.id, s]));
  return layout.pages.flatMap((page) => {
    const id = page.parts.find((p) => p.kind === 'cell')?.id;
    const pic = id ? slots.get(id)?.picture : null;
    return pic ? [pic] : [];
  });
}

interface Scene {
  doc: RecapDoc;
  W: number;
  H: number;
  /** Canvas pixels per page pixel. */
  px: number;
  /** The chain: the picture at each depth. */
  Q: RecapPicture[];
  src: PaintSources;
  insets: Map<number, Sim>;
  /** The clips' frames at this film time, by picture — drawn in place of their poster (`clipFrames`). */
  frames?: Map<string, Drawable>;
}

function sceneOf(doc: RecapDoc, layout: RecapLayout, resolved: ResolvedRecap, src: PaintSources, px: number): Scene | null {
  const page = layout.pages[0];
  if (!page) return null;
  const P = nestPictures(layout, resolved);
  const chain = nestChain(P.length, doc.nest.direction, doc.nest.loop);
  return { doc, W: page.width, H: page.height, px, Q: chain.map((i) => P[i]), src, insets: new Map() };
}

/** Where step `j`'s picture lands in the next one: by hand, by colour or by chance (`recap-nest.ts`). */
function spotOf(sc: Scene, j: number): NestSpot {
  const n = sc.Q.length;
  const inner = sc.Q[j];
  const outer = sc.Q[(j + 1) % n];
  const nest = sc.doc.nest;
  const key = pairKey(inner.key, outer.key);
  const hand = nest.place === 'hand' ? nest.hand[key] : undefined;
  // A pair turned by hand: the turned inset kept inside the frame it lands in today (a format changed since may be narrower).
  if (hand) return hand.r === undefined ? hand : clampSpot(hand.x, hand.y, hand.s, hand.r, sc.H / sc.W);
  const rules = spotRules(nest, sc.doc.format === 'story');
  const host = sc.src.still(outer.key);
  const hostGrid = host ? gridOf(host, outer.frame, sc.W, sc.H) : null;
  if (!hostGrid) return clampSpot(0.5, 0.5, rules.size);
  const guest = sc.src.still(inner.key);
  const guestGrid = guest ? gridOf(guest, inner.frame, sc.W, sc.H) : null;
  // Chance, or a step whose picture is not in hand yet (its colour unknown): no colour to match.
  const byChance = nest.place === 'chance';
  if (!byChance && !guestGrid) return clampSpot(0.5, 0.5, rules.size);
  const memo = `${key}|${byChance ? `c${nest.seed}` : `${nest.colourBy}${guestGrid ? idOf(guestGrid) : 0}`}|${rules.size},${rules.margin},${rules.top},${rules.bottom},${rules.calm}`;
  let kept = spots.get(hostGrid);
  const hit = kept?.get(memo);
  if (hit) return hit;
  const spot = byChance ? chanceSpot(hostGrid, rules, key, nest.seed) : colourSpot(hostGrid, nest.colourBy === 'dominant' ? guestGrid!.dominant : guestGrid!.mean, rules);
  if (!kept) spots.set(hostGrid, (kept = new Map()));
  if (kept.size > 200) kept.clear();
  kept.set(memo, spot);
  return spot;
}

function insetOf(sc: Scene, j: number): Sim {
  const hit = sc.insets.get(j);
  if (hit) return hit;
  const n = sc.Q.length;
  const M = insetMap(spotOf(sc, j), nestTurn(sc.doc.nest, j, pairKey(sc.Q[j].key, sc.Q[(j + 1) % n].key)), sc.W, sc.H);
  sc.insets.set(j, M);
  return M;
}

/** A Nest's state at film time `t` (null with fewer than two pictures). */
function stateAt(doc: RecapDoc, layout: RecapLayout, film: FilmPlan, n: number, t: number): NestState | null {
  const at = nestAt(film, layout, t);
  return nestState(at.p, at.u, n, doc.nest);
}

// ---- drawing ------------------------------------------------------------------------

const times = (m: Matrix, s: Sim): Matrix => {
  const [a, b, c, d, e, f] = m;
  const [p, q] = s.A;
  const [t, u] = s.B;
  // (a b c d e f) · (p q −q p t u)
  return [a * p + c * q, b * p + d * q, -a * q + c * p, -b * q + d * p, a * t + c * u + e, b * t + d * u + f];
};
const setT = (g: Ctx2D, base: Matrix, T: Sim) => {
  const m = times(base, T);
  g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
};
const baseOf = (g: Ctx2D): Matrix => {
  const m = g.getTransform();
  return [m.a, m.b, m.c, m.d, m.e, m.f];
};

/** `d` covering the `W × H` frame at the origin, around its framing. */
function cover(g: Ctx2D, d: Drawable, W: number, H: number, frame: Frame | undefined): void {
  if (d.width <= 0 || d.height <= 0) return;
  const f = framedDraw(d.width, d.height, { x: 0, y: 0, w: W, h: H }, frame);
  if (!f.angle) {
    g.drawImage(d.image, f.win.sx, f.win.sy, f.win.sw, f.win.sh, 0, 0, W, H);
    return;
  }
  g.save();
  g.translate(f.cx, f.cy);
  g.rotate(f.angle);
  g.drawImage(d.image, f.win.sx, f.win.sy, f.win.sw, f.win.sh, -f.w / 2, -f.h / 2, f.w, f.h);
  g.restore();
}

function roundPath(g: Ctx2D, W: number, H: number, r: number): void {
  g.beginPath();
  if (r > 0 && 'roundRect' in g) g.roundRect(0, 0, W, H, r);
  else g.rect(0, 0, W, H);
}

/** The inset's outline (`recap-nest-edge.ts`) as a path in its `W × H` frame: a rounded box, or a diamond's polygon. */
function edgePath(g: Ctx2D, geo: EdgeGeometry, W: number, H: number): void {
  const cx = W / 2;
  const cy = H / 2;
  const poly = edgePolygon(geo);
  g.beginPath();
  if (poly) {
    poly.forEach(([x, y], i) => (i ? g.lineTo(cx + x, cy + y) : g.moveTo(cx + x, cy + y)));
    g.closePath();
  } else if (geo.r > 0 && 'roundRect' in g) g.roundRect(cx - geo.hw, cy - geo.hh, geo.hw * 2, geo.hh * 2, Math.min(geo.r, geo.hw, geo.hh));
  else g.rect(cx - geo.hw, cy - geo.hh, geo.hw * 2, geo.hh * 2);
}

/** The fade's alpha masks, a small canvas each, by what they depend on — a settled shape's is made once. */
const MASK_W = 64;
const masks = new Map<string, OffscreenCanvas>();
function edgeMask(edge: EdgeSettings, W: number, H: number, radius: number, m: number): OffscreenCanvas | null {
  if (typeof OffscreenCanvas === 'undefined') return null;
  // The morph in 64 steps: a mask per step of a move, kept, costs nothing the second time round.
  const step = Math.round(m * 64) / 64;
  const key = `${edge.shape}|${edge.fade}|${edge.falloff}|${edge.edgeOpacity}|${Math.round(radius)}|${W}x${H}|${step}`;
  const hit = masks.get(key);
  if (hit) return hit;
  const mh = Math.max(8, Math.round((MASK_W * H) / W));
  const canvas = new OffscreenCanvas(MASK_W, mh);
  const mg = canvas.getContext('2d');
  if (!mg) return null;
  const img = mg.createImageData(MASK_W, mh);
  fillEdgeMask(img.data, MASK_W, mh, W, H, edge, radius, step);
  mg.putImageData(img, 0, 0);
  if (masks.size > 160) masks.clear();
  masks.set(key, canvas);
  return canvas;
}

/** Past this depth an inset is a few pixels: its fade is not worth a layer, its outline is. */
const FADE_DEPTH = 4;

/** Where the `W × H` frame under `T` falls on the canvas, in whole pixels inside it; null when it is off it. */
function frameBox(base: Matrix, T: Sim, W: number, H: number, cw: number, ch: number): { x: number; y: number; w: number; h: number } | null {
  const m = times(base, T);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [px, py] of [
    [0, 0],
    [W, 0],
    [0, H],
    [W, H],
  ]) {
    const x = m[0] * px + m[2] * py + m[4];
    const y = m[1] * px + m[3] * py + m[5];
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const x = Math.max(0, Math.floor(x0) - 1);
  const y = Math.max(0, Math.floor(y0) - 1);
  const w = Math.min(cw, Math.ceil(x1) + 1) - x;
  const h = Math.min(ch, Math.ceil(y1) + 1) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

/** Picture `j` of the chain under `T`, clipped to its frame, softened by `blurPx` canvas pixels. */
function drawPicture(g: Ctx2D, base: Matrix, sc: Scene, j: number, T: Sim, alpha: number, blurPx: number): void {
  const pic = sc.Q[j];
  // A clip shows the frame its window gives at this moment — playing on its own page, held before and after.
  const d = sc.frames?.get(pic.key) ?? sc.src.still(pic.key);
  g.save();
  g.globalAlpha = alpha;
  setT(g, base, T);
  roundPath(g, sc.W, sc.H, 0);
  if (!d) {
    g.fillStyle = MISSING;
    g.fill();
    g.restore();
    return;
  }
  g.clip();
  cover(g, d, sc.W, sc.H, pic.frame);
  g.restore();
  if (blurPx <= 0.3) return;
  // Soft: the picture drawn on its own and blurred over the sharp one, so the blur's edge never darkens the frame.
  const cw = g.canvas.width;
  const ch = g.canvas.height;
  const bl = scratch('soft', cw, ch);
  if (!bl) return;
  bl.g.setTransform(1, 0, 0, 1, 0, 0);
  bl.g.clearRect(0, 0, cw, ch);
  bl.g.imageSmoothingEnabled = true;
  bl.g.imageSmoothingQuality = 'high';
  setT(bl.g, base, T);
  cover(bl.g, d, sc.W, sc.H, pic.frame);
  g.save();
  g.globalAlpha = alpha;
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (canFilter()) {
    g.filter = `blur(${blurPx.toFixed(2)}px)`;
    g.drawImage(bl.canvas, 0, 0);
    g.filter = 'none';
  } else {
    const f = Math.max(1, blurPx / 1.5);
    const sw = Math.max(1, Math.floor(cw / f));
    const sh = Math.max(1, Math.floor(ch / f));
    const sm = scratch('small', sw, sh);
    if (sm) {
      sm.g.setTransform(1, 0, 0, 1, 0, 0);
      sm.g.clearRect(0, 0, sw, sh);
      sm.g.imageSmoothingQuality = 'high';
      sm.g.drawImage(bl.canvas, 0, 0, sw, sh);
      g.imageSmoothingQuality = 'high';
      g.drawImage(sm.canvas, 0, 0, sw, sh, 0, 0, cw, ch);
    }
  }
  g.restore();
}

/** Level `depth` of the chain: picture `j` under `T`, the one before it inside it, and so on down. */
function drawLevel(g: Ctx2D, base: Matrix, sc: Scene, j: number, T: Sim, alpha: number, depth: number, st: NestState): void {
  const nest = sc.doc.nest;
  const n = sc.Q.length;
  drawPicture(g, base, sc, j, T, alpha, depth === 0 ? nest.defocus * (1 - st.e) ** 2 * sc.px : 0);
  let i = j - 1;
  if (i < 0) {
    if (!nest.loop) return;
    i = n - 1;
  }
  if (!nest.loop && depth > st.k) return;
  const fin = nest.opacity / 100;
  const f = Math.min(1, Math.max(0, (st.e - nest.fadeFrom / 100) / Math.max(0.001, 1 - nest.fadeFrom / 100)));
  const a = depth === 0 ? 1 + (fin - 1) * f : nest.levels === 'all' ? fin : depth === 1 ? fin * (1 - st.e) : 0;
  if (a * alpha < 0.004 || depth > 40) return;
  const TC = compose(T, insetOf(sc, i));
  const scale = scaleOf(TC);
  if (scale * sc.W * sc.px < 1.5) return;
  // The first inset grows its edge as it lands; the deeper ones wear it whole.
  const ramp = depth === 0 ? st.e : 1;
  const rad = (nest.radius / 100) * 0.5 * Math.min(sc.W, sc.H) * ramp;
  // Its shape settles with the move (`edgeMorph`): the picture was the whole frame a moment ago.
  const morph = depth === 0 ? edgeMorph(st.e) : 1;
  const geo = edgeGeometry(nest.shape, sc.W, sc.H, rad, morph);
  // A fading edge wears no border and no shadow — they would draw the line the fade removes.
  const fades = nest.fade > 0;
  if (fades && morph > 0 && depth < FADE_DEPTH) {
    const cw = g.canvas.width;
    const ch = g.canvas.height;
    const box = frameBox(base, TC, sc.W, sc.H, cw, ch);
    const layer = box ? scratch(`edge${depth}`, cw, ch) : null;
    const mask = layer ? edgeMask(nest, sc.W, sc.H, rad, morph) : null;
    if (box && layer && mask) {
      // The inset and all it holds on a layer of their own, cut by the mask, then laid in: only its box is touched.
      const lg = layer.g;
      lg.save();
      lg.setTransform(1, 0, 0, 1, 0, 0);
      lg.globalAlpha = 1;
      lg.globalCompositeOperation = 'source-over';
      lg.beginPath();
      lg.rect(box.x, box.y, box.w, box.h);
      lg.clip();
      lg.clearRect(box.x, box.y, box.w, box.h);
      drawLevel(lg, base, sc, i, TC, 1, depth + 1, st);
      lg.globalAlpha = 1;
      lg.globalCompositeOperation = 'destination-in';
      lg.imageSmoothingEnabled = true;
      lg.imageSmoothingQuality = 'high';
      setT(lg, base, TC);
      lg.drawImage(mask, 0, 0, sc.W, sc.H);
      lg.restore();
      g.save();
      // The outline as a crisp clip: the mask is small, and what is left AT the edge must stop on a clean line.
      setT(g, base, TC);
      edgePath(g, geo, sc.W, sc.H);
      g.clip();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = alpha * a;
      g.drawImage(layer.canvas, box.x, box.y, box.w, box.h, box.x, box.y, box.w, box.h);
      g.restore();
      return;
    }
  }
  g.save();
  setT(g, base, TC);
  edgePath(g, geo, sc.W, sc.H);
  if (nest.shadow > 0 && ramp > 0 && !fades) {
    g.shadowColor = `rgba(0,0,0,${0.55 * (nest.shadow / 100) * ramp * alpha * a})`;
    g.shadowBlur = 26 * sc.px * ramp;
    g.shadowOffsetY = 8 * sc.px * ramp;
    g.globalAlpha = alpha * a;
    g.fillStyle = GROUND;
    g.fill();
    g.shadowColor = 'transparent';
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
  }
  g.clip();
  drawLevel(g, base, sc, i, TC, alpha * a, depth + 1, st);
  g.restore();
  if (nest.border > 0 && ramp > 0 && !fades) {
    g.save();
    setT(g, base, TC);
    edgePath(g, geo, sc.W, sc.H);
    g.lineWidth = (nest.border * ramp) / scale;
    g.strokeStyle = BORDERS[nest.borderColour];
    g.globalAlpha = alpha * a;
    g.stroke();
    g.restore();
  }
}

/** The whole frame at state `st`, on a ground. */
function render(g: Ctx2D, base: Matrix, sc: Scene, st: NestState | null): void {
  g.save();
  g.setTransform(base[0], base[1], base[2], base[3], base[4], base[5]);
  g.fillStyle = GROUND;
  g.fillRect(0, 0, sc.W, sc.H);
  g.restore();
  const n = sc.Q.length;
  if (!n) return;
  if (!st) {
    drawPicture(g, base, sc, 0, { A: [1, 0], B: [0, 0] }, 1, 0);
    return;
  }
  drawLevel(g, base, sc, (st.k + 1) % n, cameraAt(insetOf(sc, st.k), st.e), 1, 0, st);
}

/**
 * Each clip's frame at film time `t` (`recap-clip-play.ts`): the one its
 * window gives — every page carries every clip's window, since a Nest shows
 * a picture before and after its own page. Empty when nothing plays clips.
 */
function clipFrames(resolved: ResolvedRecap, film: FilmPlan, src: PaintSources, page: number, t: number): Map<string, Drawable> | undefined {
  const windows = film.pages[page]?.clips;
  if (!src.clip || !windows?.size) return undefined;
  const slots = new Map(resolved.slots.map((s) => [s.id, s]));
  let out: Map<string, Drawable> | undefined;
  for (const [id, ws] of windows) {
    const pic = slots.get(id)?.picture;
    if (!pic || pic.kind !== 'video') continue;
    const at = clipTime(ws, pic.duration ?? 0, t);
    const d = at === null ? null : src.clip(pic.key, at);
    if (d) (out ??= new Map()).set(pic.key, d);
  }
  return out;
}

/**
 * Paint a Nest at film time `t` (its clips read at `clipT`, `recap-rate.ts`) on `g`, whose transform maps the 1080-wide
 * page to its pixels. Returns the page the camera is on, for the words.
 */
export function paintNest(g: Ctx2D, doc: RecapDoc, resolved: ResolvedRecap, layout: RecapLayout, film: FilmPlan, src: PaintSources, t: number, stage: boolean, playing: boolean, clipT: number = t): number {
  const base = baseOf(g);
  const px = Math.hypot(base[0], base[1]);
  const sc = sceneOf(doc, layout, resolved, src, px);
  if (!sc) return 0;
  const n = sc.Q.length;
  const page = nestAt(film, layout, t).p;
  sc.frames = clipFrames(resolved, film, src, page, clipT);
  const st = stateAt(doc, layout, film, n, t);
  // Held images are sharp: no shutter at 15 a second and below.
  const shut = holdsSharp(doc.motion.fps) ? 0 : doc.nest.blur / 100 / 30;
  const before = shut > 0 && st ? stateAt(doc, layout, film, n, t - shut) : null;
  const moving = Boolean(st && before && (st.k !== before.k || Math.abs(st.e - before.e) > 1e-4));
  if (stage && playing) {
    playTrail(g, base, sc, st, t, shut, moving);
    return page;
  }
  trail = null;
  const cw = g.canvas.width;
  const ch = g.canvas.height;
  const K = !stage ? BLUR_FRAMES.file : BLUR_FRAMES.still;
  const tmp = moving && K > 1 ? scratch('frame', cw, ch) : null;
  const acc = moving && K > 1 ? scratch('sum', cw, ch) : null;
  if (!tmp || !acc) {
    render(g, base, sc, st);
    return page;
  }
  // The shutter: sub-frames averaged as they come (the k-th weighs 1/k), then laid once.
  for (const s of [tmp, acc]) {
    s.g.imageSmoothingEnabled = true;
    s.g.imageSmoothingQuality = 'high';
  }
  acc.g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < K; i++) {
    tmp.g.setTransform(1, 0, 0, 1, 0, 0);
    tmp.g.globalAlpha = 1;
    render(tmp.g, base, sc, stateAt(doc, layout, film, n, t - (shut * i) / (K - 1)));
    acc.g.globalAlpha = 1 / (i + 1);
    acc.g.drawImage(tmp.canvas, 0, 0);
  }
  acc.g.globalAlpha = 1;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(acc.canvas, 0, 0);
  g.restore();
  return page;
}

/**
 * The inset a hand may move on the stage at `t`: the picture held whole and
 * the one inside it, their pair's key and where it lands, in page fractions,
 * at the angle it shows (its own by hand, else Tilt) in a frame of `aspect`
 * (height / width). Null while the camera moves, or when there is no pair.
 */
export interface NestHandle {
  key: string;
  inner: string;
  outer: string;
  spot: NestSpot;
  /** The angle shown, radians. */
  tilt: number;
  /** The frame's height / width. */
  aspect: number;
}

export function nestHandle(doc: RecapDoc, resolved: ResolvedRecap, layout: RecapLayout, film: FilmPlan, src: PaintSources, t: number): NestHandle | null {
  const sc = sceneOf(doc, layout, resolved, src, 1);
  if (!sc) return null;
  const n = sc.Q.length;
  const k = placeableStep(stateAt(doc, layout, film, n, t), n, doc.nest.loop);
  if (k < 0) return null;
  const inner = sc.Q[k].key;
  const outer = sc.Q[(k + 1) % n].key;
  const key = pairKey(inner, outer);
  return { key, inner, outer, spot: spotOf(sc, k), tilt: nestTurn(doc.nest, k, key), aspect: sc.H / sc.W };
}

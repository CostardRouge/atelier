/**
 * An ORDER proposed by colour (Nest lab 2, 2026-12-15, his ask: pictures too
 * different break the immersion from one inset to the next, even with a
 * placement by dominant colour). Placement *Colour* chooses WHERE in its host
 * a picture lands; this chooses the ORDER the pictures follow each other in,
 * so that each is close in colour to its neighbour.
 *
 * It is a proposal, never applied by itself: the editor shows his order
 * beside it and writes it on *Apply*, one step.
 *
 * The chain is greedy: from the first picture, each next one is the best
 * blend of «close in colour to the one before» and «close to its own place in
 * his order», weighed by the strength — 0 is his order untouched, 100 colour
 * alone. With the first picture let go, every picture is tried as the start
 * and the best chain kept.
 *
 * Pure and DOM-free.
 */

import type { Lab } from './recap-nest';

export interface ColourOrderOptions {
  /** 0..100: 0 keeps his order, 100 follows colour alone. */
  strength: number;
  /** The first picture stays first. */
  keepFirst: boolean;
}

export const DEFAULT_COLOUR_ORDER: ColourOrderOptions = { strength: 70, keepFirst: true };

/** How much a place out of its own weighs against a colour step, at equal strength — the lab's figure. */
const PLACE_WEIGHT = 1.6;

const dE = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * The mean colour step between neighbours of `order` (indices into `labs`),
 * the loop's seam counted — a Nest returns to its first picture.
 */
export function meanGap(labs: readonly Lab[], order: readonly number[]): number {
  const n = order.length;
  if (n < 2) return 0;
  let sum = 0;
  for (let i = 0; i < n; i += 1) sum += dE(labs[order[i]], labs[order[(i + 1) % n]]);
  return sum / n;
}

function chainFrom(labs: readonly Lab[], start: number, w: number, dmax: number): number[] {
  const n = labs.length;
  const left = new Set<number>();
  for (let i = 0; i < n; i += 1) if (i !== start) left.add(i);
  const out = [start];
  for (let p = 1; p < n; p += 1) {
    let best = -1;
    let cost = Infinity;
    for (const c of left) {
      const k = w * (dE(labs[out[p - 1]], labs[c]) / dmax) + (1 - w) * (Math.abs(c - p) / n) * PLACE_WEIGHT;
      if (k < cost - 1e-9) {
        cost = k;
        best = c;
      }
    }
    out.push(best);
    left.delete(best);
  }
  return out;
}

/**
 * The proposed order: a permutation of `0..labs.length − 1`, `labs[i]` being
 * the colour of the picture at place `i` of his order.
 */
export function colourOrder(labs: readonly Lab[], opts: ColourOrderOptions): number[] {
  const n = labs.length;
  const own = Array.from({ length: n }, (_, i) => i);
  const w = Math.max(0, Math.min(100, opts.strength)) / 100;
  if (n < 3 || w === 0) return own;
  let dmax = 0;
  for (let a = 0; a < n; a += 1) for (let b = a + 1; b < n; b += 1) dmax = Math.max(dmax, dE(labs[a], labs[b]));
  if (!(dmax > 0)) return own;
  if (opts.keepFirst) return chainFrom(labs, 0, w, dmax);
  let best = own;
  let cost = Infinity;
  for (let s = 0; s < n; s += 1) {
    const o = chainFrom(labs, s, w, dmax);
    const m = meanGap(labs, o) * w + (1 - w) * (s / n);
    if (m < cost) {
      cost = m;
      best = o;
    }
  }
  return best;
}

/** How many places hold another picture than before. */
export function movedCount(order: readonly number[]): number {
  return order.reduce((n, p, i) => n + (p === i ? 0 : 1), 0);
}

/** What the proposal says of itself: `10 of 12 move · gap −18 %`. */
export function describeColourOrder(labs: readonly Lab[], order: readonly number[]): string {
  const moved = movedCount(order);
  if (!moved) return 'nothing to move at this strength';
  const before = meanGap(
    labs,
    order.map((_, i) => i),
  );
  const after = meanGap(labs, order);
  const gain = before > 0 ? Math.max(0, Math.round((1 - after / before) * 100)) : 0;
  return `${moved} of ${order.length} move · gap −${gain} %`;
}

/** An OKLab colour as CSS, for a ribbon of the order's colours. */
export function labCss(lab: Lab): string {
  const [L, a, b] = lab;
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  const enc = lin.map((v) => {
    const c = v <= 0 ? 0 : v >= 1 ? 1 : v;
    return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
  });
  return `rgb(${enc[0]} ${enc[1]} ${enc[2]})`;
}

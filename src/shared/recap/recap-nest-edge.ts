/**
 * The EDGE of a Nest's inset (lab 2, part 2, 2026-12-15, his ask: «une
 * opacité sur les bords du média incrusté … choisir la forme … le dégradé et
 * la portée»): its shape — the rectangle as it was, a circle, a diamond —
 * and a fade that starts at the edge and reaches inward.
 *
 * **The shape settles DURING the pull-back.** A picture is seen full frame
 * before it becomes an inset: a circle there would cut its corners on screen.
 * So the shape is one geometry with a morph `m` — 0 the whole rectangle, 1 the
 * shape — read off the move's progress (`edgeMorph`); the insets already
 * nested wear it whole.
 *
 * One geometry serves the three shapes: a box (half extents `hw`, `hh`) with
 * rounded corners `r`, cut by `|x| + |y| ≤ cut`. A circle is the box squared
 * with its radius grown to the half width — it crops the top and the bottom,
 * a true circle on the width; a diamond is the box squared and cut down to
 * its corners' midpoints. The same figures give the path (a crisp clip, a
 * border) and the distance to the edge the fade reads, so the two cannot
 * disagree.
 *
 * Pure and DOM-free; the drawing is `recap-nest-paint.ts`.
 */

export type NestShape = 'rect' | 'circle' | 'diamond';
export type NestFalloff = 'linear' | 'smooth' | 'steep';

export const NEST_SHAPES: readonly NestShape[] = ['rect', 'circle', 'diamond'];
export const NEST_FALLOFFS: readonly NestFalloff[] = ['linear', 'smooth', 'steep'];

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * How far the shape has settled at `e` of the move (0 the picture full frame,
 * 1 landed): nothing for the first eighth — the frame is still the picture's
 * — then eased in, whole a little before the landing.
 */
export function edgeMorph(e: number): number {
  return smooth((e - 0.12) / 0.7);
}

export interface EdgeGeometry {
  /** Half extents of the box, in page pixels, around the frame's centre. */
  hw: number;
  hh: number;
  /** Corner radius. */
  r: number;
  /** `|x| + |y| ≤ cut`; `Infinity` for no cut. */
  cut: number;
}

/** The inset's outline in a `W × H` frame: `radius` the rectangle's own corners, `m` how far the shape has settled. */
export function edgeGeometry(shape: NestShape, W: number, H: number, radius: number, m: number): EdgeGeometry {
  const hw = W / 2;
  const hh = H / 2;
  const rr = Math.min(hw, hh);
  const t = clamp01(m);
  const rad = Math.max(0, Math.min(radius, rr));
  if (shape === 'circle') return { hw: lerp(hw, rr, t), hh: lerp(hh, rr, t), r: lerp(rad, rr, t), cut: Infinity };
  if (shape === 'diamond') {
    const bw = lerp(hw, rr, t);
    const bh = lerp(hh, rr, t);
    return { hw: bw, hh: bh, r: lerp(rad, 0, t), cut: t <= 0 ? Infinity : lerp(bw + bh, rr, t) };
  }
  return { hw, hh, r: rad, cut: Infinity };
}

/** How far INSIDE the outline the point (x, y from the centre) is, in page pixels; negative outside. */
export function insideDistance(geo: EdgeGeometry, x: number, y: number): number {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const qx = ax - (geo.hw - geo.r);
  const qy = ay - (geo.hh - geo.r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  const box = geo.r - outside - inside;
  return Number.isFinite(geo.cut) ? Math.min(box, (geo.cut - ax - ay) * Math.SQRT1_2) : box;
}

/** The outline as a polygon from the centre — a diamond's eight points; null for a shape a rounded rectangle draws. */
export function edgePolygon(geo: EdgeGeometry): [number, number][] | null {
  if (!Number.isFinite(geo.cut) || geo.cut >= geo.hw + geo.hh) return null;
  const ty = Math.min(geo.hh, geo.cut);
  const rx = Math.min(geo.hw, geo.cut);
  const a = Math.max(0, geo.cut - geo.hh);
  const b = Math.max(0, geo.cut - geo.hw);
  return [
    [-a, -ty],
    [a, -ty],
    [rx, -b],
    [rx, b],
    [a, ty],
    [-a, ty],
    [-rx, b],
    [-rx, -b],
  ];
}

export const EDGE_FALLOFF: Readonly<Record<NestFalloff, (t: number) => number>> = Object.freeze({
  linear: (t: number) => t,
  smooth: (t: number) => t * t * (3 - 2 * t),
  steep: (t: number) => Math.pow(t, 2.4),
});

/** How far in the fade reaches, in page pixels: `fade` % of nine tenths of the half width, grown with the shape. */
export function edgeReach(fade: number, W: number, m: number): number {
  return (Math.max(0, Math.min(100, fade)) / 100) * 0.9 * (W / 2) * clamp01(m);
}

/**
 * The inset's opacity `d` pixels inside its outline: nothing outside, whole
 * past the reach, and between the two from `edgeOpacity` % at the edge up
 * along the falloff.
 */
export function edgeAlpha(d: number, reach: number, falloff: NestFalloff, edgeOpacity: number): number {
  if (d <= 0) return 0;
  if (reach <= 0.001 || d >= reach) return 1;
  const e0 = clamp01(edgeOpacity / 100);
  return e0 + (1 - e0) * EDGE_FALLOFF[falloff](d / reach);
}

export interface EdgeSettings {
  shape: NestShape;
  /** 0..100, the fade's reach; 0 is a hard edge. */
  fade: number;
  falloff: NestFalloff;
  /** 0..100, what is left of the picture AT its edge. */
  edgeOpacity: number;
}

/** Nothing to do beyond the rectangle it always was. */
export function isPlainEdge(e: EdgeSettings): boolean {
  return e.shape === 'rect' && !(e.fade > 0);
}

/**
 * The fade as an alpha mask of `mw × mh` RGBA bytes over the `W × H` frame
 * (white, the alpha carrying it), for a shape settled to `m`.
 */
export function fillEdgeMask(out: Uint8ClampedArray, mw: number, mh: number, W: number, H: number, edge: EdgeSettings, radius: number, m: number): void {
  const geo = edgeGeometry(edge.shape, W, H, radius, m);
  const reach = edgeReach(edge.fade, W, m);
  for (let j = 0; j < mh; j += 1) {
    const y = ((j + 0.5) / mh - 0.5) * H;
    for (let i = 0; i < mw; i += 1) {
      const x = ((i + 0.5) / mw - 0.5) * W;
      const o = (j * mw + i) * 4;
      out[o] = 255;
      out[o + 1] = 255;
      out[o + 2] = 255;
      out[o + 3] = Math.round(edgeAlpha(insideDistance(geo, x, y), reach, edge.falloff, edge.edgeOpacity) * 255);
    }
  }
}

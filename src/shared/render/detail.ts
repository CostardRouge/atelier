/**
 * DETAIL — what is next to a pixel matters: denoise, defringe, sharpen.
 *
 * Node 5 of `docs/photo-editor.md` §5, the first passes in the suite that
 * read a NEIGHBOURHOOD. A cube is handed one colour and no neighbour, so none
 * of this could ever ride the develop; each is a fragment pass over a bounded
 * kernel, and each is mirrored here in plain arithmetic so a spec can hold
 * the maths and `scripts/check-render.mjs` can hold the GPU to it.
 *
 * Four operations, classic and deliberately not learned (§4.3 rules ML out
 * at this size):
 *
 * - **Colour noise** — a Gaussian blur of the CHROMA alone (Cb, Cr of a
 *   BT.709 split on the encoded values), separable, luma untouched: the
 *   coloured speckle of a high ISO goes, the edges stay because the eye reads
 *   edges from luma.
 * - **Luminance noise** — a bilateral filter on the luma over a 7×7 window:
 *   a pixel is averaged with neighbours of SIMILAR brightness, so a flat wall
 *   smooths and an edge does not cross over. The range sigma is the slider.
 * - **Defringe** — the purple edge a lens leaves on a high-contrast subject:
 *   where the luma GRADIENT is steep and the chroma sits in the purple
 *   quadrant (Cb > 0 and Cr > 0), the chroma is pulled toward neutral. A
 *   purple wall far from any edge is left alone, which is the whole test.
 * - **Sharpen** — an unsharp mask on the LUMA, the high-pass over a Gaussian
 *   of the radius asked for, applied to RGB as one ratio so no hue rotates
 *   and no coloured halo is invented.
 *
 * **Kernels are in SOURCE pixels.** A radius means the same thing in the file
 * whatever the stage shows; the stage passes `pixelScale` (its pixels per
 * source pixel, ≤ 1) so the preview scales its kernels — an approximation, and
 * the honest judge of detail is the loupe over the full-resolution decode.
 *
 * **Order**: denoise and defringe run FIRST, on the source before the cube
 * (noise is a property of the sensor's pixels, and a later lift would
 * amplify what was left); sharpen runs LAST, after every warp, so it is
 * never resampled by one.
 *
 * Pure and DOM-free; the shaders are `detail-pass.ts`.
 */

export interface DetailSettings {
  /** 0..100. Luminance noise reduction — the bilateral's range. */
  luminance: number;
  /** 0..100. Colour noise reduction — the chroma blur's radius. */
  colour: number;
  /** 0..100. Purple fringing removed at high-contrast edges. */
  defringe: number;
  /** 0..100. Unsharp mask amount. */
  sharpen: number;
  /** 0.5..3 source pixels. The unsharp mask's Gaussian sigma. */
  sharpenRadius: number;
  /**
   * 0..100, Lightroom's DETAIL: how much of a strong edge's high-pass is let
   * through. At 100 the plain unsharp mask — which is what every record
   * written before the field existed reads back as, so no sharpened picture
   * changes —; lower, the large differences (a halo's cause) are damped while
   * the small ones (texture) keep most of their gain. 25 for a new picture.
   */
  sharpenDetail: number;
  /**
   * 0..100, Lightroom's MASKING: 0 sharpens everywhere; higher, only where
   * the luma changes steeply — edges, not a sky's noise or a cheek.
   */
  sharpenMasking: number;
  /**
   * −100..100 each: PRESENCE (`presence.ts`, audit item 13) — local contrast
   * at a small scale, at a large one weighted to the midtones, and the haze.
   * They live here because they are what is AROUND a pixel too, and ride the
   * same passes, the same section of a copy and the same record; the panel
   * that draws them is the Adjust tab's, where Lightroom has them.
   */
  texture: number;
  clarity: number;
  dehaze: number;
  /**
   * Values switched OFF, waiting to come back (`docs/slider-peek.md` §7 —
   * hiding is an edit, built by PARKING the value; pass E, E7 brought it to
   * Presence and Detail). The live field is at its default while its value
   * waits here, so every reader (the passes, the export, a preview) draws
   * what is seen with no change. Absent when nothing is switched off.
   */
  parked?: Partial<Record<DetailKey, number>>;
}

/** The fields of a detail record a slider sets. */
export type DetailKey = Exclude<keyof DetailSettings, 'parked'>;

/** Every field, in the record's order. */
export const DETAIL_KEYS: readonly DetailKey[] = [
  'luminance',
  'colour',
  'defringe',
  'sharpen',
  'sharpenRadius',
  'sharpenDetail',
  'sharpenMasking',
  'texture',
  'clarity',
  'dehaze',
];

export const DEFAULT_DETAIL: Readonly<Omit<DetailSettings, 'parked'>> = Object.freeze({
  luminance: 0,
  colour: 0,
  defringe: 0,
  sharpen: 0,
  sharpenRadius: 1,
  sharpenDetail: 25,
  sharpenMasking: 0,
  texture: 0,
  clarity: 0,
  dehaze: 0,
});

export const DETAIL_RANGES = {
  luminance: { min: 0, max: 100, step: 1 },
  colour: { min: 0, max: 100, step: 1 },
  defringe: { min: 0, max: 100, step: 1 },
  sharpen: { min: 0, max: 100, step: 1 },
  sharpenRadius: { min: 0.5, max: 3, step: 0.1 },
  sharpenDetail: { min: 0, max: 100, step: 1 },
  sharpenMasking: { min: 0, max: 100, step: 1 },
  texture: { min: -100, max: 100, step: 1 },
  clarity: { min: -100, max: 100, step: 1 },
  dehaze: { min: -100, max: 100, step: 1 },
} as const;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Nothing here changes the picture: every amount at 0 (the radius alone is not an operation). */
export function isDefaultDetail(d: DetailSettings | null | undefined): boolean {
  if (!d) return true;
  return (
    d.luminance === 0 &&
    d.colour === 0 &&
    d.defringe === 0 &&
    d.sharpen === 0 &&
    !d.texture &&
    !d.clarity &&
    !d.dehaze
  );
}

export function sameDetail(a: DetailSettings | null | undefined, b: DetailSettings | null | undefined): boolean {
  const x = { ...DEFAULT_DETAIL, ...(a ?? {}) };
  const y = { ...DEFAULT_DETAIL, ...(b ?? {}) };
  const px = x.parked ?? {};
  const py = y.parked ?? {};
  return (
    DETAIL_KEYS.every((k) => px[k] === py[k]) &&
    x.luminance === y.luminance &&
    x.colour === y.colour &&
    x.defringe === y.defringe &&
    x.sharpen === y.sharpen &&
    x.sharpenRadius === y.sharpenRadius &&
    x.sharpenDetail === y.sharpenDetail &&
    x.sharpenMasking === y.sharpenMasking &&
    x.texture === y.texture &&
    x.clarity === y.clarity &&
    x.dehaze === y.dehaze
  );
}

/** What a record written before Detail existed was sharpened with: the plain unsharp mask. */
export const LEGACY_SHARPEN_DETAIL = 100;

export function normaliseDetail(raw: unknown): DetailSettings {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  const r = DETAIL_RANGES;
  return {
    luminance: clamp(num(src.luminance, 0), r.luminance.min, r.luminance.max),
    colour: clamp(num(src.colour, 0), r.colour.min, r.colour.max),
    defringe: clamp(num(src.defringe, 0), r.defringe.min, r.defringe.max),
    sharpen: clamp(num(src.sharpen, 0), r.sharpen.min, r.sharpen.max),
    sharpenRadius: clamp(num(src.sharpenRadius, DEFAULT_DETAIL.sharpenRadius), r.sharpenRadius.min, r.sharpenRadius.max),
    // ABSENT reads as 100 — the plain unsharp mask every record written
    // before the field was sharpened with — not the default a new picture
    // starts from, or every sharpened picture would change under its author.
    sharpenDetail: clamp(num(src.sharpenDetail, LEGACY_SHARPEN_DETAIL), r.sharpenDetail.min, r.sharpenDetail.max),
    sharpenMasking: clamp(num(src.sharpenMasking, 0), r.sharpenMasking.min, r.sharpenMasking.max),
    texture: clamp(num(src.texture, 0), r.texture.min, r.texture.max),
    clarity: clamp(num(src.clarity, 0), r.clarity.min, r.clarity.max),
    dehaze: clamp(num(src.dehaze, 0), r.dehaze.min, r.dehaze.max),
    ...readParked(src.parked),
  };
}

/** A stored `parked` read back: numbers in range that differ from the default, or nothing. */
function readParked(raw: unknown): { parked?: Partial<Record<DetailKey, number>> } {
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Record<string, unknown>;
  const out: Partial<Record<DetailKey, number>> = {};
  for (const k of DETAIL_KEYS) {
    const v = src[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const c = clamp(v, DETAIL_RANGES[k].min, DETAIL_RANGES[k].max);
    if (c !== DEFAULT_DETAIL[k]) out[k] = c;
  }
  return Object.keys(out).length > 0 ? { parked: out } : {};
}

/** The record holds work — drawn, or switched off and waiting. What decides it is STORED. */
export function holdsDetail(d: DetailSettings | null | undefined): boolean {
  return !isDefaultDetail(d) || DETAIL_KEYS.some((k) => isDetailParked(d, k));
}

/** The record as stored: null when it holds nothing (`holdsDetail`). */
export function storedDetail(d: DetailSettings): DetailSettings | null {
  return holdsDetail(d) ? d : null;
}

export function detailOrNull(raw: unknown): DetailSettings | null {
  if (raw === null || raw === undefined) return null;
  return storedDetail(normaliseDetail(raw));
}

// --- switching a field off: PARKING its value (`docs/slider-peek.md` §7) ----

/**
 * The field is switched off: a value waits while the live one is at its
 * default. A live value that departs wins — a stale parked value under it is
 * not "off".
 */
export function isDetailParked(d: DetailSettings | null | undefined, key: DetailKey): boolean {
  const waiting = d?.parked?.[key];
  return waiting !== undefined && waiting !== DEFAULT_DETAIL[key] && d![key] === DEFAULT_DETAIL[key];
}

/** What the slider shows: the waiting value while off, else the live one. */
export function shownDetail(d: DetailSettings | null | undefined, key: DetailKey): number {
  if (!d) return DEFAULT_DETAIL[key];
  return isDetailParked(d, key) ? d.parked![key]! : d[key];
}

function withParked(d: DetailSettings, parked: Partial<Record<DetailKey, number>>): DetailSettings {
  const { parked: _drop, ...rest } = d;
  void _drop;
  return Object.keys(parked).length > 0 ? { ...rest, parked } : rest;
}

/** A value written by a hand: live, and no longer waiting. */
export function writeDetail(d: DetailSettings | null | undefined, key: DetailKey, value: number): DetailSettings {
  const base: DetailSettings = d ? { ...d } : { ...DEFAULT_DETAIL };
  const { [key]: _gone, ...parked } = base.parked ?? {};
  void _gone;
  return withParked({ ...base, [key]: value }, parked);
}

/** Switch one field off (its value parked, the live one at default) or back on. */
export function toggleDetail(d: DetailSettings | null | undefined, key: DetailKey): DetailSettings {
  const base: DetailSettings = d ? { ...d } : { ...DEFAULT_DETAIL };
  if (isDetailParked(base, key)) return writeDetail(base, key, base.parked![key]!);
  if (base[key] === DEFAULT_DETAIL[key]) return base;
  return withParked({ ...base, [key]: DEFAULT_DETAIL[key] }, { ...(base.parked ?? {}), [key]: base[key] });
}

/** These fields back at their default, waiting values thrown away too. */
export function resetDetail(d: DetailSettings | null | undefined, keys: readonly DetailKey[]): DetailSettings {
  let out: DetailSettings = d ? { ...d } : { ...DEFAULT_DETAIL };
  for (const k of keys) out = writeDetail(out, k, DEFAULT_DETAIL[k]);
  return out;
}

// --- the parked pill's half for Detail (pass E, after E7) ------------------

/** A field's name on the pill — the slider's, with its section where it is ambiguous. */
export const DETAIL_TITLES: Record<DetailKey, string> = {
  luminance: 'Luminance noise',
  colour: 'Colour noise',
  defringe: 'Defringe',
  sharpen: 'Sharpen',
  sharpenRadius: 'Sharpen radius',
  sharpenDetail: 'Sharpen detail',
  sharpenMasking: 'Sharpen masking',
  texture: 'Texture',
  clarity: 'Clarity',
  dehaze: 'Dehaze',
};

/** The fields switched off, in the record's order. */
export function detailParkedKeys(d: DetailSettings | null | undefined): DetailKey[] {
  return DETAIL_KEYS.filter((k) => isDetailParked(d, k));
}

/** These fields back on, at the values that waited. */
export function unparkDetail(d: DetailSettings | null | undefined, keys: readonly DetailKey[]): DetailSettings {
  let out: DetailSettings = d ? { ...d } : { ...DEFAULT_DETAIL };
  for (const k of keys) if (isDetailParked(out, k)) out = toggleDetail(out, k);
  return out;
}

/** Exactly these fields switched off, the rest drawn — what ↩ gives back. */
export function restoreDetailParked(d: DetailSettings | null | undefined, keys: readonly DetailKey[]): DetailSettings {
  const want = new Set(keys);
  let out = unparkDetail(d, detailParkedKeys(d).filter((k) => !want.has(k)));
  for (const k of keys) if (!isDetailParked(out, k)) out = toggleDetail(out, k);
  return out;
}

/** What is off comes on, what is set goes off — the pill's ⇄ Invert. */
export function invertDetail(d: DetailSettings | null | undefined): DetailSettings {
  const off = detailParkedKeys(d);
  const on = DETAIL_KEYS.filter((k) => !off.includes(k) && d != null && d[k] !== DEFAULT_DETAIL[k]);
  let out = unparkDetail(d, off);
  for (const k of on) out = toggleDetail(out, k);
  return out;
}

/** `denoise 40 · colour 60 · defringe 30 · sharpen 50 @ 1.2 px`, or an empty string. */
export function describeDetail(d: DetailSettings | null | undefined): string {
  if (!d || isDefaultDetail(d)) return '';
  const parts: string[] = [];
  const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
  if (d.dehaze) parts.push(`dehaze ${signed(d.dehaze)}`);
  if (d.clarity) parts.push(`clarity ${signed(d.clarity)}`);
  if (d.texture) parts.push(`texture ${signed(d.texture)}`);
  if (d.luminance) parts.push(`denoise ${d.luminance}`);
  if (d.colour) parts.push(`colour noise ${d.colour}`);
  if (d.defringe) parts.push(`defringe ${d.defringe}`);
  if (d.sharpen) {
    const extra = [
      d.sharpenDetail !== DEFAULT_DETAIL.sharpenDetail ? `detail ${d.sharpenDetail}` : '',
      d.sharpenMasking ? `masking ${d.sharpenMasking}` : '',
    ].filter(Boolean);
    parts.push(`sharpen ${d.sharpen} @ ${d.sharpenRadius} px${extra.length ? `, ${extra.join(', ')}` : ''}`);
  }
  return parts.join(' · ');
}

// --- the numbers the shaders take ------------------------------------------

/**
 * Detail 0 damps a high-pass `h` to `h / (1 + 20|h|)`: a 0.1 edge keeps a
 * third of its gain, a 0.02 grain three quarters. The curve is squared on the
 * slider so the top half (the plain mask's neighbourhood) moves gently.
 */
export const SHARPEN_DAMP = 20;
/** Masking 100 sharpens fully only where the edge steepness (`edgeSobel`) reaches 0.1. */
export const SHARPEN_MASK_REACH = 0.1;

/** The largest half-window any pass walks; a GLSL loop needs a constant bound. */
export const CHROMA_MAX_RADIUS = 12;
export const BILATERAL_RADIUS = 3;
export const SHARPEN_MAX_RADIUS = 6;

/** How the sliders turn into sigmas and strengths — ONE place, read by the shader and the pure maths alike. */
export interface DetailTerms {
  /** The chroma blur's sigma in the picture's own pixels; 0 = no pass. */
  chromaSigma: number;
  /** Its half-window, ≤ CHROMA_MAX_RADIUS. */
  chromaRadius: number;
  /** The bilateral's range sigma in encoded luma units; 0 = no pass. */
  rangeSigma: number;
  /** Its spatial sigma in pixels. */
  spatialSigma: number;
  /** 0..1, how far purple chroma at an edge is pulled to neutral; 0 = no pass. */
  defringe: number;
  /** The unsharp gain on the high-pass; 0 = no pass. */
  sharpenGain: number;
  /** The unsharp Gaussian's sigma in pixels, and its half-window ≤ SHARPEN_MAX_RADIUS. */
  sharpenSigma: number;
  sharpenRadius: number;
  /** How hard a large high-pass is damped (`damp`): 0 = the plain unsharp mask. */
  sharpenDamp: number;
  /** The edge steepness at which sharpening is fully on; 0 = everywhere (no mask). */
  sharpenMask: number;
}

export function detailTerms(d: DetailSettings | null | undefined, pixelScale = 1): DetailTerms {
  const s = { ...DEFAULT_DETAIL, ...(d ?? {}) };
  const scale = Number.isFinite(pixelScale) && pixelScale > 0 ? Math.min(1, pixelScale) : 1;
  // Colour: 0.5 px at a touch, 6 px at full — a coloured speckle is wider
  // than a luma grain, and a large chroma blur costs no edge the eye reads.
  const chromaSigma = s.colour > 0 ? Math.max(0.5, (0.5 + (s.colour / 100) * 5.5) * scale) : 0;
  const chromaRadius = chromaSigma ? Math.min(CHROMA_MAX_RADIUS, Math.max(1, Math.ceil(chromaSigma * 3))) : 0;
  // Luminance: the range sigma spans the noise of a clean ISO 800 (~0.02 of
  // the encoded range) to a very rough high ISO (~0.12).
  const rangeSigma = s.luminance > 0 ? 0.02 + (s.luminance / 100) * 0.1 : 0;
  const spatialSigma = Math.max(0.5, 1.5 * scale);
  const defringe = s.defringe / 100;
  const sharpenGain = (s.sharpen / 100) * 1.5;
  const sharpenSigma = Math.max(0.3, s.sharpenRadius * scale);
  const sharpenRadius = Math.min(SHARPEN_MAX_RADIUS, Math.max(1, Math.ceil(sharpenSigma * 2)));
  const sharpenDamp = SHARPEN_DAMP * (1 - s.sharpenDetail / 100) ** 2;
  const sharpenMask = SHARPEN_MASK_REACH * (s.sharpenMasking / 100);
  return {
    chromaSigma,
    chromaRadius,
    rangeSigma,
    spatialSigma,
    defringe,
    sharpenGain,
    sharpenSigma,
    sharpenRadius,
    sharpenDamp,
    sharpenMask,
  };
}

// --- the maths, per pixel, on an IMAGE ---------------------------------------

/** A picture the pure maths reads: RGB floats, top row first, clamped at its edges like CLAMP_TO_EDGE. */
export interface DetailImage {
  width: number;
  height: number;
  /** `width × height × 3`. */
  data: Float32Array;
}

export function pixelAt(img: DetailImage, x: number, y: number): [number, number, number] {
  const cx = x < 0 ? 0 : x >= img.width ? img.width - 1 : x;
  const cy = y < 0 ? 0 : y >= img.height ? img.height - 1 : y;
  const i = (cy * img.width + cx) * 3;
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
}

/** BT.709 luma of encoded RGB — the same weights the mask's luma uses. */
export function lumaOf(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Encoded RGB → (Y, Cb, Cr), BT.709; Cb and Cr are centred on 0. */
export function toYcc(r: number, g: number, b: number): [number, number, number] {
  const y = lumaOf(r, g, b);
  return [y, (b - y) / 1.8556, (r - y) / 1.5748];
}

export function fromYcc(y: number, cb: number, cr: number): [number, number, number] {
  const r = y + 1.5748 * cr;
  const b = y + 1.8556 * cb;
  const g = (y - 0.2126 * r - 0.0722 * b) / 0.7152;
  return [r, g, b];
}

function gaussian(x: number, sigma: number): number {
  return Math.exp(-(x * x) / (2 * sigma * sigma));
}

/**
 * ONE step of the chroma blur along an axis — the H pass reads the source,
 * the V pass reads the H pass's output. Luma is copied through untouched.
 */
export function chromaBlurAt(img: DetailImage, x: number, y: number, terms: DetailTerms, axis: 'x' | 'y'): [number, number, number] {
  const [r, g, b] = pixelAt(img, x, y);
  const [Y] = toYcc(r, g, b);
  let cb = 0;
  let cr = 0;
  let sum = 0;
  for (let k = -terms.chromaRadius; k <= terms.chromaRadius; k += 1) {
    const w = gaussian(k, terms.chromaSigma);
    const [nr, ng, nb] = axis === 'x' ? pixelAt(img, x + k, y) : pixelAt(img, x, y + k);
    const [, ncb, ncr] = toYcc(nr, ng, nb);
    cb += ncb * w;
    cr += ncr * w;
    sum += w;
  }
  return fromYcc(Y, cb / sum, cr / sum);
}

/** The bilateral on luma over the 7×7 window; RGB follows the luma as one ratio. */
export function bilateralAt(img: DetailImage, x: number, y: number, terms: DetailTerms): [number, number, number] {
  const [r, g, b] = pixelAt(img, x, y);
  const Y = lumaOf(r, g, b);
  let acc = 0;
  let sum = 0;
  const R = BILATERAL_RADIUS;
  for (let dy = -R; dy <= R; dy += 1) {
    for (let dx = -R; dx <= R; dx += 1) {
      const [nr, ng, nb] = pixelAt(img, x + dx, y + dy);
      const nY = lumaOf(nr, ng, nb);
      const w = gaussian(Math.hypot(dx, dy), terms.spatialSigma) * gaussian(nY - Y, terms.rangeSigma);
      acc += nY * w;
      sum += w;
    }
  }
  const out = acc / sum;
  return scaleToLuma(r, g, b, Y, out);
}

/** RGB brought to a new luma by one ratio — hue and saturation kept; black stays black. */
export function scaleToLuma(r: number, g: number, b: number, Y: number, target: number): [number, number, number] {
  if (Y <= 1e-6) return [target, target, target];
  const k = target / Y;
  return [Math.max(0, r * k), Math.max(0, g * k), Math.max(0, b * k)];
}

/** How steep the luma is here: the largest luma difference to a 3×3 neighbour. */
export function edgeAt(img: DetailImage, x: number, y: number): number {
  const [r, g, b] = pixelAt(img, x, y);
  const Y = lumaOf(r, g, b);
  let edge = 0;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (!dx && !dy) continue;
      const [nr, ng, nb] = pixelAt(img, x + dx, y + dy);
      edge = Math.max(edge, Math.abs(lumaOf(nr, ng, nb) - Y));
    }
  }
  return edge;
}

function smoothstep(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** The edge steepness at which defringing begins and is fully on, in encoded luma. */
export const DEFRINGE_EDGE = { from: 0.06, to: 0.25 } as const;
/** How purple a chroma must be (the smaller of Cb, Cr) to count. */
export const DEFRINGE_PURPLE = { from: 0.0, to: 0.04 } as const;

/** Purple chroma at a steep luma edge, pulled toward neutral by `terms.defringe`. */
export function defringeAt(img: DetailImage, x: number, y: number, terms: DetailTerms): [number, number, number] {
  const [r, g, b] = pixelAt(img, x, y);
  const [Y, cb, cr] = toYcc(r, g, b);
  const purple = smoothstep(DEFRINGE_PURPLE.from, DEFRINGE_PURPLE.to, Math.min(cb, cr));
  const edge = smoothstep(DEFRINGE_EDGE.from, DEFRINGE_EDGE.to, edgeAt(img, x, y));
  const keep = 1 - terms.defringe * purple * edge;
  return fromYcc(Y, cb * keep, cr * keep);
}

/**
 * How steep the luma is here, as a Sobel magnitude over 3×3 divided by 8 — a
 * step of height `h` reads `h / 2` on its edge. What Masking thresholds.
 */
export function edgeSobel(img: DetailImage, x: number, y: number): number {
  const l = (dx: number, dy: number) => {
    const [r, g, b] = pixelAt(img, x + dx, y + dy);
    return lumaOf(r, g, b);
  };
  const gx = (l(1, -1) + 2 * l(1, 0) + l(1, 1) - l(-1, -1) - 2 * l(-1, 0) - l(-1, 1)) / 8;
  const gy = (l(-1, 1) + 2 * l(0, 1) + l(1, 1) - l(-1, -1) - 2 * l(0, -1) - l(1, -1)) / 8;
  return Math.hypot(gx, gy);
}

/** The Masking weight of a pixel: 1 everywhere with no mask, else rising to 1 at the edge steepness asked for. */
export function sharpenMaskAt(img: DetailImage, x: number, y: number, terms: DetailTerms): number {
  if (terms.sharpenMask <= 0) return 1;
  return smoothstep(0.25 * terms.sharpenMask, terms.sharpenMask, edgeSobel(img, x, y));
}

/**
 * The unsharp mask on luma: a 2D Gaussian blur of the luma, the high-pass
 * damped by Detail and weighted by Masking, gained, RGB following as one ratio.
 */
export function sharpenAt(img: DetailImage, x: number, y: number, terms: DetailTerms): [number, number, number] {
  const [r, g, b] = pixelAt(img, x, y);
  const Y = lumaOf(r, g, b);
  let acc = 0;
  let sum = 0;
  const R = terms.sharpenRadius;
  for (let dy = -R; dy <= R; dy += 1) {
    for (let dx = -R; dx <= R; dx += 1) {
      const [nr, ng, nb] = pixelAt(img, x + dx, y + dy);
      const w = gaussian(Math.hypot(dx, dy), terms.sharpenSigma);
      acc += lumaOf(nr, ng, nb) * w;
      sum += w;
    }
  }
  const blurred = acc / sum;
  const h = Y - blurred;
  const damped = h / (1 + terms.sharpenDamp * Math.abs(h));
  const out = Math.max(0, Y + terms.sharpenGain * damped * sharpenMaskAt(img, x, y, terms));
  return scaleToLuma(r, g, b, Y, out);
}

/** The whole picture through one operation — for a spec, or for a small gate picture. */
export function applyDetail(
  img: DetailImage,
  op: (img: DetailImage, x: number, y: number) => [number, number, number],
): DetailImage {
  const out = new Float32Array(img.data.length);
  for (let y = 0; y < img.height; y += 1) {
    for (let x = 0; x < img.width; x += 1) {
      const [r, g, b] = op(img, x, y);
      out.set([r, g, b], (y * img.width + x) * 3);
    }
  }
  return { width: img.width, height: img.height, data: out };
}

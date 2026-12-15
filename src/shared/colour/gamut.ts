/**
 * A picture's GAMUT — which primaries its numbers are in — and the arithmetic
 * between the two the suite speaks: sRGB, which everything was, and Display
 * P3 (`docs/display-p3.md`).
 *
 * Display P3 is DCI-P3's primaries under a D65 white with the sRGB transfer
 * curve. Sharing the white and the curve with sRGB is what makes it cheap:
 * going from one to the other is ONE 3×3 in linear light, a code decodes to
 * light the same way in both, and no pass that works on light or on a kernel
 * has anything to change. What does change is everything that NAMES
 * primaries: a luminance weight, a matrix stored in linear sRGB, the clip a
 * decoder makes, the profile a file carries.
 *
 * `null` is sRGB — the absence, as every stored picture reads.
 *
 * Pure and DOM-free.
 */

import { apply3, inverse3, mul3 } from '../raw/white-balance';

/** A gamut wider than sRGB. There is one. */
export type Gamut = 'p3';

/** What a field or an argument holds: a wide gamut, or nothing for sRGB. */
export type GamutChoice = Gamut | null | undefined;

type M3 = number[];
type Xy = readonly [number, number];

/** CIE xy of the two sets of primaries and of their shared white, D65. */
const D65: Xy = [0.3127, 0.329];
const SRGB_PRIMARIES: readonly [Xy, Xy, Xy] = [[0.64, 0.33], [0.3, 0.6], [0.15, 0.06]];
const P3_PRIMARIES: readonly [Xy, Xy, Xy] = [[0.68, 0.32], [0.265, 0.69], [0.15, 0.06]];

function xyzOf([x, y]: Xy): [number, number, number] {
  return [x / y, 1, (1 - x - y) / y];
}

/** Linear RGB → XYZ for a set of primaries under `white`: the primaries scaled so that RGB (1, 1, 1) is the white. */
export function rgbToXyz(primaries: readonly [Xy, Xy, Xy], white: Xy = D65): M3 {
  const [r, g, b] = primaries.map(xyzOf);
  const cols: M3 = [r[0], g[0], b[0], r[1], g[1], b[1], r[2], g[2], b[2]];
  const inv = inverse3(cols);
  if (!inv) throw new Error('degenerate primaries');
  const s = apply3(inv, xyzOf(white));
  return [cols[0] * s[0], cols[1] * s[1], cols[2] * s[2], cols[3] * s[0], cols[4] * s[1], cols[5] * s[2], cols[6] * s[0], cols[7] * s[1], cols[8] * s[2]];
}

/** Each row scaled to sum to exactly 1: a grey must come out a grey to the last bit, not to 1e-16. */
function whiteKept(m: M3): M3 {
  const out = [...m];
  for (let r = 0; r < 3; r += 1) {
    const sum = out[r * 3] + out[r * 3 + 1] + out[r * 3 + 2];
    for (let c = 0; c < 3; c += 1) out[r * 3 + c] /= sum;
  }
  return out;
}

export const SRGB_TO_XYZ: readonly number[] = Object.freeze(rgbToXyz(SRGB_PRIMARIES));
export const P3_TO_XYZ: readonly number[] = Object.freeze(rgbToXyz(P3_PRIMARIES));

/** Linear sRGB → linear Display P3. Every sRGB colour lands inside [0, 1]³. */
export const SRGB_TO_P3: readonly number[] = Object.freeze(whiteKept(mul3(inverse3(P3_TO_XYZ as M3)!, SRGB_TO_XYZ as M3)));
/** Linear Display P3 → linear sRGB. A colour past sRGB comes out with a channel below 0 or above 1. */
export const P3_TO_SRGB: readonly number[] = Object.freeze(whiteKept(mul3(inverse3(SRGB_TO_XYZ as M3)!, P3_TO_XYZ as M3)));

/**
 * Rec.709 luminance weights — the very literals the develop has always used
 * (`develop.ts`), not the primaries' sixth decimal: the sRGB path must stay
 * what it was to the bit.
 */
export const LUM_SRGB: readonly [number, number, number] = Object.freeze([0.2126, 0.7152, 0.0722]) as readonly [number, number, number];

/**
 * The SAME luminance read off linear P3: the sRGB weights carried through
 * P3 → sRGB, so `Y(p3) === Y(srgb of it)` by construction — which is what
 * lets a tone curve, a luma curve and a saturation give one colour in both
 * spaces wherever that colour fits sRGB.
 */
export const LUM_P3: readonly [number, number, number] = Object.freeze([
  LUM_SRGB[0] * P3_TO_SRGB[0] + LUM_SRGB[1] * P3_TO_SRGB[3] + LUM_SRGB[2] * P3_TO_SRGB[6],
  LUM_SRGB[0] * P3_TO_SRGB[1] + LUM_SRGB[1] * P3_TO_SRGB[4] + LUM_SRGB[2] * P3_TO_SRGB[7],
  LUM_SRGB[0] * P3_TO_SRGB[2] + LUM_SRGB[1] * P3_TO_SRGB[5] + LUM_SRGB[2] * P3_TO_SRGB[8],
]) as readonly [number, number, number];

/** A stored value read back: `'p3'`, or null for anything else. */
export function normaliseGamut(raw: unknown): Gamut | null {
  return raw === 'p3' ? 'p3' : null;
}

/** The luminance weights of a picture's linear RGB. */
export function luminanceWeights(gamut: GamutChoice): readonly [number, number, number] {
  return gamut === 'p3' ? LUM_P3 : LUM_SRGB;
}

/** Linear sRGB → the gamut's linear RGB, as a 3×3; null for sRGB itself. */
export function fromSrgbMatrix(gamut: GamutChoice): readonly number[] | null {
  return gamut === 'p3' ? SRGB_TO_P3 : null;
}

/** The gamut's linear RGB → linear sRGB, as a 3×3; null for sRGB itself. */
export function toSrgbMatrix(gamut: GamutChoice): readonly number[] | null {
  return gamut === 'p3' ? P3_TO_SRGB : null;
}

/**
 * A 3×3 that acts on LINEAR sRGB (a white balance, a camera profile's
 * correction), as the matrix that does the same thing to the gamut's linear
 * RGB: into sRGB, the matrix, back.
 */
export function conjugateForGamut(matrix: readonly number[], gamut: GamutChoice): number[] {
  if (gamut !== 'p3') return [...matrix];
  return mul3(SRGB_TO_P3 as M3, mul3(matrix as M3, P3_TO_SRGB as M3));
}

/**
 * The sRGB curve with no ceiling and its toe mirrored below black — `glsl.ts`'s
 * `SRGB_TRANSFER`, so a channel past the gamut comes back where it went in
 * (`lut/transfer.ts` clamps to [0, 1], which is right for a code and wrong
 * for a conversion).
 */
function decodeSigned(code: number): number {
  const a = code < 0 ? -code : code;
  const lin = a <= 0.04045 ? a / 12.92 : Math.pow((a + 0.055) / 1.055, 2.4);
  return code < 0 ? -lin : lin;
}

function encodeSigned(linear: number): number {
  const a = linear < 0 ? -linear : linear;
  const code = a <= 0.04045 / 12.92 ? a * 12.92 : 1.055 * Math.pow(a, 1 / 2.4) - 0.055;
  return linear < 0 ? -code : code;
}

/**
 * Display P3 codes → sRGB codes, UNCLIPPED: a colour sRGB cannot hold comes
 * out below 0 or above 1, and the caller decides what that means.
 */
export function p3CodesToSrgb(r: number, g: number, b: number): [number, number, number] {
  const lin = apply3(P3_TO_SRGB as M3, [decodeSigned(r), decodeSigned(g), decodeSigned(b)]);
  return [encodeSigned(lin[0]), encodeSigned(lin[1]), encodeSigned(lin[2])];
}

/** sRGB codes → Display P3 codes. Inside [0, 1] for every sRGB colour; signed like its twin. */
export function srgbCodesToP3(r: number, g: number, b: number): [number, number, number] {
  const lin = apply3(SRGB_TO_P3 as M3, [decodeSigned(r), decodeSigned(g), decodeSigned(b)]);
  return [encodeSigned(lin[0]), encodeSigned(lin[1]), encodeSigned(lin[2])];
}

/**
 * The space a RENDER runs in: the picture's working gamut where the
 * destination takes it, sRGB everywhere else. A destination is a stage on a
 * screen, or an export — it says whether it shows or writes Display P3. The
 * one question every host asks before it bakes a cube or decodes a RAW: a
 * picture's `gamut` alone never decides a render.
 */
export function renderGamut(working: GamutChoice, destinationTakesP3: boolean): Gamut | null {
  return working === 'p3' && destinationTakesP3 ? 'p3' : null;
}

/** What a canvas context or an `ImageData` is asked for. */
export function canvasColorSpace(gamut: GamutChoice): 'srgb' | 'display-p3' {
  return gamut === 'p3' ? 'display-p3' : 'srgb';
}

/** The space's name, as a panel and a run's line say it. */
export function gamutLabel(gamut: GamutChoice): string {
  return gamut === 'p3' ? 'Display P3' : 'sRGB';
}

/** Whether a linear colour of `gamut` lies outside sRGB by more than `eps` — the pixels a wide render adds. */
export function outsideSrgb(rgb: readonly [number, number, number], gamut: GamutChoice, eps = 1e-4): boolean {
  if (gamut !== 'p3') return false;
  const s = apply3(P3_TO_SRGB as M3, rgb as [number, number, number]);
  return s[0] < -eps || s[1] < -eps || s[2] < -eps || s[0] > 1 + eps || s[1] > 1 + eps || s[2] > 1 + eps;
}

// --- chromatic adaptation, for a profile -------------------------------------

const BRADFORD: M3 = [0.8951, 0.2664, -0.1614, -0.7502, 1.7135, 0.0367, 0.0389, -0.0685, 1.0296];
/** The ICC profile connection space's white, D50, as XYZ. */
export const D50_XYZ: readonly [number, number, number] = Object.freeze([0.9642, 1, 0.8249]) as readonly [number, number, number];

/** Bradford's adaptation from D65 to D50 — the `chad` an ICC v4 display profile carries. */
export function bradfordD65ToD50(): M3 {
  const src = apply3(BRADFORD, xyzOf(D65));
  const dst = apply3(BRADFORD, [...D50_XYZ]);
  const scale: M3 = [dst[0] / src[0], 0, 0, 0, dst[1] / src[1], 0, 0, 0, dst[2] / src[2]];
  return mul3(inverse3(BRADFORD)!, mul3(scale, BRADFORD));
}

/** A gamut's three colorants as an ICC profile states them: XYZ adapted to D50, one triplet per primary. */
export function colorantsD50(gamut: GamutChoice): { r: [number, number, number]; g: [number, number, number]; b: [number, number, number] } {
  const m = mul3(bradfordD65ToD50(), (gamut === 'p3' ? P3_TO_XYZ : SRGB_TO_XYZ) as M3);
  return { r: [m[0], m[3], m[6]], g: [m[1], m[4], m[7]], b: [m[2], m[5], m[8]] };
}

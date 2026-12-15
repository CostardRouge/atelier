/**
 * The rendering a DNG ASKS FOR — what its own tags say a converter should do
 * with its sensor before anyone touches a slider (2026-12-14, his report: a
 * DJI DNG «looks way better» opened on his Mac than in the suite; the
 * measurements and their sources are `docs/dji-dng-rendering.md`).
 *
 * A DNG is not only a sensor: its IFD0 states an exposure to add
 * (`BaselineExposure` + `BaselineExposureOffset`, in stops — DJI writes from
 * −0.75 to +1.32 depending on the body) and its colour profile may carry a
 * tone curve (`ProfileToneCurve`); a file with none is to be drawn through
 * the DEFAULT curve every DNG reader shares. Adobe's reference renderer
 * (`dng_render.cpp`) does exactly that, and so do Lightroom, Apple's RAW
 * engine and darktable: it is why those open the file looking like the
 * camera's picture, and why a metered gain under a curve of our own did not
 * (measured on seven DJI files: up to 1.2 stops off the camera's render).
 *
 * `dngIntent` composes it as ONE base curve, applied per channel with the
 * hue kept (`BaseCurve.per`, the SDK's `RGBTone`), at a gain of exactly 1 —
 * the decoder's white is the sensor's:
 *
 * - a NEGATIVE exposure darkens through the curve, white staying white: the
 *   SDK's own `dng_function_exposure_tone` — a slope of 2^stops under a
 *   quarter, then a parabola up to (1, 1);
 * - a POSITIVE one is a gain, 2^stops. The SDK clips what it sends past
 *   white; here it is ROLLED OFF from `DNG_SHOULDER_KNEE` up to the sensor's
 *   own top instead — the one departure, said: under the knee the picture is
 *   the SDK's to the value, above it a sky the sensor held is kept (measured
 *   on a +1.32 file: 15.6 % of the frame at white against 2.6 %, the median
 *   unmoved);
 * - then the tone curve: the file's own, else the default
 *   (`DNG_DEFAULT_TONE`).
 *
 * Not applied, as everywhere here: `ProfileGainTableMap` (Apple's local tone
 * map) — a file that carries one is NOT given its intent at all, since its
 * intent needs that table and the rest alone would be dark and flat.
 *
 * Pure and DOM-free.
 */

import { linearCurvePoints, type BaseCurve } from './base-curve';
import { makeCurve, type CurvePoint } from './curves';

/** What `dngIntent` reads of a DNG's profile (`exif/dng-profile.ts`). */
export interface DngIntentFacts {
  baselineExposure?: number | null;
  baselineExposureOffset?: number | null;
  /** `ProfileToneCurve`: [x, y] pairs in linear light on [0, 1]. */
  toneCurve?: readonly (readonly [number, number])[] | null;
  /** The file carries a `ProfileGainTableMap`. */
  gainTableMap?: boolean;
}

export interface DngIntent {
  /** The stops the file asks for, as applied (bounded). */
  exposure: number;
  /** The tone curve is the file's own; false for the default one. */
  ownCurve: boolean;
  /** The whole intent as one `file` base curve, per channel; the gain it goes with is 1 (`rawGainOf`). */
  curve: BaseCurve;
}

/** A stranger's file may state anything: past four stops either way it is not an exposure. */
export const DNG_EXPOSURE_REACH = 4;

/** Where the roll-off of a raised exposure starts, as a share of white. */
export const DNG_SHOULDER_KNEE = 0.5;

/**
 * The default tone curve of a DNG with none of its own, in LINEAR light —
 * nineteen readings of the table every DNG reader shares (Adobe's
 * `dng_tone_curve_acr3_default`, 1025 entries in the DNG SDK), dense near
 * black where it bends. Joined by this module's monotone cubic they stay
 * within 0.2 of an 8-bit code of the table.
 */
export const DNG_DEFAULT_TONE: readonly (readonly [number, number])[] = Object.freeze([
  [0, 0],
  [0.00390625, 0.00314],
  [0.0078125, 0.00623],
  [0.015625, 0.01485],
  [0.0234375, 0.02643],
  [0.03125, 0.04002],
  [0.046875, 0.07057],
  [0.0625, 0.10433],
  [0.09375, 0.17901],
  [0.125, 0.25961],
  [0.1875, 0.40389],
  [0.25, 0.52069],
  [0.3125, 0.61436],
  [0.375, 0.69035],
  [0.5, 0.80486],
  [0.625, 0.88453],
  [0.75, 0.93986],
  [0.875, 0.97702],
  [1, 1],
] as const);

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/** A tone curve's pairs as a function on [0, 1], or null for what is not a curve there. */
function toneOf(pairs: readonly (readonly [number, number])[] | null | undefined): ((x: number) => number) | null {
  if (!pairs || pairs.length < 2) return null;
  const pts: CurvePoint[] = [];
  for (const [x, y] of pairs) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    const last = pts[pts.length - 1];
    if (last && x <= last.x) continue;
    pts.push({ x: clamp01(x), y: clamp01(y) });
  }
  if (pts.length < 2 || pts[0].x !== 0 || pts[pts.length - 1].x !== 1) return null;
  return makeCurve(pts);
}

/**
 * A negative exposure as a curve that keeps white at white — the SDK's
 * `dng_function_exposure_tone`: the slope `2^stops` up to a quarter, then the
 * parabola through (1, 1) that leaves the quarter at that slope's value.
 */
export function exposureTone(stops: number): (x: number) => number {
  if (!(stops < 0)) return (x) => x;
  const slope = Math.pow(2, stops);
  const a = (16 / 9) * (1 - slope);
  const b = slope - 0.5 * a;
  const c = 1 - a - b;
  return (x) => (x <= 0.25 ? x * slope : (a * x + b) * x + c);
}

/**
 * A gain of `gain` ≥ 1 that never clips: the value itself under the knee,
 * then a roll-off leaving the knee at slope 1 and reaching white, flat, where
 * the gained sensor tops (`gain`). Takes the GAINED value, in [0, gain].
 */
export function exposureShoulder(gain: number, knee = DNG_SHOULDER_KNEE): (u: number) => number {
  if (!(gain > 1)) return (u) => (u > 1 ? 1 : u);
  const power = (gain - knee) / (1 - knee);
  return (u) => {
    if (u <= knee) return u;
    const t = (u - knee) / (gain - knee);
    return t >= 1 ? 1 : knee + (1 - knee) * (1 - Math.pow(1 - t, power));
  };
}

/** The stops a DNG asks for: its baseline exposure and the profile's offset, bounded. */
export function dngExposure(facts: DngIntentFacts): number {
  const stops = (Number.isFinite(facts.baselineExposure) ? (facts.baselineExposure as number) : 0) +
    (Number.isFinite(facts.baselineExposureOffset) ? (facts.baselineExposureOffset as number) : 0);
  return Math.max(-DNG_EXPOSURE_REACH, Math.min(DNG_EXPOSURE_REACH, stops));
}

/**
 * The intent of a DNG whose profile reads `facts`, or null where it cannot be
 * honoured: no profile at all (not a DNG), or one that needs a gain table map.
 */
export function dngIntent(facts: DngIntentFacts | null | undefined): DngIntent | null {
  if (!facts || facts.gainTableMap) return null;
  const exposure = dngExposure(facts);
  const own = toneOf(facts.toneCurve);
  const tone = own ?? toneOf(DNG_DEFAULT_TONE);
  if (!tone) return null;
  const gain = Math.pow(2, Math.max(0, exposure));
  const shoulder = exposureShoulder(gain);
  const darker = exposureTone(exposure);
  const points = linearCurvePoints((x) => tone(clamp01(exposure > 0 ? shoulder(x * gain) : darker(x))));
  if (!points) return null;
  return { exposure, ownCurve: own !== null, curve: { kind: 'file', points, per: 'channels' } };
}

/**
 * AUTO — what the picture itself says its correction should be.
 *
 * Three verbs, kept apart on purpose, because they answer different questions
 * and one of them is often wrong:
 *
 * - **Auto tone** places the light: an exposure, a contrast, and the two ends
 *   (whites, blacks). All four act on LUMINANCE as one ratio, so no hue moves
 *   and no channel is stretched against another. It wrote `levels.rgb` until
 *   2026-12-06, and that was the burn he reported: a level stretches each
 *   channel on its own with a hard clip (foliage and sky measured 0 → 43 %
 *   clipped and +80 % chroma).
 * - **Auto colour** neutralises the cast: temperature and tint, by grey-world.
 *   On a sunset, a candle-lit room or anything warm ON PURPOSE it is exactly
 *   the wrong answer, which is why it is a second button and never rides along
 *   with the first.
 * - **Auto bands** compresses the ends: shadows lifted, highlights pulled.
 *
 * All are measured on the picture **as shot**, never on what is currently
 * displayed, so pressing Auto twice gives the same answer instead of
 * compounding — it SETS the numbers, it does not nudge them.
 *
 * Everything is SOLVED through this suite's own develop (`toneCurve`,
 * `developStage`), numerically, and then CHECKED: the answer is run over a
 * sample of the picture's own pixels and backed off until it burns and
 * crushes no more than `AUTO_CLIP_BUDGET` beyond what the picture already
 * had. Pure and DOM-free.
 */

import { fromLinear, toLinear } from '../lut/transfer';
import {
  DEFAULT_DEVELOP,
  TEMPERATURE_REACH,
  TINT_REACH,
  decodeTone,
  developStage,
  withGamut,
  encodeTone,
  rawGainOf,
  toneCurve,
  toneShape,
  type DevelopSettings,
} from './develop';
import { HISTOGRAM_BINS } from './histogram';

/** What a picture is, measured once from a small AS-SHOT sample. */
export interface SourceStats {
  /** Encoded-luminance bins, dark to light. */
  bins: number[];
  /** Pixels read. */
  total: number;
  /**
   * Mean of each channel in LINEAR light, over pixels clipped at neither end.
   * Clipped pixels carry no colour information — a blown sky is (1,1,1)
   * whatever it really was — and letting them vote drags every white balance
   * toward neutral.
   */
  linearMean: [number, number, number];
  /** Pixels that voted for `linearMean`; 0 means there is nothing to balance. */
  counted: number;
  /**
   * Bins of each pixel's BRIGHTEST channel, encoded — where the white point is
   * read. A sunset's red sits at 247 while its luminance says 175: a white
   * point taken on luminance burns half the frame. Absent on stats stored
   * before 2026-12-06 (`shot-record.ts`): the luminance then stands in.
   */
  peakBins?: number[];
  /**
   * Up to `AUTO_SAMPLE_MAX` of the picture's pixels, RGB bytes in a row — what
   * an answer is CHECKED on (`guardAuto`). Absent, nothing is checked.
   */
  sample?: Uint8Array;
}

const WHITE = 254;
const BLACK = 1;

/** The share of pixels allowed past each end when an end is placed. */
export const TONE_CLIP = 0.0025;
/** The same for the brightest channel: a little more, since speculars live there. */
const PEAK_CLIP = 0.003;
/**
 * And for the room an EXPOSURE may take: a thousandth. A night's lamps are a
 * few pixels in a thousand, and they are what says the frame is dark on
 * purpose rather than underexposed (driven 2026-12-06: nine small lamps, a
 * quarter of a percent of the frame, were under `PEAK_CLIP` and the night was
 * raised a stop and a half).
 */
const LIGHTS_CLIP = 0.001;
/** How many pixels an answer is checked on. */
export const AUTO_SAMPLE_MAX = 4096;
/**
 * The share of the picture an Auto answer may burn or crush BEYOND what it
 * already had (his answer, 2026-12-06: 0.5 %). Above it the answer is backed
 * off, the ends first, then the contrast, then the exposure.
 */
export const AUTO_CLIP_BUDGET = 0.005;

/** Where the median is aimed, and how far it is actually pulled there. */
const MID_TARGET = 0.5;
const MID_PULL = 0.6;
/** A median this close to the middle is where it should be: only its excess past the band is pulled. */
const MID_BAND = 0.08;
/** Where the brightest channel and the darkest luminance are aimed (encoded): 246 and 8. */
const TOP_TARGET = 0.965;
const BOTTOM_TARGET = 0.03;
/** The darkest tones standing this far off black leave an exposure its whole way down. */
const BOTTOM_ROOM = 0.25;
/** How far an end is pulled to its target. */
const END_PULL = 0.8;
/** The 10th-to-90th percentile spread a picture with ordinary contrast shows, and how far a flat one is pulled to it. */
const SPREAD_TARGET = 0.5;
const CONTRAST_PULL = 0.6;
/**
 * How far Auto may go on each slider. Taste constants, named for his
 * pictures: an Auto that pegs a slider is an Auto he has to undo.
 */
export const AUTO_EXPOSURE_MAX = 1.5;
export const AUTO_CONTRAST_MAX = 40;
export const AUTO_WHITES_MAX = 50;
export const AUTO_BLACKS_MAX = 50;
export const AUTO_SHADOWS_MAX = 50;
export const AUTO_HIGHLIGHTS_MAX = 60;
/**
 * The contrast pivots on mid-grey, so on a picture whose median sits far from
 * it — a night, a snow field — a contrast only drives the picture further into
 * its end. It fades to nothing as the median leaves the middle by this much.
 */
const CONTRAST_PIVOT_L = 0.46;
const KEY_REACH = 0.4;
/** A median under / over these (as shown) is a low-key / high-key picture: its bands are held back. */
const LOW_KEY = 0.2;
const HIGH_KEY = 0.75;
/** Narrower than this and there is no range to place — a flat grey card, a blank frame. */
const MIN_TONE_SPAN = 0.02;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Measure RGBA bytes (a canvas's `ImageData.data`) of the picture AS SHOT.
 * The same sample size and the same Rec.709 weighting as the histogram, so the
 * two instruments agree about where the light is. `forAuto` adds what Auto's
 * solve and its check read (`peakBins`, `sample`) — left out of the stats a
 * shot record keeps, which only feed the model.
 */
export function measureSource(rgba: ArrayLike<number>, binCount = HISTOGRAM_BINS, forAuto = false): SourceStats {
  const count = Math.max(1, Math.floor(binCount));
  const bins = new Array<number>(count).fill(0);
  const pixels = Math.floor(rgba.length / 4);
  const peakBins = forAuto ? new Array<number>(count).fill(0) : null;
  const stride = Math.max(1, Math.ceil(pixels / AUTO_SAMPLE_MAX));
  const sample = forAuto ? new Uint8Array(Math.ceil(pixels / stride) * 3) : null;
  let kept = 0;
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let counted = 0;
  for (let i = 0; i < pixels; i += 1) {
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    bins[Math.min(count - 1, Math.max(0, Math.floor((y * count) / 256)))] += 1;
    if (peakBins) {
      const peak = r > g ? (r > b ? r : b) : g > b ? g : b;
      peakBins[Math.min(count - 1, Math.max(0, Math.floor((peak * count) / 256)))] += 1;
    }
    if (sample && i % stride === 0) {
      sample[kept] = r;
      sample[kept + 1] = g;
      sample[kept + 2] = b;
      kept += 3;
    }
    const clipped = r >= WHITE || g >= WHITE || b >= WHITE;
    const crushed = r <= BLACK && g <= BLACK && b <= BLACK;
    if (!clipped && !crushed) {
      sr += toLinear(r / 255, 'srgb');
      sg += toLinear(g / 255, 'srgb');
      sb += toLinear(b / 255, 'srgb');
      counted += 1;
    }
  }
  const stats: SourceStats = {
    bins,
    total: pixels,
    linearMean: counted ? [sr / counted, sg / counted, sb / counted] : [0, 0, 0],
    counted,
  };
  if (peakBins && sample) {
    stats.peakBins = peakBins;
    stats.sample = sample.subarray(0, kept);
  }
  return stats;
}

/**
 * The encoded value (0..1) below which share `p` of the pixels sit. Interpolated
 * INSIDE the bin it lands in: at 64 bins a whole bin is four 8-bit codes, and a
 * black point that can only be a multiple of four is a visibly coarse one.
 */
export function percentile(bins: readonly number[], total: number, p: number): number {
  if (total <= 0 || bins.length === 0) return clamp(p, 0, 1);
  const want = total * clamp(p, 0, 1);
  let below = 0;
  for (let i = 0; i < bins.length; i += 1) {
    const n = bins[i];
    if (below + n >= want) {
      const within = n > 0 ? (want - below) / n : 0;
      return clamp((i + within) / bins.length, 0, 1);
    }
    below += n;
  }
  return 1;
}

// --- the solve: through the develop itself -----------------------------------

/**
 * What the picture is developed FROM, which Auto does not choose: a RAW's
 * base, gain, white balance, profile and base curve. Everything else is Auto's
 * to set from a neutral develop — it measures as shot.
 */
function materialOf(d: DevelopSettings | null | undefined): DevelopSettings {
  if (!d) return { ...DEFAULT_DEVELOP };
  return { ...DEFAULT_DEVELOP, base: d.base, rawGain: d.rawGain, rawWb: d.rawWb, rawProfile: d.rawProfile, baseCurve: d.baseCurve };
}

/**
 * Where a develop sends an AS-SHOT encoded luminance: the exposure, then the
 * tone curve — `developLinear`'s own luminance path, without the colour.
 * Monotone, so a percentile of the picture as shot maps to the same
 * percentile developed.
 *
 * A RAW's measured gain is NOT applied here: the as-shot sample of a RAW is
 * its 8-bit copy, which already carries it (`RawDecoded.bytes`). The tone
 * shape still knows it, so a recovery reaches the headroom it will reach.
 */
function lumThrough(d: DevelopSettings): (L: number) => number {
  const shape = toneShape(d);
  const gain = d.exposure ? Math.pow(2, d.exposure) : 1;
  return (L) => toneCurve(encodeTone(toLinear(clamp(L, 0, 1), 'srgb') * gain), d, shape);
}

/**
 * The value of ONE slider, between 0 and `limit` (signed), that brings `f` to
 * `target` — `f` being monotone in the slider, as every tone slider is. 0 when
 * the slider cannot move `f` there at all (no weight at that luminance) or
 * when the target lies the other way; `limit` when it runs out first.
 */
function solveSlider(f: (v: number) => number, target: number, limit: number): number {
  const at0 = f(0);
  const atLimit = f(limit);
  const reach = atLimit - at0;
  const want = target - at0;
  if (Math.abs(reach) < 1e-5 || Math.abs(want) < 1e-5 || want * reach < 0) return 0;
  if (Math.abs(want) >= Math.abs(reach)) return limit;
  let a = 0;
  let b = limit;
  for (let i = 0; i < 24; i += 1) {
    const mid = (a + b) / 2;
    if ((f(mid) - at0) * Math.sign(reach) < Math.abs(want)) a = mid;
    else b = mid;
  }
  return (a + b) / 2;
}

/** A slider's whole units. */
function whole(v: number): number {
  const r = Math.round(v);
  return r === 0 ? 0 : r;
}

/** Exposure's own step, 0.05 EV. */
function stops(v: number): number {
  const r = Math.round(v * 20) / 20;
  return r === 0 ? 0 : r;
}

// --- the check: an answer run over the picture's own pixels ------------------

/** The fields the three verbs may write between them. */
export type AutoPatch = Partial<Pick<DevelopSettings, 'exposure' | 'contrast' | 'whites' | 'blacks' | 'shadows' | 'highlights'>>;

/** Which sample pixels a develop leaves burned (a channel at white) and crushed (all at black). */
function clipFlags(sample: Uint8Array, d: DevelopSettings): { white: Uint8Array; black: Uint8Array } {
  // On the sample's own sRGB bytes, whatever gamut the picture works in.
  const stage = developStage(withGamut(d, null));
  // The stage reads a RAW in its SENSOR's range and applies the measured gain
  // itself; the sample already carries it (`lumThrough`), so it is taken off.
  const gain = rawGainOf(d);
  const sensor = gain === 1 ? (v: number) => v / 255 : (v: number) => fromLinear(toLinear(v / 255, 'srgb') / gain, 'srgb');
  const n = Math.floor(sample.length / 3);
  const white = new Uint8Array(n);
  const black = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) {
    const o = i * 3;
    const [r, g, b] = stage(sensor(sample[o]), sensor(sample[o + 1]), sensor(sample[o + 2]));
    const R = Math.round(clamp(r, 0, 1) * 255);
    const G = Math.round(clamp(g, 0, 1) * 255);
    const B = Math.round(clamp(b, 0, 1) * 255);
    if (R >= WHITE || G >= WHITE || B >= WHITE) white[i] = 1;
    else if (R <= BLACK && G <= BLACK && B <= BLACK) black[i] = 1;
  }
  return { white, black };
}

/**
 * The share of the sample an answer burns and crushes that the picture, as
 * its material shows it, did not already have burned and crushed.
 */
export function addedClip(sample: Uint8Array, material: DevelopSettings, patch: AutoPatch): { white: number; black: number } {
  const n = Math.floor(sample.length / 3);
  if (n === 0) return { white: 0, black: 0 };
  const before = clipFlags(sample, material);
  const after = clipFlags(sample, { ...material, ...patch });
  let white = 0;
  let black = 0;
  for (let i = 0; i < n; i += 1) {
    if (after.white[i] && !before.white[i]) white += 1;
    if (after.black[i] && !before.black[i]) black += 1;
  }
  return { white: white / n, black: black / n };
}

/**
 * Whether Auto's fields, with `patch` over them, stay inside the clip budget
 * beyond what the picture as shot already clips — the check an Amount past
 * 100 % is held back by (`auto-amount.ts`). The picture's other Auto fields
 * are applied around it, as `guardAuto` applies Auto tone's under bands.
 */
export function withinClipBudget(sample: Uint8Array | undefined, develop: DevelopSettings, patch: AutoPatch): boolean {
  if (!sample || sample.length < 3) return true;
  const around: AutoPatch = {
    exposure: develop.exposure,
    contrast: develop.contrast,
    whites: develop.whites,
    blacks: develop.blacks,
    shadows: develop.shadows,
    highlights: develop.highlights,
  };
  // A field the patch leaves out (undefined) keeps the picture's own.
  for (const [k, v] of Object.entries(patch)) if (typeof v === 'number') around[k as keyof AutoPatch] = v;
  const { white, black } = addedClip(sample, materialOf(develop), around);
  return white <= AUTO_CLIP_BUDGET && black <= AUTO_CLIP_BUDGET;
}

/** A value brought a step back toward 0: three tenths of it, and the last few units at once. */
function eased(v: number): number {
  return Math.abs(v) <= 4 ? 0 : whole(v * 0.7);
}

/**
 * An answer BACKED OFF until it burns and crushes no more than the budget
 * beyond what the picture had: the ends first (they are what placed pixels
 * against the wall), then the contrast, then the exposure. Only the fields in
 * `mine` are touched — a verb never rewrites another's answer; `around` is
 * what else is applied while it is checked (Auto tone's answer, under bands).
 */
function guardAuto<P extends AutoPatch>(
  sample: Uint8Array | undefined,
  material: DevelopSettings,
  around: AutoPatch,
  patch: P,
  mine: readonly (keyof AutoPatch)[],
): { patch: P; held: boolean } {
  if (!sample || sample.length < 3) return { patch, held: false };
  const p: AutoPatch = { ...patch };
  const before = clipFlags(sample, material);
  const n = before.white.length;
  let held = false;
  const has = (k: keyof AutoPatch) => mine.includes(k);
  for (let pass = 0; pass < 40; pass += 1) {
    const after = clipFlags(sample, { ...material, ...around, ...p });
    let white = 0;
    let black = 0;
    for (let i = 0; i < n; i += 1) {
      if (after.white[i] && !before.white[i]) white += 1;
      if (after.black[i] && !before.black[i]) black += 1;
    }
    if (white / n > AUTO_CLIP_BUDGET) {
      if (has('whites') && (p.whites ?? 0) > 0) p.whites = eased(p.whites ?? 0);
      else if (has('shadows') && (p.shadows ?? 0) > 0) p.shadows = eased(p.shadows ?? 0);
      else if (has('contrast') && (p.contrast ?? 0) > 0) p.contrast = eased(p.contrast ?? 0);
      else if (has('exposure') && (p.exposure ?? 0) > 0) p.exposure = stops(Math.max(0, (p.exposure ?? 0) - 0.1));
      else break;
      held = true;
      continue;
    }
    if (black / n > AUTO_CLIP_BUDGET) {
      if (has('blacks') && (p.blacks ?? 0) < 0) p.blacks = eased(p.blacks ?? 0);
      else if (has('contrast') && (p.contrast ?? 0) > 0) p.contrast = eased(p.contrast ?? 0);
      else if (has('exposure') && (p.exposure ?? 0) < 0) p.exposure = stops(Math.min(0, (p.exposure ?? 0) + 0.1));
      else break;
      held = true;
      continue;
    }
    break;
  }
  return { patch: p as P, held };
}

// --- Auto tone ----------------------------------------------------------------

/** What Auto tone writes, and what it has to say about it. */
export interface AutoTone {
  /** Stops, in exposure's own 0.05 step. */
  exposure: number;
  contrast: number;
  whites: number;
  blacks: number;
  /** The check backed the answer off: it would have burned or crushed past the budget. */
  held: boolean;
  /**
   * The picture is dark or bright ON PURPOSE — a night with its lamps already
   * at white, a snow field with its blacks already at black — so the exposure
   * was left where the range allows, not driven to the middle.
   */
  key: 'low' | 'high' | null;
}

/** The four fields of an Auto tone answer, as a patch. */
export function tonePatch(tone: AutoTone | null): Required<Pick<AutoPatch, 'exposure' | 'contrast' | 'whites' | 'blacks'>> {
  return { exposure: tone?.exposure ?? 0, contrast: tone?.contrast ?? 0, whites: tone?.whites ?? 0, blacks: tone?.blacks ?? 0 };
}

const TONE_FIELDS = ['exposure', 'contrast', 'whites', 'blacks'] as const;

/**
 * The exposure, the contrast and the two ends that place this picture's light
 * — or null when it has no range to place.
 *
 * - **Exposure** pulls the median part of the way to the middle, and ONLY into
 *   the room the picture has: brighter no further than its brightest channel
 *   reaching `TOP_TARGET`, darker no further than its darkest tones reaching
 *   `BOTTOM_TARGET`. That is what tells an underexposed frame (room at the
 *   top) from a night (its lamps already there), and an overexposed one from
 *   snow — a picture already using its range has its key on purpose.
 * - **Contrast** opens a flat picture part of the way to an ordinary spread,
 *   and fades out on a picture whose median sits far from the pivot.
 * - **Whites and blacks** then place the two ends, the top read on the
 *   BRIGHTEST CHANNEL so no colour is pushed through white.
 * - The whole is checked on the picture's pixels (`guardAuto`).
 *
 * `material` is the develop the picture is on (a RAW's base and base curve):
 * the solve runs through it, so the answer places what the stage shows.
 */
export function autoTone(stats: SourceStats, material?: DevelopSettings | null): AutoTone | null {
  if (stats.total <= 0) return null;
  const p = (q: number) => percentile(stats.bins, stats.total, q);
  const lo = p(TONE_CLIP);
  const hi = p(1 - TONE_CLIP);
  if (hi - lo < MIN_TONE_SPAN) return null;
  const mid = p(0.5);
  const peak = stats.peakBins ? Math.max(hi, percentile(stats.peakBins, stats.total, 1 - PEAK_CLIP)) : hi;
  const lights = stats.peakBins ? Math.max(peak, percentile(stats.peakBins, stats.total, 1 - LIGHTS_CLIP)) : Math.max(peak, p(1 - LIGHTS_CLIP));
  const dark = p(0.1);
  const bright = p(0.9);

  const base = materialOf(material);
  const at = (patch: AutoPatch) => lumThrough({ ...base, ...patch });
  // Where a develop sends the BRIGHTEST CHANNEL: the tone curve moves a pixel
  // by the ratio of its luminance, so the channel rides the ratio found at the
  // top of the luminance — not the curve read at the channel's own value.
  const hiLinear = toLinear(hi, 'srgb');
  const channelThrough = (channel: number) => (patch: AutoPatch) =>
    hiLinear > 0 ? encodeTone((toLinear(channel, 'srgb') * decodeTone(at(patch)(hi))) / hiLinear) : at(patch)(channel);
  const topThrough = channelThrough(peak);
  const lightsThrough = channelThrough(lights);
  const shown = at({});
  const bottom0 = shown(lo);
  const m0 = shown(mid);

  // Exposure: the median's EXCESS past a band around the middle, pulled part
  // of the way back, and only into the room the picture has.
  const excess = Math.max(0, Math.abs(m0 - MID_TARGET) - MID_BAND);
  const aim = m0 + Math.sign(MID_TARGET - m0) * excess * MID_PULL;
  const wanted = excess > 0 ? solveSlider((e) => at({ exposure: e })(mid), aim, MID_TARGET > m0 ? AUTO_EXPOSURE_MAX : -AUTO_EXPOSURE_MAX) : 0;
  let exposure = wanted;
  if (wanted > 0) {
    // Brighter: no further than the picture's LIGHTS reaching the top.
    exposure = Math.min(wanted, solveSlider((e) => lightsThrough({ exposure: e }), Math.max(TOP_TARGET, lightsThrough({})), AUTO_EXPOSURE_MAX));
  } else if (wanted < 0) {
    // Darker: by how far the darkest tones stand off black. A bright picture
    // whose blacks are already black is bright on purpose.
    exposure = wanted * clamp((bottom0 - BOTTOM_TARGET) / BOTTOM_ROOM, 0, 1);
  }
  exposure = stops(exposure);
  let key: AutoTone['key'] = null;
  if (Math.abs(wanted) - Math.abs(exposure) > 0.2) key = wanted > 0 ? 'low' : 'high';

  // Contrast: a flat picture opened part of the way, where the pivot is the
  // picture's own middle — and never past either end.
  let contrast = 0;
  {
    const f = at({ exposure });
    const spread = f(bright) - f(dark);
    const centred = clamp(1 - Math.abs(f(mid) - CONTRAST_PIVOT_L) / KEY_REACH, 0, 1);
    if (spread < SPREAD_TARGET && centred > 0) {
      const spreadAt = (c: number) => {
        const g = at({ exposure, contrast: c });
        return g(bright) - g(dark);
      };
      const open = centred * solveSlider(spreadAt, spread + (SPREAD_TARGET - spread) * CONTRAST_PULL, AUTO_CONTRAST_MAX);
      const top = topThrough({ exposure });
      const bottom = f(lo);
      const underTop = top >= TOP_TARGET ? 0 : solveSlider((c) => topThrough({ exposure, contrast: c }), TOP_TARGET, AUTO_CONTRAST_MAX);
      const overBottom = bottom <= BOTTOM_TARGET ? 0 : solveSlider((c) => at({ exposure, contrast: c })(lo), BOTTOM_TARGET, AUTO_CONTRAST_MAX);
      contrast = whole(Math.min(open, underTop, overBottom));
    }
  }

  // The ends, placed last so they land where they are aimed with the rest applied.
  let whites = 0;
  {
    const topAt = (w: number) => topThrough({ exposure, contrast, whites: w });
    const now = topAt(0);
    if (now < TOP_TARGET) whites = whole(solveSlider(topAt, now + (TOP_TARGET - now) * END_PULL, AUTO_WHITES_MAX));
  }
  let blacks = 0;
  {
    const bottomAt = (b: number) => at({ exposure, contrast, whites, blacks: b })(lo);
    const now = bottomAt(0);
    if (now > BOTTOM_TARGET) blacks = whole(solveSlider(bottomAt, now + (BOTTOM_TARGET - now) * END_PULL, -AUTO_BLACKS_MAX));
  }

  const { patch, held } = guardAuto(stats.sample, base, {}, { exposure, contrast, whites, blacks }, TONE_FIELDS);
  return { ...patch, held, key };
}

/**
 * A pixel this little SATURATED — (max − min) / max — is "nearly grey": where
 * a cast can be read. Relative to the pixel's own level, not to 255: a dark
 * brown ground under a sunset is a few codes apart and far from grey (driven
 * 2026-12-06 — measured against 255 it voted, and the sunset was cooled).
 */
const NEUTRAL_CHROMA = 0.2;
/** Under this code a pixel is too dark to say anything about colour (driven: a night sky at 22 codes voted a tint of −30). */
const NEUTRAL_FLOOR = 40;
/** Under this share of nearly grey pixels there is nothing to read a cast on. */
const NEUTRAL_SHARE = 0.05;
/** How far Auto colour moves either slider: past it, the colour is the light's, or the author's. */
export const AUTO_COLOUR_MAX = 30;

/**
 * Temperature and tint that take HALF the cast off the picture's nearly grey
 * pixels — solved against this suite's own two gains rather than against a
 * colour temperature nobody here can measure.
 *
 * It was grey-world over the whole picture, whole: measured 2026-12-06 it
 * wrote ±100 on five scenes of seven (+100/+100 on foliage, −100/−100 on a
 * sunset), because the average of a picture that is green or orange ON
 * PURPOSE is not a cast. Three holds now:
 *
 * - the cast is read on what is NEARLY GREY (`NEUTRAL_CHROMA`), so a sky, a
 *   forest or a sunset does not vote — and where almost nothing is grey it
 *   says so and writes nothing (`refused`);
 * - HALF of it is taken off (the geometric middle between the mean and grey,
 *   through the dropper's own solve): the light a place had is part of it;
 * - either slider stops at `AUTO_COLOUR_MAX`, said by `clamped`.
 *
 * Pick grey is unchanged: the author names the grey, and it is solved whole.
 */
export function autoColour(stats: SourceStats): AutoColour {
  let mean = stats.linearMean;
  if (stats.sample && stats.sample.length >= 3) {
    const n = Math.floor(stats.sample.length / 3);
    let r = 0;
    let g = 0;
    let b = 0;
    let grey = 0;
    for (let i = 0; i < n; i += 1) {
      const o = i * 3;
      const R = stats.sample[o];
      const G = stats.sample[o + 1];
      const B = stats.sample[o + 2];
      const max = R > G ? (R > B ? R : B) : G > B ? G : B;
      const min = R < G ? (R < B ? R : B) : G < B ? G : B;
      if (max >= WHITE || max < NEUTRAL_FLOOR || (max - min) / max > NEUTRAL_CHROMA) continue;
      r += toLinear(R / 255, 'srgb');
      g += toLinear(G / 255, 'srgb');
      b += toLinear(B / 255, 'srgb');
      grey += 1;
    }
    if (grey < n * NEUTRAL_SHARE) return { temperature: 0, tint: 0, clamped: false, refused: true };
    mean = [r / grey, g / grey, b / grey];
  } else if (!stats.counted) {
    return { temperature: 0, tint: 0, clamped: false };
  }
  const [mr, mg, mb] = mean;
  if (!(mr > 0) || !(mg > 0) || !(mb > 0)) return { temperature: 0, tint: 0, clamped: false };
  // Half the cast: the colour midway (in ratios) between the mean and grey.
  const half = whiteBalanceFor([Math.sqrt(mr * mg), mg, Math.sqrt(mb * mg)]);
  const temperature = whole(clamp(half.temperature, -AUTO_COLOUR_MAX, AUTO_COLOUR_MAX));
  const tint = whole(clamp(half.tint, -AUTO_COLOUR_MAX, AUTO_COLOUR_MAX));
  return { temperature, tint, clamped: temperature !== half.temperature || tint !== half.tint };
}

/**
 * The temperature and tint that make ONE linear colour neutral.
 *
 * Auto colour hands it the picture's average (grey-world); the eyedropper
 * hands it the pixel the author said was grey. Same solve, two inputs — a
 * second copy is how the button and the dropper would come to disagree.
 *
 * `developLinear` multiplies red by `1 + t` and blue by `1 - t`, so balancing
 * them wants `t = (mB - mR) / (mB + mR)`; green is then brought to the level
 * the other two met at.
 */
export function whiteBalanceFor(linear: readonly [number, number, number]): AutoColour {
  const [mr, mg, mb] = linear;
  if (!(mr > 0) || !(mg > 0) || !(mb > 0)) return { temperature: 0, tint: 0, clamped: false };
  const t = (mb - mr) / (mb + mr);
  // Rounded HERE, before green is solved: a slider holds whole units, and
  // solving the tint against a temperature finer than the one actually stored
  // aims green at a level red and blue never reach.
  const temperature = Math.round(clamp((t / TEMPERATURE_REACH) * 100, -100, 100));
  // Where red and blue really land — which is short of neutral when the cast
  // is beyond the slider's own reach, and the tint must aim at that, not at
  // the neutral it could not get to.
  const applied = (temperature / 100) * TEMPERATURE_REACH;
  const balanced = mr * (1 + applied);
  const u = 1 - balanced / mg;
  const tint = Math.round(clamp((u / TINT_REACH) * 100, -100, 100));
  // Said out loud rather than quietly delivered: a cast this strong cannot be
  // neutralised by two gains with a range, so the picture stays cast and the
  // panel must not imply it is balanced. The battery gauge's rule.
  const wanted = (t / TEMPERATURE_REACH) * 100;
  return { temperature, tint, clamped: Math.abs(wanted) > 100.5 };
}

/**
 * Where a picture LEANS, and where Auto bands brings it back to. Taste
 * constants, named so they can be moved from his pictures rather than from an
 * argument (`docs/auto-develop.md` §8): a 10th percentile under `DARK_LEAN`
 * means a tenth of the picture sits in the deepest blacks; a 90th over
 * `BRIGHT_LEAN` means a tenth sits against white.
 */
export const DARK_LEAN = 0.15;
export const DARK_TARGET = 0.2;
export const BRIGHT_LEAN = 0.85;
export const BRIGHT_TARGET = 0.8;
/** How far toward its target a leaning end is pulled — part of the way, like the median. */
const BAND_PULL = 0.6;
/** Which percentiles stand for "the shadows" and "the highlights". */
const DARK_P = 0.1;
const BRIGHT_P = 0.9;
/** However deliberate the key, a band keeps this much of its reach. */
const KEY_FLOOR = 0.25;

/** What Auto bands wrote: the two bands, and whether a band ran out before its target. */
export interface AutoBands {
  highlights: number;
  shadows: number;
  clamped: boolean;
}

/**
 * The two bands BETWEEN the ends: `shadows` lifted where the picture leans
 * dark, `highlights` pulled down where it leans bright — or null when it
 * leans neither way.
 *
 * Auto tone places the light and Auto colour neutralises the cast; neither
 * compresses the extremes, which is what a photographer reaches for next on a
 * backlit face or a sky against white. This is that verb, kept apart from the
 * other two for the same reason they are apart: a placement and a compression
 * are different answers, and a person wants one without the other.
 *
 * SOLVED through `toneCurve` itself: the value that moves the 10th percentile
 * part of the way to its target. `after` is Auto tone's answer when its
 * switch is on — the bands then read the picture as tone's exposure LEFT it,
 * so the two verbs are one coherent answer where they used to compound (an
 * underexposed frame was raised by tone AND had its shadows lifted as though
 * it had not been), and the result is checked with tone's whole answer
 * applied. Both are still set from the picture as shot: a second press of
 * either is the same answer.
 *
 * Two holds: a band's reach is capped (`AUTO_SHADOWS_MAX`,
 * `AUTO_HIGHLIGHTS_MAX`) — at black itself the shadows have no weight and
 * the solve used to peg +100 on any night —, and on a picture that is dark or
 * bright on purpose the cap shrinks with how far its median sits past
 * `LOW_KEY` / `HIGH_KEY`: a night's shadows are the night.
 */
export function autoBands(stats: SourceStats, after?: AutoTone | null, material?: DevelopSettings | null): AutoBands | null {
  if (stats.total <= 0) return null;
  const base = materialOf(material);
  const around: AutoPatch = after ? tonePatch(after) : {};
  // The lean is read through tone's EXPOSURE alone: its contrast and its
  // blacks darken the low end on purpose, and a band that lifted it back
  // would be one verb undoing the other.
  const at = (patch: AutoPatch) => lumThrough({ ...base, exposure: around.exposure ?? 0, ...patch });
  const shown = at({});
  const darkAt = percentile(stats.bins, stats.total, DARK_P);
  const brightAt = percentile(stats.bins, stats.total, BRIGHT_P);
  const dark = shown(darkAt);
  const bright = shown(brightAt);
  const median = shown(percentile(stats.bins, stats.total, 0.5));
  let shadows = 0;
  let highlights = 0;
  let clamped = false;
  if (dark < DARK_LEAN) {
    const limit = AUTO_SHADOWS_MAX * clamp(median / LOW_KEY, KEY_FLOOR, 1);
    const asked = solveSlider((s) => at({ shadows: s })(darkAt), dark + (DARK_TARGET - dark) * BAND_PULL, limit);
    shadows = whole(asked);
    if (asked >= limit - 0.5) clamped = true;
  }
  if (bright > BRIGHT_LEAN) {
    const limit = AUTO_HIGHLIGHTS_MAX * clamp((1 - median) / (1 - HIGH_KEY), KEY_FLOOR, 1);
    const asked = solveSlider((h) => at({ highlights: h })(brightAt), bright + (BRIGHT_TARGET - bright) * BAND_PULL, -limit);
    highlights = whole(asked);
    if (asked <= -limit + 0.5) clamped = true;
  }
  if (!shadows && !highlights) return null;
  const { patch } = guardAuto(stats.sample, base, around, { shadows, highlights }, ['shadows', 'highlights']);
  if (!patch.shadows && !patch.highlights) return null;
  return { highlights: patch.highlights ?? 0, shadows: patch.shadows ?? 0, clamped };
}

/** What Auto bands did, for the line that reports it. */
export function describeAutoBands(bands: AutoBands | null): string {
  if (!bands) return 'nothing to recover';
  const parts: string[] = [];
  if (bands.shadows) parts.push(`shadows +${bands.shadows}`);
  if (bands.highlights) parts.push(`highlights ${bands.highlights}`);
  if (bands.clamped) parts.push('as far as Auto goes');
  return parts.join(' · ');
}

/** What Auto colour found. `clamped` means the cast is past the sliders' reach — or past Auto's own. */
export interface AutoColour {
  temperature: number;
  tint: number;
  clamped: boolean;
  /** Auto colour found almost nothing grey to read a cast on, and wrote nothing. */
  refused?: boolean;
}

const plus = (v: number, digits = 0) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`;

/** What Auto tone did, for the line that reports it — or why it did nothing. */
export function describeAutoTone(tone: AutoTone | null): string {
  if (!tone) return 'nothing to place';
  const parts: string[] = [];
  if (tone.exposure) parts.push(`exposure ${plus(tone.exposure, 2)}`);
  if (tone.contrast) parts.push(`contrast ${plus(tone.contrast)}`);
  if (tone.whites) parts.push(`whites ${plus(tone.whites)}`);
  if (tone.blacks) parts.push(`blacks ${plus(tone.blacks)}`);
  if (!parts.length) parts.push('already placed');
  if (tone.key === 'low') parts.push('kept dark');
  if (tone.key === 'high') parts.push('kept bright');
  if (tone.held) parts.push('highlights kept');
  return parts.join(' · ');
}

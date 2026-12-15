/**
 * A DEVELOP: the correction of one picture, as numbers — exposure, brightness,
 * contrast, the four tone bands, white balance, saturation and vibrance.
 *
 * It is a different thing from a GRADE (a look, a `.cube`, per trip or per
 * project) and from an EDIT (overlays, framing, export): a develop belongs to
 * ONE photograph and is never inherited by the next. The design and the
 * reasons are in `docs/photo-develop.md`; the rule that shapes this module is
 * §4's: the same numbers are applied by two APPLIERS and stored once.
 *
 * - `developLinear` is the maths, in linear light, unclamped above 1 so a RAW
 *   developer can hand it headroom and get its highlights back.
 * - `developStage` wraps it for the LUT bake: sRGB code in, sRGB code out,
 *   clamped — the FIRST stage of `composeLutStack`, before every look and
 *   before the output transform (correction → look → delivery, always).
 *
 * Every luminance move (tone bands, contrast, brightness) is applied as ONE
 * ratio on the pixel's luminance, so hue never rotates and a grey stays grey
 * under every slider but the two white-balance ones — the same guarantee the
 * tetrahedral lookup gives one stage later. The tone bands live in the
 * display-referred domain (sRGB-encoded luminance), where "highlights" and
 * "shadows" mean what a photographer expects them to mean.
 *
 * Pure and DOM-free.
 */

import type { SavedGrade } from '../lut/saved-grade';
import { apply3, describeWhiteBalance, inverse3, mul3, rawWhiteBalanceOrNull, type RawWhiteBalance } from '../raw/white-balance';
import { PROFILE_PENDING, rawProfileOrNull, type ProfileRequest, type RawProfile } from '../raw/dng-color';
import { fromLinear, toLinear } from '../lut/transfer';
import { conjugateForGamut, LUM_SRGB, luminanceWeights, normaliseGamut, type Gamut, type GamutChoice } from '../colour/gamut';
import { cloneAutoMemos, normaliseAutoMemos, sameAutoMemos, type AutoMemos } from './auto-slots';
import {
  cloneCurves,
  cloneLevels,
  curvesOrNull,
  describeCurves,
  describeLevels,
  isDefaultCurves,
  isDefaultLevels,
  levelsOrNull,
  makeChannelShaper,
  makeLumaShaper,
  normaliseCurves,
  normaliseLevels,
  sameCurves,
  sameLevels,
  type ChannelShaper,
  type Levels,
  type ToneCurves,
} from './curves';
import {
  cloneMixer,
  cloneMono,
  describeMixer,
  describeMono,
  isDefaultMixer,
  mixLinear,
  mixerOrNull,
  monoLinear,
  monoOrNull,
  sameMixer,
  sameMono,
  type ColourMixer,
  type MonoMix,
} from './mixer';
import {
  carriesExposure,
  cloneBaseCurve,
  describeBaseCurve,
  makeBaseShaper,
  normaliseBaseCurve,
  perChannels,
  portableBaseCurve,
  sameBaseCurve,
  type BaseCurve,
} from './base-curve';
import {
  cloneGrading,
  describeGrading,
  gradeLinear,
  gradingOrNull,
  isDefaultGrading,
  sameGrading,
  type ColourGrading,
} from './grading';

export interface DevelopSettings {
  /** Stops, −3..+3. A linear gain in scene light. */
  exposure: number;
  /**
   * −100..100. A midtone lift (a gamma on luminance), NOT a gain — the
   * maintainer's "luminosité", kept apart from exposure the way Capture One
   * keeps them apart: black and white stay where they are.
   */
  brightness: number;
  /** −100..100. A straight-line stretch of luminance pivoting on 18 % grey. */
  contrast: number;
  /** −100..100 each: four bands of the tone curve, weighted by luminance. */
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
  /**
   * −100..100. Warm/cool and green/magenta, as channel gains in linear light.
   * On a RAW the developer maps them onto its own white balance; on an 8-bit
   * picture they are what they are, and the panel says so.
   */
  temperature: number;
  tint: number;
  /** −100..100. */
  saturation: number;
  /**
   * −100..100. Saturation weighted by how UNsaturated a pixel already is —
   * the maintainer's "brillance"; a strongly coloured pixel barely moves,
   * which is what protects skin.
   */
  vibrance: number;
  /**
   * The five tone curves (`curves.ts`), or null for none. NOT a slider: it is
   * the control the eleven numbers above cannot express — one part of the
   * range moved while the rest stays. Optional so every stored develop
   * written before it existed reads without a migration.
   */
  curves?: ToneCurves | null;
  /** Levels per channel (`curves.ts`), or null for none. The same, coarser. */
  levels?: Levels | null;
  /**
   * The colour mixer (`mixer.ts`): hue, saturation and luminance for eight
   * bands of hue, or null for none — Lightroom's HSL. Last of the stages, as
   * there. Optional like the curves, so nothing stored before it migrates.
   */
  mixer?: ColourMixer | null;
  /**
   * The BLACK-AND-WHITE treatment and its mix (`mixer.ts`, `MonoMix`): null
   * is colour. While set, it takes the colour mixer's place — the mixer is
   * kept, not applied — and colour grading still tints the grey after it,
   * which is how a split tone is made.
   */
  mono?: MonoMix | null;
  /**
   * Colour grading (`grading.ts`): a colour and a light for the shadows, the
   * midtones, the highlights and the whole picture — Lightroom's wheels —
   * after the mixer, as there. Optional, so nothing migrates.
   */
  grading?: ColourGrading | null;
  /**
   * The MATERIAL the numbers act on, as a LADDER of four rungs — each a real
   * and nameable amount of the camera's own calibration (2026-09-20,
   * `docs/develop-originals.md` §7 decision 1, `raw.md`):
   *
   * - absent / `proxy` — the 8-bit picture every browser decodes: a JPEG, a
   *   source's proxy, the render a camera wrote inside its RAW;
   * - `gain` — the sensor's own data decoded to linear light (`shared/raw/`),
   *   with the measured `rawGain` below;
   * - `gainMap` — and the DNG's GainMap applied, the shading the body was
   *   calibrated for (`render/gain-map.ts`);
   * - `gainMapWarp` — and its WarpRectilinear (`render/camera-warp.ts`).
   *
   * The top two are offered only where the FILE carries those opcodes: a
   * correction nobody measured is worse than none.
   *
   * Not a slider: a property of THIS picture, chosen in Develop, never copied
   * by a preset, a paste or a batch verb (`withoutBase`), and never switched
   * DOWN by an export. Stored only for the RAW rungs — `proxy` IS the
   * absence, which is what keeps "empty means as shot" true and what made the
   * `render` → `proxy` migration cost nothing.
   */
  base?: DevelopBase | null;
  /**
   * With a `raw` base, the picture's own exposure as MEASURED at decode
   * (`autoBrightGain`): a linear gain the develop stage applies before the
   * sliders, so the same number reaches a decode of another size at export.
   * Stored rather than re-measured, because two decodes measure two numbers
   * and preview = export is a promise. Absent means 1.
   */
  rawGain?: number | null;
  /**
   * With a RAW base, a white balance in KELVIN (`raw/white-balance.ts`): the
   * temperature and tint asked for, and the 3×3 matrix they came to through
   * THIS picture's own as-shot white and camera matrices — stored, like the
   * gain, so the export applies exactly what the stage did. Absent is as
   * shot. A fact about one capture's bytes: it travels with the base and
   * nowhere else (`withoutBase`).
   */
  rawWb?: RawWhiteBalance | null;
  /**
   * With a RAW base, the camera's colour as the DNG spec means it
   * (`raw/dng-color.ts`): the 3×3 from LibRaw's single-matrix decode to the
   * spec's — two illuminants interpolated, the forward matrix, Bradford —
   * resolved at THIS picture's as-shot white. Written once, when the picture
   * is first put on its sensor, never on a picture developed before it
   * existed (absent = LibRaw's colour). A white balance in kelvin then
   * REPLACES it (`rawWb.matrix` is computed through the same profile), so
   * the two are never stacked. Calibration, like the gain: no preset, paste
   * or batch carries it (`withoutBase`). `'pending'`: put on its sensor and
   * not metered yet — resolved with the gain at the next metering, the
   * stage's or the run's.
   */
  rawProfile?: RawProfile | typeof PROFILE_PENDING | null;
  /**
   * The BASE tone curve (`base-curve.ts`): the camera's curve the sensor's
   * linear light lacks — our Standard, High contrast or Lifted shadows, or
   * the camera's own MEASURED on this file's render (Auto). Applied on
   * luminance after the gains and before every tone slider, and ONLY on a
   * RAW base (`effectiveBaseCurve`): on a render it would apply the camera's
   * curve twice. Unlike the base it is a choice about the NUMBERS, so a
   * preset and a paste carry it (an Auto without its measurement). Absent
   * reads as Linear — every develop stored before it is unchanged.
   */
  baseCurve?: BaseCurve | null;
  /**
   * The picture's WORKING gamut (`colour/gamut.ts`, `docs/display-p3.md`):
   * `'p3'` when its numbers may hold Display P3, absent for sRGB — which is
   * every picture stored before it, so none moves. Not a slider: a fact about
   * what THIS picture is developed in, written when it is first put on its
   * sensor or switched by hand, carried by no preset, paste or batch verb
   * (`withoutBase`). It does not decide a render alone: a render is P3 only
   * where its destination takes it (`renderGamut`), and is otherwise handed
   * this develop without the field (`withGamut`) — the sRGB path, to the bit.
   */
  gamut?: Gamut | null;
  /**
   * The values switched OFF, kept to come back (`parked.ts`,
   * `docs/slider-peek.md` §7). Hiding a setting MOVES its value here and
   * leaves its field at the default, so every reader of a develop — the
   * stage, the export, the carried edit — draws what is seen with no change
   * of its own. Optional, so nothing stored before it migrates.
   */
  parked?: ParkedDevelop | null;
  /**
   * The Auto row's MEMOS (`auto-slots.ts`): each automatic verb's last click,
   * its slot's values before and after. Not a setting and never drawn: the
   * switches read their state off the values against these records, so a
   * picture reopened — after a reload, in any host — shows Auto lit where it
   * still holds (2026-11-12). This picture's own history, so a preset, the
   * clipboard and a batch verb never carry it (`withoutBase`). Optional, so
   * nothing stored before it migrates: those switches read off, as they did.
   */
  auto?: AutoMemos | null;
}

/** The NUMERIC fields — a key a panel can draw as a slider. */
export type DevelopKey = Exclude<
  keyof DevelopSettings,
  'curves' | 'levels' | 'mixer' | 'mono' | 'grading' | 'base' | 'rawGain' | 'rawWb' | 'rawProfile' | 'baseCurve' | 'gamut' | 'parked' | 'auto'
>;

/**
 * The fields a person can switch off and back on: every slider, and the
 * blocks that are one value — the curve, levels, the mixer, black and white,
 * the wheels, a RAW's white balance. The material (base, gain, profile, base
 * curve) is not a setting one hides: it is which bytes the picture is.
 */
export type ParkableKey = DevelopKey | 'curves' | 'levels' | 'mixer' | 'mono' | 'grading' | 'rawWb';

/** What waits switched off: a value per parked field, never a default one. */
export type ParkedDevelop = Partial<Pick<DevelopSettings, ParkableKey>>;

/**
 * The rungs of the material ladder, lowest first. `proxy` is never stored —
 * it is the absence of a base — so the three above it are what a document
 * ever holds.
 */
export type DevelopBase = 'proxy' | 'gain' | 'gainMap' | 'gainMapWarp';

/** The ladder in order, so a caller can climb or compare without a switch. */
export const DEVELOP_BASES: readonly DevelopBase[] = ['proxy', 'gain', 'gainMap', 'gainMapWarp'];

/** How far up the ladder a base sits; 0 for the proxy and for none at all. */
export function baseRung(base: DevelopBase | null | undefined): number {
  const i = base ? DEVELOP_BASES.indexOf(base) : 0;
  return i < 0 ? 0 : i;
}

/** What a rung is called on screen, and what it ADDS to the one below. */
export const BASE_LABELS: Readonly<Record<DevelopBase, string>> = Object.freeze({
  proxy: 'Proxy',
  gain: 'Gain',
  gainMap: 'Gain map',
  gainMapWarp: 'Gain map + warp',
});

/**
 * Yesterday's two values, read as today's four. `render` was the proxy and
 * `raw` was the sensor with its measured gain and nothing else — which is
 * exactly what `gain` means, so no stored document changes meaning.
 */
export function normaliseBase(raw: unknown): DevelopBase | null {
  if (raw === 'raw') return 'gain';
  if (raw === 'render') return null;
  return typeof raw === 'string' && (DEVELOP_BASES as readonly string[]).includes(raw) && raw !== 'proxy'
    ? (raw as DevelopBase)
    : null;
}

/** The gain a RAW develop may carry: 4 stops either way is every exposure a camera meters. */
export const RAW_GAIN_LIMITS = { min: 1 / 16, max: 16 } as const;

/** This develop acts on the sensor's own data — any rung above the proxy. */
export function isRawDevelop(d: DevelopSettings | null | undefined): boolean {
  return baseRung(d?.base) > 0;
}

/** Which rung this develop stands on. */
export function developBase(d: DevelopSettings | null | undefined): DevelopBase {
  return d?.base && baseRung(d.base) > 0 ? d.base : 'proxy';
}

/** The linear gain a RAW develop applies before its sliders; 1 for a render. */
export function rawGainOf(d: DevelopSettings | null | undefined): number {
  if (!isRawDevelop(d)) return 1;
  // Under the file's own intent the exposure is IN the curve (`carriesExposure`): the metered gain stands down.
  if (carriesExposure(d?.baseCurve)) return 1;
  const g = d?.rawGain;
  return typeof g === 'number' && Number.isFinite(g) && g > 0 ? g : 1;
}

/**
 * The same numbers on NO particular material — what a preset, the clipboard
 * and a batch verb carry. A base is a fact about one picture's bytes; copying
 * it onto a JPEG would apply a RAW's gain to a render, four stops too bright.
 */
export function withoutBase(d: DevelopSettings): DevelopSettings {
  // The base CURVE is a choice about the numbers and travels — but an Auto's
  // measurement was taken on one file's render, like the gain on its sensor.
  const out: DevelopSettings = { ...d, base: null, rawGain: null, rawWb: null, rawProfile: null, baseCurve: portableBaseCurve(d.baseCurve) };
  // The working gamut is the picture's too: on a JPEG it would read sRGB codes as P3.
  delete out.gamut;
  // The Auto row's memos are THIS picture's clicks: on another picture they
  // would turn a switch off onto values it never had.
  delete out.auto;
  // A parked white balance is a RAW's too.
  if (d.parked?.rawWb) {
    const rest: ParkedDevelop = { ...d.parked };
    delete rest.rawWb;
    const parked = cloneParked(rest);
    if (parked) out.parked = parked;
    else delete out.parked;
  }
  return out;
}

/**
 * The ONE 3×3 a RAW develop applies first, or null. The camera profile is
 * NOT here: the decoder folds it into the camera's matrix before the clip
 * (C4, `decodeProfileOf`), so the head sees a picture already in the
 * profile's colour. A kelvin balance is stored from LibRaw's colour
 * (`rawWb.matrix`, the profile inside it on a profiled picture), so on a
 * profiled picture the head applies it with the profile taken back out.
 */
export function rawMatrixOf(d: DevelopSettings | null | undefined): number[] | null {
  if (!d || !isRawDevelop(d) || !d.rawWb) return null;
  const profile = appliedProfile(d);
  const inv = profile ? inverse3(profile.matrix) : null;
  const matrix = inv ? mul3(d.rawWb.matrix, inv) : d.rawWb.matrix;
  // Stored in linear sRGB; a wide picture's numbers are in its own primaries.
  return d.gamut === 'p3' ? conjugateForGamut(matrix, 'p3') : matrix;
}

/**
 * The gamut this develop's NUMBERS are in — what the maths, the bake and the
 * decoder read. Asked of the develop a render was handed (`withGamut`), never
 * of a stored one to decide a render.
 */
export function gamutOf(d: DevelopSettings | null | undefined): Gamut | null {
  return d?.gamut === 'p3' ? 'p3' : null;
}

/**
 * The same develop for a render in `gamut`: the field set, or taken off for
 * sRGB — and then every reader below is what it was before the field
 * existed. Null stays null: as shot has no working space to state.
 */
export function withGamut<T extends DevelopSettings | null | undefined>(d: T, gamut: GamutChoice): T {
  if (!d) return d;
  if (gamutOf(d) === (gamut === 'p3' ? 'p3' : null)) return d;
  const out = { ...d } as DevelopSettings;
  if (gamut === 'p3') out.gamut = 'p3';
  else delete out.gamut;
  return out as T;
}

/**
 * What this develop asks the RAW decoder to fold into the camera's matrix:
 * its stored profile, `'resolve'` while it waits for one, nothing for a
 * picture developed in LibRaw's colour. Every decode of a RAW develop reads
 * it — the stage, the loupe, the export, the meter, the making-of — or the
 * picture would wear two colours.
 */
export function decodeProfileOf(d: DevelopSettings | null | undefined): ProfileRequest {
  if (!d || !isRawDevelop(d)) return null;
  if (d.rawProfile === PROFILE_PENDING) return 'resolve';
  return appliedProfile(d);
}

/** The camera profile a develop APPLIES — resolved, on a RAW base — or null. */
export function appliedProfile(d: DevelopSettings | null | undefined): RawProfile | null {
  const p = d && isRawDevelop(d) ? d.rawProfile : null;
  return p && p !== PROFILE_PENDING ? p : null;
}

/** Whether this develop waits for its camera profile at the next metering. */
export function profilePending(d: DevelopSettings | null | undefined): boolean {
  return Boolean(d && isRawDevelop(d) && d.rawProfile === PROFILE_PENDING);
}

/**
 * The base curve this develop APPLIES: its own on a RAW base, none on a
 * render, whatever is stored — a curve that travelled onto a JPEG with a
 * preset waits there, inert, for the picture to go to its sensor.
 */
export function effectiveBaseCurve(d: DevelopSettings | null | undefined): BaseCurve | null {
  return d && isRawDevelop(d) && d.baseCurve && d.baseCurve.kind !== 'linear' ? d.baseCurve : null;
}

/**
 * Whether there is anything in `d` to carry to another picture: numbers that
 * change it, or a base curve chosen (which changes nothing on a render, and
 * so is not "an edit" there, but is the author's choice for a RAW).
 */
export function carriesDevelop(d: DevelopSettings | null | undefined): boolean {
  return Boolean(d) && (!isDefaultDevelop(d) || Boolean(d?.baseCurve));
}

/** The sliders, in the order every panel draws them. */
export const DEVELOP_KEYS: readonly DevelopKey[] = [
  'exposure',
  'brightness',
  'contrast',
  'highlights',
  'shadows',
  'whites',
  'blacks',
  'temperature',
  'tint',
  'saturation',
  'vibrance',
];

/** A slider's bounds and step, as a panel draws them. */
export interface DevelopRange {
  min: number;
  max: number;
  step: number;
  /** Printed beside the number: "EV" for exposure, nothing for the rest. */
  unit: string;
}

const STOPS: DevelopRange = { min: -3, max: 3, step: 0.05, unit: 'EV' };
const HUNDRED: DevelopRange = { min: -100, max: 100, step: 1, unit: '' };

export const DEVELOP_RANGES: Readonly<Record<DevelopKey, DevelopRange>> = {
  exposure: STOPS,
  brightness: HUNDRED,
  contrast: HUNDRED,
  highlights: HUNDRED,
  shadows: HUNDRED,
  whites: HUNDRED,
  blacks: HUNDRED,
  temperature: HUNDRED,
  tint: HUNDRED,
  saturation: HUNDRED,
  vibrance: HUNDRED,
};

/** Every field at 0 — "as shot". The identity on every pixel. */
export const DEFAULT_DEVELOP: Readonly<DevelopSettings> = Object.freeze({
  exposure: 0,
  brightness: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  temperature: 0,
  tint: 0,
  saturation: 0,
  vibrance: 0,
  curves: null,
  levels: null,
  mixer: null,
  mono: null,
  grading: null,
  base: null,
  rawGain: null,
  rawWb: null,
  rawProfile: null,
  baseCurve: null,
});

/**
 * Nothing changes the picture. A RAW base is NOT default even with every
 * slider at 0: the material itself is a change, and its measured gain is
 * applied before any slider.
 */
export function isDefaultDevelop(d: DevelopSettings | null | undefined): boolean {
  if (!d) return true;
  return (
    !isRawDevelop(d) &&
    DEVELOP_KEYS.every((k) => d[k] === 0) &&
    isDefaultCurves(d.curves) &&
    isDefaultLevels(d.levels) &&
    isDefaultMixer(d.mixer) &&
    !d.mono &&
    isDefaultGrading(d.grading)
  );
}

/**
 * A DEEP copy. The record stopped being flat numbers when it gained curves and
 * levels, so a `{ ...settings }` now shares its nested shapes: a preset and the
 * picture it was saved from would hold the SAME point list, and an editor that
 * moved a point would move both. Everything that keeps a develop for later — the
 * clipboard, a preset, a batch verb — clones through here.
 */
export function cloneDevelop(d: DevelopSettings | null | undefined): DevelopSettings {
  const src = d ?? DEFAULT_DEVELOP;
  const out = { ...DEFAULT_DEVELOP, ...src };
  out.curves = cloneCurves(src.curves);
  out.levels = cloneLevels(src.levels);
  out.mixer = cloneMixer(src.mixer);
  out.mono = cloneMono(src.mono);
  out.grading = cloneGrading(src.grading);
  out.rawWb = src.rawWb ? { ...src.rawWb, matrix: [...src.rawWb.matrix] } : null;
  out.rawProfile =
    src.rawProfile && src.rawProfile !== PROFILE_PENDING ? { ...src.rawProfile, matrix: [...src.rawProfile.matrix] } : (src.rawProfile ?? null);
  out.baseCurve = cloneBaseCurve(src.baseCurve);
  const parked = cloneParked(src.parked);
  if (parked) out.parked = parked;
  else delete out.parked;
  const auto = cloneAutoMemos(src.auto);
  if (auto) out.auto = auto;
  else delete out.auto;
  return out;
}

/**
 * Two stored develops say the same thing — null and an untouched set are both
 * "as shot". Curves and levels are compared by VALUE: reference equality would
 * report every remount as a change and dirty a document that did not move.
 */
export function sameDevelop(a: DevelopSettings | null | undefined, b: DevelopSettings | null | undefined): boolean {
  const x = { ...DEFAULT_DEVELOP, ...(a ?? {}) };
  const y = { ...DEFAULT_DEVELOP, ...(b ?? {}) };
  return (
    DEVELOP_KEYS.every((k) => x[k] === y[k]) &&
    sameCurves(x.curves, y.curves) &&
    sameLevels(x.levels, y.levels) &&
    sameMixer(x.mixer, y.mixer) &&
    sameMono(x.mono, y.mono) &&
    sameGrading(x.grading, y.grading) &&
    // The RUNG, not only whether there is one: Gain → Gain map is a change
    // the roll must be written, or the rung picked is never stored.
    developBase(x) === developBase(y) &&
    rawGainOf(x) === rawGainOf(y) &&
    JSON.stringify(x.rawWb ?? null) === JSON.stringify(y.rawWb ?? null) &&
    JSON.stringify(x.rawProfile ?? null) === JSON.stringify(y.rawProfile ?? null) &&
    sameBaseCurve(x.baseCurve, y.baseCurve) &&
    // The switch is a change the roll must be written — and a layer's develop
    // handed over for a wide render is not the one a cache baked for sRGB.
    gamutOf(x) === gamutOf(y) &&
    // Switching a setting off is a change the roll must be written: the live
    // field moves, and so does what waits to come back.
    sameParked(x.parked, y.parked) &&
    // A memo is work kept too: a click that changed nothing, then Done, must
    // still be written, or its switch is lost on the way to the document.
    sameAutoMemos(x.auto, y.auto)
  );
}

/**
 * A stored develop, read back safely: every field clamped to its range, a
 * missing or non-finite one taken as 0. For a document migration and for a
 * file off a stranger's disk — a NaN in a slider would poison a whole bake.
 */
export function normaliseDevelop(raw: unknown): DevelopSettings {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_DEVELOP };
  for (const k of DEVELOP_KEYS) {
    const v = src[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const { min, max } = DEVELOP_RANGES[k];
    out[k] = v < min ? min : v > max ? max : v;
  }
  out.curves = curvesOrNull(normaliseCurves(src.curves));
  out.levels = levelsOrNull(normaliseLevels(src.levels));
  out.mixer = mixerOrNull(src.mixer);
  out.mono = monoOrNull(src.mono);
  out.grading = gradingOrNull(src.grading);
  // Read on any base: it travels with a preset, and waits on a render.
  out.baseCurve = normaliseBaseCurve(src.baseCurve);
  const base = normaliseBase(src.base);
  if (base) {
    out.base = base;
    const g = src.rawGain;
    out.rawGain =
      typeof g === 'number' && Number.isFinite(g) && g > 0
        ? Math.min(RAW_GAIN_LIMITS.max, Math.max(RAW_GAIN_LIMITS.min, g))
        : null;
    // Only with a base: a white balance in Kelvin is the RAW's, never a render's.
    out.rawWb = rawWhiteBalanceOrNull(src.rawWb);
    out.rawProfile = rawProfileOrNull(src.rawProfile);
  }
  // On a RAW base the sensor's working gamut; on a still, the gamut its
  // numbers were set in — a wide file's (`export-space.ts`, `stillWorkingGamut`).
  const gamut = normaliseGamut(src.gamut);
  if (gamut) out.gamut = gamut;
  const parked = normaliseParked(src.parked, Boolean(base));
  if (parked) out.parked = parked;
  const auto = normaliseAutoMemos(src.auto);
  if (auto) out.auto = auto;
  return out;
}

/**
 * A stored develop as a DOCUMENT holds it: `null` for "as shot", so a picture
 * nobody corrected stores nothing — the "empty means computed" rule, where
 * computed is the identity. Reads anything (a migration's unknown, a file's
 * junk) and answers null for a default or unreadable value.
 */
export function developOrNull(raw: unknown): DevelopSettings | null {
  if (raw === null || raw === undefined) return null;
  const d = normaliseDevelop(raw);
  return isBlankDevelop(d) ? null : d;
}

/**
 * Nothing drawn AND nothing switched off — what a document stores as null.
 * Everything switched off draws as shot (`isDefaultDevelop`) but is still
 * work kept to come back: every place that STORES a develop asks this one,
 * every place that only DRAWS one asks `isDefaultDevelop`.
 */
export function isBlankDevelop(d: DevelopSettings | null | undefined): boolean {
  return isDefaultDevelop(d) && !d?.parked;
}

// --- parked values (`parked.ts`) --------------------------------------------

/** Every field that can be switched off, in the order the panels draw them. */
export const PARKABLE_KEYS: readonly ParkableKey[] = [...DEVELOP_KEYS, 'rawWb', 'curves', 'levels', 'mixer', 'mono', 'grading'];

/** A switched-off field's name in the row's own words — "vibrance, curve off". */
export function parkableLabel(key: ParkableKey): string {
  switch (key) {
    case 'exposure':
      return 'exposure';
    case 'curves':
      return 'curve';
    case 'levels':
      return 'levels';
    case 'mixer':
      return 'colour mixer';
    case 'mono':
      return 'B&W mix';
    case 'grading':
      return 'colour grading';
    case 'rawWb':
      return 'white balance';
    default:
      return LABELS[key];
  }
}

/** A parkable field at its default — nothing to switch off. */
export function isDefaultParkable(key: ParkableKey, value: unknown): boolean {
  switch (key) {
    case 'curves':
      return isDefaultCurves(value as ToneCurves | null | undefined);
    case 'levels':
      return isDefaultLevels(value as Levels | null | undefined);
    case 'mixer':
      return isDefaultMixer(value as ColourMixer | null | undefined);
    case 'grading':
      return isDefaultGrading(value as ColourGrading | null | undefined);
    case 'mono':
    case 'rawWb':
      return !value;
    default:
      return value === 0 || value === null || value === undefined;
  }
}

/** A parkable field's value, deep-copied. */
export function cloneParkable<K extends ParkableKey>(key: K, value: DevelopSettings[K]): DevelopSettings[K] {
  switch (key) {
    case 'curves':
      return cloneCurves(value as ToneCurves | null) as DevelopSettings[K];
    case 'levels':
      return cloneLevels(value as Levels | null) as DevelopSettings[K];
    case 'mixer':
      return cloneMixer(value as ColourMixer | null) as DevelopSettings[K];
    case 'mono':
      return cloneMono(value as MonoMix | null) as DevelopSettings[K];
    case 'grading':
      return cloneGrading(value as ColourGrading | null) as DevelopSettings[K];
    case 'rawWb': {
      const wb = value as RawWhiteBalance | null;
      return (wb ? { ...wb, matrix: [...wb.matrix] } : null) as DevelopSettings[K];
    }
    default:
      return value;
  }
}

/** A deep copy of what waits switched off; null when nothing does. */
export function cloneParked(p: ParkedDevelop | null | undefined): ParkedDevelop | null {
  if (!p) return null;
  const out: Record<string, unknown> = {};
  for (const k of PARKABLE_KEYS) {
    const v = p[k];
    if (!isDefaultParkable(k, v)) out[k] = cloneParkable(k, v as DevelopSettings[typeof k]);
  }
  return Object.keys(out).length > 0 ? (out as ParkedDevelop) : null;
}

/** Two parked sets hold the same values — a missing field and a default one alike. */
export function sameParked(a: ParkedDevelop | null | undefined, b: ParkedDevelop | null | undefined): boolean {
  const x = a ?? {};
  const y = b ?? {};
  return (
    DEVELOP_KEYS.every((k) => (x[k] ?? 0) === (y[k] ?? 0)) &&
    sameCurves(x.curves, y.curves) &&
    sameLevels(x.levels, y.levels) &&
    sameMixer(x.mixer, y.mixer) &&
    sameMono(x.mono, y.mono) &&
    sameGrading(x.grading, y.grading) &&
    JSON.stringify(x.rawWb ?? null) === JSON.stringify(y.rawWb ?? null)
  );
}

/**
 * What waits switched off, read back safely by the same readers as the live
 * fields; a default value is dropped (there is nothing to bring back), and a
 * white balance only on a RAW base, as the live one.
 */
export function normaliseParked(raw: unknown, onRaw: boolean): ParkedDevelop | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Record<string, unknown>;
  const out: ParkedDevelop = {};
  for (const k of DEVELOP_KEYS) {
    const v = src[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v === 0) continue;
    const { min, max } = DEVELOP_RANGES[k];
    out[k] = v < min ? min : v > max ? max : v;
  }
  const curves = curvesOrNull(normaliseCurves(src.curves));
  if (curves) out.curves = curves;
  const levels = levelsOrNull(normaliseLevels(src.levels));
  if (levels) out.levels = levels;
  const mixer = mixerOrNull(src.mixer);
  if (mixer) out.mixer = mixer;
  const mono = monoOrNull(src.mono);
  if (mono) out.mono = mono;
  const grading = gradingOrNull(src.grading);
  if (grading) out.grading = grading;
  if (onRaw) {
    const wb = rawWhiteBalanceOrNull(src.rawWb);
    if (wb) out.rawWb = wb;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/** A named develop kept on a document, applied by a click — never followed. */
export interface DevelopPreset {
  id: string;
  name: string;
  settings: DevelopSettings;
  /**
   * The LOOK saved with the light, when its author ticked it (2026-09-23,
   * `docs/lightroom-gaps.md` item 6): since roll v5 a look is per picture, so
   * "Portra + my curve" was two gestures on every picture. Applied where a
   * picture owns its look — the Develop tool; Trips and the Studio sheets
   * apply the numbers and say the look stays behind. Absent is a light alone.
   */
  look?: SavedGrade;
}

/**
 * Presets as a document holds them, read back safely: junk entries dropped.
 * `readLook` reads a preset's look where the caller knows how (the preset
 * book passes the roll's grade reader); without it a look is dropped.
 */
export function normaliseDevelopPresets(raw: unknown, readLook?: (raw: unknown) => SavedGrade | null): DevelopPreset[] {
  if (!Array.isArray(raw)) return [];
  const out: DevelopPreset[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    if (typeof e.id !== 'string' || !e.id || typeof e.name !== 'string') continue;
    const look = readLook && e.look !== undefined ? readLook(e.look) : null;
    out.push({ id: e.id, name: e.name, settings: normaliseDevelop(e.settings), ...(look ? { look } : {}) });
  }
  return out;
}

// --- the maths --------------------------------------------------------------

// Luminance weights, in linear light, are the working gamut's (`luminanceWeights`,
// `DevelopShapers.lum`): Rec.709's literals unless the picture is wide.

/**
 * 18 % grey, where contrast pivots — in the encoded domain the curve works
 * in, so the pivot is a code, not a light level.
 */
const CONTRAST_PIVOT = fromLinear(0.18, 'srgb');

/**
 * How far a band moves the encoded luminance at full slider and full weight.
 * The two exported ones are what `auto-develop.ts` solves its bands against.
 */
export const HIGHLIGHTS_REACH = 0.15;
export const SHADOWS_REACH = 0.15;
const WHITES_REACH = 0.2;
const BLACKS_REACH = 0.2;
/** Contrast −100..100 → slope 0.4..1.6 around the pivot. */
const CONTRAST_REACH = 0.6;
/** Brightness −100..100 → gamma 2 .. 1/1.5. */
const BRIGHTNESS_REACH = 0.5;
/** Temperature ±100 → the red and blue gains move ±25 % against each other. */
export const TEMPERATURE_REACH = 0.25;
/** Tint ±100 → the green gain moves ∓20 %. */
export const TINT_REACH = 0.2;

// --- the tone domain ---------------------------------------------------------
//
// The tone curve works on ENCODED luminance, and that domain is EXTENDED above
// white (2026-10-05): the sRGB encode up to 1, then `1 + TONE_EXT_K × log2(Y)`
// — a logarithm whose slope at white is the encode's own, so the domain is C¹
// there and a RAW's headroom (a value the sensor kept above the displayed
// white) is a NUMBER the bands and the contrast act on, where it used to be
// clamped to white before the curve ever saw it. 0.3047 per stop: the sRGB
// encode's derivative at 1, `1.055 / 2.4`, times `ln 2`.

/** Encoded luminance per STOP above white. */
export const TONE_EXT_K = 0.3047;

/** Linear luminance (≥ 0, white at 1, no ceiling) → the extended encoded domain. */
export function encodeTone(Y: number): number {
  if (Y <= 1) return fromLinear(Y, 'srgb');
  return 1 + TONE_EXT_K * Math.log2(Y);
}

/** The inverse of `encodeTone`. */
export function decodeTone(L: number): number {
  if (L <= 1) return toLinear(L, 'srgb');
  return Math.pow(2, (L - 1) / TONE_EXT_K);
}

/**
 * The four band weights over an encoded luminance L. Each band is zero in the
 * half the other pair owns, so shadows never move a highlight: in the lower
 * half, shadows is a bump peaking at 1/4 and ZERO at black (a lifted black is
 * fog, not a shadow) while blacks ramps up to black itself; in the upper half,
 * HIGHLIGHTS RISES ALL THE WAY TO WHITE and rests there — zero at mid-grey,
 * full at white and above, with no slope at white — while whites ramps up to
 * white and rests there too. Highlights used to be the shadows' mirror, a bump
 * zero at white: then "highlights −100" darkened a sky's three-quarter tones
 * and left its brightest tenth where it was, which read as a burned HOLE ringed
 * by the recovery (the maintainer's report, 2026-10-05). Above white the two
 * upper bands hold their value at white: the shift is the same, and what
 * brings the headroom down is the shoulder, through `ToneShape.top`.
 */
export function bandWeights(L: number): { hi: number; sh: number; wh: number; bl: number } {
  if (L <= 0.5) {
    const u = L / 0.5; // 0..1 across the lower half
    return { hi: 0, wh: 0, sh: 4 * u * (1 - u), bl: (1 - u) * (1 - u) };
  }
  if (L >= 1) return { hi: 1, wh: 1, sh: 0, bl: 0 };
  const u = (L - 0.5) / 0.5; // 0..1 across the upper half
  return { hi: u * (2 - u), wh: u * u, sh: 0, bl: 0 };
}

/** The bands and the contrast line, with no clamp: where the curve would send L, left to the toe and the shoulder. */
function rawTone(L: number, d: DevelopSettings): number {
  let v = L;
  if (d.highlights || d.shadows || d.whites || d.blacks) {
    const w = bandWeights(v);
    v +=
      (d.highlights / 100) * HIGHLIGHTS_REACH * w.hi +
      (d.shadows / 100) * SHADOWS_REACH * w.sh +
      (d.whites / 100) * WHITES_REACH * w.wh +
      (d.blacks / 100) * BLACKS_REACH * w.bl;
  }
  if (d.contrast) {
    const slope = 1 + (d.contrast / 100) * CONTRAST_REACH;
    v = CONTRAST_PIVOT + (v - CONTRAST_PIVOT) * slope;
  }
  return v;
}

/**
 * How far past white (or black) the shoulder (or the toe) reaches, in the
 * encoded domain: two stops. What the sliders push further than that is a
 * burn, said by the clipping view, never a slope of nothing.
 */
export const TONE_ROLLOFF_STOPS = 2;
const ROLLOFF_REACH = TONE_EXT_K * TONE_ROLLOFF_STOPS;
/** The knee is three quarters of the overshoot, and never more than 0.35 of the encoded range. */
const KNEE_RATE = 0.75;
const KNEE_MAX = 0.35;

/**
 * The shape of one develop's tone curve at its two ends, resolved ONCE per
 * develop (the `makeTransfer` rule) — what turns a clip into a rolloff.
 *
 * `top` is the extended encoded luminance the curve maps to white: everything
 * from `knee` up to it is compressed into [knee, 1] by a cubic that leaves the
 * knee at slope 1 and reaches white at slope 0, and what the curve sends above
 * `top` is white. It is where the curve sends the REFERENCE white — the
 * displayed white after the gains (so exposure +1 rolls off instead of
 * clipping at half the picture), extended into a RAW's headroom by the
 * RECOVERY the author asked for: highlights −100 or whites −100 moves the
 * reference up to the sensor's own top, so the whole headroom comes under
 * white with its detail, and −50 brings half of it. `top` is 1 — no shoulder,
 * every pixel bit-identical — unless a slider or a gain pushed the reference
 * past white, and it grows continuously with them. `bottom` and `toe` are the
 * mirror at black, for a contrast or a blacks slider that used to crush.
 *
 * Null when no slider and no gain touches the luminance: the stage is skipped
 * entirely, and a value above white passes through as the headroom it is.
 */
export interface ToneShape {
  /** The extended encoded luminance of the brightest possible input — the tone table's domain, ≥ 1. */
  domain: number;
  /** Where the shoulder starts (≤ 1) and the value it maps to white (≥ 1; 1 means no shoulder). */
  knee: number;
  top: number;
  /** The value the toe maps to black (≤ 0; 0 means no toe) and where the toe ends (≥ 0). */
  bottom: number;
  toe: number;
  /**
   * The BASE curve (`base-curve.ts`), resolved, on the extended encoded
   * domain — applied FIRST, before the bands; null for none (Linear, or a
   * render). With one and no slider the shape is still there, so the head
   * tabulates it; its own end above white is a line, so `top` stays 1 and
   * the headroom passes through as numbers, as with no curve. Null too for a
   * curve applied PER CHANNEL (`BaseCurve.per`): that one runs before this
   * stage, on the channels (`channelBase`), and the bands act on what it
   * leaves.
   */
  base: ((L: number) => number) | null;
}

/**
 * A base curve applied PER CHANNEL, the hue kept (`BaseCurve.per`), resolved:
 * the curve on the extended encoded domain, and the brightest encoded value a
 * CHANNEL can reach — its table's domain on the GPU, as `ToneShape.domain` is
 * the tone table's. Null for a curve on luminance, or none.
 */
export interface ChannelBase {
  shaper: (L: number) => number;
  /** ≥ 1. */
  domain: number;
}

/** The displayed white after the white balance and the gains, per channel — `developLinear`'s own order on [1, 1, 1]. */
function whiteChannels(d: DevelopSettings): [number, number, number] {
  let w: [number, number, number] = [1, 1, 1];
  const raw = rawMatrixOf(d);
  if (raw) {
    w = apply3(raw, w);
    w = [Math.max(0, w[0]), Math.max(0, w[1]), Math.max(0, w[2])];
  }
  const t = (d.temperature / 100) * TEMPERATURE_REACH;
  const tint = (d.tint / 100) * TINT_REACH;
  const gain = d.exposure ? Math.pow(2, d.exposure) : 1;
  return [gain * w[0] * (1 + t), gain * w[1] * (1 - tint), gain * w[2] * (1 - t)];
}

/** Luminance of that white. */
function whiteLuminance(d: DevelopSettings): number {
  const w = whiteChannels(d);
  const lum = luminanceWeights(gamutOf(d));
  return lum[0] * w[0] + lum[1] * w[1] + lum[2] * w[2];
}

/** The base curve this develop applies per channel, resolved — null when it applies it on luminance, or has none. */
export function channelBase(d: DevelopSettings): ChannelBase | null {
  const curve = effectiveBaseCurve(d);
  if (!perChannels(curve)) return null;
  const shaper = makeBaseShaper(curve);
  if (!shaper) return null;
  const w = whiteChannels(d);
  return { shaper, domain: Math.max(1, encodeTone(Math.max(w[0], w[1], w[2]) * rawGainOf(d))) };
}

export function toneShape(d: DevelopSettings): ToneShape | null {
  const yWhite = whiteLuminance(d);
  const sliders = d.highlights || d.shadows || d.whites || d.blacks || d.contrast || d.brightness;
  const curve = effectiveBaseCurve(d);
  const shaper = makeBaseShaper(curve);
  // A curve applied per channel has already run when this stage reads the luminance (`channelBase`).
  const base = perChannels(curve) ? null : shaper;
  if (!sliders && !base && yWhite <= 1) return null;
  const lWhite = encodeTone(yWhite);
  // A RAW's sensor keeps `gain` above the displayed white; a render keeps nothing.
  const lTop = encodeTone(yWhite * rawGainOf(d));
  const recovery = Math.min(1, Math.max(0, -d.highlights / 100) + Math.max(0, -d.whites / 100));
  const lRef = lWhite + (lTop - lWhite) * recovery;
  // The reference white and black go through the base curve first, as every
  // pixel does — a grey comes out of either application at the same place.
  const curved = (L: number) => rawTone(shaper ? shaper(L) : L, d);
  const top = Math.min(1 + ROLLOFF_REACH, Math.max(1, curved(lRef)));
  const bottom = Math.max(-ROLLOFF_REACH, Math.min(0, curved(0)));
  return {
    // What reaches the table: the luminance as the gains left it, or as a per-channel curve did.
    domain: Math.max(1, lTop, shaper && !base ? shaper(lTop) : 1),
    knee: 1 - Math.min(KNEE_MAX, KNEE_RATE * (top - 1)),
    top,
    bottom,
    toe: Math.min(KNEE_MAX, KNEE_RATE * -bottom),
    base,
  };
}

/**
 * A cubic Hermite from (a, fa) at slope sa to (b, fb) at slope sb, read at x
 * in [a, b]. Monotone as long as the slopes stay under three times the
 * chord's (Fritsch–Carlson): the knee's rate and cap keep the shoulder's and
 * the toe's under 2.8.
 */
function hermite(x: number, a: number, b: number, fa: number, fb: number, sa: number, sb: number): number {
  const h = b - a;
  const t = (x - a) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * fa + (t3 - 2 * t2 + t) * h * sa + (-2 * t3 + 3 * t2) * fb + (t3 - t2) * h * sb;
}

/**
 * The luminance curve: extended encoded luminance in (`encodeTone`), encoded
 * luminance in [0,1] out. The base curve (a RAW's), then bands, then contrast, then the toe and the shoulder
 * that bound them softly, then brightness — each stage sees the previous
 * one's result, and the order is fixed so two documents never disagree. A
 * value the chain does not move comes back as the very same number.
 */
export function toneCurve(L: number, d: DevelopSettings, shape: ToneShape | null = toneShape(d)): number {
  if (!shape) return L;
  let v = rawTone(shape.base ? shape.base(L) : L, d);
  // The toe: [bottom, toe] → [0, toe], black kept at black, slope 1 at the end.
  if (shape.bottom < 0 && v < shape.toe) v = v <= shape.bottom ? 0 : hermite(v, shape.bottom, shape.toe, 0, shape.toe, 0, 1);
  if (v < 0) v = 0; // a bump's dip under black where no toe was asked (shadows −100 on a near-black)
  // The shoulder: [knee, top] → [knee, 1], slope 1 at the knee, 0 at white,
  // white above. With no shoulder a value above white is left as it is — the
  // headroom a slider did not reach passes through, as the contract says.
  if (shape.top > 1 && v > shape.knee) v = v >= shape.top ? 1 : hermite(v, shape.knee, shape.top, shape.knee, 1, 1, 0);
  if (d.brightness) {
    // A gamma keeps both ends fixed: +100 lifts a mid-grey, −100 sinks it.
    const gamma = 1 / (1 + (d.brightness / 100) * BRIGHTNESS_REACH);
    v = Math.pow(v, gamma);
  }
  return v;
}

/**
 * What a pixel a display cannot show becomes. Its HUE is kept whatever
 * happens — a per-channel clip, what every render did until 2026-10-05,
 * rotates it (a warm highlight turns yellow, then white), against the one
 * rule the whole develop keeps elsewhere. Between brightness and colour the
 * answer is a blend of two projections onto the same hue line: SCALED, the
 * pixel divided by its brightest channel (saturation kept, brightness given
 * up), and KEPT, the pixel pulled toward the grey of its own luminance until
 * that channel is white (brightness kept, saturation given up; white when it
 * is brighter than white). The weight on KEPT is `max(max − 1, min) / max`:
 * a saturated colour just past white stays its colour and gives up a little
 * brightness, a colour far past white or close to grey goes to white, and a
 * ramp through the clip never darkens on its way to white. Measured why it
 * is not KEPT alone (the gate, 2026-10-05): pure yellow's luminance is 0.93,
 * so keeping it turns a clipped yellow near-white at once, and half a code
 * of red moved blue by twenty. Identity under white.
 */
export function clipToDisplay(
  rgb: readonly [number, number, number],
  lum: readonly [number, number, number] = LUM_SRGB,
): [number, number, number] {
  const [r, g, b] = rgb;
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  if (max <= 1) return [r, g, b];
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  const Y = lum[0] * r + lum[1] * g + lum[2] * b;
  const w = Math.max(max - 1, min) / max;
  let kr = 1;
  let kg = 1;
  let kb = 1;
  if (Y < 1) {
    const t = (1 - Y) / (max - Y);
    kr = Y + (r - Y) * t;
    kg = Y + (g - Y) * t;
    kb = Y + (b - Y) * t;
  }
  const s = (1 - w) / max;
  return [r * s + kr * w, g * s + kg * w, b * s + kb * w];
}

/**
 * The curve and level maps a develop needs, resolved ONCE — the `makeTransfer`
 * rule. A develop with none is the common case and pays nothing.
 */
export interface DevelopShapers {
  /** The tone curve's ends — null when no slider and no gain reaches the luminance. */
  tone: ToneShape | null;
  /** The luma curve on encoded LUMINANCE, applied as a ratio. */
  luma: ((L: number) => number) | null;
  /** Levels and the rgb / per-channel curves, on encoded channel values. */
  channels: ChannelShaper | null;
  /** A RAW's base curve applied per channel, the hue kept — before the tone curve; null for none. */
  base: ChannelBase | null;
  /** The luminance weights of the develop's working gamut (`gamutOf`) — Rec.709's unless the picture is wide. */
  lum: readonly [number, number, number];
}

const NO_SHAPERS: DevelopShapers = Object.freeze({ tone: null, luma: null, channels: null, base: null, lum: LUM_SRGB });
const NO_SHAPERS_P3: DevelopShapers = Object.freeze({ ...NO_SHAPERS, lum: luminanceWeights('p3') });

export function makeDevelopShapers(d: DevelopSettings): DevelopShapers {
  const tone = toneShape(d);
  const base = channelBase(d);
  const gamut = gamutOf(d);
  if (!tone && !base && isDefaultCurves(d.curves) && isDefaultLevels(d.levels)) return gamut ? NO_SHAPERS_P3 : NO_SHAPERS;
  return { tone, luma: makeLumaShaper(d.curves), channels: makeChannelShaper(d.curves, d.levels), base, lum: luminanceWeights(gamut) };
}

/**
 * One channel through the per-channel map. A curve is DISPLAY-REFERRED: it is
 * drawn on [0,1], so a pixel carrying a RAW's headroom is read at white. Where
 * the map leaves that value alone the linear value is handed back UNTOUCHED, so
 * headroom survives a curve that does not reach it — and an unshaped pixel is
 * bit-identical, the encode/decode pair not being exact to the last ulp.
 */
function shapeChannel(lin: number, channel: 0 | 1 | 2, shape: ChannelShaper): number {
  const encoded = fromLinear(lin > 1 ? 1 : lin, 'srgb');
  const out = shape(encoded, channel);
  return out === encoded ? lin : toLinear(out, 'srgb');
}

/**
 * Develop one pixel in LINEAR light. Input is ≥ 0 and may exceed 1 (a RAW's
 * headroom); output is ≥ 0 and is NOT clamped — the caller encodes and
 * clamps for its own medium (`clipToDisplay`, then the encode). The identity
 * when every field is 0, and a value above white passes through untouched
 * when nothing reaches the luminance.
 *
 * Order: white balance → exposure → a RAW's base curve where it is applied
 * per channel (`BaseCurve.per`) → the luminance curve as one ratio (a RAW's
 * base curve first where it is not, then the bands and the contrast, `toneCurve`) → the
 * luma curve, also as a ratio → levels and the per-channel curves → saturation
 * and vibrance around the new luminance → the colour mixer (`mixer.ts`) →
 * colour grading (`grading.ts`).
 *
 * `shapers` is the resolved curve/level maps. Pass it in any loop —
 * `developStage` does; omitting it resolves them per pixel, which is only
 * right for a one-off call.
 */
export function developLinear(
  rgb: readonly [number, number, number],
  d: DevelopSettings,
  shapers: DevelopShapers = makeDevelopShapers(d),
): [number, number, number] {
  let r = rgb[0] < 0 ? 0 : rgb[0];
  let g = rgb[1] < 0 ? 0 : rgb[1];
  let b = rgb[2] < 0 ? 0 : rgb[2];
  // The working gamut's luminance: Rec.709's literals unless the picture is wide.
  const lum = shapers.lum;
  const LR = lum[0];
  const LG = lum[1];
  const LB = lum[2];

  // A RAW's white balance in Kelvin FIRST: it re-balances the capture as the
  // camera would have under that light, and every slider below — the
  // relative temperature and tint included — then works on that picture.
  // Only on a RAW base: a draft that left the sensor for the render may still
  // hold one for a moment, and on an 8-bit picture it would be a fabrication.
  const rawMatrix = rawMatrixOf(d);
  if (rawMatrix) {
    [r, g, b] = apply3(rawMatrix, [r, g, b]);
    if (r < 0) r = 0;
    if (g < 0) g = 0;
    if (b < 0) b = 0;
  }

  if (d.temperature) {
    const t = (d.temperature / 100) * TEMPERATURE_REACH;
    r *= 1 + t;
    b *= 1 - t;
  }
  if (d.tint) {
    g *= 1 - (d.tint / 100) * TINT_REACH;
  }
  if (d.exposure) {
    const gain = Math.pow(2, d.exposure);
    r *= gain;
    g *= gain;
    b *= gain;
  }

  // A base curve applied PER CHANNEL (`BaseCurve.per`), the DNG SDK's way: the
  // brightest and the darkest channel through the curve, the middle one put
  // back between them where it stood. The hue is kept, a grey stays grey, and
  // no channel is carried past white by the others' luminance.
  if (shapers.base) {
    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    if (max > 0) {
      const min = r < g ? (r < b ? r : b) : g < b ? g : b;
      const f = shapers.base.shaper;
      const top = decodeTone(f(encodeTone(max)));
      if (max > min) {
        const bottom = decodeTone(f(encodeTone(min)));
        const k = (top - bottom) / (max - min);
        r = bottom + (r - min) * k;
        g = bottom + (g - min) * k;
        b = bottom + (b - min) * k;
      } else {
        r = top;
        g = top;
        b = top;
      }
    }
  }

  const Y = LR * r + LG * g + LB * b;
  if (Y > 0 && shapers.tone) {
    // The curve reads the EXTENDED domain: a pixel above white is a number
    // the bands and the shoulder act on, which is how "highlights −100"
    // brings a RAW's headroom under white with its detail (`ToneShape`).
    const L = encodeTone(Y);
    const Lout = toneCurve(L, d, shapers.tone);
    // A pixel the curve did not move is left bit-identical: the encode/decode
    // pair is not exact to the last ulp, and "untouched" must mean untouched.
    if (Lout !== L) {
      const ratio = decodeTone(Lout) / Y;
      r *= ratio;
      g *= ratio;
      b *= ratio;
    }
  }

  // The luma curve rides the same ratio as the sliders' curve, for the same
  // reason: a grey must stay grey and no hue may rotate.
  if (shapers.luma) {
    const Yl = LR * r + LG * g + LB * b;
    if (Yl > 0) {
      const Yc = Yl > 1 ? 1 : Yl;
      const L = fromLinear(Yc, 'srgb');
      const Lout = shapers.luma(L);
      if (Lout !== L) {
        const ratio = toLinear(Lout, 'srgb') / Yc;
        r *= ratio;
        g *= ratio;
        b *= ratio;
      }
    }
  }

  // Levels and the rgb / per-channel curves, which move channels against each
  // other on purpose — that is what tells them from the luma curve above.
  if (shapers.channels) {
    r = shapeChannel(r, 0, shapers.channels);
    g = shapeChannel(g, 1, shapers.channels);
    b = shapeChannel(b, 2, shapers.channels);
  }

  if (d.saturation || d.vibrance) {
    const Y2 = LR * r + LG * g + LB * b;
    let amount = d.saturation / 100;
    if (d.vibrance) {
      // How coloured the pixel already is, 0 (grey) .. 1 (a pure primary).
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max > 0 ? (max - min) / max : 0;
      amount += (d.vibrance / 100) * (1 - sat);
    }
    if (amount) {
      const k = 1 + amount;
      r = Y2 + (r - Y2) * k;
      g = Y2 + (g - Y2) * k;
      b = Y2 + (b - Y2) * k;
      if (r < 0) r = 0;
      if (g < 0) g = 0;
      if (b < 0) b = 0;
    }
  }

  // The colour mixer last, as in Lightroom: a band is picked on the colour
  // the pixel HAS once every global move is made.
  // Black and white takes the mixer's PLACE: its eight bands become eight
  // lights in grey, and the colour mixer waits, kept, for the colour to come back.
  if (d.mono) [r, g, b] = monoLinear([r, g, b], d.mono, lum);
  else if (d.mixer && !isDefaultMixer(d.mixer)) [r, g, b] = mixLinear([r, g, b], d.mixer, lum);
  // Then the wheels, which colour the RANGES of the picture as it now is.
  if (d.grading && !isDefaultGrading(d.grading)) [r, g, b] = gradeLinear([r, g, b], d.grading, lum);

  return [r, g, b];
}

/**
 * The develop as a stage for the LUT bake: sRGB codes in [0,1] in, sRGB codes
 * in [0,1] out. Resolve it ONCE and call it per lattice point (the
 * `makeTransfer` rule). The identity — the very same values — when the
 * develop is default, so a caller may apply it unconditionally.
 */
export function developStage(
  d: DevelopSettings,
): (r: number, g: number, b: number) => [number, number, number] {
  if (isDefaultDevelop(d)) return (r, g, b) => [r, g, b];
  const shapers = makeDevelopShapers(d);
  // On a RAW the lattice's [0,1] is the SENSOR's range, white at its
  // saturation, and the measured gain brings the picture to its own
  // exposure before any slider — which is how a value the sensor kept above
  // the displayed white is still there for "highlights −100" to reach.
  const gain = rawGainOf(d);
  return (r, g, b) => {
    const out = clipToDisplay(
      developLinear([toLinear(r, 'srgb') * gain, toLinear(g, 'srgb') * gain, toLinear(b, 'srgb') * gain], d, shapers),
      shapers.lum,
    );
    return [fromLinear(out[0], 'srgb'), fromLinear(out[1], 'srgb'), fromLinear(out[2], 'srgb')];
  };
}

// --- words ------------------------------------------------------------------

const LABELS: Readonly<Record<DevelopKey, string>> = {
  exposure: '',
  brightness: 'brightness',
  contrast: 'contrast',
  highlights: 'highlights',
  shadows: 'shadows',
  whites: 'whites',
  blacks: 'blacks',
  temperature: 'temperature',
  tint: 'tint',
  saturation: 'saturation',
  vibrance: 'vibrance',
};

/** `+0.7`, `−40` — a typographic minus, the way the suite prints numbers. */
export function signed(n: number, digits = 0): string {
  const abs = Math.abs(n).toFixed(digits);
  if (Number(abs) === 0) return '0';
  return n < 0 ? `−${abs}` : `+${abs}`;
}

/**
 * What this develop says, ONE FACT PER ENTRY: `As shot` alone, or the non-zero
 * fields in slider order — `+0.7 EV`, `highlights −40`, `vibrance +15`,
 * `curve luma+red`. Exposure leads and carries its unit; the others are
 * `name value`. A shape has no one number, so it names the channels it touches
 * and nothing else — these are sentences, not a serialisation.
 *
 * Kept as a LIST because the two readers want different shapes: a settled row
 * wants one line (`describeDevelop` joins it), the facts drawn over the picture
 * want a stack, where a long correction that used to wrap mid-fact now reads
 * down a corner.
 */
export function developLines(d: DevelopSettings | null | undefined): string[] {
  if (!d || isBlankDevelop(d)) return ['As shot'];
  const parts: string[] = [];
  if (isRawDevelop(d)) {
    // The material first, with the exposure it was measured at — a fact about
    // the bytes the sliders below act on.
    const ev = Math.log2(rawGainOf(d));
    // The rung too, where it is above the bare sensor: "RAW" alone would let
    // a picture with 2.5 stops of shading taken out of its corners read the
    // same as one without — the corner stack says what was applied.
    const rung = developBase(d);
    const adds = rung === 'gainMapWarp' ? ' + gain map + warp' : rung === 'gainMap' ? ' + gain map' : '';
    parts.push(`RAW${adds}${ev ? ` ${signed(ev, 1)} EV metered` : ''}`);
    const profile = appliedProfile(d);
    if (profile) parts.push(`camera colour ${profile.label || 'DNG'}`);
    if (d.rawWb) parts.push(describeWhiteBalance(d.rawWb));
    const curve = describeBaseCurve(d.baseCurve);
    if (curve) parts.push(curve);
  }
  for (const k of DEVELOP_KEYS) {
    const v = d[k];
    if (!v) continue;
    if (k === 'exposure') parts.push(`${signed(v, 2).replace(/\.?0+$/, '')} EV`);
    else parts.push(`${LABELS[k]} ${signed(v)}`);
  }
  const levels = describeLevels(d.levels);
  if (levels) parts.push(levels);
  const curves = describeCurves(d.curves);
  if (curves) parts.push(curves);
  const mono = describeMono(d.mono);
  const mixer = mono ? null : describeMixer(d.mixer);
  if (mono) parts.push(mono);
  if (mixer) parts.push(mixer);
  const grading = describeGrading(d.grading);
  if (grading) parts.push(grading);
  // What waits switched off is said too: the row must not read "as shot" over
  // work the picture keeps (`parked.ts`).
  const off = PARKABLE_KEYS.filter((k) => !isDefaultParkable(k, d.parked?.[k]));
  if (off.length > 0) parts.push(`${off.map(parkableLabel).join(', ')} off`);
  return parts;
}

/** The same facts as ONE line, for a settled row. */
export function describeDevelop(d: DevelopSettings | null | undefined): string {
  return developLines(d).join(' · ');
}

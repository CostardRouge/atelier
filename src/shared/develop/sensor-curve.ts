/**
 * Which BASE CURVE a RAW's sensor is drawn with outside the Develop tool —
 * Recap's print, a host's Develop sheet (`sensor-still.ts`). The Develop
 * tool's own choice (*Base curve*: Auto · Profile · Standard · Contrast ·
 * Shadows · Linear, `base-curve.ts`), answered for a picture that is handed
 * over as taken:
 *
 * - `file` — what the file asks: a DNG's exposure and tone curve, applied per
 *   channel (`dng-intent.ts`). Where a DNG opens; not offered on another RAW.
 * - `standard`, `contrast`, `shadows`, `linear` — the Develop tool's curves, at
 *   the gain it meters: the same picture as the same word there.
 *
 * Auto (the curve measured on the embedded render) is not offered: seven of
 * eight DJI files refuse it (`docs/dji-dng-rendering.md`), and a recap mixing
 * measured and refused frames of one camera would not hold together.
 *
 * A stored choice is a choice that DIFFERS from the opening — picking the
 * opening again stores nothing, so a picture never chosen for and a picture
 * put back are one state (one print, one key).
 *
 * Pure and DOM-free.
 */

import { BASE_CURVE_ADDS, BASE_CURVE_LABELS } from './base-curve';

export type SensorCurve = 'file' | 'standard' | 'contrast' | 'shadows' | 'linear';

export const SENSOR_CURVES: readonly SensorCurve[] = ['file', 'standard', 'contrast', 'shadows', 'linear'];

/** A stored curve, or undefined for anything else. */
export function readSensorCurve(v: unknown): SensorCurve | undefined {
  return typeof v === 'string' && (SENSOR_CURVES as readonly string[]).includes(v) ? (v as SensorCurve) : undefined;
}

/** A file that states its own intent: a DNG. (One whose intent needs a gain table map falls back to Standard in the brick.) */
export function statesIntent(name: string): boolean {
  return /\.dng$/i.test(name);
}

/** The curve a RAW named `name` opens on when nothing was chosen. */
export function openingSensorCurve(name: string): SensorCurve {
  return statesIntent(name) ? 'file' : 'standard';
}

/** The curves offered for `name`, in the menu's order. */
export function sensorCurveChoices(name: string): SensorCurve[] {
  return statesIntent(name) ? [...SENSOR_CURVES] : SENSOR_CURVES.filter((c) => c !== 'file');
}

/** The curve in force: the stored choice where it is one this file offers, else the opening. */
export function sensorCurveOf(own: SensorCurve | null | undefined, name: string): SensorCurve {
  return own && sensorCurveChoices(name).includes(own) ? own : openingSensorCurve(name);
}

/** What a pick STORES: nothing for the opening, the curve otherwise. */
export function storedSensorCurve(pick: SensorCurve, name: string): SensorCurve | undefined {
  const curve = sensorCurveOf(pick, name);
  return curve === openingSensorCurve(name) ? undefined : curve;
}

/** The word of each in a menu. */
export const SENSOR_CURVE_LABELS: Readonly<Record<SensorCurve, string>> = Object.freeze({
  file: 'The file’s own',
  standard: BASE_CURVE_LABELS.standard,
  contrast: BASE_CURVE_LABELS.contrast,
  shadows: BASE_CURVE_LABELS.shadows,
  linear: BASE_CURVE_LABELS.linear,
});

/** What each one IS, in a sentence. */
export const SENSOR_CURVE_ADDS: Readonly<Record<SensorCurve, string>> = Object.freeze({
  file: 'the exposure and the tone curve this DNG asks for — what a Mac or Lightroom opens it on',
  standard: BASE_CURVE_ADDS.standard,
  contrast: BASE_CURVE_ADDS.contrast,
  shadows: BASE_CURVE_ADDS.shadows,
  linear: BASE_CURVE_ADDS.linear,
});

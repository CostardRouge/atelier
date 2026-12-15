/**
 * What a sensor still IS, remembered beside the `File` that carries it
 * (`sensor-still.ts`): the JPEG a host draws in place of a RAW on its sensor
 * says «JPEG» by its name and type, and the Develop sheet's fidelity chip
 * read exactly that — «JPEG · 8-bit» over a DNG's sensor, his report of
 * 2026-11-10. The chip asks here first (`picture-fidelity.ts`).
 *
 * A WeakMap, so a still let go is forgotten with it. Kept apart from the
 * brick, which pulls in the decoder, so the chip stays light.
 */

import type { DevelopBase } from './develop';
import type { SensorCurve } from './sensor-curve';

export interface SensorStillMark {
  /** The RAW it was read from. */
  raw: string;
  /** The sensor's own pixels, as shown. */
  sensor: { width: number; height: number };
  /** The calibration applied — the rung its file carries — when known (a kept print does not say). */
  rung: DevelopBase | null;
  /** A develop made in the Develop tool was rendered into it whole. */
  developed: boolean;
  /** The base curve it was CHOSEN to be drawn with (`sensor-curve.ts`); absent on the one its file opens on. */
  curve?: SensorCurve | null;
}

const marks = new WeakMap<File, SensorStillMark>();

export function markSensorStill(file: File, mark: SensorStillMark): File {
  marks.set(file, mark);
  return file;
}

export function sensorStillMark(file: File | null | undefined): SensorStillMark | null {
  return file ? (marks.get(file) ?? null) : null;
}

/**
 * A picture's RENDER handed on as a print (Recap keeps a JPEG of at most
 * 2048 px per picture): Winnow's proxy of it, or the JPEG a camera wrote
 * inside a RAW. Its name says «.jpg», and the chip read «JPEG · 8-bit» over a
 * RAW on its proxy (his report, 2026-12-14) — the same rule as above: a
 * derived file is named for what it was made from.
 */
export interface RenderPrintMark {
  /** The file it was made from, as the host names it: `DJI_0042.DNG`. */
  of: string;
  /** `proxy`: a source's own copy; `render`: the JPEG inside a RAW in hand. */
  via: 'proxy' | 'render';
}

const prints = new WeakMap<File, RenderPrintMark>();

export function markRenderPrint(file: File, mark: RenderPrintMark): File {
  prints.set(file, mark);
  return file;
}

export function renderPrintMark(file: File | null | undefined): RenderPrintMark | null {
  return file ? (prints.get(file) ?? null) : null;
}

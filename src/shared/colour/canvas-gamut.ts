/**
 * A 2D canvas in a picture's gamut (`docs/display-p3.md`).
 *
 * The browser colour-manages every draw between canvases, so a canvas left
 * `srgb` is never WRONG — a wide picture drawn into it is converted and
 * clipped. These two are for the few surfaces that must STAY wide: a stage
 * on a P3 screen, a file delivered in Display P3.
 *
 * Two traps they exist for: a canvas has ONE context, made once — asking
 * again with another colour space hands back the first, so a canvas that
 * changes gamut must be another canvas (a React `<canvas>` takes a `key`);
 * and an `ImageData` with no colour space is sRGB, which a P3 canvas
 * converts on the way in.
 */

import { canvasColorSpace, type GamutChoice } from './gamut';

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Context<C extends Canvas> = C extends HTMLCanvasElement ? CanvasRenderingContext2D : OffscreenCanvasRenderingContext2D;

/** The canvas's 2D context, made in `gamut` — for sRGB the very call every canvas always made. */
export function context2dIn<C extends Canvas>(canvas: C, gamut: GamutChoice, settings?: CanvasRenderingContext2DSettings): Context<C> | null {
  const asked = gamut === 'p3' ? { ...settings, colorSpace: canvasColorSpace('p3') } : settings;
  return (asked ? canvas.getContext('2d', asked) : canvas.getContext('2d')) as Context<C> | null;
}

/** What a React `<canvas>` is keyed on, so a change of gamut mounts a new element with a new context. */
export function canvasKey(gamut: GamutChoice): string {
  return canvasColorSpace(gamut);
}

/** The space a 2D context draws in: a page kept beside a canvas takes it, or a wide picture is clipped on the way through. */
export function spaceOf(g: object): PredefinedColorSpace {
  const read = (g as { getContextAttributes?: () => { colorSpace?: PredefinedColorSpace } | null }).getContextAttributes;
  return (typeof read === 'function' ? read.call(g)?.colorSpace : undefined) ?? 'srgb';
}

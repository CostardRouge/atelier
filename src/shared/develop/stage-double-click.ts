/**
 * What a DOUBLE-CLICK on the Develop stage means (pass B5 of
 * `docs/develop-pass-2026-12.md`).
 *
 *  - On the divider — its handle at any zoom, or anywhere at the fit while the
 *    split is on (where every press is the divider's) — it puts the divider
 *    back in the middle, as it always did.
 *  - Elsewhere, with no tool armed, it toggles the view between the FIT and
 *    100 % (one pixel of the picture per device pixel) about the pointer:
 *    Lightroom's and Photoshop's gesture, the mouse's way to 1:1.
 *  - Never over a control or a repair ring (theirs), never with a brush, a
 *    subject or the dropper armed (a double click there is two of the tool's
 *    clicks), and never from a finger: double-tap to zoom stays refused
 *    (`frontend.md`, «Two uses, one hand»).
 * The crop stage keeps its own double-click («zone maximale», `CropStage.tsx`).
 *
 * Pure: the hook answers with what is under the pointer.
 */

export type StageDoubleClick = 'wipe' | 'zoom' | null;

export interface StageDoubleClickInput {
  /** A brush, a subject tap or the dropper holds the pointer. */
  armed: boolean;
  /** The before/after split is on. */
  compare: boolean;
  zoomed: boolean;
  /** On the divider's handle (`[data-wipe-handle]`). */
  onHandle: boolean;
  /** On a button or a repair ring. */
  onControl: boolean;
  /** The click came from a finger. */
  touch: boolean;
}

export function stageDoubleClick(i: StageDoubleClickInput): StageDoubleClick {
  if (i.onControl || i.armed) return null;
  if (i.compare && (i.onHandle || !i.zoomed)) return 'wipe';
  if (i.touch) return null;
  return 'zoom';
}

/** The scale a toggle goes to: back to the fit when zoomed, else 100 % — or one step where 100 % is no closer than the fit. */
export function toggleScale(scale: number, onePixel: number, step: number): number {
  if (scale > 1 + 1e-6) return 1;
  return onePixel > 1 + 1e-3 ? onePixel : step;
}

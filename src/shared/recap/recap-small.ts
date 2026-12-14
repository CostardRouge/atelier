/**
 * The SMALL copy of a recap's picture — what everything drawn small paints
 * from (the strip of slides), and what stands in on the stage while a print
 * is on its way (his ask, 2026-12-14: «put the thumbnail and media preview in
 * cache because using the large media data is heavy for the whole ui»).
 *
 * A print is up to 2048 px on its long side (`PRINT_EDGE`): right for a page
 * drawn full, and sixty of them scaled down to sixty 46 px thumbnails on
 * every edit is the editor's weight. The small copy is cut ONCE from the
 * print when it first lands, kept on the device beside it, and read before
 * it at the next visit.
 *
 * Pure: the key it is kept under and its size. The store, the decode and the
 * two tiers are `use-recap-pictures.ts`'s.
 */

/**
 * Its long side, in pixels. A strip thumbnail is 46 CSS px wide — 92 on a
 * dense screen — and a picture may fill it; a page of the stage is ~400 px
 * wide while it stands in. 320 serves the first at more than three times its
 * size and the second softly, for ~15 KB a picture.
 */
export const SMALL_EDGE = 320;

/**
 * The key a print's small copy is kept under: the print's own key
 * (`printKey`: `<key>`, or `<key>#sensor2`) and `#s`. After a `#` like the
 * sensor's suffix, so whatever prunes the prints by picture (`pruneMedia`
 * drops what follows the first `#`) keeps and drops it with its picture.
 */
export function smallKey(print: string): string {
  return `${print}#s`;
}

/** The size of the small copy of a `width` × `height` print: never larger than the print. */
export function smallSize(width: number, height: number): { width: number; height: number } {
  const long = Math.max(width, height);
  if (!(long > 0)) return { width: 1, height: 1 };
  const k = Math.min(1, SMALL_EDGE / long);
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

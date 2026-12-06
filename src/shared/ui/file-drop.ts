/**
 * Files dropped on the page: which drags carry them, what a zone keeps of a
 * drop, and what the page does with a drop no zone took
 * (`docs/develop-pass-2026-12.md` C5).
 *
 * The defect: no window-level guard existed, so a file let go anywhere but a
 * drop zone made the browser OPEN it — the app was left, the work on screen
 * with it. And every zone said nothing of what it refused: a gallery's tile
 * dropped a picture silently, a roll a document. Pure and DOM-free;
 * `use-file-drop.ts` and `DropZone.tsx` are the DOM half, `use-drop-guard.ts`
 * the shell's.
 */

/** Does a drag carry files from the computer (not an in-app drag, not text)? */
export function carriesFiles(types: readonly string[] | DOMStringList | null | undefined): boolean {
  if (!types) return false;
  for (let i = 0; i < types.length; i += 1) {
    const t = 'item' in types && typeof types.item === 'function' ? types.item(i) : (types as readonly string[])[i];
    if (t === 'Files') return true;
  }
  return false;
}

/**
 * What the shell does with a `dragover` or `drop` that reached the window:
 * `guard` when it carries files and NO zone accepted it (a zone accepts by
 * `preventDefault`), else `leave` — a zone's drop, an in-app drag, a text.
 */
export function guardVerdict(event: { types: readonly string[] | DOMStringList | null | undefined; defaultPrevented: boolean }): 'guard' | 'leave' {
  return carriesFiles(event.types) && !event.defaultPrevented ? 'guard' : 'leave';
}

/** The files a zone keeps of a drop, and how many it leaves. */
export function splitDrop<F extends { name: string }>(files: readonly F[], accept?: (file: F) => boolean): { taken: F[]; skipped: number } {
  if (!accept) return { taken: [...files], skipped: 0 };
  const taken = files.filter((f) => accept(f));
  return { taken, skipped: files.length - taken.length };
}

/** The line a zone says after a drop that left some files: «2 skipped — not a .roll.json». */
export function skippedNote(skipped: number, what?: string): string | null {
  if (skipped <= 0) return null;
  return `${skipped} skipped${what ? ` — not ${what}` : ''}`;
}

/** What the shell says, for a moment, after a drop no zone took. */
export const NOT_HERE = 'Not here — nothing on this screen takes files';

/**
 * Counting `dragenter` / `dragleave`: a zone is OVER while the count is above
 * zero. A bare `dragleave` fires every time the pointer crosses into a child,
 * which made a tile's highlight flicker off and on under the hand.
 */
export function dragDepth(depth: number, event: 'enter' | 'leave' | 'drop'): number {
  if (event === 'drop') return 0;
  return event === 'enter' ? depth + 1 : Math.max(0, depth - 1);
}

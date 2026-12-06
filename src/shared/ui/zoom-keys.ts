/**
 * Who owns `Z` and the arrows over a picture being LOOKED at.
 *
 * The fourth of the suite's key-ownership modules, beside `transport-keys.ts`
 * (space), `dialog-keys.ts` (Enter, Escape) and `undo-keys.ts` (⌘Z), and
 * it answers the same question: a shortcut bound on `window` stands down
 * whenever the focused element has a better claim. `Z` toggles the view
 * between the fit and a first zoom; the arrows pan a ZOOMED view and mean
 * nothing at the fit — a fitted picture has nowhere to go, so a surface with
 * another use for them (the lightbox pages its deck) keeps that use there.
 *
 * Only the *Looking* surfaces read this: a *Placing* surface (Trips' badge
 * stage) already gives its arrows to the selected element, and the Develop
 * workbench gives them to the roll (`roll-editor.ts`, which maps `Z` itself).
 *
 * Pure and DOM-free: the hook feeds it a plain description of the event.
 */

import { describeKeyTarget, targetOwnsTyping, type KeyTarget } from '../media/transport-keys';

/** Pixels one arrow press pans; Shift makes it a stride. */
export const ARROW_PAN_PX = 40;
export const ARROW_PAN_STRIDE_PX = 200;

export interface ZoomKeyPress {
  key: string;
  /** The physical key (`KeyboardEvent.code`), for the chords on a layout whose digits are shifted. */
  code?: string;
  defaultPrevented: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  target: KeyTarget | null;
}

export type ZoomKeyAction = { kind: 'toggle' } | { kind: 'pan'; dx: number; dy: number } | null;

/**
 * A DOM event as the record above. Spelled out field by field: `key`,
 * `shiftKey` and the rest are getters on the event's prototype, which a
 * spread never copies — `{ ...e }` gives a record with none of them.
 */
export function describeZoomKey(e: KeyboardEvent): ZoomKeyPress {
  return {
    key: e.key,
    code: e.code,
    defaultPrevented: e.defaultPrevented,
    altKey: e.altKey,
    ctrlKey: e.ctrlKey,
    metaKey: e.metaKey,
    shiftKey: e.shiftKey,
    target: describeKeyTarget(e.target),
  };
}

/**
 * What a key press means over a picture whose view is `zoomed` or not.
 * A modified press (⌘Z is undo, ⌥→ is the browser's) is never ours.
 */
export function zoomKeyAction(press: ZoomKeyPress, zoomed: boolean): ZoomKeyAction {
  if (press.defaultPrevented) return null;
  if (press.altKey || press.ctrlKey || press.metaKey) return null;
  if (targetOwnsTyping(press.target)) return null;
  if (press.key === 'z' || press.key === 'Z') return { kind: 'toggle' };
  if (!zoomed) return null;
  const step = press.shiftKey ? ARROW_PAN_STRIDE_PX : ARROW_PAN_PX;
  switch (press.key) {
    case 'ArrowLeft':
      return { kind: 'pan', dx: step, dy: 0 };
    case 'ArrowRight':
      return { kind: 'pan', dx: -step, dy: 0 };
    case 'ArrowUp':
      return { kind: 'pan', dx: 0, dy: step };
    case 'ArrowDown':
      return { kind: 'pan', dx: 0, dy: -step };
    default:
      return null;
  }
}

/**
 * ⌘/Ctrl `=` `−` `0` `1` over a picture being looked at — Photoshop's and
 * Lightroom's chords (pass B6 of `docs/develop-pass-2026-12.md`): closer,
 * further, the fit, 100 %. They are the BROWSER's page zoom too, so a surface
 * that answers one prevents its default — the app never magnifies under the
 * picture. Read by the key and by the physical key, so an AZERTY's shifted
 * digits and the numeric pad count; `+` is `=` shifted. ⌥ is never ours.
 * A field holding text keeps every chord (the page zoom stays the browser's
 * there). ⌘1 is the browser's tab switch in some browsers and may never
 * reach the page at all: the pill's 1:1 and the double-click stay the other
 * ways in.
 */
export type ZoomChord = 'in' | 'out' | 'fit' | 'one';

export function zoomChord(press: Pick<ZoomKeyPress, 'key' | 'code' | 'altKey' | 'ctrlKey' | 'metaKey'>): ZoomChord | null {
  if (!(press.metaKey || press.ctrlKey) || press.altKey) return null;
  const k = press.key;
  const c = press.code ?? '';
  if (k === '=' || k === '+' || c === 'Equal' || c === 'NumpadAdd') return 'in';
  if (k === '-' || k === '_' || c === 'Minus' || c === 'NumpadSubtract') return 'out';
  if (k === '0' || c === 'Digit0' || c === 'Numpad0') return 'fit';
  if (k === '1' || c === 'Digit1' || c === 'Numpad1') return 'one';
  return null;
}


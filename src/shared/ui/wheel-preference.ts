import { localPref, useLocalPref } from './local-pref';
import type { WheelPreference } from './wheel-source';

/**
 * What a bare wheel does on a picture being LOOKED at under a tool's hand
 * (`handPan`: Develop's stage, its sheet in Trips and the Studio, the look
 * scene) — a DEVICE preference, set in Develop's settings › Device «Wheel»
 * (pass B3 of `docs/develop-pass-2026-12.md`).
 *
 *  - `auto` (the default): the stage tells the hand by the events
 *    (`wheel-source.ts`) — a mouse's wheel ZOOMS (his answer: zoom is the
 *    mouse's default), a trackpad's two fingers move the picture.
 *  - `zoom`: every bare wheel zooms, a trackpad's glide too.
 *  - `scroll`: every bare wheel moves a zoomed picture; the pinch and
 *    ⌘/Ctrl + wheel zoom.
 *
 * It exists because no guess can tell a smooth-scroll mouse (a free-spinning
 * wheel, a Magic Mouse) from a trackpad: both stream. Shift + wheel pans
 * sideways and ⌘/Ctrl + wheel zooms whatever is chosen here. How this
 * machine's hand reads, never a document's: it does not travel in a roll.
 */
export const WHEEL_KEY = 'atelier.develop.wheel';

export const wheelPref = localPref<WheelPreference>(
  WHEEL_KEY,
  (raw) => (raw === 'zoom' || raw === 'scroll' ? raw : 'auto'),
  (v) => (v === 'auto' ? null : v),
);

export function useWheelPreference(): [WheelPreference, (next: WheelPreference) => void] {
  return useLocalPref(wheelPref, 'auto');
}

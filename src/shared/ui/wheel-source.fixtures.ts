/**
 * Wheel traces the mouse/trackpad guess (`wheel-source.ts`) is held to, read
 * by `wheel-source.test.ts`.
 *
 * Each event is a row of the B0 snippet in `docs/develop-pass-2026-12.md` §4,
 * exactly as `copy(window.__w)` puts it on the clipboard:
 * `[timeStamp, deltaX, deltaY, deltaMode, wheelDeltaY, ctrlKey]` — Firefox
 * has no `wheelDeltaY` and copies `null`. So a MEASURED trace is appended as
 * it comes: paste the array, name the device and the browser, say what every
 * event must be read as, and the guess is checked against it.
 *
 * Until his traces are measured (B0 owed), the cases are MODELLED on the
 * families the web is known to send; `source` says which is which, so a
 * measured trace that disagrees with a model wins and the model goes.
 */

import type { WheelHand } from './wheel-source';

/** `[timeStamp, deltaX, deltaY, deltaMode, wheelDeltaY, ctrlKey]` — the B0 snippet's row. */
export type WheelTraceEvent = [number, number, number, number, number | null | undefined, boolean];

export interface WheelTraceCase {
  name: string;
  /** `model`: written from a known family. `measured`: his device, pasted from B0 (say which in `name`). */
  source: 'model' | 'measured';
  /**
   * What the bare (non-ctrl) events must read as, by index: from each `[index, hand]`
   * on, until the next. `null` asserts nothing — the events a session spends
   * LEARNING (a macOS mouse's first lone notch is read as the trackpad it
   * resembles; the next one zooms).
   */
  expect: readonly (readonly [number, WheelHand | null])[];
  /** A pinch trace (every event a ctrl-wheel): it must only ever zoom, and on the curve, never floored. */
  pinch?: boolean;
  events: readonly WheelTraceEvent[];
}

/** Events every `gap` ms from `t0`, one per delta. */
function run(
  t0: number,
  gap: number,
  deltas: readonly number[],
  row: (dy: number) => [number, number, number | null | undefined, boolean],
): WheelTraceEvent[] {
  return deltas.map((dy, i) => {
    const [dx, mode, legacy, ctrl] = row(dy);
    return [t0 + i * gap, dx, dy, mode, legacy, ctrl];
  });
}

/** Chrome/Safari's glide shape: pixels, no sideways part, the legacy delta at −3×. */
const glide = (dy: number): [number, number, number, boolean] => [0, 0, Math.round(-3 * dy), false];

/** A trackpad glide's deltas: a rise, then the momentum's long decay. */
const GLIDE = [1, 2, 4, 7, 11, 14, 16, 15, 13, 11, 9, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 1];

export const WHEEL_TRACES: readonly WheelTraceCase[] = [
  {
    name: 'classic notched mouse, Chrome on Windows (±100 px, legacy ±120): slow notches, then a fast spin',
    source: 'model',
    expect: [[0, 'mouse']],
    events: [
      [0, 0, 100, 0, -120, false],
      [400, 0, 100, 0, -120, false],
      [900, 0, -100, 0, 120, false],
      // A fast spin: notches 30 ms apart, one burst.
      [1500, 0, 100, 0, -120, false],
      [1530, 0, 100, 0, -120, false],
      [1560, 0, 100, 0, -120, false],
      [1592, 0, 100, 0, -120, false],
    ],
  },
  {
    name: 'classic notched mouse, ±120 px with the legacy delta',
    source: 'model',
    expect: [[0, 'mouse']],
    events: [
      [0, 0, -120, 0, 120, false],
      [210, 0, -120, 0, 120, false],
      [260, 0, -120, 0, 120, false],
    ],
  },
  {
    name: 'notched mouse, Firefox: delta in LINES (deltaMode 1), no legacy delta',
    source: 'model',
    expect: [[0, 'mouse']],
    events: [
      [0, 0, 3, 1, null, false],
      [300, 0, 3, 1, null, false],
      [330, 0, -3, 1, null, false],
    ],
  },
  {
    name: 'macOS-accelerated mouse: small sparse notches with a glide-like legacy delta',
    source: 'model',
    // The first lone notch looks like a trackpad's touch and pans a few pixels;
    // the session then knows a notch, and every later one zooms.
    expect: [
      [0, null],
      [1, 'mouse'],
    ],
    events: [
      [0, 0, 4, 0, -12, false],
      // A slow spin, one notch per burst.
      [400, 0, 4, 0, -12, false],
      [800, 0, 4, 0, -12, false],
      // A faster spin: sparse, then accelerated.
      [1200, 0, 4, 0, -12, false],
      [1260, 0, 4, 0, -12, false],
      [1300, 0, 8, 0, -24, false],
      [1340, 0, 12, 0, -36, false],
      // Back the other way, after a pause.
      [2000, 0, -4, 0, 12, false],
      [2080, 0, -4, 0, 12, false],
    ],
  },
  {
    name: 'smooth-scroll mouse (free-spinning wheel or Magic Mouse): a 60 Hz stream no guess can tell from a trackpad',
    source: 'model',
    // Read as the trackpad it looks like — Develop's «Wheel» preference is the answer for it.
    expect: [[0, 'trackpad']],
    events: run(0, 16, GLIDE, glide),
  },
  {
    name: 'trackpad glide, Chrome on macOS: a rise and momentum, sideways jitter now and then',
    source: 'model',
    expect: [[0, 'trackpad']],
    events: run(0, 8, GLIDE, glide).map((e, i) => (i % 5 === 3 ? ([e[0], i % 2 ? 1 : -1, e[2], e[3], e[4], e[5]] as WheelTraceEvent) : e)),
  },
  {
    name: 'trackpad glide that happens to carry one notch-looking event (legacy −120 at 40 px)',
    source: 'model',
    expect: [[0, 'trackpad']],
    events: [
      [0, 0, 3, 0, -9, false],
      [8, 0, 9, 0, -27, false],
      [16, 0, 40, 0, -120, false],
      [24, 0, 22, 0, -66, false],
      [32, 0, 10, 0, -30, false],
    ],
  },
  {
    name: 'one session, both hands: notches, then a trackpad glide, then notches again',
    source: 'model',
    expect: [
      // A fresh session reads its first small event as a trackpad; the second
      // notch, 60 ms on, says mouse.
      [0, null],
      [1, 'mouse'],
      // The glide's first pixel is nothing like the session's 4 px notch, so
      // it pans; its second, streamed and unequal, says trackpad for the burst.
      [3, 'trackpad'],
      // The mouse again: its first lone small notch pans, the session learns.
      [3 + GLIDE.length, null],
      [4 + GLIDE.length, 'mouse'],
    ],
    events: [
      [0, 0, 4, 0, -12, false],
      [60, 0, 4, 0, -12, false],
      [120, 0, 4, 0, -12, false],
      ...run(1000, 8, GLIDE, glide),
      [3000, 0, 4, 0, -12, false],
      [3400, 0, 4, 0, -12, false],
      [3800, 0, -4, 0, 12, false],
    ],
  },
  {
    name: 'trackpad pinch: ctrl-wheel, small fractional deltas at 120 Hz',
    source: 'model',
    expect: [],
    pinch: true,
    events: [-0.8, -1.6, -2.4, -3.1, -2.2, -1.4, -0.6, 0.5, 1.2, 2.6, 1.9].map(
      (dy, i): WheelTraceEvent => [i * 8, 0, dy, 0, Math.round(-3 * dy), true],
    ),
  },
];

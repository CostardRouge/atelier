/**
 * ONE drag, as a state machine: which pointer it follows, when it has
 * travelled, and every way it can stop (`docs/develop-pass-2026-12.md` §1.3).
 *
 * The defect this exists for is a drag that never NAMED its finger: the
 * curve, the grading wheel and the mask brush followed whatever pointer moved,
 * so a second finger made the point jump and a pinch during a stroke painted
 * with both hands. Here the first pointer is the drag's and every other one is
 * either IGNORED (a stray finger on a curve) or makes the drag YIELD (a pinch
 * starting over a brush stroke takes the stroke back).
 *
 * The ways a drag stops, and what each means:
 * - `pointerup`, `pointercancel` and `lostpointercapture` END it: what was done
 *   is kept. A cancel is the browser taking the gesture (a scroll, a system
 *   swipe) — leaving the drag open would have the next press continue it.
 *   `lostpointercapture` counts only on the element that HOLDS the capture: a
 *   touch is captured implicitly by the node it landed on, and moving the
 *   capture to the drag's element fires `lostpointercapture` on that child,
 *   which bubbles up — ending there killed every drag (`frontend.md`, the
 *   slider's three traps).
 * - Escape ABORTS it: the host puts back the value it had at the press.
 *
 * Pure and DOM-free; `use-drag.ts` is the DOM half.
 */

/** How far a pointer moves before a press is a drag rather than a tap, in CSS px. */
export const DRAG_SLOP = 4;

/** What a pointer other than the drag's does to it. */
export type SecondPointer = 'ignore' | 'yield';

export interface DragRules {
  /** Travel, in CSS px, past which the press has `travelled`. */
  slop: number;
  secondPointer: SecondPointer;
}

export const DEFAULT_DRAG_RULES: DragRules = { slop: DRAG_SLOP, secondPointer: 'ignore' };

/** The drag in progress. */
export interface DragTrack {
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  /** Has it gone past the slop at least once? A drag that has never is a tap. */
  travelled: boolean;
}

export type DragState = DragTrack | null;

export type DragInput =
  | { type: 'down'; pointerId: number; pointerType: string; x: number; y: number }
  | { type: 'move'; pointerId: number; x: number; y: number }
  | { type: 'up'; pointerId: number }
  | { type: 'cancel'; pointerId: number }
  /** `onCapturer`: the event's target is the element holding the capture, not a child losing an implicit one. */
  | { type: 'lost'; pointerId: number; onCapturer: boolean }
  | { type: 'escape' };

/** Why a drag ended with its work kept. */
export type DragEndReason = 'up' | 'cancel' | 'lost';
/** Why a drag was aborted: its work is the host's to take back. */
export type DragAbortReason = 'escape' | 'yield';

export type DragEffect =
  | { kind: 'none' }
  | { kind: 'start' }
  | {
      kind: 'move';
      x: number;
      y: number;
      /** From the press. */
      dx: number;
      dy: number;
      travelled: boolean;
      /** This move is the one that crossed the slop. */
      crossed: boolean;
    }
  | { kind: 'end'; reason: DragEndReason; travelled: boolean }
  | { kind: 'abort'; reason: DragAbortReason }
  /** A second pointer came down and the rules say to leave the drag alone. */
  | { kind: 'ignored' };

const NONE: DragEffect = { kind: 'none' };

/** One input through the machine: the next state and what the host must do. */
export function stepDrag(
  state: DragState,
  input: DragInput,
  rules: DragRules = DEFAULT_DRAG_RULES,
): { state: DragState; effect: DragEffect } {
  if (input.type === 'down') {
    if (!state) {
      return {
        state: {
          pointerId: input.pointerId,
          pointerType: input.pointerType,
          startX: input.x,
          startY: input.y,
          x: input.x,
          y: input.y,
          travelled: false,
        },
        effect: { kind: 'start' },
      };
    }
    // The same pointer pressed twice is no news (a host that heard the press
    // through two listeners).
    if (input.pointerId === state.pointerId) return { state, effect: NONE };
    if (rules.secondPointer === 'yield') return { state: null, effect: { kind: 'abort', reason: 'yield' } };
    return { state, effect: { kind: 'ignored' } };
  }
  if (!state) return { state, effect: NONE };
  if (input.type === 'escape') return { state: null, effect: { kind: 'abort', reason: 'escape' } };
  if (input.pointerId !== state.pointerId) return { state, effect: NONE };
  switch (input.type) {
    case 'move': {
      const dx = input.x - state.startX;
      const dy = input.y - state.startY;
      const crossed = !state.travelled && Math.hypot(dx, dy) >= rules.slop;
      const travelled = state.travelled || crossed;
      return {
        state: { ...state, x: input.x, y: input.y, travelled },
        effect: { kind: 'move', x: input.x, y: input.y, dx, dy, travelled, crossed },
      };
    }
    case 'up':
    case 'cancel':
      return { state: null, effect: { kind: 'end', reason: input.type, travelled: state.travelled } };
    case 'lost':
      if (!input.onCapturer) return { state, effect: NONE };
      return { state: null, effect: { kind: 'end', reason: 'lost', travelled: state.travelled } };
  }
}

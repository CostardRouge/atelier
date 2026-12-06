import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import {
  DEFAULT_DRAG_RULES,
  stepDrag,
  type DragAbortReason,
  type DragEndReason,
  type DragInput,
  type DragState,
  type SecondPointer,
} from './drag-gesture';
import { holdGesture } from '../history/gesture-hold';

export interface DragStart {
  x: number;
  y: number;
  pointerType: string;
  /** The press itself, for a host that reads a modifier off it. */
  event: PointerEvent;
}

export interface DragMove {
  x: number;
  y: number;
  /** From the press. */
  dx: number;
  dy: number;
  /** Past the slop at least once. */
  travelled: boolean;
  /** This move is the one that crossed the slop. */
  crossed: boolean;
  event: PointerEvent;
}

export interface DragEnd {
  reason: DragEndReason;
  /** False: the pointer never left the slop — a tap. */
  travelled: boolean;
  x: number;
  y: number;
}

export interface DragOptions<V> {
  /** Travel, in CSS px, before the press is a drag. */
  slop?: number;
  /** A pointer other than the drag's: left alone (`ignore`, the default) or the drag lets go (`yield`). */
  secondPointer?: SecondPointer;
  /** The value at the press, read once — what an abort hands back to `onCancel`. */
  value?: () => V;
  onStart?: (start: DragStart) => void;
  onMove?: (move: DragMove) => void;
  /** The drag is over and its work KEPT: a lift, the browser's cancel, the capture lost. */
  onEnd?: (end: DragEnd) => void;
  /** The drag is over and its work is the host's to TAKE BACK: Escape, or a second pointer it yields to. */
  onCancel?: (cancel: { reason: DragAbortReason; start: V | undefined }) => void;
}

export interface Drag {
  /**
   * Start following this press. Called from the host's own `onPointerDown`,
   * once it has decided the press is a drag (on a point, not on a button).
   * Answers false when it is refused: a drag is already going (that press is
   * a second pointer, the machine has seen it) or the pointer was spent on a
   * drag it made yield.
   */
  begin: (e: ReactPointerEvent<Element> | PointerEvent) => boolean;
  /** Abort the drag in progress, as Escape would. */
  cancel: () => void;
  /** Whether a drag is under way now. */
  active: () => boolean;
}

/**
 * A pointer drag that names its finger — the DOM half of `drag-gesture.ts`.
 *
 * Every drag in the suite goes through here (`frontend.md`, «A drag goes
 * through `useDrag`»): it follows ONE pointer, captures it on the element
 * pressed, and ends on that pointer's `pointerup`, `pointercancel` or lost
 * capture; Escape aborts it with the press's value handed back; a second
 * pointer anywhere on the page is ignored or makes it yield.
 *
 * The moves and the lift are read on the WINDOW while a drag is held, never
 * only through the element: a pointer whose capture a synthetic event could not
 * take, or a node re-rendered away under the hand, still ends its drag. A
 * second pointer is heard on the window in the CAPTURE phase, so a pinch that
 * lands on another surface (the stage beside the curve) is seen too.
 */
export function useDrag<V = unknown>(options: DragOptions<V>): Drag {
  const latest = useRef(options);
  latest.current = options;
  const state = useRef<DragState>(null);
  const start = useRef<V | undefined>(undefined);
  /** The pointer a drag yielded to: its own press must not start the next drag. */
  const spent = useRef<number | null>(null);
  const detach = useRef<() => void>(() => {});
  /** Ends the undo gesture this drag holds (`gesture-hold.ts`). */
  const release = useRef<() => void>(() => {});

  const feed = useCallback((input: DragInput, event?: PointerEvent) => {
    const { slop = DEFAULT_DRAG_RULES.slop, secondPointer = DEFAULT_DRAG_RULES.secondPointer } = latest.current;
    const before = state.current;
    const { state: next, effect } = stepDrag(before, input, { slop, secondPointer });
    state.current = next;
    switch (effect.kind) {
      case 'move':
        if (event) latest.current.onMove?.({ ...effect, event });
        return;
      case 'end': {
        detach.current();
        detach.current = () => {};
        const at = before ?? { x: 0, y: 0 };
        latest.current.onEnd?.({ reason: effect.reason, travelled: effect.travelled, x: at.x, y: at.y });
        // After the host's own commit, so what it writes at the end is the gesture's.
        release.current();
        return;
      }
      case 'abort': {
        if (effect.reason === 'yield' && input.type === 'down') spent.current = input.pointerId;
        detach.current();
        detach.current = () => {};
        latest.current.onCancel?.({ reason: effect.reason, start: start.current });
        release.current();
        return;
      }
      default:
        return;
    }
  }, []);

  const begin = useCallback(
    (e: ReactPointerEvent<Element> | PointerEvent) => {
      const native = 'nativeEvent' in e ? e.nativeEvent : e;
      if (state.current) {
        // The window's capture listener has already told the machine.
        return false;
      }
      if (spent.current === native.pointerId) return false;
      const input: DragInput = { type: 'down', pointerId: native.pointerId, pointerType: native.pointerType, x: native.clientX, y: native.clientY };
      state.current = stepDrag(null, input).state;
      start.current = latest.current.value?.();
      const el = e.currentTarget instanceof Element ? e.currentTarget : null;
      // A pointer the browser no longer knows (a synthetic one) throws; the
      // window hears the drag either way.
      try {
        el?.setPointerCapture(native.pointerId);
      } catch {
        /* not a live pointer */
      }
      const id = native.pointerId;
      const mouse = native.pointerType === 'mouse';
      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== id) return;
        // A mouse let go outside the window sends no `pointerup` here; the next
        // move with no button down is that release.
        if (mouse && ev.buttons === 0) {
          feed({ type: 'up', pointerId: id });
          return;
        }
        feed({ type: 'move', pointerId: id, x: ev.clientX, y: ev.clientY }, ev);
      };
      const onUp = (ev: PointerEvent) => feed({ type: 'up', pointerId: ev.pointerId });
      const onCancel = (ev: PointerEvent) => feed({ type: 'cancel', pointerId: ev.pointerId });
      const onDown = (ev: PointerEvent) => {
        if (ev.pointerId === id) return;
        feed({ type: 'down', pointerId: ev.pointerId, pointerType: ev.pointerType, x: ev.clientX, y: ev.clientY });
      };
      const onLost = (ev: PointerEvent) => feed({ type: 'lost', pointerId: ev.pointerId, onCapturer: ev.target === el });
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key !== 'Escape') return;
        // The drag's, not the dialog's: a sheet under the hand stays open.
        ev.preventDefault();
        ev.stopImmediatePropagation();
        feed({ type: 'escape' });
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('pointerdown', onDown, true);
      window.addEventListener('keydown', onKey, true);
      el?.addEventListener('lostpointercapture', onLost as EventListener);
      detach.current = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('pointerdown', onDown, true);
        window.removeEventListener('keydown', onKey, true);
        el?.removeEventListener('lostpointercapture', onLost as EventListener);
        try {
          if (el?.hasPointerCapture(id)) el.releasePointerCapture(id);
        } catch {
          /* gone */
        }
      };
      // One drag, one undo step: held open however long the hand pauses,
      // closed at the end (`gesture-hold.ts`). Before `onStart`, so what the
      // press writes already belongs to the drag's step.
      release.current = holdGesture();
      latest.current.onStart?.({ x: native.clientX, y: native.clientY, pointerType: native.pointerType, event: native });
      return true;
    },
    [feed],
  );

  const cancel = useCallback(() => feed({ type: 'escape' }), [feed]);
  const active = useCallback(() => state.current !== null, []);

  // A host unmounted under the hand: the listeners go, nothing is called.
  useEffect(
    () => () => {
      state.current = null;
      detach.current();
      detach.current = () => {};
      release.current();
    },
    [],
  );

  return { begin, cancel, active };
}

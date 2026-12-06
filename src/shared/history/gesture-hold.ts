/**
 * Whether a GESTURE is under way, for the undo record (`use-history.tsx`).
 *
 * Undo steps used to be cut by time alone (`COALESCE_MS`, 700 ms): a drag the
 * hand paused for a second became two steps, and two quick drags one. Only the
 * gesture knows where it starts and ends, and the record lives in the tool far
 * from the curve or the brush that is dragged — so a drag says so HERE
 * (`useDrag` does it for every drag; a hand-rolled one calls `holdGesture`)
 * and every mounted history listens: a start closes the step before it, the
 * gesture's edits merge however long they pause, and once it ends and has
 * settled the step is closed (`seal`).
 *
 * Module state on purpose, like the transport's key claims: one hand, one
 * page. DOM-free; testable in node.
 */

export type GestureEdge = 'start' | 'end';

let open = 0;
const listeners = new Set<(edge: GestureEdge) => void>();

/** Is a gesture under way now? */
export function gestureHeld(): boolean {
  return open > 0;
}

/**
 * A gesture starts. Answers its release, which ends it and may be called any
 * number of times (a drag ended by its lift AND unmounted) — only the first counts.
 * Nested gestures (two surfaces at once) end when the last one does.
 */
export function holdGesture(): () => void {
  open += 1;
  if (open === 1) emit('start');
  let released = false;
  return () => {
    if (released) return;
    released = true;
    open -= 1;
    if (open === 0) emit('end');
  };
}

/** Hear every gesture's start and end; answers the unsubscribe. */
export function onGestureEdge(listener: (edge: GestureEdge) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(edge: GestureEdge): void {
  for (const listener of [...listeners]) listener(edge);
}

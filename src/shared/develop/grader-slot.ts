/**
 * A grader slot's answer to a LOST WebGL context (pass D, D5).
 *
 * The browser takes a context back under memory pressure or past its cap on
 * live contexts, and a graph on a lost context draws nothing — the stage went
 * black at its next paint (`render/graph-context.ts`). A slot holding such a
 * grader drops it, so the next ask builds another on a canvas of its own, and
 * the slot's owner is told once, so it paints again without waiting for an
 * input to move.
 *
 * DOM-free: a grader here is anything that can say it is lost.
 */

export interface LosableGrader {
  lost?(): boolean;
  onContextChange?(listener: (state: 'lost' | 'restored') => void): () => void;
  dispose(): void;
}

export interface LosableSlot<G extends LosableGrader> {
  current: { grader: G } | null;
  /** Told when the grader this slot holds loses its context — the owner repaints. */
  onLost?: () => void;
}

/** Dispose and forget the slot's grader when its context is gone; the next ask rebuilds. */
export function dropLost<G extends LosableGrader>(slot: LosableSlot<G>): void {
  const cur = slot.current;
  if (cur && cur.grader.lost?.()) {
    cur.grader.dispose();
    slot.current = null;
  }
}

/**
 * Tell the slot's owner when `grader` loses its context — only while it is
 * still the slot's grader: one the slot already let go of says nothing.
 */
export function watchLoss<G extends LosableGrader>(slot: LosableSlot<G>, grader: G): () => void {
  return (
    grader.onContextChange?.((state) => {
      if (state === 'lost' && slot.current?.grader === grader) slot.onLost?.();
    }) ?? (() => {})
  );
}

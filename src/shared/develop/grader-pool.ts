/**
 * Graders kept across ← / → (pass D, D7).
 *
 * Develop's workbench is keyed per picture, so a step to the next one unmounted
 * every grader slot with it: a WebGL context, its shaders and its targets made
 * again for the stage, the histogram and the before side — three contexts and
 * ~860 ms of paint per step at CPU ×4. A slot that unmounts PARKS its grader
 * here instead, under its kind; the next picture's slot of the same kind takes
 * it on its first ask, and swaps the look and the passes in as a slider step
 * does. A parked grader that nobody takes rests, then goes (performance.md,
 * Rule 4): disposed after `restMs`. One per kind, so a pool never holds more
 * contexts than one picture would.
 *
 * DOM-free: a grader is anything with `dispose`, and the clock is handed in.
 */

export interface Parkable {
  grader: { dispose(): void; lost?(): boolean };
}

export interface GraderPool<R extends Parkable> {
  /** Keep `record` for the next slot of `kind`; a grader already parked there is let go. */
  park(kind: string, record: R): void;
  /** The grader parked under `kind`, now the caller's — or null. */
  take(kind: string): R | null;
  /** How many graders are parked (for the spec and the probe). */
  size(): number;
}

export interface PoolClock {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

const realClock: PoolClock = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export function makeGraderPool<R extends Parkable>(restMs: number, clock: PoolClock = realClock): GraderPool<R> {
  const parked = new Map<string, { record: R; timer: unknown }>();
  const drop = (kind: string) => {
    const entry = parked.get(kind);
    if (!entry) return;
    clock.clear(entry.timer);
    parked.delete(kind);
    entry.record.grader.dispose();
  };
  return {
    park(kind, record) {
      drop(kind);
      // A grader whose context is gone draws nothing for anyone.
      if (record.grader.lost?.()) {
        record.grader.dispose();
        return;
      }
      parked.set(kind, { record, timer: clock.set(() => drop(kind), restMs) });
    },
    take(kind) {
      const entry = parked.get(kind);
      if (!entry) return null;
      clock.clear(entry.timer);
      parked.delete(kind);
      if (entry.record.grader.lost?.()) {
        entry.record.grader.dispose();
        return null;
      }
      return entry.record;
    },
    size: () => parked.size,
  };
}

/**
 * A roll's thumbnails LAND in batches (pass D, D6).
 *
 * The band's thumbnails are baked in the background, one decode at a time,
 * and every one that landed was a state change of the whole roll editor — on
 * a cold open of a big roll, a render of the editor and its workbench per
 * thumbnail, ~5 a second at CPU ×4 for as long as the band filled. A landing
 * now waits in a short window and every thumbnail baked in it lands in ONE
 * render: a decode at a time is far apart at ×4 (~190 ms), so a frame or an
 * idle callback would merge nothing; a window does.
 *
 * DOM-free; the timers are injected so a spec drives them.
 */

export interface ThumbLanding {
  id: string;
  blob: Blob;
  /** The canvas's aspect, kept beside the bytes; 0 when unknown. */
  aspect: number;
}

/** How long a landing waits for others: short enough to read as at once, long enough to take two decodes at ×4. */
export const LANDING_WINDOW_MS = 400;

/** The thumbnails and aspects with `items` landed — the same map back when nothing changed it. */
export function landThumbs(
  thumbs: ReadonlyMap<string, Blob>,
  aspects: ReadonlyMap<string, number>,
  items: readonly ThumbLanding[],
): { thumbs: ReadonlyMap<string, Blob>; aspects: ReadonlyMap<string, number> } {
  if (items.length === 0) return { thumbs, aspects };
  const nextThumbs = new Map(thumbs);
  for (const { id, blob } of items) nextThumbs.set(id, blob);
  const sized = items.filter((i) => i.aspect > 0);
  if (sized.length === 0) return { thumbs: nextThumbs, aspects };
  const nextAspects = new Map(aspects);
  for (const { id, aspect } of sized) nextAspects.set(id, aspect);
  return { thumbs: nextThumbs, aspects: nextAspects };
}

export interface Timers {
  set(run: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

const browserTimers: Timers = {
  set: (run, ms) => setTimeout(run, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface LandingBatch<T> {
  /** Queue one; the window opens with the first of a batch, never pushed back by the next. */
  push(item: T): void;
  /** Land what waits now — before a write that reads the landed map. */
  flush(): void;
  /** Forget what waits (the editor is gone). */
  cancel(): void;
}

export function landingBatch<T>(land: (items: readonly T[]) => void, windowMs = LANDING_WINDOW_MS, timers: Timers = browserTimers): LandingBatch<T> {
  let queue: T[] = [];
  let handle: unknown = null;
  const stop = () => {
    if (handle !== null) timers.clear(handle);
    handle = null;
  };
  const flush = () => {
    stop();
    if (queue.length === 0) return;
    const items = queue;
    queue = [];
    land(items);
  };
  return {
    push(item) {
      queue.push(item);
      if (handle === null) handle = timers.set(flush, windowMs);
    },
    flush,
    cancel() {
      stop();
      queue = [];
    },
  };
}

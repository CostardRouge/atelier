/**
 * A render graph's WebGL context, watched for its loss.
 *
 * The browser takes a context back when it must — memory pressure on a phone,
 * past ~16 live contexts (the OLDEST goes), a GPU reset — and a lost context
 * accepts every call and draws nothing: a stage that kept drawing through it
 * went BLACK at its next paint with no error anywhere (pass D, D5, of
 * `docs/develop-pass-2026-12.md`; `check-perf.mjs develop-switch` forces it).
 *
 * The loss is SAID — `lost()`, and once to each listener — so the owner lets
 * the graph go and builds another on a canvas of its own (a grader slot does,
 * `graderFrom`), and repaints. While the graph lives its loss is PREVENTED,
 * the only way a browser will ever give a context back; once it is disposed
 * a loss is left alone, and a context given back anyway (a restore asked
 * before the dispose) is lost again at once, so a dead graph never holds one
 * of the page's few context slots.
 *
 * A graph whose context was lost stays lost even when the context comes back:
 * its programs, textures and targets went with it. Rebuilding them in place
 * would be a second code path through every pass's `prepare`; a new graph is
 * the one the suite already has.
 */

/** What the watch needs of a context: the WebGL2 calls, narrowed so a fake can stand in. */
export interface WatchedContext {
  isContextLost(): boolean;
  getExtension(name: 'WEBGL_lose_context'): { loseContext(): void } | null;
}

export interface ContextWatch {
  /** Lost once, lost for good — whatever the context does after. */
  lost(): boolean;
  subscribe(listener: (state: 'lost' | 'restored') => void): () => void;
  /** The graph is gone: nothing is said any more, and a context given back is lost again. */
  release(): void;
}

export function watchContext(canvas: EventTarget, gl: WatchedContext, disposed: () => boolean): ContextWatch {
  let lostSeen = false;
  const listeners = new Set<(state: 'lost' | 'restored') => void>();
  const tell = (state: 'lost' | 'restored') => {
    for (const listener of [...listeners]) listener(state);
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    if (disposed()) return;
    // Without this the browser never gives the context back.
    e.preventDefault();
    lostSeen = true;
    tell('lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (disposed()) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return;
    }
    tell('restored');
  });
  return {
    lost: () => lostSeen || gl.isContextLost(),
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    release() {
      listeners.clear();
    },
  };
}

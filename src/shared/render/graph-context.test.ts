import { describe, expect, it, vi } from 'vitest';
import { watchContext } from './graph-context';

function fakeContext() {
  let lost = false;
  const loseContext = vi.fn(() => {
    lost = true;
  });
  return {
    gl: { isContextLost: () => lost, getExtension: () => ({ loseContext }) },
    loseContext,
    setLost(v: boolean) {
      lost = v;
    },
  };
}

const event = (type: string) => new Event(type, { cancelable: true });

describe("a render graph's context watch", () => {
  it('prevents the loss while the graph lives, so the browser may give it back', () => {
    const canvas = new EventTarget();
    const { gl } = fakeContext();
    const watch = watchContext(canvas, gl, () => false);
    const said: string[] = [];
    watch.subscribe((s) => said.push(s));
    const lost = event('webglcontextlost');
    canvas.dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(true);
    expect(watch.lost()).toBe(true);
    canvas.dispatchEvent(event('webglcontextrestored'));
    expect(said).toEqual(['lost', 'restored']);
    // Its programs and textures went with the context: lost for good.
    expect(watch.lost()).toBe(true);
  });

  it('leaves a disposed graph lost, and loses a context given back to it again', () => {
    const canvas = new EventTarget();
    const ctx = fakeContext();
    let disposed = false;
    const watch = watchContext(canvas, ctx.gl, () => disposed);
    const listener = vi.fn();
    watch.subscribe(listener);
    disposed = true;
    watch.release();
    const lost = event('webglcontextlost');
    canvas.dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(false);
    canvas.dispatchEvent(event('webglcontextrestored'));
    expect(ctx.loseContext).toHaveBeenCalledTimes(1);
    expect(listener).not.toHaveBeenCalled();
  });

  it('reads a context the browser says is lost even before the event', () => {
    const canvas = new EventTarget();
    const ctx = fakeContext();
    const watch = watchContext(canvas, ctx.gl, () => false);
    expect(watch.lost()).toBe(false);
    ctx.setLost(true);
    expect(watch.lost()).toBe(true);
  });
});

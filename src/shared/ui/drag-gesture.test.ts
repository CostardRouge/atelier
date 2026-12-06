import { describe, expect, it } from 'vitest';
import { DEFAULT_DRAG_RULES, stepDrag, type DragInput, type DragRules, type DragState } from './drag-gesture';

const down = (pointerId: number, x = 0, y = 0, pointerType = 'touch'): DragInput => ({ type: 'down', pointerId, pointerType, x, y });
const move = (pointerId: number, x: number, y = 0): DragInput => ({ type: 'move', pointerId, x, y });

function run(inputs: DragInput[], rules: DragRules = DEFAULT_DRAG_RULES) {
  let state: DragState = null;
  const effects = inputs.map((input) => {
    const next = stepDrag(state, input, rules);
    state = next.state;
    return next.effect;
  });
  return { state, effects };
}

describe('stepDrag', () => {
  it('follows the pointer that pressed and ends on its lift', () => {
    const { state, effects } = run([down(1), move(1, 2), move(1, 10), { type: 'up', pointerId: 1 }]);
    expect(effects.map((e) => e.kind)).toEqual(['start', 'move', 'move', 'end']);
    expect(effects[1]).toMatchObject({ travelled: false, crossed: false, dx: 2 });
    expect(effects[2]).toMatchObject({ travelled: true, crossed: true, dx: 10 });
    expect(effects[3]).toEqual({ kind: 'end', reason: 'up', travelled: true });
    expect(state).toBeNull();
  });

  it('crosses the slop once', () => {
    const { effects } = run([down(1), move(1, 10), move(1, 20)]);
    expect(effects[1]).toMatchObject({ crossed: true });
    expect(effects[2]).toMatchObject({ crossed: false, travelled: true });
  });

  it('a lift that never travelled is a tap', () => {
    const { effects } = run([down(1), move(1, 1), { type: 'up', pointerId: 1 }]);
    expect(effects[2]).toEqual({ kind: 'end', reason: 'up', travelled: false });
  });

  it('a second finger is ignored by default and its moves never reach the drag', () => {
    const { state, effects } = run([down(1, 0, 0), down(2, 50, 50), move(2, 90, 90), move(1, 3, 0), { type: 'up', pointerId: 2 }]);
    expect(effects.map((e) => e.kind)).toEqual(['start', 'ignored', 'none', 'move', 'none']);
    expect(effects[3]).toMatchObject({ x: 3, dx: 3 });
    expect(state).toMatchObject({ pointerId: 1, x: 3 });
  });

  it('a second finger makes a yielding drag let go', () => {
    const rules: DragRules = { ...DEFAULT_DRAG_RULES, secondPointer: 'yield' };
    const { state, effects } = run([down(1), move(1, 30), down(2, 40, 40), move(1, 60)], rules);
    expect(effects.map((e) => e.kind)).toEqual(['start', 'move', 'abort', 'none']);
    expect(effects[2]).toEqual({ kind: 'abort', reason: 'yield' });
    expect(state).toBeNull();
  });

  it('the same pointer pressed twice is no news', () => {
    const { effects } = run([down(1), down(1)], { ...DEFAULT_DRAG_RULES, secondPointer: 'yield' });
    expect(effects[1]).toEqual({ kind: 'none' });
  });

  it('pointercancel ENDS the drag, keeping its work', () => {
    const { state, effects } = run([down(1), move(1, 20), { type: 'cancel', pointerId: 1 }]);
    expect(effects[2]).toEqual({ kind: 'end', reason: 'cancel', travelled: true });
    expect(state).toBeNull();
  });

  it('another pointer’s cancel leaves the drag alone', () => {
    const { state, effects } = run([down(1), { type: 'cancel', pointerId: 7 }]);
    expect(effects[1]).toEqual({ kind: 'none' });
    expect(state).not.toBeNull();
  });

  it('lostpointercapture ends the drag only on the element holding the capture', () => {
    // A touch's implicit capture moved to the drag's element: the child that
    // held it hears `lostpointercapture`, which bubbles up — not an end.
    const child = run([down(1), { type: 'lost', pointerId: 1, onCapturer: false }]);
    expect(child.effects[1]).toEqual({ kind: 'none' });
    expect(child.state).not.toBeNull();
    const own = run([down(1), move(1, 2), { type: 'lost', pointerId: 1, onCapturer: true }]);
    expect(own.effects[2]).toEqual({ kind: 'end', reason: 'lost', travelled: false });
    expect(own.state).toBeNull();
  });

  it('Escape aborts the drag, so the host puts the start value back', () => {
    const { state, effects } = run([down(1), move(1, 40), { type: 'escape' }, { type: 'up', pointerId: 1 }]);
    expect(effects[2]).toEqual({ kind: 'abort', reason: 'escape' });
    // The lift that follows belongs to no drag any more.
    expect(effects[3]).toEqual({ kind: 'none' });
    expect(state).toBeNull();
  });

  it('Escape with no drag does nothing', () => {
    expect(stepDrag(null, { type: 'escape' })).toEqual({ state: null, effect: { kind: 'none' } });
  });

  it('measures the slop as a distance, on both axes', () => {
    const { effects } = run([down(1, 0, 0), move(1, 3, 3)]);
    expect(effects[1]).toMatchObject({ crossed: true, dy: 3 });
  });
});

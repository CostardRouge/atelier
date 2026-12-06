import { describe, expect, it, vi } from 'vitest';
import { dropLost, watchLoss, type LosableGrader, type LosableSlot } from './grader-slot';

function fakeGrader(): LosableGrader & { lose(): void; disposed: boolean } {
  let lost = false;
  const listeners = new Set<(state: 'lost' | 'restored') => void>();
  return {
    disposed: false,
    lost: () => lost,
    onContextChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    lose() {
      lost = true;
      for (const l of listeners) l('lost');
    },
    dispose() {
      this.disposed = true;
    },
  };
}

describe('a grader slot after a lost context', () => {
  it('keeps a grader whose context is alive', () => {
    const grader = fakeGrader();
    const slot: LosableSlot<typeof grader> = { current: { grader } };
    dropLost(slot);
    expect(slot.current?.grader).toBe(grader);
    expect(grader.disposed).toBe(false);
  });

  it('disposes and forgets a lost grader, so the next ask builds another', () => {
    const grader = fakeGrader();
    const slot: LosableSlot<typeof grader> = { current: { grader } };
    grader.lose();
    dropLost(slot);
    expect(slot.current).toBeNull();
    expect(grader.disposed).toBe(true);
  });

  it('keeps a grader that cannot be lost (no WebGL, a fake)', () => {
    const grader = { dispose: vi.fn() };
    const slot: LosableSlot<typeof grader> = { current: { grader } };
    dropLost(slot);
    expect(slot.current?.grader).toBe(grader);
    expect(grader.dispose).not.toHaveBeenCalled();
  });

  it('tells the owner once its grader is lost, so it repaints', () => {
    const grader = fakeGrader();
    const onLost = vi.fn();
    const slot: LosableSlot<typeof grader> = { current: { grader }, onLost };
    watchLoss(slot, grader);
    grader.lose();
    expect(onLost).toHaveBeenCalledTimes(1);
  });

  it('says nothing for a grader the slot already let go of', () => {
    const old = fakeGrader();
    const next = fakeGrader();
    const onLost = vi.fn();
    const slot: LosableSlot<typeof old> = { current: { grader: old }, onLost };
    watchLoss(slot, old);
    slot.current = { grader: next };
    old.lose();
    expect(onLost).not.toHaveBeenCalled();
  });
});

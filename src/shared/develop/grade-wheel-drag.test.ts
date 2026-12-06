import { describe, expect, it } from 'vitest';
import { FINE_FACTOR, movePuck } from './grade-wheel-drag';
import { pointOnWheel, wheelPoint } from './grading';

describe('movePuck', () => {
  it('moves by what the hand moved, never to the press', () => {
    const start = pointOnWheel(0, 50); // (0.5, 0)
    const p = movePuck(start, 10, 0, 100);
    expect(p.x).toBeCloseTo(0.6);
    expect(p.y).toBeCloseTo(0);
    expect(wheelPoint(p.x, p.y)).toEqual({ hue: 0, saturation: 60 });
  });

  it('a fine move goes a quarter as far', () => {
    const p = movePuck({ x: 0, y: 0 }, 40, 0, 100, true);
    expect(p.x).toBeCloseTo(0.4 * FINE_FACTOR);
  });

  it('holds the puck on the rim at the angle the hand points to', () => {
    const p = movePuck({ x: 0.9, y: 0 }, 50, 50, 100);
    expect(Math.hypot(p.x, p.y)).toBeCloseTo(1);
    expect(p.y).toBeGreaterThan(0);
  });

  it('keeps sub-step precision between moves', () => {
    // Twenty moves of a third of a strength step each add up, where re-reading
    // the rounded value at every move would stand still.
    let p = { x: 0, y: 0 };
    for (let i = 0; i < 20; i++) p = movePuck(p, 0.33, 0, 100);
    expect(wheelPoint(p.x, p.y).saturation).toBe(7);
  });

  it('does nothing on a wheel with no size', () => {
    expect(movePuck({ x: 0.2, y: 0.1 }, 10, 10, 0)).toEqual({ x: 0.2, y: 0.1 });
  });
});

import { describe, expect, it } from 'vitest';
import { colourOrder, describeColourOrder, labCss, meanGap, movedCount } from './recap-colour-order';
import { oklab } from './recap-nest';
import type { Lab } from './recap-nest';

// Six colours on a line of OKLab's b axis, dealt out of order: 0, 4, 1, 5, 2, 3.
const at = (v: number): Lab => [0.6, 0, v * 0.05];
const LABS = [0, 4, 1, 5, 2, 3].map(at);
const own = [0, 1, 2, 3, 4, 5];

describe('an order proposed by colour', () => {
  it('keeps his order at strength 0, and with fewer than three pictures', () => {
    expect(colourOrder(LABS, { strength: 0, keepFirst: true })).toEqual(own);
    expect(colourOrder(LABS.slice(0, 2), { strength: 100, keepFirst: true })).toEqual([0, 1]);
    expect(colourOrder([at(1), at(1), at(1)], { strength: 100, keepFirst: false })).toEqual([0, 1, 2]);
  });

  it('follows colour alone at 100: each picture beside its closest, from the first kept first', () => {
    const order = colourOrder(LABS, { strength: 100, keepFirst: true });
    // Values 0 1 2 3 4 5 sit at places 0 2 4 5 1 3.
    expect(order).toEqual([0, 2, 4, 5, 1, 3]);
    expect(order[0]).toBe(0);
    expect(meanGap(LABS, order)).toBeLessThan(meanGap(LABS, own));
  });

  it('is always a permutation, and moves less at a lower strength', () => {
    const low = colourOrder(LABS, { strength: 30, keepFirst: true });
    const high = colourOrder(LABS, { strength: 100, keepFirst: true });
    for (const o of [low, high]) expect([...o].sort((a, b) => a - b)).toEqual(own);
    expect(movedCount(low)).toBeLessThanOrEqual(movedCount(high));
    expect(meanGap(LABS, high)).toBeLessThanOrEqual(meanGap(LABS, low) + 1e-9);
  });

  it('may start elsewhere once the first picture is let go, never for a worse chain', () => {
    // The first picture is the odd one out: kept first it costs two long steps, let go it need not lead.
    const labs = [at(9), at(0), at(1), at(2), at(3)];
    const kept = colourOrder(labs, { strength: 100, keepFirst: true });
    const free = colourOrder(labs, { strength: 100, keepFirst: false });
    expect(kept[0]).toBe(0);
    expect(meanGap(labs, free)).toBeLessThanOrEqual(meanGap(labs, kept) + 1e-9);
    expect([...free].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4]);
  });

  it('counts the loop’s seam in the gap', () => {
    // 0 → 1 → 2 and back to 0: two steps of one and the seam of two.
    expect(meanGap([at(0), at(1), at(2)], [0, 1, 2])).toBeCloseTo((0.05 + 0.05 + 0.1) / 3, 9);
    expect(meanGap([at(0)], [0])).toBe(0);
  });

  it('says what it would do', () => {
    expect(describeColourOrder(LABS, own)).toBe('nothing to move at this strength');
    expect(describeColourOrder(LABS, colourOrder(LABS, { strength: 100, keepFirst: true }))).toMatch(/^\d of 6 move · gap −\d+ %$/);
  });

  it('draws a colour back as the bytes it was measured from', () => {
    for (const rgb of [[205, 96, 48], [20, 120, 200], [128, 128, 128], [0, 0, 0], [255, 255, 255]]) {
      expect(labCss(oklab(rgb[0], rgb[1], rgb[2]))).toBe(`rgb(${rgb[0]} ${rgb[1]} ${rgb[2]})`);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { describeDisplayGamut, displayShowsP3, probeDisplayP3, watchDisplayP3 } from './gamut-display';

describe('what this display shows', () => {
  it('asks the one media query, and takes a browser that cannot answer for sRGB', () => {
    const asked: string[] = [];
    expect(probeDisplayP3({ matches: (q) => (asked.push(q), true) })).toBe(true);
    expect(asked).toEqual(['(color-gamut: p3)']);
    expect(probeDisplayP3({ matches: () => false })).toBe(false);
    // In node there is no window: sRGB, and a watch that does nothing.
    expect(displayShowsP3()).toBe(false);
    expect(watchDisplayP3(() => {})()).toBeUndefined();
  });

  it('says in one sentence what a P3 file is on each kind of screen', () => {
    expect(describeDisplayGamut(true)).toMatch(/shows Display P3/);
    expect(describeDisplayGamut(false)).toMatch(/is sRGB/);
  });
});

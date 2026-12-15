import { describe, expect, it } from 'vitest';
import { DEFAULT_DEVELOP, gamutOf, normaliseDevelop, sameDevelop } from './develop';
import { OPENING_GAMUT, openingGamut, openOnSensor } from './raw-choice';

describe('a picture newly on its sensor', () => {
  it('is given the opening gamut, in every recipe that puts one there', () => {
    expect(OPENING_GAMUT).toBe('p3');
    expect(openingGamut()).toEqual({ gamut: 'p3' });
    expect(gamutOf(openOnSensor(null))).toBe('p3');
    expect(gamutOf(openOnSensor({ ...DEFAULT_DEVELOP, exposure: 0.5 }))).toBe('p3');
  });

  it('keeps it through a store and a read, with its base', () => {
    const opened = openOnSensor(null);
    const read = normaliseDevelop(JSON.parse(JSON.stringify(opened)));
    expect(read.gamut).toBe('p3');
    expect(sameDevelop(read, opened)).toBe(true);
  });

  it('leaves a picture stored on its sensor before the choice in sRGB', () => {
    const stored = normaliseDevelop({ base: 'gainMap', rawGain: 1.4, exposure: 0.3 });
    expect(gamutOf(stored)).toBeNull();
    expect('gamut' in stored).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { DEFAULT_DEVELOP, type DevelopSettings } from './develop';
import { describeSpaceRun, exportGamut, readRollSpace, stillWorkingGamut } from './export-space';

const wide: DevelopSettings = { ...DEFAULT_DEVELOP, base: 'gain', rawGain: 1, gamut: 'p3' };
const narrow: DevelopSettings = { ...DEFAULT_DEVELOP, base: 'gain', rawGain: 1 };

describe('the space a roll exports in', () => {
  it('reads anything but p3 as sRGB, so an old roll exports as it did', () => {
    expect(readRollSpace('p3')).toBe('p3');
    expect(readRollSpace('srgb')).toBe('srgb');
    expect(readRollSpace(undefined)).toBe('srgb');
    expect(readRollSpace('display-p3')).toBe('srgb');
  });

  it('gives a picture P3 only when the roll asks, the picture is wide, its RAW is in hand and it is not HDR', () => {
    const raw = { fromRaw: true, hdr: false };
    expect(exportGamut(wide, 'p3', raw)).toBe('p3');
    expect(exportGamut(wide, 'srgb', raw)).toBeNull();
    expect(exportGamut(narrow, 'p3', raw)).toBeNull();
    expect(exportGamut(null, 'p3', raw)).toBeNull();
    expect(exportGamut(wide, 'p3', { fromRaw: false, hdr: false })).toBeNull();
    expect(exportGamut(wide, 'p3', { fromRaw: true, hdr: true })).toBeNull();
  });

  it('gives a STILL the gamut its file declares, when its develop says so or it was never developed', () => {
    const numbers = { ...DEFAULT_DEVELOP, exposure: 0.4 };
    expect(stillWorkingGamut('p3', null)).toBe('p3');
    expect(stillWorkingGamut('p3', DEFAULT_DEVELOP)).toBe('p3');
    expect(stillWorkingGamut('p3', { ...numbers, gamut: 'p3' })).toBe('p3');
    // Developed before the choice existed: a stored picture never moves.
    expect(stillWorkingGamut('p3', numbers)).toBeNull();
    expect(stillWorkingGamut(null, null)).toBeNull();
    // The record's own word holds while the file is still being read.
    expect(stillWorkingGamut(undefined, { ...numbers, gamut: 'p3' })).toBe('p3');
    // A still leaves wide only where the roll asks.
    expect(exportGamut(null, 'p3', { fromRaw: false, hdr: false, still: 'p3' })).toBe('p3');
    expect(exportGamut(null, 'srgb', { fromRaw: false, hdr: false, still: 'p3' })).toBeNull();
  });

  it('says what a run came to in one line', () => {
    expect(describeSpaceRun(null)).toBeNull();
    expect(describeSpaceRun({ asked: 0, wide: 0, hdr: 0 })).toBeNull();
    expect(describeSpaceRun({ asked: 3, wide: 3, hdr: 0 })).toBe('3 of 3 left in Display P3');
    expect(describeSpaceRun({ asked: 3, wide: 2, hdr: 0 })).toBe('2 of 3 left in Display P3 — 1 is an sRGB picture');
    expect(describeSpaceRun({ asked: 5, wide: 1, hdr: 2 })).toBe('1 of 5 left in Display P3 — 2 are sRGB pictures, 2 left as Ultra HDR, which is sRGB');
    expect(describeSpaceRun({ asked: 2, wide: 0, hdr: 2 })).toBe('0 of 2 left in Display P3 — 2 left as Ultra HDR, which is sRGB');
  });
});

import { describe, expect, it } from 'vitest';
import { apply3 } from './white-balance';
import { P3_TO_SRGB, SRGB_TO_P3 } from '../colour/gamut';
import { compileHueSat } from './hue-sat-map';
import { decodeCacheKey } from './raw-decoder';
import { applyCameraMatrix, applyLookLinear, applyLookTable, bt709ToLinear, linearToBt709 } from './raw-image';

const code = (linear: number) => Math.round(linearToBt709(linear) * 65535);
const lin = (c: number) => bt709ToLinear(c / 65535);
const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** A camera whose red is more saturated than sRGB's: the matrix sends a pure camera red past the gamut. */
const CAMERA = [1.5, -0.4, -0.1, -0.2, 1.3, -0.1, 0, -0.3, 1.3];
const pixels = (list: readonly (readonly [number, number, number])[]) => Uint16Array.from(list.flatMap((p) => p.map(code)));

describe('a RAW decoded into Display P3', () => {
  it('writes the plane it always wrote when no gamut is asked', () => {
    const src = [[0.5, 0.2, 0.1], [0.9, 0.05, 0.02], [0.3, 0.3, 0.3]] as const;
    const a = pixels(src);
    const b = pixels(src);
    applyCameraMatrix(a, CAMERA, 0, 3);
    applyCameraMatrix(b, CAMERA, 0, 3, null, null);
    expect(b).toEqual(a);
  });

  it('gives a colour that fits sRGB the same light, stated in P3', () => {
    const src = [[0.4, 0.35, 0.3], [0.3, 0.5, 0.25], [0.18, 0.18, 0.18]] as const;
    const narrow = pixels(src);
    const wide = pixels(src);
    applyCameraMatrix(narrow, CAMERA, 0, 3);
    applyCameraMatrix(wide, CAMERA, 0, 3, null, 'p3');
    for (let p = 0; p < 3; p += 1) {
      const s: [number, number, number] = [lin(narrow[p * 3]), lin(narrow[p * 3 + 1]), lin(narrow[p * 3 + 2])];
      const want = apply3([...SRGB_TO_P3], s);
      for (let k = 0; k < 3; k += 1) expect(lin(wide[p * 3 + k])).toBeCloseTo(want[k], 3);
    }
    // A grey is a grey in both.
    expect(new Set([wide[6], wide[7], wide[8]]).size).toBe(1);
  });

  it('keeps what the camera saw past sRGB, which the sRGB plane clips at black', () => {
    const narrow = pixels([[0.6, 0.08, 0.05]]);
    const wide = pixels([[0.6, 0.08, 0.05]]);
    applyCameraMatrix(narrow, CAMERA, 0, 1);
    applyCameraMatrix(wide, CAMERA, 0, 1, null, 'p3');
    // sRGB: green went below zero and was clipped.
    expect(narrow[1]).toBe(0);
    // P3 holds it: every channel is a real number, and back in sRGB green is negative.
    expect(Math.min(wide[0], wide[1], wide[2])).toBeGreaterThan(0);
    const back = apply3([...P3_TO_SRGB], [lin(wide[0]), lin(wide[1]), lin(wide[2])]);
    expect(back[1]).toBeLessThan(-0.005);
    // The light the camera matrix asked for, to the code's rounding.
    const asked = apply3(CAMERA, [0.6, 0.08, 0.05]);
    back.forEach((v, k) => expect(v).toBeCloseTo(asked[k], 3));
  });

  it('carries a plane LibRaw clipped at sRGB into the gamut with the identity', () => {
    const plane = pixels([[1, 0, 0], [0.2, 0.6, 0.4]]);
    applyCameraMatrix(plane, IDENTITY, 0, 2, null, 'p3');
    const red = apply3([...SRGB_TO_P3], [1, 0, 0]);
    for (let k = 0; k < 3; k += 1) expect(lin(plane[k])).toBeCloseTo(red[k], 3);
  });

  it('runs the profile’s hue/sat map and look table in ProPhoto whatever the plane’s gamut', () => {
    const table = { dims: [6, 2, 1] as [number, number, number], data: new Float32Array(36).map((_, i) => [25, 1, 1][i % 3]), srgbValue: false };
    const src = [[0.45, 0.3, 0.2]] as const;
    const narrow = pixels(src);
    const wide = pixels(src);
    applyCameraMatrix(narrow, IDENTITY, 0, 1, table);
    applyCameraMatrix(wide, IDENTITY, 0, 1, table, 'p3');
    const want = apply3([...SRGB_TO_P3], [lin(narrow[0]), lin(narrow[1]), lin(narrow[2])]);
    for (let k = 0; k < 3; k += 1) expect(lin(wide[k])).toBeCloseTo(want[k], 3);

    const turn = compileHueSat(table)!;
    const n2 = pixels(src);
    applyLookTable(n2, turn, 0, 1);
    // The same pixel as a P3 plane, through the look in P3 mode.
    const p = apply3([...SRGB_TO_P3], [...src[0]]);
    const w2 = Uint16Array.from(p.map(code));
    applyLookTable(w2, turn, 0, 1, 'p3');
    const want2 = apply3([...SRGB_TO_P3], [lin(n2[0]), lin(n2[1]), lin(n2[2])]);
    for (let k = 0; k < 3; k += 1) expect(lin(w2[k])).toBeCloseTo(want2[k], 3);

    const l1 = Float32Array.from(src[0]);
    applyLookLinear(l1, turn, 0, 1);
    const l2 = Float32Array.from(p);
    applyLookLinear(l2, turn, 0, 1, 'p3');
    const want3 = apply3([...SRGB_TO_P3], [l1[0], l1[1], l1[2]]);
    for (let k = 0; k < 3; k += 1) expect(l2[k]).toBeCloseTo(want3[k], 5);
  });

  it('is held apart from the sRGB decode of the same file', () => {
    const file = new File([new Uint8Array(8)], 'a.dng', { lastModified: 1 });
    const narrow = decodeCacheKey(file, { budgetPixels: 1000 });
    expect(decodeCacheKey(file, { budgetPixels: 1000, gamut: null })).toBe(narrow);
    expect(decodeCacheKey(file, { budgetPixels: 1000, gamut: 'p3' })).not.toBe(narrow);
  });
});

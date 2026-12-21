import { describe, expect, it } from 'vitest';
import { makeGainMapPass } from './gain-map-pass';
import type { GainField } from './gain-map';
import { P3_TO_SRGB, SRGB_TO_P3 } from '../colour/gamut';

/** A 2 × 2 grid whose planes differ — a DJI file's are up to 3 codes of red apart in a corner. */
const field: GainField = {
  cols: 2,
  rows: 2,
  gains: new Float32Array([1, 1, 1, 0, 3.2, 2.9, 2.7, 0, 1.4, 1.3, 1.2, 0, 2, 1.8, 1.7, 0]),
  originU: 0,
  originV: 0,
  stepU: 1,
  stepV: 1,
};

/** A GLSL `mat3(...)` constant read back as the row-major matrix it means (GLSL fills it column by column). */
function mat3Of(fragment: string, name: string): number[] {
  const m = fragment.match(new RegExp(`const mat3 ${name} = mat3\\(([^)]*)\\)`));
  if (!m) throw new Error(`no ${name}`);
  const c = m[1].split(',').map(Number);
  return [c[0], c[3], c[6], c[1], c[4], c[7], c[2], c[5], c[8]];
}

const times = (m: readonly number[], v: readonly number[]) => [0, 1, 2].map((r) => m[r * 3] * v[0] + m[r * 3 + 1] * v[1] + m[r * 3 + 2] * v[2]);

describe('makeGainMapPass', () => {
  it('runs the sRGB fragment it always ran — the gain on linear light, nothing else', () => {
    const pass = makeGainMapPass(field)!;
    expect(pass.fragment).toContain('outColor = vec4(linearToSrgb(srgbToLinear(src.rgb) * gain), src.a);');
    expect(pass.fragment).not.toContain('TO_SRGB');
    expect(makeGainMapPass(field, null)!.fragment).toBe(pass.fragment);
    expect(makeGainMapPass(null, 'p3')).toBeNull();
  });

  it('multiplies a Display P3 source in sRGB primaries, so a P3 picture gets its sRGB twin’s correction', () => {
    const srgb = makeGainMapPass(field)!;
    const p3 = makeGainMapPass(field, 'p3')!;
    // Another program, under another key: a grader never mistakes one for the other.
    expect(p3.key).not.toBe(srgb.key);
    expect(p3.key?.endsWith(':p3')).toBe(true);
    const to = mat3Of(p3.fragment, 'TO_SRGB');
    const from = mat3Of(p3.fragment, 'FROM_SRGB');
    to.forEach((x, i) => expect(x).toBeCloseTo(P3_TO_SRGB[i], 12));
    from.forEach((x, i) => expect(x).toBeCloseTo(SRGB_TO_P3[i], 12));
    // The fragment's own sum on an sRGB colour carried into P3: the gained sRGB colour, carried into P3.
    const gain = [3.2, 2.9, 2.7];
    const colour = [0.21, 0.08, 0.05];
    const inP3 = times(SRGB_TO_P3, colour);
    const shaded = times(from, times(to, inP3).map((x, i) => x * gain[i]));
    const twin = times(SRGB_TO_P3, colour.map((x, i) => x * gain[i]));
    shaded.forEach((x, i) => expect(x).toBeCloseTo(twin[i], 12));
    // Done in P3's own primaries instead, it would not be: the red corner the measurement found.
    const naive = inP3.map((x, i) => x * gain[i]);
    expect(Math.abs(naive[0] - twin[0])).toBeGreaterThan(1e-3);
  });
});

import { describe, expect, it } from 'vitest';
import { apply3, mul3 } from '../raw/white-balance';
import {
  bradfordD65ToD50,
  canvasColorSpace,
  colorantsD50,
  conjugateForGamut,
  gamutLabel,
  LUM_P3,
  LUM_SRGB,
  luminanceWeights,
  normaliseGamut,
  outsideSrgb,
  P3_TO_SRGB,
  p3CodesToSrgb,
  renderGamut,
  SRGB_TO_P3,
  SRGB_TO_XYZ,
  srgbCodesToP3,
} from './gamut';

const close = (a: readonly number[], b: readonly number[], digits = 4) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], digits));

describe('the two gamuts', () => {
  it('builds the sRGB matrix every reference prints', () => {
    close(SRGB_TO_XYZ, [0.4124, 0.3576, 0.1805, 0.2126, 0.7152, 0.0722, 0.0193, 0.1192, 0.9505], 3);
  });

  it('carries sRGB into P3 by the published matrix, and back', () => {
    close(SRGB_TO_P3, [0.8225, 0.1774, 0, 0.0332, 0.9669, 0, 0.0171, 0.0724, 0.9108], 3);
    close(mul3([...SRGB_TO_P3], [...P3_TO_SRGB]), [1, 0, 0, 0, 1, 0, 0, 0, 1], 12);
  });

  it('keeps a grey a grey to the bit, both ways', () => {
    for (const v of [0, 0.18, 0.5, 1, 3.7]) {
      expect(apply3([...SRGB_TO_P3], [v, v, v])).toEqual([v, v, v].map((x) => expect.closeTo(x, 15)));
      const [r, g, b] = apply3([...P3_TO_SRGB], [v, v, v]);
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(1e-15 * Math.max(1, v));
    }
  });

  it('puts every sRGB colour inside P3 and a P3 primary outside sRGB', () => {
    for (const c of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1]] as const) {
      const p = apply3([...SRGB_TO_P3], [...c]);
      expect(Math.min(...p)).toBeGreaterThanOrEqual(-1e-12);
      expect(Math.max(...p)).toBeLessThanOrEqual(1 + 1e-12);
    }
    expect(outsideSrgb([1, 0, 0], 'p3')).toBe(true);
    expect(outsideSrgb([0, 1, 0], 'p3')).toBe(true);
    expect(outsideSrgb([0.5, 0.4, 0.3], 'p3')).toBe(false);
    expect(outsideSrgb([1, 0, 0], null)).toBe(false);
  });

  it('reads one luminance off both spaces', () => {
    expect(LUM_SRGB).toEqual([0.2126, 0.7152, 0.0722]);
    close(LUM_P3, [0.229, 0.6917, 0.0793], 3);
    expect(LUM_P3[0] + LUM_P3[1] + LUM_P3[2]).toBeCloseTo(1, 14);
    for (const c of [[0.9, 0.1, 0.05], [0.02, 0.7, 0.3], [0.4, 0.4, 0.9]] as const) {
      const p = apply3([...SRGB_TO_P3], [...c]);
      const ys = LUM_SRGB[0] * c[0] + LUM_SRGB[1] * c[1] + LUM_SRGB[2] * c[2];
      const yp = LUM_P3[0] * p[0] + LUM_P3[1] * p[1] + LUM_P3[2] * p[2];
      expect(yp).toBeCloseTo(ys, 14);
    }
    expect(luminanceWeights(null)).toBe(LUM_SRGB);
    expect(luminanceWeights('p3')).toBe(LUM_P3);
  });

  it('conjugates a matrix of linear sRGB so it does the same thing to P3', () => {
    const wb = [1.2, -0.1, 0.02, 0.03, 0.95, -0.04, 0, 0.1, 0.8];
    const c: [number, number, number] = [0.3, 0.5, 0.2];
    const viaSrgb = apply3([...SRGB_TO_P3], apply3(wb, c));
    const viaP3 = apply3(conjugateForGamut(wb, 'p3'), apply3([...SRGB_TO_P3], c));
    close(viaP3, viaSrgb, 12);
    expect(conjugateForGamut(wb, null)).toEqual(wb);
  });

  it('converts codes both ways, unclipped past the gamut', () => {
    // The measured landmark: sRGB red in Display P3 is 234, 51, 35.
    close(srgbCodesToP3(1, 0, 0).map((v) => Math.round(v * 255)), [234, 51, 35], 0);
    const back = p3CodesToSrgb(...srgbCodesToP3(0.8, 0.3, 0.1));
    close(back, [0.8, 0.3, 0.1], 10);
    const red = p3CodesToSrgb(1, 0, 0);
    expect(red[0]).toBeGreaterThan(1);
    expect(red[1]).toBeLessThan(0);
    close(srgbCodesToP3(...red), [1, 0, 0], 10);
    expect(p3CodesToSrgb(0.5, 0.5, 0.5)).toEqual([0.5, 0.5, 0.5].map((x) => expect.closeTo(x, 12)));
  });

  it('gives a render P3 only when the picture has it AND the destination takes it', () => {
    expect(renderGamut('p3', true)).toBe('p3');
    expect(renderGamut('p3', false)).toBeNull();
    expect(renderGamut(null, true)).toBeNull();
    expect(renderGamut(undefined, true)).toBeNull();
  });

  it('reads a stored gamut, names it and asks a canvas for it', () => {
    expect(normaliseGamut('p3')).toBe('p3');
    expect(normaliseGamut('srgb')).toBeNull();
    expect(normaliseGamut(7)).toBeNull();
    expect(gamutLabel('p3')).toBe('Display P3');
    expect(gamutLabel(null)).toBe('sRGB');
    expect(canvasColorSpace('p3')).toBe('display-p3');
    expect(canvasColorSpace(undefined)).toBe('srgb');
  });

  it('adapts the colorants to D50 as the published profiles carry them', () => {
    close(bradfordD65ToD50(), [1.0479, 0.0229, -0.0502, 0.0296, 0.9904, -0.0171, -0.0092, 0.0151, 0.7519], 3);
    const s = colorantsD50(null);
    close([...s.r, ...s.g, ...s.b], [0.4361, 0.2225, 0.0139, 0.3851, 0.7169, 0.0971, 0.1431, 0.0606, 0.7141], 3);
    const p = colorantsD50('p3');
    close([...p.r, ...p.g, ...p.b], [0.5151, 0.2412, -0.0011, 0.292, 0.6922, 0.0419, 0.1571, 0.0666, 0.7841], 3);
  });
});

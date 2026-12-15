import { describe, expect, it } from 'vitest';
import { apply3 } from '../raw/white-balance';
import { LUM_P3, LUM_SRGB, outsideSrgb, P3_TO_SRGB, p3CodesToSrgb, SRGB_TO_P3, srgbCodesToP3 } from '../colour/gamut';
import { composeLutStack, identityCube, type LutLayer } from '../lut/lut-stack';
import { sampleWith } from '../lut/interpolate';
import type { CubeLut } from '../lib/cube-parser';
import {
  clipToDisplay,
  cloneDevelop,
  DEFAULT_DEVELOP,
  developLinear,
  developStage,
  gamutOf,
  normaliseDevelop,
  rawMatrixOf,
  sameDevelop,
  withGamut,
  withoutBase,
  type DevelopSettings,
} from './develop';
import { layersInGamut, type AdjustLayer } from './layer';

const raw = (over: Partial<DevelopSettings> = {}): DevelopSettings => ({ ...DEFAULT_DEVELOP, base: 'gain', rawGain: 1, ...over });
const wide = (over: Partial<DevelopSettings> = {}): DevelopSettings => raw({ gamut: 'p3', ...over });
const toP3 = (c: readonly [number, number, number]) => apply3([...SRGB_TO_P3], [...c]);

/** A develop whose every stage is a function of luminance or linear in the colour. */
const LUMINOUS: Partial<DevelopSettings> = {
  exposure: 0.6,
  brightness: 20,
  contrast: 35,
  highlights: -60,
  shadows: 45,
  whites: 10,
  blacks: -15,
  saturation: -25,
  curves: { luma: [{ x: 0, y: 0 }, { x: 0.3, y: 0.22 }, { x: 0.7, y: 0.8 }, { x: 1, y: 1 }], rgb: null, red: null, green: null, blue: null },
  rawWb: { kelvin: 4800, tint: 8, matrix: [1.08, -0.05, 0.01, 0.02, 0.97, -0.02, -0.01, 0.06, 0.88] },
};

describe('a develop with a working gamut', () => {
  it('is stored only on a RAW rung, compared, cloned, and never carried to another picture', () => {
    expect(normaliseDevelop({ base: 'gain', rawGain: 2, gamut: 'p3' }).gamut).toBe('p3');
    // On a still, the gamut its numbers were set in (`stillWorkingGamut`).
    expect(normaliseDevelop({ exposure: 0.5, gamut: 'p3' }).gamut).toBe('p3');
    expect(normaliseDevelop({ base: 'gain', gamut: 'rec2020' }).gamut).toBeUndefined();
    expect(sameDevelop(raw(), wide())).toBe(false);
    expect(sameDevelop(wide(), wide())).toBe(true);
    expect(cloneDevelop(wide()).gamut).toBe('p3');
    expect('gamut' in withoutBase(wide())).toBe(false);
  });

  it('is taken off for an sRGB render, and the develop is then the very one it was', () => {
    const d = raw({ exposure: 1 });
    expect(withGamut(d, null)).toBe(d);
    expect(withGamut(null, 'p3')).toBeNull();
    const w = wide({ exposure: 1 });
    expect(withGamut(w, 'p3')).toBe(w);
    const narrowed = withGamut(w, null);
    expect(gamutOf(narrowed)).toBeNull();
    expect('gamut' in narrowed).toBe(false);
    expect(sameDevelop(narrowed, d)).toBe(true);
    expect(gamutOf(withGamut(d, 'p3'))).toBe('p3');
  });

  it('leaves the sRGB path the numbers it had: the weights are the literals', () => {
    const d = raw({ ...LUMINOUS, vibrance: 20, temperature: 15 });
    const stage = developStage(d);
    const again = developStage(withGamut(wide({ ...LUMINOUS, vibrance: 20, temperature: 15 }), null));
    for (const [r, g, b] of [[0.2, 0.5, 0.8], [0.9, 0.1, 0.05], [0.5, 0.5, 0.5]]) {
      expect(again(r, g, b)).toEqual(stage(r, g, b));
    }
    expect(clipToDisplay([1.4, 0.3, 0.2])).toEqual(clipToDisplay([1.4, 0.3, 0.2], LUM_SRGB));
  });

  it('keeps a grey a grey in P3 under every luminance stage', () => {
    const d = wide(LUMINOUS);
    for (const v of [0.02, 0.18, 0.5, 0.9, 1.6]) {
      const [r, g, b] = developLinear([v, v, v], { ...d, rawWb: null });
      expect(Math.abs(r - g)).toBeLessThan(1e-12);
      expect(Math.abs(g - b)).toBeLessThan(1e-12);
    }
  });

  it('gives an in-gamut colour the SAME colour as the sRGB path wherever the stage reads luminance', () => {
    const narrow = raw(LUMINOUS);
    const d = wide(LUMINOUS);
    let worst = 0;
    for (const c of [[0.5, 0.2, 0.1], [0.05, 0.3, 0.6], [0.7, 0.65, 0.1], [0.02, 0.02, 0.4], [0.3, 0.6, 0.2], [0.9, 0.5, 0.45]] as const) {
      const viaSrgb = toP3(developLinear(c, narrow));
      const viaP3 = developLinear(toP3(c), d);
      for (let k = 0; k < 3; k += 1) worst = Math.max(worst, Math.abs(viaSrgb[k] - viaP3[k]));
    }
    expect(worst).toBeLessThan(1e-9);
  });

  it('keeps in P3 the colour a saturation pushes past sRGB, where the sRGB path clamps a channel at black', () => {
    const c = [0.7, 0.65, 0.1] as const;
    const narrow = developLinear(c, raw({ saturation: 30 }));
    const p = developLinear(toP3(c), wide({ saturation: 30 }));
    expect(narrow[2]).toBe(0);
    expect(Math.min(...p)).toBeGreaterThan(0);
    expect(outsideSrgb(p, 'p3')).toBe(true);
  });

  it('conjugates the kelvin matrix it stores in linear sRGB', () => {
    const d = wide(LUMINOUS);
    const c: [number, number, number] = [0.4, 0.3, 0.2];
    const viaSrgb = toP3(apply3(rawMatrixOf(raw(LUMINOUS))!, c));
    const viaP3 = apply3(rawMatrixOf(d)!, toP3(c));
    viaP3.forEach((v, k) => expect(v).toBeCloseTo(viaSrgb[k], 12));
  });

  it('keeps a colour sRGB cannot hold, which the sRGB path would have lost at decode', () => {
    const stage = developStage(wide({ exposure: 0.3, contrast: 20 }));
    const out = stage(0.9, 0.1, 0.1);
    const lin = out.map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))) as [number, number, number];
    expect(outsideSrgb(lin, 'p3')).toBe(true);
    const s = apply3([...P3_TO_SRGB], lin);
    expect(Math.min(...s)).toBeLessThan(-0.01);
  });

  it('pulls what the display cannot show to the P3 cube on the picture’s own luminance', () => {
    const out = clipToDisplay([1.8, 0.2, 0.1], LUM_P3);
    expect(Math.max(...out)).toBeLessThanOrEqual(1 + 1e-12);
    expect(out).not.toEqual(clipToDisplay([1.8, 0.2, 0.1]));
  });
});

describe('a cube composed for a wide develop', () => {
  const layer = (lut: CubeLut, intensity = 1): LutLayer => ({ id: 'l', source: 'custom', name: 'Look', lut, intensity, enabled: true });
  /** A look that changes something everywhere: channels swapped and lifted. */
  const look = (): CubeLut => {
    const n = 9;
    const data = new Float32Array(n * n * n * 3);
    for (let b = 0; b < n; b += 1)
      for (let g = 0; g < n; g += 1)
        for (let r = 0; r < n; r += 1) {
          const o = (r + g * n + b * n * n) * 3;
          data[o] = (g / (n - 1)) * 0.9 + 0.05;
          data[o + 1] = (r / (n - 1)) * 0.8 + 0.1;
          data[o + 2] = b / (n - 1);
        }
    return { size: n, data, domainMin: [0, 0, 0], domainMax: [1, 1, 1] };
  };

  it('says its gamut, carries the P3 weights in its head, and an sRGB one says nothing', () => {
    const cube = composeLutStack([], 'none', 'tetrahedral', wide({ exposure: 0.5 }), 'p3')!;
    expect(cube.gamut).toBe('p3');
    expect(cube.head!.lum).toBe(LUM_P3);
    const narrow = composeLutStack([], 'none', 'tetrahedral', raw({ exposure: 0.5 }))!;
    expect('gamut' in narrow).toBe(false);
    expect(narrow.head!.lum).toBe(LUM_SRGB);
  });

  it('is the sRGB cube unless the RENDER asks for the gamut, whatever the stored develop says', () => {
    // A host that knows nothing of gamuts hands a stored wide develop over: it gets sRGB.
    const cube = composeLutStack([], 'none', 'tetrahedral', wide({ exposure: 0.5 }))!;
    expect('gamut' in cube).toBe(false);
    expect(cube.head!.lum).toBe(LUM_SRGB);
    const narrow = composeLutStack([], 'none', 'tetrahedral', raw({ exposure: 0.5 }))!;
    expect(cube.head!.stage(0.7, 0.3, 0.2)).toEqual(narrow.head!.stage(0.7, 0.3, 0.2));
    // And a render that asks for P3 gets it even of a develop stored without the field.
    expect(composeLutStack([], 'none', 'tetrahedral', raw({ exposure: 0.5 }), 'p3')!.gamut).toBe('p3');
    // An untouched wide still: an identity cube that says its gamut, so its stage and export stay wide.
    const asShot = composeLutStack([], 'none', 'tetrahedral', null, 'p3')!;
    expect(asShot.gamut).toBe('p3');
    expect(asShot.head ?? null).toBeNull();
    expect(sampleWith(asShot, 0.9, 0.2, 0.1, 'tetrahedral').map((v) => +v.toFixed(6))).toEqual([0.9, 0.2, 0.1]);
    expect(composeLutStack([], 'none', 'tetrahedral', null)).toBeNull();
  });

  it('wraps a look so it does to an sRGB colour exactly what it always did', () => {
    const lut = look();
    const cube = composeLutStack([layer(lut)], 'none', 'tetrahedral', wide(), 'p3')!;
    expect(cube.gamut).toBe('p3');
    expect(cube.size).toBeGreaterThanOrEqual(33);
    let worst = 0;
    for (const s of [[0.5, 0.25, 0.125], [0.125, 0.75, 0.5], [0.875, 0.875, 0.25], [0.25, 0.25, 0.25]] as const) {
      const want = srgbCodesToP3(...sampleWith(lut, s[0], s[1], s[2], 'tetrahedral'));
      const p = srgbCodesToP3(s[0], s[1], s[2]);
      const got = sampleWith({ ...cube, head: null }, p[0], p[1], p[2], 'tetrahedral');
      for (let k = 0; k < 3; k += 1) worst = Math.max(worst, Math.abs(got[k] - want[k]));
    }
    // A nine-node look, all kinks, resampled on axes that are not its own: within two codes.
    expect(worst * 255).toBeLessThan(2);
  });

  it('answers in sRGB at full strength and lets the wide colour through under it', () => {
    const id = identityCube();
    const full = composeLutStack([layer(id, 1)], 'none', 'tetrahedral', wide(), 'p3')!;
    const soft = composeLutStack([layer(id, 0.4)], 'none', 'tetrahedral', wide(), 'p3')!;
    // A lattice POINT, so no interpolation is in the reading: P3 red.
    const at = (cube: CubeLut) => sampleWith({ ...cube, head: null }, 1, 0, 0, 'tetrahedral');
    const clipped = p3CodesToSrgb(...at(full));
    expect(Math.max(...clipped)).toBeLessThanOrEqual(1 + 1e-6);
    expect(Math.min(...clipped)).toBeGreaterThanOrEqual(-1e-6);
    const kept = at(soft);
    // 60 % of the way from the clipped answer back to the wide red.
    const f = at(full);
    kept.forEach((v, k) => expect(v).toBeCloseTo(f[k] + ([1, 0, 0][k] - f[k]) * 0.6, 5));
  });

  it('does not hand a look’s own lattice over, and does not confuse a held wide lattice with an sRGB one', () => {
    const lut = look();
    const narrow = composeLutStack([layer(lut)], 'none', 'tetrahedral', raw())!;
    expect(narrow.data).toBe(lut.data);
    const a = composeLutStack([layer(lut, 0.5)], 'none', 'tetrahedral', wide(), 'p3')!;
    const b = composeLutStack([layer(lut, 0.5)], 'none', 'tetrahedral', raw())!;
    expect(a.data).not.toBe(b.data);
    expect(composeLutStack([layer(lut, 0.5)], 'none', 'tetrahedral', wide(), 'p3')!.data).toBe(a.data);
  });
});

describe('layers in a wide render', () => {
  const layer = { id: 'a', name: 'A', enabled: true, opacity: 1, invert: false, mask: null, develop: { ...DEFAULT_DEVELOP, saturation: -40 } } as unknown as AdjustLayer;

  it('are handed over untouched for sRGB and told their gamut for P3, once per layer', () => {
    const list = [layer];
    expect(layersInGamut(list, null)).toBe(list);
    const widened = layersInGamut(list, 'p3');
    expect(gamutOf(widened[0].develop)).toBe('p3');
    expect(gamutOf(layer.develop)).toBeNull();
    expect(layersInGamut(list, 'p3')[0]).toBe(widened[0]);
    expect(sameDevelop(widened[0].develop, layer.develop)).toBe(false);
  });
});

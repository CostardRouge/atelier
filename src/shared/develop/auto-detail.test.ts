import { describe, expect, it } from 'vitest';
import { DEFAULT_DETAIL } from '../render/detail';
import {
  COLOUR_CAP,
  COLOUR_PER_STOP,
  LUMINANCE_PER_STOP,
  MASKING_PER_STOP,
  NOISE_FROM_ISO,
  SHARPEN_BY_MATERIAL,
  autoDetail,
  describeAutoDetail,
  fileDetailFacts,
  openingDetail,
  relativeNoise,
  withAutoDetail,
} from './auto-detail';

describe('autoDetail', () => {
  it('leaves the noise alone at a base ISO and sharpens by the material', () => {
    expect(autoDetail({ iso: 100, material: 'sensor' })).toEqual({
      luminance: 0,
      colour: 0,
      sharpen: SHARPEN_BY_MATERIAL.sensor,
      sharpenMasking: 0,
      stops: 0,
      clamped: false,
    });
    expect(autoDetail({ iso: 100, material: 'camera' }).sharpen).toBe(SHARPEN_BY_MATERIAL.camera);
    expect(autoDetail({ iso: 100, material: 'proxy' }).sharpen).toBe(0);
  });

  it('grows the reductions a stop at a time above their floors, the masking with the luminance', () => {
    const two = autoDetail({ iso: NOISE_FROM_ISO * 4, material: 'sensor' });
    expect(two.stops).toBe(2);
    expect(two.luminance).toBe(2 * LUMINANCE_PER_STOP);
    expect(two.colour).toBe(Math.round(COLOUR_PER_STOP * Math.log2((NOISE_FROM_ISO * 4) / 400)));
    expect(two.sharpenMasking).toBe(2 * MASKING_PER_STOP);
    expect(two.clamped).toBe(false);
    // Colour noise starts a stop lower than luminance noise.
    const low = autoDetail({ iso: 800, material: 'camera' });
    expect(low.luminance).toBe(0);
    expect(low.colour).toBe(COLOUR_PER_STOP);
  });

  it('clamps at the sliders’ ends and says so', () => {
    const wild = autoDetail({ iso: 409_600, material: 'sensor' });
    expect(wild.luminance).toBe(100);
    expect(wild.colour).toBe(COLOUR_CAP);
    expect(wild.clamped).toBe(true);
  });

  it('writes the sharpen alone when the file has no ISO', () => {
    const none = autoDetail({ iso: null, material: 'camera' });
    expect(none).toEqual({ luminance: 0, colour: 0, sharpen: SHARPEN_BY_MATERIAL.camera, sharpenMasking: 0, stops: null, clamped: false });
    expect(autoDetail({ iso: 0, material: 'camera' }).stops).toBeNull();
  });

  it('is the same answer twice', () => {
    const facts = { iso: 3200, material: 'sensor' as const };
    expect(autoDetail(facts)).toEqual(autoDetail(facts));
  });
});

describe('withAutoDetail', () => {
  it('sets its four numbers and keeps the radius, the Detail and the presence as they were', () => {
    const detail = { ...DEFAULT_DETAIL, sharpenRadius: 1.4, sharpenDetail: 60, clarity: 15, luminance: 90 };
    const out = withAutoDetail(detail, autoDetail({ iso: 1600, material: 'camera' }));
    expect(out.sharpenRadius).toBe(1.4);
    expect(out.sharpenDetail).toBe(60);
    expect(out.clarity).toBe(15);
    expect(out.luminance).toBe(LUMINANCE_PER_STOP);
    expect(out.sharpen).toBe(SHARPEN_BY_MATERIAL.camera);
    expect(withAutoDetail(null, autoDetail({ iso: null, material: 'proxy' }))).toEqual({ ...DEFAULT_DETAIL });
  });
});

describe('describeAutoDetail', () => {
  it('says what it read and what it wrote', () => {
    const facts = { iso: 6400, material: 'sensor' as const };
    const line = describeAutoDetail(autoDetail(facts), facts);
    expect(line).toMatch(/^ISO 6400 · noise 36 · colour 40 · sharpen 35 · masking 36$/);
    expect(describeAutoDetail(autoDetail({ iso: null, material: 'proxy' }), { iso: null, material: 'proxy' })).toBe(
      'no ISO in the file · noise left alone · no sharpen on a proxy',
    );
    expect(describeAutoDetail(autoDetail({ iso: 200, material: 'camera' }), { iso: 200, material: 'camera' })).toBe(
      'ISO 200 · no noise to reduce · sharpen 20',
    );
  });
});

describe('the noise a file states', () => {
  // Two NoiseProfiles read from real DJI files (`docs/dji-dng-rendering.md`): a Mini 2 and a Mavic 3 at their base ISO.
  const MINI2 = { scale: 0.0001059, offset: 1.631e-6 };
  const MAVIC3 = { scale: 5.871511005e-5, offset: 1.123131047e-7 };

  it('reads a noise model at mid-grey, as a relative noise', () => {
    expect(relativeNoise(MINI2)).toBeCloseTo(0.0253, 3);
    expect(relativeNoise(MAVIC3)).toBeCloseTo(0.0182, 3);
    expect(relativeNoise(null)).toBeNull();
    expect(relativeNoise({ scale: 0, offset: 0 })).toBeNull();
  });

  it('is read instead of the ISO on the sensor: colour by how noisy the capture is, luminance only once it shows', () => {
    const base = autoDetail({ iso: 100, material: 'sensor', noise: relativeNoise(MINI2) });
    // A small sensor at its base ISO: Adobe's default colour reduction or a little more, no luminance, the sensor's sharpen.
    expect(base.colour).toBe(32);
    expect(base.luminance).toBe(0);
    expect(base.sharpenMasking).toBe(0);
    expect(base.sharpen).toBe(SHARPEN_BY_MATERIAL.sensor);
    expect(autoDetail({ iso: 100, material: 'sensor', noise: relativeNoise(MAVIC3) }).colour).toBe(23);
    // Four stops more light amplified: sixteen times the shot noise.
    const high = autoDetail({ iso: 1600, material: 'sensor', noise: relativeNoise({ scale: MINI2.scale * 16, offset: MINI2.offset * 16 }) });
    expect(high.luminance).toBeGreaterThan(30);
    expect(high.luminance).toBeLessThan(50);
    expect(high.sharpenMasking).toBe(high.luminance);
    expect(high.colour).toBe(COLOUR_CAP);
    expect(high.clamped).toBe(true);
    // The model describes the SENSOR: a camera's JPEG of the same capture still goes by its ISO.
    expect(autoDetail({ iso: 100, material: 'camera', noise: 0.03 })).toEqual(autoDetail({ iso: 100, material: 'camera' }));
  });

  it('scales the sharpen by the file’s baseline sharpness', () => {
    expect(autoDetail({ iso: null, material: 'sensor', sharpness: 1 }).sharpen).toBe(SHARPEN_BY_MATERIAL.sensor);
    expect(autoDetail({ iso: null, material: 'sensor', sharpness: 1.5 }).sharpen).toBe(Math.round(SHARPEN_BY_MATERIAL.sensor * 1.5));
    expect(autoDetail({ iso: null, material: 'sensor', sharpness: 0 }).sharpen).toBe(SHARPEN_BY_MATERIAL.sensor);
  });

  it('says it read the file’s noise', () => {
    const facts = { iso: 100, material: 'sensor' as const, noise: relativeNoise(MINI2) };
    expect(describeAutoDetail(autoDetail(facts), facts)).toBe('the file’s noise 2.5 % · noise 0 · colour 32 · sharpen 35');
  });

  it('opens a file that states its needs on Auto detail’s own numbers, and another with nothing', () => {
    const tags = { noiseProfile: MINI2, baselineSharpness: 1 };
    expect(openingDetail(tags)).toEqual({ ...DEFAULT_DETAIL, colour: 32, sharpen: SHARPEN_BY_MATERIAL.sensor });
    expect(openingDetail(tags)).toEqual(withAutoDetail(null, autoDetail({ iso: null, material: 'sensor', ...fileDetailFacts(tags) })));
    // A baseline sharpness alone (a Mavic Pro states no noise model): the sharpen, no reduction.
    expect(openingDetail({ baselineSharpness: 1 })).toEqual({ ...DEFAULT_DETAIL, sharpen: SHARPEN_BY_MATERIAL.sensor });
    expect(openingDetail({})).toBeNull();
    expect(openingDetail(null)).toBeNull();
  });
});

/**
 * Auto over the SCENES a naive Auto gets wrong (`auto-scenes.ts`) — the
 * invariants a professional Auto keeps whatever its constants become. Each
 * scene is developed through the real develop with what the verbs wrote, and
 * read back with the histogram's own measures.
 */
import { describe, expect, it } from 'vitest';
import { AUTO_CLIP_BUDGET, autoBands, autoTone, measureSource, percentile, tonePatch } from './auto-develop';
import { SCENES, sceneRgba, type SceneName } from './auto-scenes';
import { DEFAULT_DEVELOP, developStage, type DevelopSettings } from './develop';
import { luminanceHistogram } from './histogram';
import { fromLinear, toLinear } from '../lut/transfer';

const NAMES = Object.keys(SCENES) as SceneName[];

/** RGBA bytes through a develop, as the stage would deliver them. */
function develop(rgba: Uint8ClampedArray, d: DevelopSettings): Uint8ClampedArray {
  const stage = developStage(d);
  const out = new Uint8ClampedArray(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    const [r, g, b] = stage(rgba[i] / 255, rgba[i + 1] / 255, rgba[i + 2] / 255);
    out[i] = Math.round(255 * Math.min(1, Math.max(0, r)));
    out[i + 1] = Math.round(255 * Math.min(1, Math.max(0, g)));
    out[i + 2] = Math.round(255 * Math.min(1, Math.max(0, b)));
    out[i + 3] = 255;
  }
  return out;
}

/** A scene as shot and after the one Auto (tone, then bands reading what tone left). */
function auto(name: SceneName) {
  const shot = sceneRgba(name);
  const stats = measureSource(shot, undefined, true);
  const tone = autoTone(stats);
  const bands = autoBands(stats, tone);
  const record: DevelopSettings = { ...DEFAULT_DEVELOP, ...tonePatch(tone), shadows: bands?.shadows ?? 0, highlights: bands?.highlights ?? 0 };
  const out = develop(shot, record);
  const at = (rgba: Uint8ClampedArray, p: number) => {
    const s = measureSource(rgba);
    return percentile(s.bins, s.total, p);
  };
  return { shot, out, tone, bands, before: luminanceHistogram(shot), after: luminanceHistogram(out), at };
}

describe('Auto never burns', () => {
  it.each(NAMES)('%s: no more of the picture at white, or at black, than the budget', (name) => {
    const { before, after } = auto(name);
    // A hair over the budget for the sample the check ran on being a subset.
    expect(after.clippedHighlights - before.clippedHighlights).toBeLessThanOrEqual(AUTO_CLIP_BUDGET + 0.002);
    expect(after.crushedShadows - before.crushedShadows).toBeLessThanOrEqual(AUTO_CLIP_BUDGET + 0.002);
  });

  it.each(NAMES)('%s: no colour pushed against the gamut’s wall', (name) => {
    const { before, after } = auto(name);
    expect(after.gamutEdge - before.gamutEdge).toBeLessThanOrEqual(AUTO_CLIP_BUDGET + 0.002);
  });
});

describe('Auto does not saturate', () => {
  it.each(['foliage', 'sunset'] as SceneName[])('%s: a picture already colourful stays as colourful', (name) => {
    const { before, after } = auto(name);
    expect(before.chromaMean).toBeGreaterThan(0.25);
    expect(after.chromaMean - before.chromaMean).toBeLessThanOrEqual(0.03);
  });

  it('fog stays fog: a grey picture is not given colour', () => {
    const { before, after } = auto('fog');
    expect(after.chromaMean - before.chromaMean).toBeLessThanOrEqual(0.01);
  });
});

describe('Auto keeps a picture’s key', () => {
  it('a night stays a night', () => {
    const { out, at, tone } = auto('night');
    expect(at(out, 0.5)).toBeLessThan(0.25);
    expect(tone?.exposure ?? 0).toBe(0);
  });

  it('snow stays white', () => {
    const { out, at } = auto('snow');
    expect(at(out, 0.5)).toBeGreaterThan(0.75);
  });

  it('a backlit subject is lifted, never sunk under its sky', () => {
    const { shot, out, at, bands } = auto('backlit');
    expect(at(out, 0.1)).toBeGreaterThanOrEqual(at(shot, 0.1));
    expect(bands?.shadows ?? 0).toBeGreaterThan(0);
    expect(bands?.highlights ?? 0).toBeLessThan(0);
  });

  it('an underexposed frame — room at the top, which a night has not — is raised', () => {
    const { shot, out, at, tone } = auto('underexposed');
    expect(tone!.exposure).toBeGreaterThan(0.5);
    expect(at(out, 0.5)).toBeGreaterThan(at(shot, 0.5) + 0.05);
  });

  it('a flat picture is opened, modestly', () => {
    const { shot, out, at, tone } = auto('flatWarm');
    expect(tone!.contrast).toBeGreaterThan(0);
    expect(at(out, 0.9) - at(out, 0.1)).toBeGreaterThan(at(shot, 0.9) - at(shot, 0.1));
  });
});

describe('Auto on a RAW — measured through what the picture is developed from', () => {
  /** A RAW on its sensor with the Standard base curve, at a measured gain. */
  const raw = (gain: number): DevelopSettings => ({ ...DEFAULT_DEVELOP, base: 'gain', rawGain: gain, baseCurve: { kind: 'standard' } });
  /** The as-shot bytes of a RAW carry its gain; the stage reads the sensor's range and applies it. */
  const sensor = (rgba: Uint8ClampedArray, gain: number): Uint8ClampedArray => {
    const out = new Uint8ClampedArray(rgba.length);
    for (let i = 0; i < rgba.length; i += 1) {
      out[i] = i % 4 === 3 ? 255 : Math.round(255 * fromLinear(toLinear(rgba[i] / 255, 'srgb') / gain, 'srgb'));
    }
    return out;
  };

  it.each([
    ['fog', 1],
    ['flatWarm', 1],
    ['foliage', 2],
    ['sunset', 2],
    ['underexposed', 4],
  ] as [SceneName, number][])('%s at gain %d: the base curve’s own contrast is counted, nothing burns', (name, gain) => {
    const shot = sceneRgba(name);
    const material = raw(gain);
    const stats = measureSource(shot, undefined, true);
    const tone = autoTone(stats, material);
    const bands = autoBands(stats, tone, material);
    const patch = { ...tonePatch(tone), shadows: bands?.shadows ?? 0, highlights: bands?.highlights ?? 0 };
    const before = luminanceHistogram(develop(sensor(shot, gain), material));
    const after = luminanceHistogram(develop(sensor(shot, gain), { ...material, ...patch }));
    // The 8-bit sensor copy of this spec is coarser than the check's own sample: a looser hair.
    expect(after.clippedHighlights - before.clippedHighlights).toBeLessThanOrEqual(AUTO_CLIP_BUDGET + 0.005);
    expect(after.crushedShadows - before.crushedShadows).toBeLessThanOrEqual(AUTO_CLIP_BUDGET + 0.005);
  });

  it('opens a flat RAW less than the same picture as a render: the base curve already did part of it', () => {
    const stats = measureSource(sceneRgba('fog'), undefined, true);
    const render = autoTone(stats)!;
    const onRaw = autoTone(stats, raw(1))!;
    expect(onRaw.contrast).toBeLessThanOrEqual(render.contrast);
  });
});


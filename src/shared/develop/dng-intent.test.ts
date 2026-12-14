import { describe, expect, it } from 'vitest';
import { makeBaseShaper, perChannels } from './base-curve';
import { DNG_DEFAULT_TONE, DNG_EXPOSURE_REACH, DNG_SHOULDER_KNEE, dngExposure, dngIntent, exposureShoulder, exposureTone } from './dng-intent';
import { fromLinear, toLinear } from '../lut/transfer';

/** The intent's curve read in LINEAR light. */
function inLight(facts: Parameters<typeof dngIntent>[0]): (x: number) => number {
  const f = makeBaseShaper(dngIntent(facts)!.curve)!;
  return (x) => toLinear(f(fromLinear(x, 'srgb')), 'srgb');
}

/** A tone curve DJI-like: brightening, flat at the top. */
const OWN: [number, number][] = [
  [0, 0],
  [0.05, 0.09],
  [0.18, 0.29],
  [0.5, 0.74],
  [0.8, 0.97],
  [1, 1],
];

describe('the default tone curve of a DNG', () => {
  it('rises from black to white, lifting a mid grey by more than a stop', () => {
    let last = -1;
    for (const [x, y] of DNG_DEFAULT_TONE) {
      expect(y).toBeGreaterThan(last);
      expect(x).toBeGreaterThanOrEqual(0);
      last = y;
    }
    expect(DNG_DEFAULT_TONE[0]).toEqual([0, 0]);
    expect(DNG_DEFAULT_TONE[DNG_DEFAULT_TONE.length - 1]).toEqual([1, 1]);
    // The SDK's table reads 0.38742 at 18 %.
    expect(inLight({})(0.18)).toBeCloseTo(0.387, 2);
  });
});

describe('the exposure a DNG asks for', () => {
  it('adds the baseline and the profile’s offset, and bounds a stranger’s figure', () => {
    expect(dngExposure({ baselineExposure: 1.32 })).toBeCloseTo(1.32, 12);
    expect(dngExposure({ baselineExposure: -0.75, baselineExposureOffset: 0.25 })).toBeCloseTo(-0.5, 12);
    expect(dngExposure({})).toBe(0);
    expect(dngExposure({ baselineExposure: Number.NaN })).toBe(0);
    expect(dngExposure({ baselineExposure: 40 })).toBe(DNG_EXPOSURE_REACH);
    expect(dngExposure({ baselineExposure: -40 })).toBe(-DNG_EXPOSURE_REACH);
  });

  it('a negative one darkens by its slope near black and keeps white at white', () => {
    const f = exposureTone(-0.75);
    const slope = Math.pow(2, -0.75);
    expect(f(0.1)).toBeCloseTo(0.1 * slope, 12);
    expect(f(0.25)).toBeCloseTo(0.25 * slope, 12);
    expect(f(1)).toBeCloseTo(1, 12);
    let last = -1;
    for (let i = 0; i <= 200; i += 1) {
      expect(f(i / 200)).toBeGreaterThanOrEqual(last);
      last = f(i / 200);
    }
    expect(exposureTone(0)(0.4)).toBe(0.4);
    expect(exposureTone(1)(0.4)).toBe(0.4);
  });

  it('a positive one is the gain itself under the knee, then rolls off to the sensor’s own top', () => {
    const gain = Math.pow(2, 1.32);
    const f = exposureShoulder(gain);
    expect(f(0.3)).toBe(0.3);
    expect(f(DNG_SHOULDER_KNEE)).toBe(DNG_SHOULDER_KNEE);
    // Leaves the knee at slope 1: no corner.
    expect((f(DNG_SHOULDER_KNEE + 1e-5) - DNG_SHOULDER_KNEE) / 1e-5).toBeCloseTo(1, 3);
    // What a clip would have sent to white is still under it, in order.
    expect(f(1)).toBeLessThan(0.9);
    expect(f(1.5)).toBeGreaterThan(f(1));
    expect(f(gain)).toBe(1);
    expect(f(gain * 2)).toBe(1);
    // No gain: nothing but the clip at white.
    expect(exposureShoulder(1)(0.7)).toBe(0.7);
    expect(exposureShoulder(1)(1.2)).toBe(1);
  });
});

describe('dngIntent', () => {
  it('is nothing for a file with no profile, and for one whose intent needs a gain table map', () => {
    expect(dngIntent(null)).toBeNull();
    expect(dngIntent(undefined)).toBeNull();
    expect(dngIntent({ baselineExposure: 0.5, toneCurve: OWN, gainTableMap: true })).toBeNull();
  });

  it('is one curve, applied per channel, said as the profile’s', () => {
    const intent = dngIntent({ baselineExposure: 0, toneCurve: OWN })!;
    expect(intent.curve.kind).toBe('profile');
    expect(perChannels(intent.curve)).toBe(true);
    expect(intent.ownCurve).toBe(true);
    expect(intent.exposure).toBe(0);
    expect(intent.curve.points![0]).toEqual({ x: 0, y: 0 });
    expect(intent.curve.points![intent.curve.points!.length - 1]).toEqual({ x: 1, y: 1 });
  });

  it('with no exposure is the file’s own curve', () => {
    const f = inLight({ toneCurve: OWN });
    expect(f(0.18)).toBeCloseTo(0.29, 2);
    expect(f(0.5)).toBeCloseTo(0.74, 2);
  });

  it('takes the default curve where the file has none, or one that is not a curve', () => {
    expect(dngIntent({ baselineExposure: 0 })!.ownCurve).toBe(false);
    expect(dngIntent({ toneCurve: [[0.2, 0], [1, 1]] })!.ownCurve).toBe(false);
    expect(inLight({ toneCurve: [[0, 0], [Number.NaN, 1]] })(0.18)).toBeCloseTo(0.387, 2);
  });

  it('a negative exposure darkens under the curve: a mid tone lands where the SDK puts it', () => {
    const f = inLight({ baselineExposure: -0.75 });
    const plain = inLight({});
    // 0.2 is under the quarter: it is 0.2 × 2^−0.75 through the default curve.
    expect(f(0.2)).toBeCloseTo(plain(0.2 * Math.pow(2, -0.75)), 2);
    expect(f(1)).toBeCloseTo(1, 6);
  });

  it('a positive exposure is its gain under the knee, and never flat before the sensor’s top', () => {
    const facts = { baselineExposure: 1.32, toneCurve: OWN };
    const f = inLight(facts);
    const plain = inLight({ toneCurve: OWN });
    const gain = Math.pow(2, 1.32);
    // 0.1 on the sensor is 0.25 gained — under the knee, the SDK's value.
    expect(f(0.1)).toBeCloseTo(plain(0.1 * gain), 2);
    // 1 / gain is where a clip would already be at white: the sky above it still rises.
    const clipAt = 1 / gain;
    expect(f(clipAt)).toBeLessThan(0.999);
    expect(f(0.8)).toBeGreaterThan(f(clipAt));
    expect(f(1)).toBeCloseTo(1, 6);
  });

  it('rises all the way, whatever the file states', () => {
    for (const be of [-4, -0.75, 0, 0.47, 1.32, 4]) {
      const f = inLight({ baselineExposure: be, toneCurve: OWN });
      let last = -1;
      for (let i = 0; i <= 256; i += 1) {
        const v = f(i / 256);
        expect(v).toBeGreaterThanOrEqual(last - 1e-9);
        last = v;
      }
    }
  });
});

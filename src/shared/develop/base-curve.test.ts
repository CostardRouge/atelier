import { describe, expect, it } from 'vitest';
import {
  BASE_CURVE_KINDS,
  BASE_CURVE_MIN_TOP_SLOPE,
  baseCurvePoints,
  describeBaseCurve,
  drawnKind,
  landBaseCurve,
  makeBaseShaper,
  namedCurvePoints,
  needsMeasuring,
  needsProfileCurve,
  PROFILE_CURVE_POINTS,
  profileCurvePoints,
  linearCurvePoints,
  perChannels,
  normaliseBaseCurve,
  openingBaseCurve,
  portableBaseCurve,
  sameBaseCurve,
  type BaseCurve,
  carriesExposure,
  needsFileCurve,
} from './base-curve';
import {
  DEFAULT_DEVELOP,
  carriesDevelop,
  cloneDevelop,
  developLinear,
  developLines,
  developStage,
  effectiveBaseCurve,
  normaliseDevelop,
  sameDevelop,
  toneShape,
  withoutBase,
  type DevelopSettings,
} from './develop';
import { developHead } from './develop-head';
import { fromLinear, toLinear } from '../lut/transfer';
import { decodeTone } from './develop';

/** The value a per-channel table ends on: the curve at its domain's top, in light. */
const developHeadTop = (f: (L: number) => number, top: number) => decodeTone(f(top));

const MEASURED: BaseCurve = {
  kind: 'auto',
  points: [
    { x: 0, y: 0 },
    { x: 0.3, y: 0.25 },
    { x: 0.6, y: 0.68 },
    { x: 1, y: 1 },
  ],
  error: 1.2,
};

const RAW: DevelopSettings = { ...DEFAULT_DEVELOP, base: 'gain', rawGain: 2 };

describe('the named curves', () => {
  for (const kind of ['standard', 'contrast', 'shadows'] as const) {
    it(`${kind} keeps black and white, rises everywhere, and continues above white`, () => {
      const f = makeBaseShaper({ kind })!;
      expect(f(0)).toBe(0);
      expect(f(1)).toBeCloseTo(1, 12);
      let last = -1;
      for (let i = 0; i <= 2000; i += 1) {
        const v = f((i / 2000) * 1.6);
        expect(v).toBeGreaterThan(last);
        last = v;
      }
      // Above white: a line at the curve's own slope, so headroom stays a number.
      const slope = (f(1.4) - f(1.2)) / 0.2;
      expect(slope).toBeGreaterThanOrEqual(BASE_CURVE_MIN_TOP_SLOPE);
      expect(f(1.2) - 1).toBeCloseTo(0.2 * slope, 9);
    });
  }

  it('standard and high contrast are an S about mid grey; lifted shadows opens the shadows', () => {
    const std = makeBaseShaper({ kind: 'standard' })!;
    const hi = makeBaseShaper({ kind: 'contrast' })!;
    const lift = makeBaseShaper({ kind: 'shadows' })!;
    expect(std(0.15)).toBeLessThan(0.15);
    expect(std(0.8)).toBeGreaterThan(0.8);
    expect(hi(0.15)).toBeLessThan(std(0.15));
    expect(hi(0.8)).toBeGreaterThan(std(0.8));
    expect(lift(0.1)).toBeGreaterThan(0.1);
    expect(Math.abs(std(0.4613) - 0.4613)).toBeLessThan(0.02);
  });

  it('linear and an absent curve draw nothing', () => {
    expect(makeBaseShaper(null)).toBeNull();
    expect(makeBaseShaper({ kind: 'linear' })).toBeNull();
  });
});

describe('reading and comparing', () => {
  it('reads junk as nothing and an auto without usable points as unmeasured', () => {
    expect(normaliseBaseCurve(null)).toBeNull();
    expect(normaliseBaseCurve({ kind: 'film' })).toBeNull();
    expect(normaliseBaseCurve({ kind: 'standard', points: [1, 2] })).toEqual({ kind: 'standard' });
    expect(normaliseBaseCurve({ kind: 'auto', points: [{ x: 0.2, y: 0.1 }] })).toEqual({ kind: 'auto' });
    expect(normaliseBaseCurve(MEASURED)).toEqual(MEASURED);
  });

  it('forces measured points to rise', () => {
    const c = normaliseBaseCurve({ kind: 'auto', points: [{ x: 1, y: 1 }, { x: 0, y: 0 }, { x: 0.5, y: 0.6 }, { x: 0.7, y: 0.4 }] });
    expect(c?.points?.map((p) => p.y)).toEqual([0, 0.6, 0.6, 1]);
  });

  it('absent is linear; an auto compares by its points', () => {
    expect(sameBaseCurve(null, { kind: 'linear' })).toBe(true);
    expect(sameBaseCurve({ kind: 'standard' }, { kind: 'contrast' })).toBe(false);
    expect(sameBaseCurve(MEASURED, structuredClone(MEASURED))).toBe(true);
    expect(sameBaseCurve(MEASURED, { kind: 'auto' })).toBe(false);
  });

  it('an unmeasured auto draws standard, and says so', () => {
    expect(needsMeasuring({ kind: 'auto' })).toBe(true);
    expect(drawnKind({ kind: 'auto' })).toBe('standard');
    expect(baseCurvePoints({ kind: 'auto' })).toEqual(namedCurvePoints('standard'));
    expect(describeBaseCurve({ kind: 'auto' })).toMatch(/not measured/);
    expect(describeBaseCurve(MEASURED)).toMatch(/measured/);
    expect(BASE_CURVE_KINDS).toContain('auto');
  });
});

describe('travelling', () => {
  it('a preset or a paste carries the choice, never an auto measurement', () => {
    expect(portableBaseCurve(MEASURED)).toEqual({ kind: 'auto' });
    const carried = withoutBase({ ...RAW, baseCurve: MEASURED });
    expect(carried.baseCurve).toEqual({ kind: 'auto' });
    expect(carried.base).toBeNull();
  });

  it('a curve alone is worth carrying, though it changes nothing on a render', () => {
    expect(carriesDevelop({ ...DEFAULT_DEVELOP, baseCurve: { kind: 'standard' } })).toBe(true);
    expect(carriesDevelop(DEFAULT_DEVELOP)).toBe(false);
  });

  it('landing keeps the target’s own curve unless the source chose one, and its own measurement of Auto', () => {
    expect(landBaseCurve(null, { kind: 'contrast' })).toEqual({ kind: 'contrast' });
    expect(landBaseCurve({ kind: 'shadows' }, { kind: 'contrast' })).toEqual({ kind: 'shadows' });
    expect(landBaseCurve({ kind: 'auto' }, MEASURED)).toEqual(MEASURED);
    expect(landBaseCurve({ kind: 'auto' }, { kind: 'standard' })).toEqual({ kind: 'auto' });
  });

  it('a picture newly on its sensor opens on its own curve, else Standard', () => {
    expect(openingBaseCurve(null)).toEqual({ kind: 'standard' });
    expect(openingBaseCurve({ kind: 'linear' })).toEqual({ kind: 'linear' });
    expect(openingBaseCurve(MEASURED)).toEqual(MEASURED);
  });

  it('clones deep and survives normalise', () => {
    const d = { ...RAW, baseCurve: MEASURED };
    const c = cloneDevelop(d);
    expect(c.baseCurve).toEqual(MEASURED);
    expect(c.baseCurve?.points).not.toBe(MEASURED.points);
    expect(sameDevelop(d, c)).toBe(true);
    expect(sameDevelop(d, { ...RAW, baseCurve: { kind: 'standard' } })).toBe(false);
    expect(normaliseDevelop(JSON.parse(JSON.stringify(d))).baseCurve).toEqual(MEASURED);
  });
});

describe('in the develop', () => {
  const pixels: [number, number, number][] = [
    [0, 0, 0],
    [0.003, 0.004, 0.002],
    [0.05, 0.06, 0.04],
    [0.18, 0.18, 0.18],
    [0.5, 0.2, 0.1],
    [0.9, 0.95, 1],
    [1.6, 1.4, 1.2],
  ];

  it('Linear, and a stored develop without the field, leave every pixel bit-identical', () => {
    for (const curve of [null, { kind: 'linear' } as BaseCurve]) {
      const d = { ...RAW, exposure: 0.5, shadows: 20, baseCurve: curve };
      const ref = { ...RAW, exposure: 0.5, shadows: 20 };
      delete (ref as Partial<DevelopSettings>).baseCurve;
      for (const p of pixels) expect(developLinear(p, d)).toEqual(developLinear(p, ref));
      expect(toneShape({ ...RAW, baseCurve: curve })).toBeNull();
    }
  });

  it('is IGNORED on a render — the camera’s curve is already in it', () => {
    const render = { ...DEFAULT_DEVELOP, contrast: 10, baseCurve: { kind: 'contrast' } as BaseCurve };
    expect(effectiveBaseCurve(render)).toBeNull();
    for (const p of pixels) expect(developLinear(p, render)).toEqual(developLinear(p, { ...render, baseCurve: null }));
    expect(developHead({ ...DEFAULT_DEVELOP, baseCurve: { kind: 'standard' } })).toBeNull();
    expect(developLines({ ...DEFAULT_DEVELOP, baseCurve: { kind: 'standard' } })).toEqual(['As shot']);
  });

  it('acts on luminance alone: a grey stays grey, a hue keeps its ratios', () => {
    const d = { ...RAW, baseCurve: { kind: 'contrast' } as BaseCurve };
    const grey = developLinear([0.05, 0.05, 0.05], d);
    expect(grey[0]).toBe(grey[1]);
    expect(grey[1]).toBe(grey[2]);
    const [r, g, b] = developLinear([0.1, 0.05, 0.025], d);
    expect(g / r).toBeCloseTo(0.5, 12);
    expect(b / r).toBeCloseTo(0.25, 12);
  });

  it('applies after the gain: the gained luminance goes through the curve', () => {
    const d = { ...RAW, baseCurve: { kind: 'standard' } as BaseCurve };
    const f = makeBaseShaper({ kind: 'standard' })!;
    // developStage takes the sensor's code; ×2 gain, then the curve on luminance.
    const code = fromLinear(0.1, 'srgb');
    const out = developStage(d)(code, code, code);
    expect(out[0]).toBeCloseTo(f(fromLinear(0.2, 'srgb')), 9);
    expect(developLines(d)).toContain('curve Standard');
  });

  it('before the sliders: highlights −100 still brings the headroom under white, rolled off', () => {
    const d: DevelopSettings = { ...RAW, rawGain: 4, highlights: -100, baseCurve: { kind: 'standard' } };
    const shape = toneShape(d)!;
    expect(shape.base).not.toBeNull();
    expect(shape.top).toBeGreaterThan(1);
    // The sensor's own white (×4 after the gain) lands at the display's white, not past it.
    const top = developLinear([4, 4, 4], d);
    expect(top[0]).toBeGreaterThan(0.97);
    expect(top[0]).toBeLessThanOrEqual(1.000001);
    // And a ramp through the headroom never steps down.
    let last = -1;
    for (let i = 0; i <= 400; i += 1) {
      const v = developLinear([(i / 400) * 4, (i / 400) * 4, (i / 400) * 4], d)[0];
      expect(v).toBeGreaterThanOrEqual(last - 1e-12);
      last = v;
    }
  });

  it('rides the head’s tone table, so the GPU twin needs nothing of its own', () => {
    const d = { ...RAW, baseCurve: { kind: 'shadows' } as BaseCurve };
    const head = developHead(d)!;
    expect(head.tone).not.toBeNull();
    const ref = developStage(d);
    const tabled = head.stage;
    for (const c of [0.02, 0.1, 0.3, 0.6, 0.9]) expect(tabled(c, c, c)[0]).toBeCloseTo(ref(c, c, c)[0], 12);
  });
});

describe('applied PER CHANNEL, the hue kept (BaseCurve.per)', () => {
  const lum = (p: readonly number[]) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
  const per = (kind: BaseCurve['kind']): BaseCurve => ({ kind, per: 'channels' });

  it('is read, cloned, compared and carried; absent means luminance, as every stored picture reads', () => {
    expect(perChannels(normaliseBaseCurve({ kind: 'standard', per: 'channels' }))).toBe(true);
    expect(perChannels(normaliseBaseCurve({ kind: 'standard', per: 'junk' }))).toBe(false);
    expect(perChannels(normaliseBaseCurve({ kind: 'standard' }))).toBe(false);
    expect(normaliseBaseCurve({ ...MEASURED, per: 'channels' })).toEqual({ ...MEASURED, per: 'channels' });
    expect(sameBaseCurve(per('standard'), { kind: 'standard' })).toBe(false);
    expect(sameBaseCurve(per('standard'), per('standard'))).toBe(true);
    expect(portableBaseCurve({ ...MEASURED, per: 'channels' })).toEqual({ kind: 'auto', per: 'channels' });
    const d = { ...RAW, baseCurve: { ...MEASURED, per: 'channels' as const } };
    expect(normaliseDevelop(cloneDevelop(d)).baseCurve).toEqual(d.baseCurve);
  });

  it('a grey goes where the curve on luminance sends it', () => {
    for (const v of [0.002, 0.02, 0.09, 0.3, 0.5]) {
      const a = developLinear([v, v, v], { ...RAW, baseCurve: per('contrast') });
      const b = developLinear([v, v, v], { ...RAW, baseCurve: { kind: 'contrast' } });
      expect(a[0]).toBe(a[1]);
      expect(a[1]).toBe(a[2]);
      expect(a[0]).toBeCloseTo(b[0], 12);
    }
  });

  it('keeps the order of the channels and where the middle one stood between the others', () => {
    const d = { ...RAW, baseCurve: per('contrast') };
    for (const p of [[0.1, 0.05, 0.025], [0.02, 0.3, 0.12], [0.4, 0.38, 0.9]] as [number, number, number][]) {
      const o = developLinear(p, d);
      const idx = [0, 1, 2].sort((i, j) => p[i] - p[j]);
      expect(o[idx[0]]).toBeLessThanOrEqual(o[idx[1]]);
      expect(o[idx[1]]).toBeLessThanOrEqual(o[idx[2]]);
      const before = (p[idx[1]] - p[idx[0]]) / (p[idx[2]] - p[idx[0]]);
      const after = (o[idx[1]] - o[idx[0]]) / (o[idx[2]] - o[idx[0]]);
      expect(after).toBeCloseTo(before, 10);
    }
  });

  it('never carries a channel past white that the sensor kept under it — where the ratio does', () => {
    // A blue sky near the top: its luminance is lifted by a brightening curve, and the ratio takes blue with it.
    const sky: [number, number, number] = [0.42, 0.62, 0.96];
    const bright: BaseCurve = { kind: 'profile', points: [{ x: 0, y: 0 }, { x: 0.3, y: 0.5 }, { x: 0.7, y: 0.93 }, { x: 1, y: 1 }] };
    const flat = { ...RAW, rawGain: 1 };
    const ratio = developLinear(sky, { ...flat, baseCurve: bright });
    const kept = developLinear(sky, { ...flat, baseCurve: { ...bright, per: 'channels' } });
    expect(Math.max(...ratio)).toBeGreaterThan(1);
    expect(Math.max(...kept)).toBeLessThanOrEqual(1);
    expect(kept[2]).toBeGreaterThan(kept[1]);
    expect(kept[1]).toBeGreaterThan(kept[0]);
  });

  it('lets the colour follow the contrast: denser where the curve steepens', () => {
    const p: [number, number, number] = [0.03, 0.09, 0.05];
    const chroma = (o: readonly number[]) => (Math.max(...o) - Math.min(...o)) / lum(o);
    const steep: BaseCurve = { kind: 'profile', points: [{ x: 0, y: 0 }, { x: 0.2, y: 0.1 }, { x: 0.5, y: 0.6 }, { x: 1, y: 1 }] };
    const flat = { ...RAW, rawGain: 1 };
    expect(chroma(developLinear(p, { ...flat, baseCurve: { ...steep, per: 'channels' } }))).toBeGreaterThan(
      chroma(developLinear(p, { ...flat, baseCurve: steep })) * 1.1,
    );
  });

  it('runs BEFORE the sliders, which then act on its luminance; the tone stage holds no curve of its own', () => {
    const d: DevelopSettings = { ...RAW, rawGain: 4, highlights: -100, baseCurve: per('standard') };
    const shape = toneShape(d)!;
    expect(shape.base).toBeNull();
    expect(shape.top).toBeGreaterThan(1);
    expect(toneShape({ ...RAW, baseCurve: per('standard') })).toBeNull();
    let last = -1;
    for (let i = 0; i <= 400; i += 1) {
      const v = developLinear([(i / 400) * 4, (i / 400) * 4, (i / 400) * 4], d)[0];
      expect(v).toBeGreaterThanOrEqual(last - 1e-12);
      last = v;
    }
    expect(last).toBeLessThanOrEqual(1.000001);
  });

  it('has a head table of its own, spanning what a CHANNEL can reach, and the head’s stage is the develop', () => {
    const d: DevelopSettings = { ...RAW, rawGain: 2, temperature: 40, baseCurve: per('shadows') };
    const head = developHead(d)!;
    expect(head.base).not.toBeNull();
    // With no slider and no gain past white, the tone table is not even made.
    expect(developHead({ ...RAW, baseCurve: per('shadows') })!.tone).toBeNull();
    // Red is lifted by the temperature: the table reaches past the luminance's own top.
    expect(head.baseTop).toBeGreaterThan(1);
    const f = makeBaseShaper({ kind: 'shadows' })!;
    const last = head.base!.length - 1;
    expect(head.base![last]).toBeCloseTo(developHeadTop(f, head.baseTop), 5);
    expect(developHead({ ...RAW, baseCurve: { kind: 'shadows' } })!.base).toBeNull();
    const ref = developStage(d);
    for (const c of [[0.02, 0.1, 0.3], [0.6, 0.2, 0.9], [0.5, 0.5, 0.5]]) {
      const a = head.stage(c[0], c[1], c[2]);
      const b = ref(c[0], c[1], c[2]);
      for (let k = 0; k < 3; k += 1) expect(a[k]).toBeCloseTo(b[k], 12);
    }
  });

  it('is ignored on a render, like every base curve', () => {
    expect(developHead({ ...DEFAULT_DEVELOP, baseCurve: per('standard') })).toBeNull();
    expect(developLinear([0.3, 0.2, 0.1], { ...DEFAULT_DEVELOP, baseCurve: per('contrast') })).toEqual([0.3, 0.2, 0.1]);
  });
});

describe('a curve given in light, as stored points (linearCurvePoints)', () => {
  it('stores the identity in three points and a gamma within a tenth of a code', () => {
    expect(linearCurvePoints((x) => x)).toEqual([{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }, { x: 1, y: 1 }]);
    const pts = linearCurvePoints((x) => Math.pow(x, 0.7))!;
    expect(pts.length).toBeLessThanOrEqual(PROFILE_CURVE_POINTS);
    const f = makeBaseShaper({ kind: 'profile', points: pts })!;
    for (const xe of [0.05, 0.2, 0.46, 0.8]) {
      const want = fromLinear(Math.pow(toLinear(xe, 'srgb'), 0.7), 'srgb');
      expect(Math.abs(f(xe) - want)).toBeLessThan(0.3 / 255);
    }
  });

  it('refuses what is not a number', () => {
    expect(linearCurvePoints(() => Number.NaN)).toBeNull();
  });
});

describe('the PROFILE base curve (C7: a DNG profile’s own tone curve)', () => {
  const enc = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  const dec = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));

  it('turns a linear identity into the encoded identity, in the fewest points', () => {
    const pts = profileCurvePoints([
      [0, 0],
      [1, 1],
    ])!;
    expect(pts.length).toBeLessThanOrEqual(PROFILE_CURVE_POINTS);
    for (const p of pts) expect(p.y).toBeCloseTo(p.x, 6);
    const shape = makeBaseShaper({ kind: 'profile', points: pts })!;
    for (let x = 0; x <= 1; x += 0.01) expect(Math.abs(shape(x) - x)).toBeLessThan(0.1 / 255);
  });

  it('draws a curve in light as the same curve on encoded values, within a tenth of a code', () => {
    // Dense, the way Adobe writes them — a lift and a contrasty S, in linear light.
    const lift = (x: number) => (1.5 * x) / (x + 0.5);
    const s = (x: number) => x * x * (3 - 2 * x);
    for (const fn of [lift, s]) {
      const dense: [number, number][] = Array.from({ length: 257 }, (_, i) => [i / 256, fn(i / 256)]);
      const pts = profileCurvePoints(dense)!;
      expect(pts[0]).toEqual({ x: 0, y: 0 });
      expect(pts[pts.length - 1].x).toBe(1);
      expect(pts.length).toBeLessThanOrEqual(PROFILE_CURVE_POINTS);
      const shape = makeBaseShaper({ kind: 'profile', points: pts })!;
      for (let i = 0; i <= 200; i += 1) {
        const x = i / 200;
        expect(Math.abs(shape(x) - enc(fn(dec(x))))).toBeLessThan(0.15 / 255);
      }
    }
  });

  it('refuses what is not a curve on [0, 1]', () => {
    expect(profileCurvePoints(null)).toBeNull();
    expect(profileCurvePoints([[0, 0]])).toBeNull();
    expect(
      profileCurvePoints([
        [0.1, 0],
        [1, 1],
      ]),
    ).toBeNull();
    expect(
      profileCurvePoints([
        [0, 0],
        [Number.NaN, 0.5],
        [1, 1],
      ]),
    ).toBeNull();
  });

  it('is read, stored and carried like Auto’s measurement — never carried to another file', () => {
    expect(BASE_CURVE_KINDS).toContain('profile');
    const points = profileCurvePoints([
      [0, 0],
      [0.5, 0.6],
      [1, 1],
    ])!;
    const read: BaseCurve = { kind: 'profile', points };
    expect(normaliseBaseCurve(JSON.parse(JSON.stringify(read)))).toEqual({ kind: 'profile', points, error: null });
    expect(normaliseBaseCurve({ kind: 'profile' })).toEqual({ kind: 'profile' });
    expect(portableBaseCurve(read)).toEqual({ kind: 'profile' });
    expect(landBaseCurve({ kind: 'profile' }, read)).toEqual({ kind: 'profile', points, error: null });
    expect(needsProfileCurve({ kind: 'profile' })).toBe(true);
    expect(needsProfileCurve(read)).toBe(false);
    expect(needsMeasuring({ kind: 'profile' })).toBe(false);
    // Unread, it draws Standard and says so.
    expect(drawnKind({ kind: 'profile' })).toBe('standard');
    expect(baseCurvePoints({ kind: 'profile' })).toEqual(namedCurvePoints('standard'));
    expect(describeBaseCurve({ kind: 'profile' })).toBe('curve Profile · not read, Standard');
    expect(describeBaseCurve(read)).toBe('curve Profile');
    expect(sameBaseCurve(read, { kind: 'profile', points: points.map((p) => ({ ...p })) })).toBe(true);
    expect(sameBaseCurve(read, { kind: 'profile' })).toBe(false);
  });
  it('keeps a file’s own intent as points, always per channel, and says when it stands in for the gain', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 0.5, y: 0.62 },
      { x: 1, y: 1 },
    ];
    const read: BaseCurve = { kind: 'file', points, per: 'channels' };
    // Per channel whether or not a stranger's file said so.
    expect(normaliseBaseCurve({ kind: 'file', points })).toEqual({ kind: 'file', points, error: null, per: 'channels' });
    expect(perChannels({ kind: 'file' })).toBe(true);
    expect(perChannels({ kind: 'profile' })).toBe(false);
    // To another picture the choice travels, never this file's curve.
    expect(portableBaseCurve(read)).toEqual({ kind: 'file', per: 'channels' });
    expect(landBaseCurve({ kind: 'file' }, read)).toEqual({ kind: 'file', points, error: null, per: 'channels' });
    expect(needsFileCurve({ kind: 'file' })).toBe(true);
    expect(needsFileCurve(read)).toBe(false);
    // The exposure is in the curve only once the curve is read: unread, it draws Standard under the metered gain.
    expect(carriesExposure(read)).toBe(true);
    expect(carriesExposure({ kind: 'file' })).toBe(false);
    expect(carriesExposure({ kind: 'profile', points })).toBe(false);
    expect(drawnKind({ kind: 'file' })).toBe('standard');
    expect(describeBaseCurve({ kind: 'file' })).toBe('curve File · not read, Standard');
    expect(describeBaseCurve(read)).toBe('curve File · its own exposure');
    expect(openingBaseCurve(read)).toEqual({ kind: 'file', points, error: null, per: 'channels' });
  });
});


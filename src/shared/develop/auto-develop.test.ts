import { describe, expect, it } from 'vitest';
import {
  AUTO_BLACKS_MAX,
  AUTO_COLOUR_MAX,
  AUTO_CLIP_BUDGET,
  AUTO_CONTRAST_MAX,
  AUTO_EXPOSURE_MAX,
  AUTO_SAMPLE_MAX,
  AUTO_SHADOWS_MAX,
  AUTO_WHITES_MAX,
  BRIGHT_LEAN,
  BRIGHT_TARGET,
  DARK_LEAN,
  DARK_TARGET,
  autoBands,
  autoColour,
  autoTone,
  describeAutoBands,
  describeAutoTone,
  addedClip,
  measureSource,
  percentile,
  tonePatch,
  whiteBalanceFor,
  type SourceStats,
} from './auto-develop';
import { DEFAULT_DEVELOP, developLinear } from './develop';
import { fromLinear, toLinear } from '../lut/transfer';

/** RGBA bytes for a list of pixels. */
const bytes = (pixels: readonly [number, number, number][]): Uint8ClampedArray => {
  const out = new Uint8ClampedArray(pixels.length * 4);
  pixels.forEach(([r, g, b], i) => {
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = 255;
  });
  return out;
};

/** A flat field of one colour, `n` pixels of it. */
const field = (rgb: [number, number, number], n: number) =>
  bytes(Array.from({ length: n }, () => rgb));

/** A ramp of greys spanning [lo, hi] in encoded codes. */
const ramp = (lo: number, hi: number, n = 1000): Uint8ClampedArray =>
  bytes(
    Array.from({ length: n }, (_, i) => {
      const v = Math.round(lo + ((hi - lo) * i) / (n - 1));
      return [v, v, v] as [number, number, number];
    }),
  );

describe('percentile', () => {
  const bins = [10, 0, 0, 10]; // half the pixels at the bottom bin, half at the top

  it('lands inside the bin, not on its edge', () => {
    // 25 % is halfway through the first bin of four.
    expect(percentile(bins, 20, 0.25)).toBeCloseTo(0.125, 6);
    expect(percentile(bins, 20, 0.5)).toBeCloseTo(0.25, 6);
  });

  it('answers the ends for the ends, and for nothing measured', () => {
    expect(percentile(bins, 20, 0)).toBe(0);
    expect(percentile(bins, 20, 1)).toBe(1);
    expect(percentile([], 0, 0.4)).toBe(0.4);
    expect(percentile(bins, 0, 0.4)).toBe(0.4);
  });
});

describe('measureSource', () => {
  it('bins the luminance and averages the channels in LINEAR light', () => {
    const stats = measureSource(field([128, 128, 128], 100));
    expect(stats.total).toBe(100);
    expect(stats.counted).toBe(100);
    const expected = toLinear(128 / 255, 'srgb');
    for (const m of stats.linearMean) expect(m).toBeCloseTo(expected, 9);
  });

  it('leaves clipped and crushed pixels out of the average', () => {
    // A blown sky is (255,255,255) whatever it really was; letting it vote
    // would drag every white balance toward neutral.
    const stats = measureSource(
      bytes([
        [200, 100, 50],
        [255, 255, 255],
        [255, 255, 255],
        [0, 0, 0],
      ]),
    );
    expect(stats.total).toBe(4);
    expect(stats.counted).toBe(1);
    expect(stats.linearMean[0]).toBeCloseTo(toLinear(200 / 255, 'srgb'), 9);
    // The clipped pixels still count in the histogram — that is what the
    // clip marks are for.
    expect(stats.bins[stats.bins.length - 1]).toBe(2);
  });

  it('answers zeros when every pixel is clipped, so Auto colour can say no', () => {
    const stats = measureSource(field([255, 255, 255], 20));
    expect(stats.counted).toBe(0);
    expect(autoColour(stats)).toEqual({ temperature: 0, tint: 0, clamped: false });
  });
});

describe('measureSource — what Auto alone reads', () => {
  it('keeps the brightest channel apart from the luminance, and a sample to check on', () => {
    // A saturated orange: its red is near white, its luminance is mid-grey.
    const stats = measureSource(field([247, 140, 56], 9000), undefined, true);
    expect(percentile(stats.peakBins!, stats.total, 0.5)).toBeGreaterThan(0.95);
    expect(percentile(stats.bins, stats.total, 0.5)).toBeLessThan(0.65);
    expect(stats.sample!.length % 3).toBe(0);
    expect(stats.sample!.length / 3).toBeLessThanOrEqual(AUTO_SAMPLE_MAX);
    expect(Array.from(stats.sample!.subarray(0, 3))).toEqual([247, 140, 56]);
  });

  it('leaves both out of the stats a shot record keeps', () => {
    const stats = measureSource(field([128, 128, 128], 100));
    expect(stats.peakBins).toBeUndefined();
    expect(stats.sample).toBeUndefined();
  });
});

describe('autoTone', () => {
  /** A grey of this encoded value through the record, encoded. */
  const through = (L: number, patch: Partial<typeof DEFAULT_DEVELOP>): number => {
    const lin = toLinear(L, 'srgb');
    const [r] = developLinear([lin, lin, lin], { ...DEFAULT_DEVELOP, ...patch });
    return fromLinear(Math.min(1, r), 'srgb');
  };
  const forAuto = (rgba: Uint8ClampedArray) => measureSource(rgba, undefined, true);

  it('writes the four luminance sliders, and no level', () => {
    const tone = autoTone(forAuto(ramp(60, 190)))!;
    expect(Object.keys(tone).sort()).toEqual(['blacks', 'contrast', 'exposure', 'held', 'key', 'whites']);
    expect(Object.keys(tonePatch(tone)).sort()).toEqual(['blacks', 'contrast', 'exposure', 'whites']);
  });

  it('opens a flat picture: its ends move apart, through the numbers it wrote', () => {
    const tone = autoTone(forAuto(ramp(60, 190)))!;
    const patch = tonePatch(tone);
    expect(tone.contrast).toBeGreaterThan(0);
    expect(tone.blacks).toBeLessThan(0);
    expect(tone.whites).toBeGreaterThan(0);
    expect(through(60 / 255, patch)).toBeLessThan(60 / 255);
    expect(through(190 / 255, patch)).toBeGreaterThan(190 / 255);
  });

  it('never pegs a slider — an Auto at the stop is an Auto to undo', () => {
    for (const rgba of [ramp(60, 190), ramp(100, 140), ramp(5, 90), ramp(170, 250)]) {
      const tone = autoTone(forAuto(rgba));
      if (!tone) continue;
      expect(Math.abs(tone.exposure)).toBeLessThanOrEqual(AUTO_EXPOSURE_MAX);
      expect(tone.contrast).toBeGreaterThanOrEqual(0);
      expect(tone.contrast).toBeLessThanOrEqual(AUTO_CONTRAST_MAX);
      expect(Math.abs(tone.whites)).toBeLessThanOrEqual(AUTO_WHITES_MAX);
      expect(Math.abs(tone.blacks)).toBeLessThanOrEqual(AUTO_BLACKS_MAX);
    }
  });

  it('raises an underexposed picture PART of the way, into the room it has at the top', () => {
    const stats = forAuto(ramp(5, 90));
    const tone = autoTone(stats)!;
    expect(tone.exposure).toBeGreaterThan(0.3);
    const median = percentile(stats.bins, stats.total, 0.5);
    const out = through(median, tonePatch(tone));
    expect(out).toBeGreaterThan(median);
    expect(out).toBeLessThan(0.5);
    // And the top of the ramp is still under white.
    expect(through(90 / 255, tonePatch(tone))).toBeLessThan(0.98);
  });

  it('leaves a dark picture whose lights are already at white where it is — a night', () => {
    const night = forAuto(
      bytes([
        ...Array.from({ length: 9000 }, () => [18, 18, 22] as [number, number, number]),
        ...Array.from({ length: 1000 }, () => [250, 240, 200] as [number, number, number]),
      ]),
    );
    const tone = autoTone(night)!;
    expect(tone.exposure).toBe(0);
    expect(tone.key).toBe('low');
    expect(describeAutoTone(tone)).toContain('kept dark');
  });

  it('reads a night by a few small lamps: a thousandth of the frame at white is enough', () => {
    const night = forAuto(
      bytes([
        ...Array.from({ length: 9975 }, (_, i) => {
          const v = 10 + (i % 40);
          return [v, v, v + 4] as [number, number, number];
        }),
        ...Array.from({ length: 25 }, () => [255, 200, 100] as [number, number, number]),
      ]),
    );
    expect(autoTone(night)!.exposure).toBe(0);
  });

  it('leaves a bright picture whose blacks are already black where it is — a white wall', () => {
    const highKey = forAuto(
      bytes([
        ...Array.from({ length: 9600 }, () => [215, 212, 205] as [number, number, number]),
        ...Array.from({ length: 400 }, () => [8, 8, 7] as [number, number, number]),
      ]),
    );
    const tone = autoTone(highKey)!;
    expect(tone.exposure).toBeGreaterThan(-0.2);
    expect(tone.key).toBe('high');
    // Developed through the numbers, the wall stays a bright wall.
    expect(through(212 / 255, tonePatch(tone))).toBeGreaterThan(0.75);
  });

  it('reads the white point on the BRIGHTEST channel: a colour near white is not pushed through it', () => {
    // Mid-grey luminance, red at 247: an end placed on luminance has "room".
    const sky = bytes([
      ...Array.from({ length: 6000 }, () => [247, 140, 56] as [number, number, number]),
      ...Array.from({ length: 4000 }, () => [60, 45, 40] as [number, number, number]),
    ]);
    const stats = forAuto(sky);
    const tone = autoTone(stats)!;
    expect(tone.whites).toBe(0);
    expect(tone.exposure).toBeLessThanOrEqual(0);
    expect(addedClip(stats.sample!, DEFAULT_DEVELOP, tonePatch(tone)).white).toBeLessThanOrEqual(AUTO_CLIP_BUDGET);
  });

  it('backs its answer off when the picture’s own pixels would burn, and says so', () => {
    // The top percentile sits low, but 2 % of the frame is a bright colour the
    // percentile did not count: only the check on the pixels can see it.
    const rgba = bytes([
      ...Array.from({ length: 9800 }, (_, i) => {
        const v = 40 + Math.round((110 * i) / 9799);
        return [v, v, v] as [number, number, number];
      }),
      ...Array.from({ length: 200 }, () => [236, 150, 60] as [number, number, number]),
    ]);
    const stats = forAuto(rgba);
    const blind: SourceStats = { ...stats, peakBins: undefined };
    const tone = autoTone(blind)!;
    expect(addedClip(stats.sample!, DEFAULT_DEVELOP, tonePatch(tone)).white).toBeLessThanOrEqual(AUTO_CLIP_BUDGET);
  });

  it('refuses a picture with no range to place', () => {
    expect(autoTone(forAuto(field([128, 128, 128], 500)))).toBeNull();
    expect(describeAutoTone(null)).toBe('nothing to place');
  });

  it('gives the same answer twice — it SETS, it does not nudge', () => {
    const stats = forAuto(ramp(60, 190));
    expect(autoTone(stats)).toEqual(autoTone(stats));
  });

  it('answers without the brightest channel or a sample — stats kept before they existed', () => {
    const tone = autoTone(measureSource(ramp(60, 190)));
    expect(tone).not.toBeNull();
    expect(tone!.held).toBe(false);
  });

  it('names what it did in the sliders’ own words', () => {
    const tone = autoTone(forAuto(ramp(60, 190)))!;
    expect(describeAutoTone(tone)).toMatch(/contrast \+\d+/);
    expect(describeAutoTone({ exposure: 0.3, contrast: 0, whites: -12, blacks: 0, held: true, key: null })).toBe(
      'exposure +0.30 · whites −12 · highlights kept',
    );
    expect(describeAutoTone({ exposure: 0, contrast: 0, whites: 0, blacks: 0, held: false, key: null })).toBe('already placed');
  });
});

describe('autoColour', () => {
  /** A flat field developed through Auto colour's answer, in linear light. */
  const balanced = (rgb: [number, number, number]) => {
    const stats = measureSource(field(rgb, 64));
    const { temperature, tint } = autoColour(stats);
    const lin: [number, number, number] = [toLinear(rgb[0] / 255, 'srgb'), toLinear(rgb[1] / 255, 'srgb'), toLinear(rgb[2] / 255, 'srgb')];
    const out = developLinear(lin, { ...DEFAULT_DEVELOP, temperature, tint });
    return { lin, out, temperature, tint };
  };
  /** How far red sits from blue, as a ratio's log — 0 when they meet. */
  const cast = (rgb: readonly number[]) => Math.log(rgb[0] / rgb[2]);

  it('takes HALF a warm cast off: cooler, and still a little warm', () => {
    const { lin, out, temperature } = balanced([170, 160, 145]);
    expect(temperature).toBeLessThan(0);
    expect(cast(out)).toBeGreaterThan(0);
    expect(cast(out) / cast(lin)).toBeGreaterThan(0.35);
    expect(cast(out) / cast(lin)).toBeLessThan(0.65);
  });

  it('takes half a cool cast off the other way', () => {
    const { lin, out, temperature } = balanced([145, 160, 170]);
    expect(temperature).toBeGreaterThan(0);
    expect(cast(out) / cast(lin)).toBeGreaterThan(0.35);
    expect(cast(out) / cast(lin)).toBeLessThan(0.65);
  });

  it('stops at its own reach on a strong cast, and says so', () => {
    const strong = autoColour(measureSource(field([190, 160, 120], 64)));
    expect(strong.temperature).toBe(-AUTO_COLOUR_MAX);
    expect(strong.clamped).toBe(true);
    expect(autoColour(measureSource(field([170, 160, 150], 64))).clamped).toBe(false);
  });

  it('leaves a neutral picture alone', () => {
    expect(autoColour(measureSource(field([140, 140, 140], 64)))).toEqual({ temperature: 0, tint: 0, clamped: false });
  });

  it('reads the cast on what is NEARLY GREY: a forest and a sky do not vote', () => {
    // Half foliage, a third sky, and a slightly warm grey road.
    const scene = bytes([
      ...Array.from({ length: 5000 }, () => [60, 130, 45] as [number, number, number]),
      ...Array.from({ length: 3000 }, () => [90, 140, 220] as [number, number, number]),
      ...Array.from({ length: 2000 }, () => [130, 128, 125] as [number, number, number]),
    ]);
    const answer = autoColour(measureSource(scene, undefined, true));
    // The road's own slight warmth, halved — not the green and blue of the rest.
    expect(answer).toEqual(autoColour(measureSource(field([130, 128, 125], 64))));
    expect(Math.abs(answer.temperature)).toBeLessThan(10);
  });

  it('does not take a dark ground for grey: a few codes apart at that level is a colour', () => {
    const sunset = bytes([
      ...Array.from({ length: 5000 }, () => [247, 140, 56] as [number, number, number]),
      ...Array.from({ length: 5000 }, () => [52, 40, 36] as [number, number, number]),
    ]);
    expect(autoColour(measureSource(sunset, undefined, true)).refused).toBe(true);
  });

  it('refuses a picture with almost nothing grey in it, and writes nothing', () => {
    const sunset = bytes([
      ...Array.from({ length: 9800 }, () => [247, 140, 56] as [number, number, number]),
      ...Array.from({ length: 200 }, () => [130, 128, 126] as [number, number, number]),
    ]);
    expect(autoColour(measureSource(sunset, undefined, true))).toEqual({ temperature: 0, tint: 0, clamped: false, refused: true });
  });

  it('gives the same answer twice', () => {
    const stats = measureSource(field([190, 160, 120], 64));
    expect(autoColour(stats)).toEqual(autoColour(stats));
  });
});

describe('the verbs stay apart', () => {
  it('Auto tone writes no colour and Auto colour writes no tone', () => {
    const warmFlat = measureSource(ramp(60, 190), undefined, true);
    const patch = tonePatch(autoTone(warmFlat));
    // Four numbers that act on luminance as one ratio — nothing that could tint.
    expect(Object.keys(patch).sort()).toEqual(['blacks', 'contrast', 'exposure', 'whites']);
    const [r, g, b] = developLinear([0.3, 0.2, 0.1], { ...DEFAULT_DEVELOP, ...patch });
    expect(r / g).toBeCloseTo(0.3 / 0.2, 6);
    expect(g / b).toBeCloseTo(0.2 / 0.1, 6);
    // And a colour answer is two numbers, never a tone.
    expect(Object.keys(autoColour(warmFlat)).sort()).toEqual(['clamped', 'temperature', 'tint']);
  });

  it('measures the SOURCE, so a second press is the same answer, not a compound', () => {
    const stats: SourceStats = measureSource(ramp(60, 190), undefined, true);
    expect(autoTone(stats)).toEqual(autoTone(stats));
    expect(autoBands(stats, autoTone(stats))).toEqual(autoBands(stats, autoTone(stats)));
  });
});

describe('whiteBalanceFor — the dropper and the button share one solve', () => {
  it('neutralises the colour it is given', () => {
    const picked: [number, number, number] = [
      toLinear(150 / 255, 'srgb'),
      toLinear(142 / 255, 'srgb'),
      toLinear(130 / 255, 'srgb'),
    ];
    const { temperature, tint } = whiteBalanceFor(picked);
    const out = developLinear(picked, { ...DEFAULT_DEVELOP, temperature, tint });
    expect(out[0]).toBeCloseTo(out[1], 2);
    expect(out[1]).toBeCloseTo(out[2], 2);
  });

  it('is solved WHOLE where Auto colour takes half: the author named the grey', () => {
    const stats = measureSource(field([170, 160, 145], 64));
    expect(Math.abs(whiteBalanceFor(stats.linearMean).temperature)).toBeGreaterThan(Math.abs(autoColour(stats).temperature));
  });

  it('answers nothing for a black or unreadable pixel, rather than dividing by it', () => {
    expect(whiteBalanceFor([0, 0, 0])).toEqual({ temperature: 0, tint: 0, clamped: false });
    expect(whiteBalanceFor([0.3, 0, 0.3])).toEqual({ temperature: 0, tint: 0, clamped: false });
    expect(whiteBalanceFor([NaN, 0.2, 0.2])).toEqual({ temperature: 0, tint: 0, clamped: false });
  });

  it('says so when the pixel it was given is past the sliders’ reach', () => {
    expect(whiteBalanceFor([0.6, 0.3, 0.05]).clamped).toBe(true);
  });
});

describe('autoBands — the two bands between the ends', () => {
  /** A picture with most of its pixels at `lowCode` and the rest at `highCode`. */
  const leaning = (lowCode: number, highCode: number, lowShare = 0.8) =>
    measureSource(
      bytes([
        ...Array.from({ length: Math.round(1000 * lowShare) }, () => [lowCode, lowCode, lowCode] as [number, number, number]),
        ...Array.from({ length: Math.round(1000 * (1 - lowShare)) }, () => [highCode, highCode, highCode] as [number, number, number]),
      ]),
    );
  /** The encoded luminance a grey of this encoded value lands on through the record. */
  const through = (L: number, patch: Partial<typeof DEFAULT_DEVELOP>): number => {
    const lin = toLinear(L, 'srgb');
    const [r] = developLinear([lin, lin, lin], { ...DEFAULT_DEVELOP, ...patch });
    return fromLinear(Math.min(1, r), 'srgb');
  };

  it('leaves a picture that leans neither way alone', () => {
    expect(autoBands(measureSource(ramp(45, 210)))).toBeNull();
    expect(describeAutoBands(null)).toBe('nothing to recover');
  });

  it('lifts the shadows of a dark-leaning picture, and no highlight', () => {
    const stats = leaning(32, 140, 0.3);
    const dark = percentile(stats.bins, stats.total, 0.1);
    expect(dark).toBeLessThan(DARK_LEAN);
    const bands = autoBands(stats)!;
    expect(bands.shadows).toBeGreaterThan(0);
    expect(bands.highlights).toBe(0);
    // Solved through the engine: the 10th percentile moves toward its target,
    // part of the way (0.6 of it) — within a slider unit.
    const out = through(dark, { shadows: bands.shadows });
    const aimed = dark + (DARK_TARGET - dark) * 0.6;
    expect(out).toBeGreaterThan(dark);
    expect(Math.abs(out - aimed)).toBeLessThan(0.004);
    expect(describeAutoBands(bands)).toBe(`shadows +${bands.shadows}`);
  });

  it('pulls the highlights of a bright-leaning picture down, and no shadow', () => {
    const stats = leaning(120, 236, 0.7);
    const bright = percentile(stats.bins, stats.total, 0.9);
    expect(bright).toBeGreaterThan(BRIGHT_LEAN);
    const bands = autoBands(stats)!;
    expect(bands.highlights).toBeLessThan(0);
    expect(bands.shadows).toBe(0);
    const out = through(bright, { highlights: bands.highlights });
    const aimed = bright + (BRIGHT_TARGET - bright) * 0.6;
    expect(out).toBeLessThan(bright);
    expect(Math.abs(out - aimed)).toBeLessThan(0.004);
    expect(describeAutoBands(bands)).toBe(`highlights ${bands.highlights}`);
  });

  it('writes both on a picture that leans both ways', () => {
    const bands = autoBands(leaning(24, 245, 0.5))!;
    expect(bands.shadows).toBeGreaterThan(0);
    expect(bands.highlights).toBeLessThan(0);
  });

  it('stops at Auto’s own reach, and says so — the band has no weight at black', () => {
    // A fifth of the picture crushed to black: no shadows value lifts it, and
    // the solve used to peg +100 on any night.
    const bands = autoBands(leaning(4, 128, 0.2))!;
    expect(bands.shadows).toBe(AUTO_SHADOWS_MAX);
    expect(bands.clamped).toBe(true);
    expect(describeAutoBands(bands)).toContain('as far as Auto goes');
  });

  it('holds back on a picture that is dark on purpose: a night’s shadows are the night', () => {
    const night = autoBands(leaning(14, 235, 0.9))!;
    expect(night.shadows).toBeGreaterThan(0);
    expect(night.shadows).toBeLessThanOrEqual(AUTO_SHADOWS_MAX / 2);
  });

  it('reads the picture as Auto tone LEFT it: a frame tone raised is not lifted twice', () => {
    const stats = measureSource(ramp(25, 110), undefined, true);
    const tone = autoTone(stats)!;
    expect(tone.exposure).toBeGreaterThan(0);
    const alone = autoBands(stats);
    const after = autoBands(stats, tone);
    expect(alone!.shadows).toBeGreaterThan(after?.shadows ?? 0);
  });

  it('touches no end and no colour — exposure, whites and blacks are Auto tone’s', () => {
    const bands = autoBands(leaning(32, 140, 0.3))!;
    expect(Object.keys(bands).sort()).toEqual(['clamped', 'highlights', 'shadows']);
  });

  it('gives the same answer twice — it SETS, it does not nudge', () => {
    const stats = leaning(32, 140, 0.3);
    expect(autoBands(stats)).toEqual(autoBands(stats));
  });
});

import { markRenderPrint, markSensorStill } from './sensor-still-mark';
import { describe, expect, it } from 'vitest';
import { megapixels, pictureFidelity, pixelsLabel, shortfallLabel } from './picture-fidelity';

function file(name: string, type = 'image/jpeg'): File {
  return new File([new Uint8Array([1, 2, 3])], name, { type });
}

describe('megapixels', () => {
  it('counts a sensor plane and a render', () => {
    expect(megapixels(8064, 4536)).toBeCloseTo(36.58, 2);
    expect(megapixels(960, 540)).toBeCloseTo(0.518, 3);
  });
});

describe('pixelsLabel', () => {
  it('says the frame and the megapixels', () => {
    expect(pixelsLabel({ width: 8064, height: 4536 })).toBe('8064 × 4536 · 36.6 MP');
  });

  it('claims nothing without a measurement', () => {
    expect(pixelsLabel(null)).toBeNull();
    expect(pixelsLabel({ width: 0, height: 0 })).toBeNull();
  });
});

describe('shortfallLabel', () => {
  it('measures the DJI DNG: 8.4× short on the long edge', () => {
    expect(shortfallLabel({ width: 960, height: 540 }, { width: 8064, height: 4536 })).toBe(
      '8.4× short on the long edge of its 8064 × 4536',
    );
  });

  it('says nothing when what is shown already reaches the file', () => {
    expect(shortfallLabel({ width: 6000, height: 4000 }, { width: 6000, height: 4000 })).toBeNull();
    // A percent of rounding is not a shortfall.
    expect(shortfallLabel({ width: 6000, height: 4000 }, { width: 6010, height: 4006 })).toBeNull();
  });

  it('says nothing when the file is not known', () => {
    expect(shortfallLabel({ width: 960, height: 540 }, null)).toBeNull();
  });
});

describe('pictureFidelity', () => {
  it('has nothing to say about no picture', () => {
    expect(pictureFidelity(null)).toEqual({ chip: null, note: null });
  });

  it('names the pixels of an ordinary 8-bit picture', () => {
    const f = pictureFidelity(file('A.jpg'), null, { width: 6000, height: 4000 });
    expect(f.chip).toBe('JPEG · 8-bit · 6000 × 4000');
    expect(f.note).toContain('6000 × 4000 · 24.0 MP');
  });

  it('says a RAW is a camera render, how big it is, and how far short', () => {
    const f = pictureFidelity(file('DJI_0101.DNG', ''), null, {
      width: 960,
      height: 540,
      viaRawPreview: true,
      full: { width: 8064, height: 4536 },
    });
    expect(f.chip).toBe('RAW · camera render · 960 × 540');
    expect(f.note).toContain('960 × 540 · 0.5 MP');
    expect(f.note).toContain('8.4× short on the long edge of its 8064 × 4536');
  });

  it('still refuses to call a RAW render the sensor when nothing was measured', () => {
    const f = pictureFidelity(file('DJI_0101.DNG', ''));
    expect(f.chip).toBe('RAW · camera render');
    expect(f.note).toContain('not the sensor data');
    // No size was handed in, so none is claimed.
    expect(f.note).not.toContain('MP');
  });

  it('reads a fetched original by its NAME, since an instance hands it over with no type', () => {
    const f = pictureFidelity(file('DJI_0101.JPG', ''), null, { width: 8064, height: 4536 });
    expect(f.chip).toBe('JPEG · 8-bit · 8064 × 4536');
    expect(pictureFidelity(file('DJI_0001.MP4', '')).chip).toBe('MP4 · clip');
    expect(pictureFidelity(file('DJI_0001.MP4', ''), null, { width: 3840, height: 2160 }).chip).toBe('MP4 · clip · 3840 × 2160');
  });

  it('names the sensor on a RAW base', () => {
    const f = pictureFidelity(file('DJI_0101.DNG', ''), 'gain', { width: 8064, height: 4536 });
    expect(f.chip).toBe('RAW · 16-bit linear · 8064 × 4536');
    expect(f.note).toContain('8064 × 4536 · 36.6 MP');
  });

  it('says Display P3 when the stage draws the picture in it, and nothing for sRGB', () => {
    const wide = pictureFidelity(file('DJI_0101.DNG', ''), 'gain', { width: 8064, height: 4536 }, 'float16', 'p3');
    expect(wide.chip).toBe('RAW · 16-bit linear · 8064 × 4536 · P3');
    expect(wide.note).toContain('Drawn in Display P3 on this screen');
    expect(pictureFidelity(file('DJI_0101.DNG', ''), 'gain', { width: 8064, height: 4536 }, 'float16', null)).toEqual(
      pictureFidelity(file('DJI_0101.DNG', ''), 'gain', { width: 8064, height: 4536 }),
    );
    // Before the GPU's own clause, which stays last.
    expect(pictureFidelity(file('DJI_0101.DNG', ''), 'gain', null, 'byte', 'p3').chip).toBe('RAW · 16-bit linear · P3 · 8-bit GPU');
    expect(pictureFidelity(null, null, null, null, 'p3')).toEqual({ chip: null, note: null });
  });

  it('says so when this GPU fell to 8 bits, on every picture, and only then', () => {
    const raw = pictureFidelity(file('DJI_0101.DNG', ''), 'gain', { width: 8064, height: 4536 }, 'byte');
    expect(raw.chip).toBe('RAW · 16-bit linear · 8064 × 4536 · 8-bit GPU');
    expect(raw.note).toContain('36.6 MP');
    expect(raw.note).toContain('computes in 8 bits, not float16');
    // A clip has no note of its own: the GPU's sentence stands alone.
    const clip = pictureFidelity(file('DJI_0001.MP4', ''), null, null, 'byte');
    expect(clip.note).toMatch(/^this device’s GPU/);
    expect(pictureFidelity(file('A.jpg'), null, null, 'float16')).toEqual(pictureFidelity(file('A.jpg')));
    // No WebGL2 means no chain at all, which is not an 8-bit one.
    expect(pictureFidelity(file('A.jpg'), null, null, null)).toEqual(pictureFidelity(file('A.jpg')));
    expect(pictureFidelity(null, null, null, 'byte')).toEqual({ chip: null, note: null });
  });
  it('names a RAW’s sensor read for a host, never «JPEG · 8-bit» (his report)', () => {
    const still = markSensorStill(new File([new Uint8Array(4)], 'DJI_0001.jpg', { type: 'image/jpeg' }), {
      raw: 'DJI_0001.DNG',
      sensor: { width: 8064, height: 4536 },
      rung: 'gainMapWarp',
      developed: false,
    });
    const f = pictureFidelity(still, null, { width: 2048, height: 1152 });
    expect(f.chip).toBe('RAW · sensor · gain map + warp · 8-bit · 2048 × 1152');
    expect(f.chip).not.toMatch(/JPEG/);
    expect(f.note).toMatch(/sensor of DJI_0001\.DNG \(8064 × 4536\)/);
    // The same bytes unmarked are what they look like.
    expect(pictureFidelity(new File([new Uint8Array(4)], 'DJI_0001.jpg', { type: 'image/jpeg' })).chip).toMatch(/^JPEG/);
  });

  it('says the base curve a sensor still was chosen to be drawn with, and nothing on its opening', () => {
    const still = markSensorStill(new File([new Uint8Array(4)], 'DJI_0001.jpg', { type: 'image/jpeg' }), {
      raw: 'DJI_0001.DNG',
      sensor: { width: 8064, height: 4536 },
      rung: null,
      developed: false,
      curve: 'shadows',
    });
    const f = pictureFidelity(still, null, { width: 2048, height: 1152 });
    expect(f.chip).toBe('RAW · sensor · lifted shadows · 8-bit · 2048 × 1152');
    expect(f.note).toMatch(/on the lifted shadows base curve/);
  });
  it('names a host’s kept print for what it was made from: a proxy, or the render inside a RAW', () => {
    const print = () => new File([new Uint8Array(4)], 'DJI_0001.jpg', { type: 'image/jpeg' });
    const proxy = pictureFidelity(markRenderPrint(print(), { of: 'DJI_0001.DNG', via: 'proxy' }), null, { width: 2048, height: 1152 });
    expect(proxy.chip).toBe('proxy · 8-bit · 2048 × 1152');
    expect(proxy.note).toMatch(/proxy of DJI_0001\.DNG/);
    const render = pictureFidelity(markRenderPrint(print(), { of: 'DJI_0001.DNG', via: 'render' }), null, { width: 960, height: 540 });
    expect(render.chip).toBe('RAW · camera render · 960 × 540');
    expect(render.note).toMatch(/inside DJI_0001\.DNG, not the sensor data/);
  });
});

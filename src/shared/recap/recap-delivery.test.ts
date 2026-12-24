import { describe, expect, it } from 'vitest';
import { publishDelivery, publishLowered } from './recap-delivery';
import { beatsPrint, deliveryBitrate, deliverySize, needsOriginal, readDelivery, sizeText, stillsGamut } from './recap-delivery';

describe('how a recap’s video is delivered', () => {
  it('scales its target with the size and the frame rate', () => {
    expect(deliveryBitrate({ quality: 'high', fps: 30 }, 1080, 1920)).toBe(16e6);
    expect(deliveryBitrate({ quality: 'high', fps: 30 }, 1080, 1080)).toBe(9e6);
    expect(deliveryBitrate({ quality: 'standard', fps: 60 }, 1080, 1920)).toBeCloseTo(8e6 * 2 ** 0.75, -3);
    expect(sizeText(deliverySize({ quality: 'high', fps: 30 }, 1080, 1920, 15, false))).toBe('30 MB');
  });

  it('reads what it stored, and its first name for the media', () => {
    expect(readDelivery({ quality: 'max', fps: 60, passes: 2, media: 'original', convert: true, space: 'p3' })).toEqual({ quality: 'max', fps: 60, passes: 2, media: 'original', convert: true, space: 'p3' });
    expect(readDelivery({ clips: 'original' }).media).toBe('original');
    expect(readDelivery('nope')).toEqual({ quality: 'high', fps: 30, passes: 1, media: 'proxy', convert: false, space: 'srgb' });
    // The stills' space: Display P3 only when asked — a recap saved before it existed reads sRGB.
    expect(readDelivery({ space: 'p3' }).space).toBe('p3');
    expect(readDelivery({ space: 'wide' }).space).toBe('srgb');
    expect(stillsGamut(readDelivery({ space: 'p3' }))).toBe('p3');
    expect(stillsGamut(readDelivery({}))).toBeNull();
  });

  it('fetches an original only where its print would be blown up', () => {
    // A landscape 2048 print filling a 9:16 page: its 1365 rows stretched to 1920.
    expect(needsOriginal(2048, 1365, { x: 0, y: 0, w: 1080, h: 1920 })).toBe(true);
    // A month's cell, 140 px: never.
    expect(needsOriginal(2048, 1365, { x: 0, y: 0, w: 140, h: 140 })).toBe(false);
    // The same cell zoomed ×4 on a small print: yes.
    expect(needsOriginal(400, 300, { x: 0, y: 0, w: 140, h: 140 }, { x: 0.5, y: 0.5, zoom: 4 })).toBe(true);
  });
});

describe('a film that is published', () => {
  it('is capped at what every network takes, and says what was lowered', () => {
    const max = readDelivery({ quality: 'max', fps: 60, passes: 2, media: 'original' });
    expect(publishDelivery(max)).toEqual({ ...max, quality: 'high', fps: 30 });
    expect(deliveryBitrate(publishDelivery(max), 1080, 1920)).toBe(16e6);
    expect(publishLowered(max)).toBe('Maximum → High, 60 → 30 fps');
    // A film at 24 is written at 24 whatever the delivery says: nothing to lower.
    expect(publishLowered(max, 24)).toBe('Maximum → High');
    const std = readDelivery({ quality: 'standard' });
    expect(publishDelivery(std)).toEqual(std);
    expect(publishLowered(std)).toBeNull();
  });
});

describe('beatsPrint', () => {
  it('refuses a DNG’s 960 × 540 render in place of its 2048 px print', () => {
    expect(beatsPrint(960, 540, { width: 2048, height: 1152 })).toBe(false);
  });
  it('takes a sensor read at 4096 over the same print', () => {
    expect(beatsPrint(4096, 2304, { width: 2048, height: 1152 })).toBe(true);
  });
  it('takes any original where no print is held, never an empty one', () => {
    expect(beatsPrint(800, 600, null)).toBe(true);
    expect(beatsPrint(0, 0, null)).toBe(false);
  });
});

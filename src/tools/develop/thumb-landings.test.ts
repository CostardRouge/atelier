import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { landThumbs, landingBatch, type ThumbLanding } from './thumb-landings';

const blob = (s: string) => new Blob([s]);

describe('thumbnail landings', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('lands every thumbnail of a window in one call', () => {
    const land = vi.fn();
    const batch = landingBatch<string>(land, 400);
    batch.push('a');
    vi.advanceTimersByTime(190);
    batch.push('b');
    vi.advanceTimersByTime(190);
    batch.push('c');
    expect(land).not.toHaveBeenCalled();
    vi.advanceTimersByTime(20);
    expect(land).toHaveBeenCalledTimes(1);
    expect(land).toHaveBeenCalledWith(['a', 'b', 'c']);
  });

  it('opens the window with the first landing, never pushed back by the next', () => {
    const land = vi.fn();
    const batch = landingBatch<string>(land, 400);
    for (let i = 0; i < 10; i++) {
      batch.push(String(i));
      vi.advanceTimersByTime(100);
    }
    // Ten landings over a second: three windows, not one at the end.
    expect(land).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(400);
    expect(land).toHaveBeenCalledTimes(3);
    expect(land.mock.calls.flatMap((c) => c[0])).toHaveLength(10);
  });

  it('lands at once on flush, and nothing twice', () => {
    const land = vi.fn();
    const batch = landingBatch<string>(land, 400);
    batch.push('a');
    batch.flush();
    expect(land).toHaveBeenCalledWith(['a']);
    vi.advanceTimersByTime(1000);
    batch.flush();
    expect(land).toHaveBeenCalledTimes(1);
  });

  it('forgets what waits on cancel', () => {
    const land = vi.fn();
    const batch = landingBatch<string>(land, 400);
    batch.push('a');
    batch.cancel();
    vi.advanceTimersByTime(1000);
    expect(land).not.toHaveBeenCalled();
  });

  it('merges a batch into the maps, the aspect map kept when no aspect came', () => {
    const thumbs = new Map([['x', blob('x')]]);
    const aspects = new Map([['x', 1.5]]);
    const items: ThumbLanding[] = [
      { id: 'a', blob: blob('a'), aspect: 0 },
      { id: 'b', blob: blob('b'), aspect: 0 },
    ];
    const out = landThumbs(thumbs, aspects, items);
    expect([...out.thumbs.keys()]).toEqual(['x', 'a', 'b']);
    expect(out.aspects).toBe(aspects);
    const sized = landThumbs(out.thumbs, out.aspects, [{ id: 'c', blob: blob('c'), aspect: 0.75 }]);
    expect(sized.aspects.get('c')).toBe(0.75);
    expect(sized.aspects.get('x')).toBe(1.5);
    expect(landThumbs(thumbs, aspects, []).thumbs).toBe(thumbs);
  });
});

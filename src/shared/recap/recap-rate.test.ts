import { describe, expect, it } from 'vitest';
import { describeRates, fileFps, filmMoment, holdsSharp, restTime, tick } from './recap-rate';

const film = { lead: 2, pages: [{ start: 2, length: 1.13, allOn: 2 }, { start: 3.13, length: 1.13, allOn: 3.13 }] };

describe('the rate a recap moves at', () => {
  it('holds each image until the next', () => {
    expect(tick(0.39, 5)).toBeCloseTo(0.2);
    // A moment on the grid is that image, whatever the division left.
    expect(tick(0.3, 10)).toBeCloseTo(0.3);
    expect(tick(3 * (1 / 30), 10)).toBeCloseTo(0.1);
    expect(tick(1.234, 0)).toBe(1.234);
  });

  it('counts from each page, so a picture lands whole, and leaves the opener smooth', () => {
    const at = (t: number) => filmMoment(film, { fps: 5, clipFps: 'same' }, t);
    expect(at(1.234)).toEqual({ t: 1.234, clip: 1.234 });
    expect(at(3.12).t).toBeCloseTo(3);
    // The second page starts off the first one's grid: its first image is its own start.
    expect(at(3.13)).toEqual({ t: 3.13, clip: 3.13 });
    expect(at(3.32).t).toBeCloseTo(3.13);
    expect(at(3.34).t).toBeCloseTo(3.33);
  });

  it('keeps two clocks: a smooth camera over jerky clips, and the reverse', () => {
    const smooth = filmMoment(film, { fps: 0, clipFps: 5 }, 2.39);
    expect(smooth.t).toBe(2.39);
    expect(smooth.clip).toBeCloseTo(2.2);
    const jerky = filmMoment(film, { fps: 5, clipFps: 0 }, 2.39);
    expect(jerky.t).toBeCloseTo(2.2);
    expect(jerky.clip).toBe(2.39);
    expect(filmMoment(film, { fps: 0, clipFps: 'same' }, 2.39)).toEqual({ t: 2.39, clip: 2.39 });
  });

  it('rests a page on an image with everything on', () => {
    const page = { pages: [{ start: 0, length: 6, allOn: 1.93 }] };
    expect(restTime(page, { fps: 0, clipFps: 'same' }, 0)).toBeCloseTo(1.98);
    // At 5, 1.98 still shows 1.8 — before the last cell is in.
    const t = restTime(page, { fps: 5, clipFps: 'same' }, 0);
    expect(filmMoment(page, { fps: 5, clipFps: 'same' }, t).t).toBeGreaterThanOrEqual(1.93);
    // A Nest's page is whole from its start: it rests there, before the camera moves.
    expect(filmMoment(film, { fps: 5, clipFps: 'same' }, restTime(film, { fps: 5, clipFps: 'same' }, 1)).t).toBe(3.13);
  });

  it('writes the file at 24 for a film at 24, else as asked; says what the rates come to', () => {
    expect(fileFps(30, { fps: 24 })).toBe(24);
    expect(fileFps(60, { fps: 10 })).toBe(60);
    expect([0, 5, 10, 15, 24].map((r) => holdsSharp(r as 0))).toEqual([false, true, true, true, false]);
    expect(describeRates({ fps: 0, clipFps: 'same' }, 1)).toBe('every frame of the file');
    expect(describeRates({ fps: 10, clipFps: 'same' }, 1)).toBe('film 10/s, 10 images a move');
    expect(describeRates({ fps: 10, clipFps: 5 })).toBe('film 10/s · clips 5/s');
    expect(describeRates({ fps: 0, clipFps: 5 }, 1)).toBe('film every frame · clips 5/s');
    expect(describeRates({ fps: 5, clipFps: 0 }, 1)).toBe('film 5/s, 5 images a move · clips every frame');
  });
});

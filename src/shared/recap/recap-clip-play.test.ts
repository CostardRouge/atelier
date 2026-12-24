import { describe, expect, it } from 'vitest';
import { ADDED_CLIP_PLAY, DEFAULT_CLIP_PLAY, clipMoments, clipPlayOf, clipWindow, describeClipPlay, excerptSpan, readClipPlay, storedClipPlay, toggledMoment } from './recap-clip-play';
import { clipRate, clipTime } from './recap-motion';

const TEN = 10;

describe('how a clip spends its time on screen', () => {
  it('opens as an excerpt at 1× from its start, stored as nothing', () => {
    expect(clipPlayOf(undefined)).toEqual(DEFAULT_CLIP_PLAY);
    expect(storedClipPlay(clipPlayOf(null))).toBeUndefined();
    expect(storedClipPlay({ ...DEFAULT_CLIP_PLAY, onScreen: 3 })).toEqual({ ...DEFAULT_CLIP_PLAY, onScreen: 3 });
    expect(readClipPlay({ mode: 'excerpt', speed: 1, start: 0, frame: 0, onScreen: null })).toBeUndefined();
    expect(readClipPlay({ mode: 'whole', speed: 7, start: -3, onScreen: 99 })).toEqual({ ...DEFAULT_CLIP_PLAY, mode: 'whole', onScreen: 15 });
    expect(readClipPlay('whole')).toBeUndefined();
  });

  it('plays the whole clip in its time on screen, and says the speed that makes', () => {
    const play = { ...DEFAULT_CLIP_PLAY, mode: 'whole' as const };
    const w = [clipWindow(play, 20, 23, TEN)];
    expect(clipTime(w, TEN, 20)).toBeCloseTo(0, 6);
    expect(clipTime(w, TEN, 21.5)).toBeCloseTo(5, 6);
    expect(clipRate(w, TEN, 21)).toBeCloseTo(10 / 3, 6);
    expect(describeClipPlay(play, 3, TEN)).toBe('10.0 s in 3.0 s · 3.3×');
    // Before its page it waits on its first frame; after, on its last — never back on the first.
    expect(clipTime(w, TEN, 5)).toBeCloseTo(0, 6);
    expect(clipTime(w, TEN, 40)).toBeCloseTo(TEN - 1 / 30, 6);
    expect(clipRate(w, TEN, 40)).toBe(0);
    expect(clipRate(w, TEN, 5)).toBe(0);
  });

  it('plays an excerpt from where it starts, at its own speed, its length the time on screen times the speed', () => {
    const play = { ...DEFAULT_CLIP_PLAY, start: 2, speed: 2 };
    expect(excerptSpan(play, 3, TEN)).toEqual({ from: 2, to: 8, loops: false });
    const w = [clipWindow(play, 20, 23, TEN)];
    expect(clipTime(w, TEN, 20)).toBeCloseTo(2, 6);
    expect(clipTime(w, TEN, 21)).toBeCloseTo(4, 6);
    expect(clipRate(w, TEN, 21)).toBe(2);
    expect(describeClipPlay(play, 3, TEN)).toBe('2.0 → 8.0 s · 2×');
    // Held on its start before, on where it stopped after.
    expect(clipTime(w, TEN, 0)).toBeCloseTo(2, 6);
    expect(clipTime(w, TEN, 30)).toBeCloseTo(8 - 1 / 30, 6);
    // A start too late for the excerpt to fit is brought back inside the clip.
    expect(excerptSpan({ ...play, start: 9 }, 3, TEN)).toEqual({ from: 4, to: 10, loops: false });
  });

  it('loops an excerpt longer than its clip, and says so', () => {
    const play = { ...DEFAULT_CLIP_PLAY, speed: 2 };
    expect(excerptSpan(play, 8, TEN)).toEqual({ from: 0, to: 10, loops: true });
    expect(describeClipPlay(play, 8, TEN)).toBe('0.0 → 10.0 s · 2× · loops');
    const w = [clipWindow(play, 0, 8, TEN)];
    expect(clipTime(w, TEN, 6)).toBeCloseTo(2, 6);
  });

  it('holds a still on its frame, on its page and around it', () => {
    const play = { ...DEFAULT_CLIP_PLAY, mode: 'still' as const, frame: 4 };
    const w = [clipWindow(play, 20, 23, TEN)];
    for (const t of [0, 20, 21.7, 22.99, 50]) expect(clipTime(w, TEN, t)).toBeCloseTo(t >= 23 ? 4 - 1 / 30 : 4, 6);
    expect(clipRate(w, TEN, 21)).toBe(0);
    expect(describeClipPlay(play, 3, TEN)).toBe('paused at 4.0 s');
  });

  it('moves in the moments asked, held always, nested with the one it leans on', () => {
    // Stored before the moments existed: held and shrinking, as it always played.
    expect(clipMoments(clipPlayOf({ mode: 'whole' }))).toEqual({ revealed: false, held: true, shrinking: true, nested: false });
    expect(storedClipPlay({ ...ADDED_CLIP_PLAY })).toEqual({ ...DEFAULT_CLIP_PLAY, revealed: true });
    const nested = toggledMoment({ ...DEFAULT_CLIP_PLAY, shrinking: false }, 'nested');
    expect(nested).toMatchObject({ shrinking: true, nested: true, revealed: false });
    expect(toggledMoment(nested, 'shrinking')).toMatchObject({ shrinking: false, nested: false });
    expect(toggledMoment(nested, 'held')).toBe(nested);
    // Diving in, a picture is the inset before its page: nested leans on the reveal.
    expect(toggledMoment(DEFAULT_CLIP_PLAY, 'nested', true)).toMatchObject({ revealed: true, nested: true });
    expect(readClipPlay({ mode: 'excerpt', nested: 'yes', revealed: true })).toEqual(ADDED_CLIP_PLAY);
    expect(describeClipPlay({ ...DEFAULT_CLIP_PLAY, mode: 'whole' }, 5, TEN, 1)).toBe('10.0 s in 4.0 s · 2.5× · loops');
  });

  it('says when the clip’s length is not known', () => {
    expect(describeClipPlay(DEFAULT_CLIP_PLAY, 3, 0)).toBe('its length is not known yet');
  });
});

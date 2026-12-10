import { describe, expect, it } from 'vitest';
import { GAP_MAX, GAP_MIN, momentGap, momentHours, momentRuns } from './moments';

const MIN = 60_000;
const at = (h: number, m = 0) => Date.UTC(2026, 11, 7, h, m);

/** A day: `n` frames every `every` minutes from `start`. */
const burst = (start: number, n: number, every: number, place: string | null = null) =>
  Array.from({ length: n }, (_, i) => ({ t: start + i * every * MIN as number | null, place }));

describe('moments in a day', () => {
  it('cut where the day pauses longer than its own rhythm', () => {
    const day = [...burst(at(7, 12), 10, 2, 'Noosa Heads'), ...burst(at(9, 30), 8, 3, 'Noosa Heads'), ...burst(at(18, 5), 12, 1, 'Sunshine Beach')];
    const m = momentRuns(day, (x) => x.t, (x) => x.place);
    expect(m.map((x) => x.items.length)).toEqual([10, 8, 12]);
    expect(momentHours(m[0])).toBe('07:12 – 07:30');
    expect(m[2].place).toBe('Sunshine Beach');
  });

  it('keep the list’s order, newest first as well', () => {
    const day = [...burst(at(7), 10, 2), ...burst(at(15), 10, 2)].reverse();
    const m = momentRuns(day, (x) => x.t);
    expect(m).toHaveLength(2);
    expect(m[0].items[0]).toBe(day[0]);
    expect(m[0].from).toBe(at(15));
  });

  it('a frame with no time joins the moment it is drawn in; a small day is one moment', () => {
    const day = [...burst(at(7), 8, 1), { t: null, place: null }, ...burst(at(16), 8, 1)];
    const m = momentRuns(day, (x) => x.t);
    expect(m.map((x) => x.items.length)).toEqual([9, 8]);
    expect(momentRuns(burst(at(7), 3, 300), (x) => x.t)).toHaveLength(1);
    expect(momentRuns([], () => null)).toEqual([]);
  });

  it('the gap follows the day, between its floor and its ceiling', () => {
    // Bursts a few seconds apart: the floor, so a coffee break does not cut.
    expect(momentGap([0, 2000, 4000, 6000])).toBe(GAP_MIN);
    // A frame every 10 minutes: an hour.
    expect(momentGap([0, 10 * MIN, 20 * MIN, 30 * MIN])).toBe(60 * MIN);
    // A sparse day: the ceiling still splits a morning from an evening.
    expect(momentGap([0, 3 * 3600_000, 6 * 3600_000])).toBe(GAP_MAX);
    expect(momentGap([null, 5])).toBe(GAP_MAX);
    expect(momentHours({ from: at(9, 5), to: at(9, 5) })).toBe('09:05');
    expect(momentHours({ from: null, to: null })).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { FILL_BUDGET, fillWindows, planFill } from './recap-fill';
import { dayFromName } from '../../shared/recap/recap-days';

describe('recap fill', () => {
  it('asks a run of days in one window and days apart in their own', () => {
    expect(fillWindows(['2026-10-03', '2026-10-01', '2026-10-02', '2026-10-02'])).toEqual([['2026-10-01', '2026-10-03']]);
    expect(fillWindows(['2026-11-04', '2025-11-04', '2026-10-28', '2026-10-04'])).toEqual([
      ['2025-11-04', '2025-11-04'],
      ['2026-10-04', '2026-10-04'],
      ['2026-10-28', '2026-10-28'],
      ['2026-11-04', '2026-11-04'],
    ]);
    expect(fillWindows([])).toEqual([]);
  });

  it('reads a day out of a camera’s file name', () => {
    expect(dayFromName('DJI_20251104184207_0001_D.MP4')).toEqual({ day: '2025-11-04', minute: 18 * 60 + 42 });
    expect(dayFromName('IMG_20251104_184207.jpg')).toEqual({ day: '2025-11-04', minute: 18 * 60 + 42 });
    expect(dayFromName('PXL_20250230_1.jpg')).toBeNull();
    expect(dayFromName('holiday.jpg')).toBeNull();
  });
});

describe('fill from a Winnow', () => {
  it('asks the rule’s days, leaves the rejects out and reads what the rule ranks on', async () => {
    const { fillFromWinnow } = await import('./recap-fill');
    const { createRecapDoc } = await import('../../shared/recap/recap-doc');
    const asked: [string | undefined, string | undefined][] = [];
    const row = (id: number, day: string, extra: Record<string, unknown> = {}) => ({
      id,
      filename: `IMG_${id}.JPG`,
      media_type: 'photo',
      captured_at: `${day}T10:30:00Z`,
      captured_at_source: 'exif-wall',
      capture_date: day,
      camera_model: 'ILCE-7M4',
      star: 0,
      verdict: 'unrated',
      ...extra,
    });
    const client = {
      allAssets: async (q: { dateFrom?: string; dateTo?: string }) => {
        asked.push([q.dateFrom, q.dateTo]);
        // An id is one file of the instance: each day answers its own.
        const at = asked.length * 10;
        return [row(at + 1, q.dateFrom!), row(at + 2, q.dateFrom!, { verdict: 'reject' }), row(at + 3, q.dateFrom!, { star: 4, verdict: 'pick', media_type: 'video', duration_s: 6 })];
      },
    };
    const doc = createRecapDoc('onThisDay', 'local', { anchor: '2026-11-04', now: 1 });
    const { pictures: pics, partOf } = await fillFromWinnow(doc, client as never, 'winnow.example');
    expect(asked).toEqual([
      ['2025-11-04', '2025-11-04'],
      ['2026-10-04', '2026-10-04'],
      ['2026-10-28', '2026-10-28'],
      ['2026-11-04', '2026-11-04'],
    ]);
    expect(pics).toHaveLength(8);
    expect(partOf).toBeNull();
    expect(pics[0]).toMatchObject({ key: 'w:winnow.example:11', origin: 'winnow', asset: 11, kind: 'photo', day: '2025-11-04', minute: 630, device: 'ILCE-7M4' });
    expect(pics[1]).toMatchObject({ kind: 'video', stars: 4, picked: true, duration: 6 });
  });
});

describe('a long period', () => {
  const year = (n: (i: number) => number) => {
    const out = new Map<string, number>();
    for (let i = 0; i < 365; i++) out.set(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), n(i));
    return out;
  };

  it('is read whole, a month at a time, when it fits', () => {
    const plan = planFill('2026-01-10', '2026-12-31', year((i) => (i < 31 ? 0 : 5)), false);
    expect(plan).toMatchObject({ partial: false, total: 334 * 5 });
    // January holds nothing: it is not asked for.
    expect(plan.windows).toHaveLength(11);
    expect(plan.windows[0]).toEqual({ from: '2026-02-01', to: '2026-02-28', cap: FILL_BUDGET });
  });

  it('is read in part, spread over the whole of it, when it does not', () => {
    const plan = planFill('2026-01-01', '2026-12-31', year(() => 100), false);
    expect(plan.partial).toBe(true);
    expect(plan.windows.reduce((n, w) => n + w.cap, 0)).toBeLessThanOrEqual(FILL_BUDGET / 2);
    const months = new Set(plan.windows.map((w) => w.from.slice(0, 7)));
    expect(months.size).toBe(12);
    // Whole days: never the first hundred files of a busy one.
    expect(plan.windows.every((w) => w.from === w.to && w.cap === 100)).toBe(true);
  });

  it('gives every day its share when the template has a place per day', () => {
    const plan = planFill('2026-01-01', '2026-12-31', year((i) => (i % 2 ? 2 : 100)), true);
    expect(plan.windows).toHaveLength(365);
    expect(plan.windows[1].cap).toBe(2);
    expect(plan.windows[0].cap).toBeGreaterThan(2);
    expect(plan.windows.reduce((n, w) => n + w.cap, 0)).toBeLessThanOrEqual(FILL_BUDGET / 2);
  });

  it('shares the budget between the months when the instance cannot count', () => {
    const plan = planFill('2025-11-01', '2026-02-28', null, false);
    expect(plan.windows.map((w) => w.from)).toEqual(['2025-11-01', '2025-12-01', '2026-01-01', '2026-02-01']);
    expect(plan.windows[0].cap).toBe(FILL_BUDGET / 4);
  });

  it('asks for the best of every month apart, and says what the days hold', async () => {
    const { fillFromWinnow } = await import('./recap-fill');
    const { createRecapDoc, withRecap } = await import('../../shared/recap/recap-doc');
    const asked: { verdict?: string; minStars?: number; dateFrom?: string }[] = [];
    const client = {
      calendar: async () => ({ days: [...year(() => 100)].map(([date, count]) => ({ date, count, cover_id: 1 })), bounds: null }),
      allAssets: async (q: { verdict?: string; minStars?: number; dateFrom?: string }) => {
        asked.push(q);
        return [];
      },
    };
    const doc = withRecap(createRecapDoc('dump', 'local', { now: 1 }), { range: { from: '2026-01-01', to: '2026-12-31' } });
    const got = await fillFromWinnow(doc, client as never, 'winnow.example');
    expect(got.partOf).toBe(36500);
    expect(asked.filter((q) => q.verdict === 'pick')).toHaveLength(12);
    expect(asked.filter((q) => q.minStars === 3)).toHaveLength(12);
  });
});

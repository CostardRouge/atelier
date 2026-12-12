import { liveClipOf } from '../../shared/recap/recap-clips';
import type { RecapDoc, RecapPicture } from '../../shared/recap/recap-doc';
import { templateDays } from '../../shared/recap/recap-slots';
import type { AssetQuery, WinnowAssetRow, WinnowClient } from '../../shared/sources/winnow/client';
import { monthSpan, shiftMonth } from '../../shared/sources/winnow/month';
import { pictureOfRow } from './recap-media';

/**
 * The days a fill asks a Winnow for, as `[from, to]` windows: one for a run
 * of days (a month, a week, a period), one per day for days apart (on this
 * day's steps back) — a request per window, never one per day of a month.
 * Pure.
 */
export function fillWindows(days: readonly string[]): [string, string][] {
  const sorted = [...new Set(days)].sort();
  const out: [string, string][] = [];
  for (const d of sorted) {
    const last = out[out.length - 1];
    if (last && Date.parse(`${d}T00:00:00Z`) - Date.parse(`${last[1]}T00:00:00Z`) <= 86400000) last[1] = d;
    else out.push([d, d]);
  }
  return out;
}

/** Per window at most: a busy month of a Winnow, short of a runaway list. */
const CAP_PER_WINDOW = 4000;
/** What a fill reads of one run of days — short of the pool's own ceiling (`MAX_RECAP_PICTURES`). */
export const FILL_BUDGET = 5000;
/** One day's files at most when only some days are read. */
const CAP_PER_DAY = 600;
/** Requests under way at once: a year is a request a month, and a NAS answers them. */
const AT_ONCE = 4;

/** One request of a fill: its days, and the files read of them at most. */
export interface FillWindow {
  from: string;
  to: string;
  cap: number;
}

export interface FillPlan {
  windows: FillWindow[];
  /** Files these days hold, when the instance said; null when it did not. */
  total: number | null;
  /** True when only a part is read: the best are then asked for apart (`BEST`). */
  partial: boolean;
}

/** The calendar months of `[from, to]`, cut to it. */
function monthsOf(from: string, to: string): [string, string][] {
  const out: [string, string][] = [];
  for (let key = from.slice(0, 7); key <= to.slice(0, 7); key = shiftMonth(key, 1)) {
    const span = monthSpan(key);
    out.push([span.from < from ? from : span.from, span.to > to ? to : span.to]);
  }
  return out;
}

/**
 * How a run of days is read (a year cannot be read whole when it holds 36 000
 * files, and reading its first 5 000 would judge January only). What fits is
 * read whole, a month at a time. What does not: `perDay` (a template with a
 * place per day) reads the start of EVERY day, its share each; otherwise
 * whole days, spread evenly over the run — with the picks and the stars of
 * all of it asked for apart, so the best are never the ones left out. Pure.
 */
export function planFill(from: string, to: string, counts: ReadonlyMap<string, number> | null, perDay: boolean, budget = FILL_BUDGET): FillPlan {
  const months = monthsOf(from, to);
  if (!counts) return { windows: months.map(([a, b]) => ({ from: a, to: b, cap: Math.max(1, Math.floor(budget / months.length)) })), total: null, partial: false };
  const days = [...counts].filter(([d, n]) => d >= from && d <= to && n > 0).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const total = days.reduce((n, d) => n + d[1], 0);
  if (total <= budget) {
    const held = months.filter(([a, b]) => days.some(([d]) => d >= a && d <= b));
    return { windows: held.map(([a, b]) => ({ from: a, to: b, cap: budget })), total, partial: false };
  }
  const half = budget / 2;
  if (perDay) {
    // The quiet days keep all they hold; the busy ones share what is left.
    let left = half;
    const share = new Map<string, number>();
    [...days].sort((a, b) => a[1] - b[1]).forEach(([d, n], i) => {
      const cap = Math.max(1, Math.min(n, Math.floor(left / (days.length - i))));
      share.set(d, cap);
      left -= cap;
    });
    return { windows: days.map(([d]) => ({ from: d, to: d, cap: share.get(d)! })), total, partial: true };
  }
  const cost = (n: number) => Math.min(n, CAP_PER_DAY);
  const spread = (k: number) => Array.from({ length: k }, (_, i) => days[Math.floor(((i + 0.5) * days.length) / k)]);
  let k = days.length;
  while (k > 1 && spread(k).reduce((n, d) => n + cost(d[1]), 0) > half) k--;
  return { windows: spread(k).map(([d, n]) => ({ from: d, to: d, cap: cost(n) })), total, partial: true };
}

/** What a partial read asks for apart, month by month. */
const BEST: readonly AssetQuery[] = [{ verdict: 'pick' }, { minStars: 3 }];

/** `jobs` run a few at a time, their answers in order. */
async function inTurn<T>(jobs: readonly (() => Promise<T>)[]): Promise<T[]> {
  const out = new Array<T>(jobs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, jobs.length) }, async () => {
      while (next < jobs.length) {
        const i = next++;
        out[i] = await jobs[i]();
      }
    }),
  );
  return out;
}

export interface Filled {
  pictures: RecapPicture[];
  /** Files the days hold when only a part of them was read, else null. */
  partOf: number | null;
}

/**
 * Every picture the recap's RULE reads, asked of the connected Winnow —
 * references and the facts the rule ranks on (day, hour, device, stars, the
 * pick), nothing fetched yet: a print is made only for a picture a slot
 * shows. Rejects are left out (the point is the best of a day). A period too
 * big to read whole is read in part (`planFill`), and `partOf` says so.
 */
export async function fillFromWinnow(doc: RecapDoc, client: WinnowClient, instance: string, signal?: AbortSignal): Promise<Filled> {
  const perDay = doc.template === 'month' || doc.template === 'week' || doc.template === 'second';
  const rows: WinnowAssetRow[] = [];
  let partOf: number | null = null;
  for (const [from, to] of fillWindows(templateDays(doc))) {
    signal?.throwIfAborted();
    // A few days are read as they are; a longer run is counted first, in one request.
    if (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`) < 8 * 86400000) {
      rows.push(...(await client.allAssets({ dateFrom: from, dateTo: to }, CAP_PER_WINDOW, signal)));
      continue;
    }
    const counts = await client.calendar(from, to, {}, signal).then(
      (cal) => new Map(cal.days.map((d) => [d.date, d.count])),
      () => null,
    );
    signal?.throwIfAborted();
    const plan = planFill(from, to, counts, perDay);
    const best = plan.partial ? (doc.template === 'second' ? [...BEST, { mediaType: 'video' as const }] : BEST) : [];
    const months = monthsOf(from, to);
    const read = await inTurn([
      // A month's share each, so the best of December are asked for as surely as January's.
      ...best.flatMap((q) => months.map(([a, b]) => () => client.allAssets({ ...q, dateFrom: a, dateTo: b }, Math.ceil(FILL_BUDGET / 2 / best.length / months.length), signal))),
      ...plan.windows.map((w) => () => client.allAssets({ dateFrom: w.from, dateTo: w.to, limit: Math.min(200, w.cap) }, w.cap, signal)),
    ]);
    for (const r of read) rows.push(...r);
    if (plan.partial) partOf = (partOf ?? 0) + (plan.total ?? 0);
  }
  const pictures: RecapPicture[] = [];
  const seen = new Set<number>();
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    if (row.verdict === 'reject') continue;
    if (row.media_type !== 'photo' && row.media_type !== 'video') continue;
    const pic = pictureOfRow(row, instance);
    pictures.push(pic);
    // One second a day plays a Live Photo's motion: its clip joins the pool as a day's clip (a few seconds; measured when it plays).
    const live = doc.template === 'second' ? liveClipOf(pic) : null;
    if (live) pictures.push({ ...live, loose: false, duration: 3 });
  }
  return { pictures, partOf };
}

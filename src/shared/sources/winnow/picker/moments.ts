/**
 * MOMENTS inside a day (the picking study's commit 4,
 * `docs/recap-picking-study.md` §2 G5): a run of frames taken close together
 * — a shoot, a walk, an evening — cut where the gap between two consecutive
 * frames is larger than the day's own rhythm. A month then reads as a few
 * dozen moments instead of a wall of tiles, and a moment ticks as a block.
 *
 * The gap is ADAPTIVE (his call left open, the study's recommendation): the
 * day's median gap × `GAP_FACTOR`, never under `GAP_MIN` (a day of bursts
 * would otherwise cut at every pause) nor over `GAP_MAX` (a sparse day still
 * splits a morning from an evening). A change of body never cuts: a phone and
 * a camera at the same scene are one moment.
 *
 * Pure: times are the place's wall clock in ms (`localWallMs`), any order the
 * list draws (newest or oldest first); a frame with no time joins the moment
 * it is drawn in. Never regroups — the grid keeps the list's order.
 */

export const GAP_MIN = 20 * 60_000;
export const GAP_MAX = 2 * 3600_000;
export const GAP_FACTOR = 6;
/** Fewer frames than this in a day: one moment, no headings — they would only be noise. */
export const MOMENT_MIN_DAY = 12;

export interface Moment<T> {
  items: T[];
  /** The earliest and latest wall clock in it (ms), null when none is known. */
  from: number | null;
  to: number | null;
  /** The place most of its frames name, or null. */
  place: string | null;
}

/** The gap that cuts a moment, from the known times of one day in list order. */
export function momentGap(times: readonly (number | null)[]): number {
  const known = times.filter((t): t is number => t !== null);
  const gaps: number[] = [];
  for (let i = 1; i < known.length; i++) gaps.push(Math.abs(known[i] - known[i - 1]));
  if (!gaps.length) return GAP_MAX;
  gaps.sort((a, b) => a - b);
  const median = gaps.length % 2 ? gaps[(gaps.length - 1) / 2] : (gaps[gaps.length / 2 - 1] + gaps[gaps.length / 2]) / 2;
  return Math.min(GAP_MAX, Math.max(GAP_MIN, median * GAP_FACTOR));
}

/** One day's items cut into moments, in their own order. A day under `MOMENT_MIN_DAY` items is one moment. */
export function momentRuns<T>(items: readonly T[], timeOf: (item: T) => number | null, placeOf: (item: T) => string | null = () => null): Moment<T>[] {
  if (!items.length) return [];
  const times = items.map(timeOf);
  const gap = items.length < MOMENT_MIN_DAY ? Infinity : momentGap(times);
  const runs: { items: T[]; times: (number | null)[] }[] = [];
  let last: number | null = null;
  items.forEach((it, i) => {
    const t = times[i];
    const cur = runs[runs.length - 1];
    if (cur && !(t !== null && last !== null && Math.abs(t - last) > gap)) {
      cur.items.push(it);
      cur.times.push(t);
    } else runs.push({ items: [it], times: [t] });
    if (t !== null) last = t;
  });
  return runs.map((r) => {
    const known = r.times.filter((t): t is number => t !== null);
    return {
      items: r.items,
      from: known.length ? Math.min(...known) : null,
      to: known.length ? Math.max(...known) : null,
      place: commonest(r.items.map(placeOf)),
    };
  });
}

function commonest(values: readonly (string | null)[]): string | null {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: string | null = null;
  let n = 0;
  for (const [v, c] of counts) if (c > n) [best, n] = [v, c];
  return best;
}

/** «07:12 – 09:40» (one time when they are the same minute), from wall-clock ms; null with no time. */
export function momentHours(m: Pick<Moment<unknown>, 'from' | 'to'>): string | null {
  if (m.from === null || m.to === null) return null;
  const hm = (ms: number) => new Date(ms).toISOString().slice(11, 16);
  const a = hm(m.from);
  const b = hm(m.to);
  return a === b ? a : `${a} – ${b}`;
}

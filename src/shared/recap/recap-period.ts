/**
 * The PERIOD a recap is about, picked at a precision (the new-recap window's
 * lab, 2026-12-13): a day, a week, a month, a year, or longer. Three
 * templates are LOCKED to the span their name says (a month calendar, a week,
 * on this day); the others choose. One calendar draws them all
 * (`WhenCalendar.tsx`): its cells are the precision's units, its title moves
 * the pick, and its shortcuts follow the precision.
 *
 * Pure and DOM-free: the counts and the trips come in as data.
 */

import { addDays, enumerateDays, type IsoDate } from '../roadtrip/trip-days';
import { monthSpan, shiftMonth } from '../sources/winnow/month';
import { dayMonth, isoWeek, monthName, weekStartOf } from './recap-days';
import type { RecapTemplate } from './recap-doc';
import type { TripSpan } from './recap-suggest';

export type Precision = 'day' | 'week' | 'month' | 'year' | 'longer';
export const PRECISIONS: readonly Precision[] = ['day', 'week', 'month', 'year', 'longer'];
export const PRECISION_LABEL: Record<Precision, string> = { day: 'Day', week: 'Week', month: 'Month', year: 'Year', longer: 'Longer' };

export interface Span {
  from: IsoDate;
  to: IsoDate;
}

type WeekStart = 0 | 1;

const LOCKED: Partial<Record<RecapTemplate, Precision>> = { month: 'month', week: 'week', onThisDay: 'day' };
/** The span a template's name says, when it says one. */
export const lockedPrecision = (template: RecapTemplate): Precision | null => LOCKED[template] ?? null;

/** The precisions a template offers: its own alone when locked; a day in numbers or a second of one day says nothing. */
export function precisionsOf(template: RecapTemplate): readonly Precision[] {
  const locked = lockedPrecision(template);
  if (locked) return [locked];
  if (template === 'wrapped') return ['month', 'year', 'longer'];
  if (template === 'second') return ['week', 'month', 'year', 'longer'];
  return PRECISIONS;
}

const yearOf = (iso: IsoDate) => Number(iso.slice(0, 4));
const monthKey = (year: number, month: number) => `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;

/** The day, week, month or year `iso` falls in (`longer` counts in months). */
export function unitOf(iso: IsoDate, precision: Precision, weekStart: WeekStart = 1): Span {
  if (precision === 'day') return { from: iso, to: iso };
  if (precision === 'week') {
    const from = weekStartOf(iso, weekStart) ?? iso;
    return { from, to: addDays(from, 6) ?? from };
  }
  if (precision === 'year') return { from: `${iso.slice(0, 4)}-01-01`, to: `${iso.slice(0, 4)}-12-31` };
  const { from, to } = monthSpan(iso.slice(0, 7));
  return { from, to };
}

/** The precision a span reads as, among those offered: the largest whose units it is made of. */
export function precisionOf(span: Span, offered: readonly Precision[], weekStart: WeekStart = 1): Precision {
  const whole = (p: Precision) => unitOf(span.from, p, weekStart).from === span.from && unitOf(span.to, p, weekStart).to === span.to;
  const sameYear = span.from.slice(0, 4) === span.to.slice(0, 4);
  const reads: Precision = whole('year')
    ? 'year'
    : whole('month')
      ? sameYear
        ? 'month'
        : 'longer'
      : whole('week') && daysIn(span) <= 42
        ? 'week'
        : span.from.slice(0, 7) === span.to.slice(0, 7)
          ? 'day'
          : 'longer';
  return offered.includes(reads) ? reads : offered[offered.length - 1];
}

export function daysIn(span: Span): number {
  return Math.round((Date.parse(`${span.to}T00:00:00Z`) - Date.parse(`${span.from}T00:00:00Z`)) / 86400000) + 1;
}

/** The last twelve months, today included. */
const lastTwelve = (today: IsoDate): Span => ({ from: addDays(unitOf(`${monthKey(yearOf(today) - 1, Number(today.slice(5, 7)))}-01`, 'month').from, Number(today.slice(8, 10))) ?? today, to: today });

/**
 * What a new recap opens on: the precision he used last for the template, or
 * its own — a Wrapped and a Nest a year, the others a month — and its latest
 * unit that holds something: a recap looks back, so the month and the week
 * that ended, the year under way (in January, the one that ended).
 */
export function openingPeriod(template: RecapTemplate, kept: Precision | null, today: IsoDate, weekStart: WeekStart = 1): { precision: Precision; span: Span } {
  const offered = precisionsOf(template);
  const precision = kept && offered.includes(kept) ? kept : (lockedPrecision(template) ?? (template === 'wrapped' || template === 'nest' ? 'year' : 'month'));
  if (precision === 'longer') return { precision, span: lastTwelve(today) };
  // The week template has always opened on this week; a week among other precisions is the one that ended.
  const at =
    precision === 'month'
      ? `${shiftMonth(today.slice(0, 7), -1)}-01`
      : precision === 'week' && template !== 'week'
        ? (addDays(today, -7) ?? today)
        : precision === 'year' && today.slice(5, 7) === '01'
          ? `${monthKey(yearOf(today) - 1, 1)}-01`
          : today;
  return { precision, span: unitOf(at, precision, weekStart) };
}

/** The pick read at another precision: the unit its last day falls in. */
export function atPrecision(span: Span, precision: Precision, today: IsoDate, weekStart: WeekStart = 1): Span {
  if (precision === 'longer') return { from: span.from, to: span.to > today ? today : span.to };
  return unitOf(span.to > today ? today : span.to, precision, weekStart);
}

/**
 * The pick taken to another month or year by the title's lists and arrows:
 * the same day, the same week of the month, the same months — never past
 * today. `shown` is the month the calendar was on.
 */
export function movePeriod(span: Span, precision: Precision, shown: string, year: number, month: number, today: IsoDate, weekStart: WeekStart = 1): Span {
  const key = monthKey(year, month);
  const { to: last } = monthSpan(key);
  const n = daysIn(span);
  let next: Span;
  if (precision === 'year') next = unitOf(`${key}-01`, 'year');
  else if (precision === 'month' || precision === 'longer') {
    const one = span.from.slice(0, 7) === span.to.slice(0, 7);
    next = one ? unitOf(`${key}-01`, 'month') : { from: `${monthKey(year, Number(span.from.slice(5, 7)))}-01`, to: monthSpan(monthKey(year, Number(span.to.slice(5, 7)))).to };
  } else {
    // A week that began in the month before is the first of the month shown.
    const day = span.from.slice(0, 7) < shown ? 1 : Math.min(Number(span.from.slice(8, 10)), Number(last.slice(8, 10)));
    const from = unitOf(`${key}-${String(day).padStart(2, '0')}`, precision, weekStart).from;
    const to = addDays(from, n - 1) ?? from;
    next = { from, to: precision === 'day' && to > last ? last : to };
  }
  if (next.from > today) return unitOf(today, precision, weekStart);
  const end = unitOf(today, precision, weekStart).to;
  return { from: next.from, to: next.to > end ? end : next.to };
}

/** The weeks a month's calendar lists: every one with a day in it. */
export function weeksOf(key: string, weekStart: WeekStart = 1): Span[] {
  const { from, to } = monthSpan(key);
  const out: Span[] = [];
  for (let w = unitOf(from, 'week', weekStart); w.from <= to; w = unitOf(addDays(w.to, 1)!, 'week', weekStart)) out.push(w);
  return out;
}

export const monthsOfYear = (year: number): Span[] => Array.from({ length: 12 }, (_, i) => unitOf(`${monthKey(year, i + 1)}-01`, 'month'));

type Counts = ReadonlyMap<IsoDate, number>;

/** The files a span holds, by a Winnow's counts per day. */
export function countIn(counts: Counts, span: Span): number {
  let n = 0;
  if (daysIn(span) > counts.size) {
    for (const [day, c] of counts) if (day >= span.from && day <= span.to) n += c;
    return n;
  }
  for (const day of enumerateDays(span.from, span.to)) n += counts.get(day) ?? 0;
  return n;
}

export interface Shortcut extends Span {
  label: string;
  /** The precision it lands on: a trip is a `longer` period whatever was shown. */
  precision: Precision;
  /** What it is, for its tooltip, when its name does not say it all. */
  title?: string;
}

export interface ShortcutsInput {
  template: RecapTemplate;
  precision: Precision;
  /** The month on screen, `YYYY-MM`. */
  shown: string;
  today: IsoDate;
  weekStart?: WeekStart;
  /** Files per day; null with no Winnow. */
  counts: Counts | null;
  /** The years whose counts are in hand: a «busiest» is never said of days still being asked for. */
  known: (year: number) => boolean;
  /** The oldest day the library holds, when a Winnow said. */
  first: IsoDate | null;
  trips: readonly TripSpan[];
}

const MAX_SHORTCUTS = 4;
const files = (n: number) => `${n.toLocaleString('en-GB')} file${n === 1 ? '' : 's'}`;

function busiest(counts: Counts, units: readonly Span[]): { span: Span; n: number } | null {
  let best: { span: Span; n: number } | null = null;
  for (const span of units) {
    const n = countIn(counts, span);
    if (n > 0 && (!best || n > best.n)) best = { span, n };
  }
  return best;
}

/** The last trip that had begun by `today`. */
function lastTrip(trips: readonly TripSpan[], today: IsoDate): TripSpan | null {
  let best: TripSpan | null = null;
  for (const t of trips) if (t.startDate && t.endDate && t.startDate <= today && t.endDate >= t.startDate && (!best || t.startDate > best.startDate)) best = t;
  return best;
}

/**
 * Four shortcuts at most, under the calendar, for the precision on screen:
 * the latest units, the busiest one the Winnow's counts name, the whole
 * library, and the last trip of Trips. One that has nothing behind it is not
 * offered, and the same days are never offered twice.
 */
export function shortcuts({ template, precision, shown, today, weekStart = 1, counts, known, first, trips }: ShortcutsInput): Shortcut[] {
  const out: Shortcut[] = [];
  const put = (label: string, span: Span, title?: string, at: Precision = precision) => {
    if (!out.some((s) => s.from === span.from && s.to === span.to)) out.push({ label, ...span, precision: at, ...(title ? { title } : {}) });
  };
  const unit = (iso: IsoDate) => unitOf(iso, precision, weekStart);
  const year = yearOf(today);
  if (precision === 'day') {
    put('Today', unit(today));
    put('Yesterday', unit(addDays(today, -1)!));
    if (counts && template === 'onThisDay') {
      // The day of the last month whose past years hold the most — years first, then files.
      const oldest = first ? yearOf(first) : year;
      const years = Array.from({ length: Math.max(0, year - oldest) }, (_, i) => year - 1 - i);
      if (years.length && years.every(known)) {
        let best: { day: IsoDate; years: number; n: number } | null = null;
        for (let i = 0; i < 31; i++) {
          const day = addDays(today, -i)!;
          let held = 0;
          let n = 0;
          for (const y of years) {
            const c = counts.get(`${y}${day.slice(4)}`) ?? 0;
            if (c) held++;
            n += c;
          }
          if (held && (!best || held > best.years || (held === best.years && n > best.n))) best = { day, years: held, n };
        }
        if (best) put(`Busiest past: ${shortDay(best.day)}`, unit(best.day), `${files(best.n)} on a ${dayMonth(best.day)}, over ${best.years} past year${best.years === 1 ? '' : 's'}`);
      }
    } else if (counts && known(Number(shown.slice(0, 4)))) {
      const best = busiest(counts, monthSpan(shown).days.filter((d) => d <= today).map((d) => ({ from: d, to: d })));
      if (best) put(`Busiest: ${shortDay(best.span.from)}`, best.span, `${files(best.n)}, the most of the month shown`);
    }
  } else if (precision === 'week') {
    put('This week', unit(today));
    put('Last week', unit(addDays(today, -7)!));
    const start = addDays(today, -182)!;
    if (counts && known(yearOf(start)) && known(year)) {
      const weeks = Array.from({ length: 27 }, (_, i) => unit(addDays(start, i * 7)!)).filter((w) => w.from <= today);
      const best = busiest(counts, weeks);
      if (best) put(`Busiest: week ${weekNumber(best.span)}`, best.span, `${files(best.n)}, the most of the last six months`);
    }
  } else if (precision === 'month') {
    put('Last month', unit(`${shiftMonth(today.slice(0, 7), -1)}-01`));
    put('A year ago', unit(`${shiftMonth(today.slice(0, 7), -12)}-01`));
    const y = Number(shown.slice(0, 4));
    if (counts && known(y)) {
      const best = busiest(counts, monthsOfYear(y).filter((m) => m.from <= today));
      if (best) put(`Busiest: ${monthName(best.span.from).slice(0, 3)} ${y}`, best.span, `${files(best.n)}, the most of ${y}`);
    }
  } else if (precision === 'year') {
    put('This year', unit(today));
    put('Last year', unit(`${monthKey(year - 1, 1)}-01`));
  } else {
    put('Last 12 months', lastTwelve(today));
    // The last summer that ended: June to August.
    const summer = today > `${year}-08-31` ? year : year - 1;
    put(`Summer ${summer}`, { from: `${summer}-06-01`, to: `${summer}-08-31` }, 'June to August');
  }
  if (lockedPrecision(template)) return out.slice(0, MAX_SHORTCUTS);
  if ((precision === 'year' || precision === 'longer') && first && first < today) put('Everything', { from: first, to: today }, 'Every day your Winnow holds', 'longer');
  const trip = lastTrip(trips, today);
  if (trip) put(trip.name?.trim() || 'Last trip', { from: trip.startDate, to: trip.endDate }, 'Your last trip kept in Trips on this device', 'longer');
  return out.slice(0, MAX_SHORTCUTS);
}

const shortDay = (iso: IsoDate) => `${Number(iso.slice(8, 10))} ${monthName(iso).slice(0, 3)}`;
/** A week's number, read on its Thursday: a Sunday start belongs to the week it opens. */
export const weekNumber = (week: Span): number => isoWeek(addDays(week.from, 3) ?? week.from);

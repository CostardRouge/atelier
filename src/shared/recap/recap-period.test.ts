import { describe, expect, it } from 'vitest';
import { periodWords } from './recap-days';
import { aboutLine, createRecapDoc, defaultTitle, withPeriod, withRecap } from './recap-doc';
import { resolveRecap } from './recap-slots';
import { atPrecision, movePeriod, openingPeriod, precisionOf, precisionsOf, shortcuts, unitOf, weekNumber, weeksOf, type ShortcutsInput } from './recap-period';

const TODAY = '2026-12-13';

describe('the words of a period', () => {
  it('says as little as it takes', () => {
    expect(periodWords('2026-01-01', '2026-12-31')).toBe('2026');
    expect(periodWords('2024-01-01', '2026-12-31')).toBe('2024 → 2026');
    expect(periodWords('2026-11-01', '2026-11-30')).toBe('November 2026');
    expect(periodWords('2026-05-01', '2026-08-31')).toBe('May → Aug 2026');
    expect(periodWords('2025-11-01', '2026-01-31')).toBe('Nov 2025 → Jan 2026');
    expect(periodWords('2026-12-07', '2026-12-13')).toBe('7 → 13 Dec 2026');
    expect(periodWords('2026-11-30', '2026-12-06')).toBe('30 Nov → 6 Dec 2026');
    expect(periodWords('2025-12-29', '2026-01-04')).toBe('29 Dec 2025 → 4 Jan 2026');
    expect(periodWords('2026-11-04', '2026-11-04')).toBe('4 Nov 2026');
  });

  it('writes {period} on the picture, where {month} would name the first month alone', () => {
    const doc = withPeriod(createRecapDoc('nest', 'local', { now: 1 }), { from: '2026-01-01', to: '2026-12-31' });
    expect(doc.heading.text).toBe('{period}');
    expect(resolveRecap(doc).vars.period).toBe('2026');
    expect(aboutLine(doc)).toBe('2026');
    expect(defaultTitle(doc)).toBe('Nest · 2026');
  });

  it('moves a title that says one month to the period, once it is longer than one', () => {
    const old = withRecap(createRecapDoc('dump', 'local', { now: 1 }), { heading: { text: '{month}', show: true } });
    expect(withPeriod(old, { from: '2026-10-01', to: '2026-10-31' }).heading.text).toBe('{month}');
    expect(withPeriod(old, { from: '2026-10-01', to: '2026-12-31' }).heading.text).toBe('{period}');
    const own = withRecap(old, { heading: { text: 'Tasmania', show: true } });
    expect(withPeriod(own, { from: '2026-01-01', to: '2026-12-31' }).heading.text).toBe('Tasmania');
  });
});

describe('the precision', () => {
  it('is locked by a template named after its span', () => {
    expect(precisionsOf('month')).toEqual(['month']);
    expect(precisionsOf('week')).toEqual(['week']);
    expect(precisionsOf('onThisDay')).toEqual(['day']);
    expect(precisionsOf('wrapped')).toEqual(['month', 'year', 'longer']);
    expect(precisionsOf('nest')).toHaveLength(5);
  });

  it('is read back from a period', () => {
    const all = precisionsOf('dump');
    expect(precisionOf({ from: '2026-01-01', to: '2026-12-31' }, all)).toBe('year');
    expect(precisionOf({ from: '2026-05-01', to: '2026-08-31' }, all)).toBe('month');
    expect(precisionOf({ from: '2025-11-01', to: '2026-01-31' }, all)).toBe('longer');
    expect(precisionOf({ from: '2026-12-07', to: '2026-12-13' }, all)).toBe('week');
    expect(precisionOf({ from: '2026-12-03', to: '2026-12-05' }, all)).toBe('day');
    expect(precisionOf({ from: '2026-12-03', to: '2026-12-05' }, precisionsOf('wrapped'))).toBe('longer');
  });

  it('opens on the one used last, else on the template’s own', () => {
    expect(openingPeriod('nest', null, TODAY)).toEqual({ precision: 'year', span: { from: '2026-01-01', to: '2026-12-31' } });
    expect(openingPeriod('nest', 'week', TODAY)).toEqual({ precision: 'week', span: { from: '2026-11-30', to: '2026-12-06' } });
    expect(openingPeriod('dump', null, TODAY).span).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(openingPeriod('dump', 'longer', TODAY).span).toEqual({ from: '2025-12-14', to: TODAY });
    // Not offered by this template: its own.
    expect(openingPeriod('wrapped', 'day', TODAY).precision).toBe('year');
    expect(openingPeriod('wrapped', null, '2027-01-05').span.from).toBe('2026-01-01');
    expect(openingPeriod('week', null, TODAY).span.from).toBe('2026-12-07');
    expect(openingPeriod('onThisDay', null, TODAY).span.from).toBe(TODAY);
  });

  it('changes around the pick’s last day, never past today', () => {
    expect(atPrecision({ from: '2026-01-01', to: '2026-12-31' }, 'month', TODAY)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(atPrecision({ from: '2026-11-01', to: '2026-11-30' }, 'year', TODAY)).toEqual({ from: '2026-01-01', to: '2026-12-31' });
    expect(atPrecision({ from: '2026-01-01', to: '2026-12-31' }, 'longer', TODAY)).toEqual({ from: '2026-01-01', to: TODAY });
  });
});

describe('the title’s lists', () => {
  it('take the pick along: the same day, week and months', () => {
    expect(movePeriod(unitOf(TODAY, 'day'), 'day', '2026-12', 2024, 12, TODAY).from).toBe('2024-12-13');
    expect(movePeriod(unitOf('2026-10-31', 'day'), 'day', '2026-10', 2026, 2, TODAY).from).toBe('2026-02-28');
    expect(movePeriod({ from: '2026-05-01', to: '2026-08-31' }, 'month', '2026-05', 2025, 5, TODAY)).toEqual({ from: '2025-05-01', to: '2025-08-31' });
    expect(movePeriod(unitOf('2026-11-01', 'month'), 'month', '2026-11', 2026, 7, TODAY)).toEqual({ from: '2026-07-01', to: '2026-07-31' });
    expect(movePeriod(unitOf(TODAY, 'year'), 'year', '2026-01', 2023, 1, TODAY)).toEqual({ from: '2023-01-01', to: '2023-12-31' });
  });

  it('keep a week that began in the month before the first of the month shown', () => {
    // 26 Oct → 1 Nov, seen from November: December's first week, not its last.
    expect(movePeriod({ from: '2026-10-26', to: '2026-11-01' }, 'week', '2026-11', 2026, 12, TODAY).from).toBe('2026-11-30');
  });

  it('never pass today', () => {
    expect(movePeriod(unitOf('2025-12-30', 'day'), 'day', '2025-12', 2026, 12, TODAY).from).toBe(TODAY);
    expect(movePeriod({ from: '2025-10-01', to: '2025-12-31' }, 'month', '2025-10', 2026, 10, '2026-11-05')).toEqual({ from: '2026-10-01', to: '2026-11-30' });
  });

  it('list the weeks that touch a month', () => {
    const weeks = weeksOf('2026-12');
    expect(weeks[0]).toEqual({ from: '2026-11-30', to: '2026-12-06' });
    expect(weeks).toHaveLength(5);
    expect(weekNumber(weeks[0])).toBe(49);
    expect(weekNumber(weeksOf('2026-12', 0)[0])).toBe(49);
  });
});

describe('the shortcuts', () => {
  const counts = new Map([
    ['2026-12-05', 40],
    ['2026-12-11', 9],
    ['2026-08-12', 300],
    ['2026-07-01', 120],
    ['2024-11-29', 80],
    ['2023-11-29', 5],
    ['2024-12-10', 200],
  ]);
  const ask = (over: Partial<ShortcutsInput>) =>
    shortcuts({ template: 'dump', precision: 'month', shown: '2026-12', today: TODAY, counts, known: () => true, first: '2023-03-04', trips: [], ...over }).map((s) => s.label);
  const trip = { name: 'Norway', startDate: '2026-10-03', endDate: '2026-10-21' };

  it('follow the precision', () => {
    expect(ask({ precision: 'day' })).toEqual(['Today', 'Yesterday', 'Busiest: 5 Dec']);
    expect(ask({ precision: 'week' })).toEqual(['This week', 'Last week', 'Busiest: week 33']);
    expect(ask({ precision: 'month' })).toEqual(['Last month', 'A year ago', 'Busiest: Aug 2026']);
    expect(ask({ precision: 'year' })).toEqual(['This year', 'Last year', 'Everything']);
    expect(ask({ precision: 'longer', trips: [trip] })).toEqual(['Last 12 months', 'Summer 2026', 'Everything', 'Norway']);
  });

  it('say nothing the counts do not say', () => {
    expect(ask({ precision: 'month', counts: null, first: null })).toEqual(['Last month', 'A year ago']);
    expect(ask({ precision: 'month', known: () => false })).toEqual(['Last month', 'A year ago']);
    expect(ask({ precision: 'longer', counts: null, first: null })).toEqual(['Last 12 months', 'Summer 2026']);
  });

  it('give a locked template its own, and never a trip', () => {
    // Two past years beat one with more files.
    expect(ask({ template: 'onThisDay', precision: 'day', trips: [trip] })).toEqual(['Today', 'Yesterday', 'Busiest past: 29 Nov']);
    expect(ask({ template: 'month', trips: [trip] })).toEqual(['Last month', 'A year ago', 'Busiest: Aug 2026']);
  });

  it('take the last trip that began, and a trip lands on a longer period', () => {
    const all = shortcuts({ template: 'nest', precision: 'month', shown: '2026-12', today: TODAY, counts: null, known: () => false, first: null, trips: [{ name: 'Next', startDate: '2027-01-02', endDate: '2027-01-09' }, trip, { name: 'Old', startDate: '2025-01-02', endDate: '2025-01-09' }] });
    expect(all[all.length - 1]).toMatchObject({ label: 'Norway', from: '2026-10-03', to: '2026-10-21', precision: 'longer' });
  });
});

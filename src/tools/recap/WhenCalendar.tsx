import { useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { periodWords } from '../../shared/recap/recap-days';
import type { RecapTemplate } from '../../shared/recap/recap-doc';
import {
  PRECISION_LABEL,
  atPrecision,
  countIn,
  daysIn,
  lockedPrecision,
  monthsOfYear,
  movePeriod,
  precisionOf,
  precisionsOf,
  shortcuts,
  unitOf,
  weekNumber,
  weeksOf,
  type Precision,
  type Shortcut,
  type Span,
} from '../../shared/recap/recap-period';
import { MAX_SECOND_DAYS } from '../../shared/recap/recap-slots';
import type { TripSpan } from '../../shared/recap/recap-suggest';
import { todayIso } from '../../shared/roadtrip/trip-days';
import type { WinnowClient } from '../../shared/sources/winnow/client';
import { shiftMonth } from '../../shared/sources/winnow/month';
import { Icons } from '../../shared/ui/icons';
import { CalendarGrid, CalendarList, MONTH_NAMES, busyClass, walkDays, yearsOffered } from '../../shared/ui/MonthCalendar';
import Segmented from '../../shared/ui/Segmented';
import { useDayCounts } from './use-day-counts';

/** What a recap is about, as the calendar edits it. */
export interface When {
  anchor: string;
  range: { from: string; to: string } | null;
}

/** A period as the recap keeps it: its first day alone for a template locked to a span. */
export const whenOf = (template: RecapTemplate, span: Span): When => ({ anchor: span.from, range: lockedPrecision(template) ? null : { from: span.from, to: span.to } });

const COUNT = (n: number) => n.toLocaleString('en-GB');
/** The years listed at most: a file misdated 1980 must not ask for forty of them. */
const YEARS_BACK = 25;
const short = (key: string) => MONTH_NAMES[Number(key.slice(5, 7)) - 1].slice(0, 3);
const dayOf = (iso: string) => `${Number(iso.slice(8, 10))} ${short(iso)}`;

/** A unit of the calendar: one press takes it, a drag the run from it. */
function Unit({ span, state, disabled, label, tab, className, onPick, children }: { span: Span; state: 'off' | 'in' | 'end'; disabled: boolean; label: string; tab: boolean; className: string; onPick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      data-from={span.from}
      data-to={span.to}
      disabled={disabled}
      tabIndex={tab ? 0 : -1}
      aria-pressed={state !== 'off'}
      aria-label={label}
      onClick={onPick}
      className={`relative rounded-lg border text-left cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-default ${
        state === 'end' ? 'bg-ink border-ink text-paper' : state === 'in' ? 'bg-accent-wash border-accent text-ink' : 'bg-paper border-line text-ink enabled:hover:border-accent'
      } ${className}`}
    >
      {children}
    </button>
  );
}

/** How full a unit is beside the others on screen. */
function Meter({ part, className = '' }: { part: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`block h-1 rounded-full bg-line-strong overflow-hidden ${className}`}>
      <span className="block h-full bg-accent" style={{ width: `${Math.round(Math.min(1, part) * 100)}%` }} />
    </span>
  );
}

/**
 * The recap's WHEN (the new-recap window's lab, his pick of 2026-12-13: the
 * calendar to scale). Its cells are the units of a PRECISION — days, weeks,
 * months, years — one press takes one, a drag takes the run; *Longer* is two
 * dates, or the first month then the last. A template named after its span is
 * locked to it and shows no choice. The title is the setting: its month and
 * year are lists, and the pick follows them. Under the grid, the shortcuts of
 * the precision (`recap-period.ts`), from the Winnow's counts and the trips
 * kept on this device. Used by the new-recap window and the inspector alike.
 */
export default function WhenCalendar({
  template,
  when,
  onChange,
  client,
  trips = [],
  question,
  weekStart = 1,
  kept = null,
  onPrecision,
}: {
  template: RecapTemplate;
  when: When;
  /** `done`: the pick is complete (a popover closes). */
  onChange: (when: When, done: boolean) => void;
  client: WinnowClient | null;
  trips?: readonly TripSpan[];
  /** Asked beside the count («Which month»); none where the place already says it. */
  question?: string;
  weekStart?: 0 | 1;
  /** The precision to open on, when it is not the one the period reads as. */
  kept?: Precision | null;
  onPrecision?: (precision: Precision) => void;
}) {
  const today = todayIso();
  const thisYear = Number(today.slice(0, 4));
  const locked = lockedPrecision(template);
  const offered = precisionsOf(template);
  const value: Span = useMemo(() => (locked ? unitOf(when.anchor, locked, weekStart) : (when.range ?? unitOf(when.anchor, 'month'))), [locked, when, weekStart]);
  const [precision, setPrecision] = useState<Precision>(() => (kept && offered.includes(kept) ? kept : precisionOf(value, offered, weekStart)));
  const monthOf = (span: Span) => (span.to > today ? (span.from > today ? span.from : today) : span.to).slice(0, 7);
  // The month (or the year) on screen: the pick's, until the arrows of *Longer* turn the page without it.
  const [shown, setShown] = useState(() => monthOf(value));
  // *Longer*, between its two presses: the first month.
  const [first, setFirst] = useState<Span | null>(null);
  // A drag under way: the run it covers, drawn and counted before it is taken.
  const [dragged, setDragged] = useState<Span | null>(null);
  const span = dragged ?? first ?? value;
  const byMonth = precision === 'day' || precision === 'week';
  const page = precision === 'month' || precision === 'year' ? span.from.slice(0, 7) : shown;
  const pageYear = Number(page.slice(0, 4));

  // The years whose counts are read, the one on screen first.
  const [oldest, setOldest] = useState<number | null>(null);
  const wanted = useMemo(() => {
    const list = [pageYear];
    if (precision === 'week') list.push(pageYear - 1, pageYear + 1, thisYear, thisYear - 1);
    for (let y = Number(value.to.slice(0, 4)); y >= Number(value.from.slice(0, 4)); y--) list.push(y);
    if (precision === 'year' || precision === 'longer' || template === 'onThisDay') for (let y = thisYear; y >= Math.max(oldest ?? thisYear, thisYear - YEARS_BACK); y--) list.push(y);
    return [...new Set(list)].filter((y) => y <= thisYear && y >= (oldest ?? 0));
  }, [pageYear, precision, thisYear, value, template, oldest]);
  const { counts, bounds, known, busy } = useDayCounts(client, wanted);
  const from = bounds ? Number(bounds.from.slice(0, 4)) : null;
  if (from !== oldest) setOldest(from);

  const run = (a: Span, b: Span): Span => (a.from <= b.from ? { from: a.from, to: b.to } : { from: b.from, to: a.to });
  const canDrag = !locked && precision !== 'longer';
  const shift = useRef(false);
  const take = (next: Span, done: boolean, at: Precision = precision) => {
    setFirst(null);
    setDragged(null);
    if (at !== precision) {
      setPrecision(at);
      onPrecision?.(at);
    }
    onChange(whenOf(template, next), done);
  };
  const pick = (unit: Span) => {
    // Shift takes the run from the pick: the drag, for a keyboard and a hand that would rather press twice.
    if (precision !== 'longer') return take(canDrag && shift.current ? run(value, unit) : unit, true);
    if (!first) return setFirst(unit);
    take(first.from <= unit.from ? { from: first.from, to: unit.to } : { from: unit.from, to: first.to }, true);
  };
  const changePrecision = (next: Precision) => {
    const moved = atPrecision(value, next, today, weekStart);
    setPrecision(next);
    onPrecision?.(next);
    setFirst(null);
    setShown(monthOf(moved));
    onChange(whenOf(template, moved), false);
  };
  /** The title's lists and arrows: the pick goes with them, except in *Longer* where its two ends may lie in two years. */
  const goTo = (key: string) => {
    let to = key;
    if (bounds && to < bounds.from.slice(0, 7)) to = bounds.from.slice(0, 7);
    if (to > today.slice(0, 7)) to = today.slice(0, 7);
    setShown(to);
    if (precision === 'longer') return;
    take(movePeriod(value, precision, shown, Number(to.slice(0, 4)), Number(to.slice(5, 7)), today, weekStart), false);
  };
  const useShortcut = (s: Shortcut) => {
    setShown(monthOf(s));
    take({ from: s.from, to: s.to }, true, s.precision);
  };

  // ---- a drag takes the run of units it crosses -------------------------------------
  const drag = useRef<{ id: number; start: Span; at: Span; moved: boolean } | null>(null);
  const unitUnder = (x: number, y: number, inside: HTMLElement): Span | null => {
    const el = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-from]');
    return el && inside.contains(el) && !el.disabled ? { from: el.dataset.from!, to: el.dataset.to! } : null;
  };
  const dragProps = canDrag
    ? {
        onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
          if (e.button > 0) return;
          const unit = unitUnder(e.clientX, e.clientY, e.currentTarget);
          drag.current = unit ? { id: e.pointerId, start: unit, at: unit, moved: false } : null;
        },
        onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const unit = unitUnder(e.clientX, e.clientY, e.currentTarget);
          if (!unit || unit.from === d.at.from) return;
          // From the second unit on, the pointer is the grid's: let go outside it, the run is still taken.
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
          d.at = unit;
          d.moved = true;
          setDragged(run(d.start, unit));
        },
        onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
          const d = drag.current;
          drag.current = null;
          // One unit alone is a press, and its click takes it.
          if (d && d.id === e.pointerId && d.moved) take(run(d.start, d.at), true);
        },
        onPointerCancel: () => {
          drag.current = null;
          setDragged(null);
        },
      }
    : {};

  // ---- what it says -----------------------------------------------------------------
  const days = daysIn({ from: span.from, to: span.to > today && span.from <= today ? today : span.to });
  const spanYears = Array.from({ length: Number(span.to.slice(0, 4)) - Number(span.from.slice(0, 4)) + 1 }, (_, i) => Number(span.from.slice(0, 4)) + i).filter((y) => y <= thisYear && (from === null || y >= from));
  const counted = counts && spanYears.every(known) ? countIn(counts, span) : null;
  const said =
    template === 'onThisDay'
      ? 'and the same day before'
      : `${COUNT(days)} day${days === 1 ? '' : 's'}${counted !== null ? ` · ${COUNT(counted)} file${counted === 1 ? '' : 's'}` : client && spanYears.some(busy) ? ' · counting…' : ''}`;
  const offers = shortcuts({ template, precision, shown: page, today, weekStart, counts, known, first: bounds?.from ?? null, trips });

  const stateOf = (unit: Span): 'off' | 'in' | 'end' => {
    if (unit.to < span.from || unit.from > span.to) return 'off';
    return unit.from <= span.from || unit.to >= span.to ? 'end' : 'in';
  };
  const filesOf = (unit: Span) => (counts && known(Number(unit.from.slice(0, 4))) && known(Math.min(thisYear, Number(unit.to.slice(0, 4)))) ? countIn(counts, unit) : null);
  const named = (label: string, n: number | null) => `${label}${n === null ? '' : `, ${n ? `${COUNT(n)} files` : 'nothing'}`}`;

  // ---- the title --------------------------------------------------------------------
  const years = yearsOffered(page, today, bounds);
  const minKey = bounds?.from.slice(0, 7) ?? null;
  const monthList = (key: string) => (
    <CalendarList scale="title" aria-label="Month" value={key.slice(5, 7)} onChange={(e) => goTo(`${key.slice(0, 4)}-${e.target.value}`)}>
      {MONTH_NAMES.map((name, i) => {
        const m = String(i + 1).padStart(2, '0');
        const k = `${key.slice(0, 4)}-${m}`;
        return (
          <option key={m} value={m} disabled={k > today.slice(0, 7) || Boolean(minKey && k < minKey)}>
            {name}
          </option>
        );
      })}
    </CalendarList>
  );
  const yearList = (
    <CalendarList scale="title" aria-label="Year" value={page.slice(0, 4)} onChange={(e) => goTo(`${e.target.value}-${page.slice(5, 7)}`)}>
      {years.map((y) => (
        <option key={y} value={String(y)}>
          {y}
        </option>
      ))}
    </CalendarList>
  );
  const one = unitOf(span.from, precision, weekStart).to >= span.to;
  // Dropped where the calendar is narrow: the picked cell already says it, and the two lists must hold on one line.
  const word = 'whitespace-nowrap @max-[26rem]:hidden';
  const title =
    precision === 'day' ? (
      <>
        <span className={word}>{one ? Number(span.from.slice(8, 10)) : `${Number(span.from.slice(8, 10))} → ${Number(span.to.slice(8, 10))}`}</span>
        {monthList(page)}
        {yearList}
      </>
    ) : precision === 'week' ? (
      <>
        <span className={word}>{one ? `Week ${weekNumber(span)}` : `Weeks ${weekNumber(span)} → ${weekNumber(unitOf(span.to, 'week', weekStart))}`}</span>
        {monthList(page)}
        {yearList}
      </>
    ) : precision === 'month' ? (
      <>
        {one ? monthList(page) : <span className="whitespace-nowrap">{`${short(span.from)} → ${short(span.to)}`}</span>}
        {yearList}
      </>
    ) : precision === 'year' && !one ? (
      <span>{`${span.from.slice(0, 4)} → ${span.to.slice(0, 4)}`}</span>
    ) : (
      yearList
    );
  const step = byMonth ? 1 : 12;
  const stepWord = byMonth ? 'month' : 'year';
  const before = shiftMonth(page, -step);
  const after = shiftMonth(page, step);
  const arrow = 'w-10 h-10 pointer-coarse:w-11 pointer-coarse:h-11 shrink-0 grid place-items-center rounded-lg border border-line bg-paper-2 text-ink-soft cursor-pointer enabled:hover:border-accent disabled:opacity-30 disabled:cursor-default';

  // ---- the grid ---------------------------------------------------------------------
  const grid = (() => {
    if (precision === 'day')
      return <CalendarGrid month={page} counts={known(pageYear) ? counts : null} busy={Boolean(client) && busy(pageYear)} picked={span} today={today} onPick={(iso) => pick({ from: iso, to: iso })} size="roomy" />;
    if (precision === 'week') {
      const weeks = weeksOf(page, weekStart);
      const held = weeks.map(filesOf);
      const most = Math.max(1, ...held.map((n) => n ?? 0));
      const focus = Math.max(0, weeks.findIndex((w) => stateOf(w) !== 'off'));
      return (
        <div role="group" aria-label="Weeks of the month" onKeyDown={(e) => walkDays(e, 1)} className={`flex flex-col gap-1 ${client && busy(pageYear) ? busyClass : ''}`}>
          {weeks.map((w, i) => (
            <Unit key={w.from} span={w} state={stateOf(w)} disabled={w.from > today} tab={i === focus} label={named(`Week ${weekNumber(w)}, ${periodWords(w.from, w.to)}`, held[i])} onPick={() => pick(w)} className="min-h-11 px-2.5 flex items-center gap-2.5 text-sm">
              <span className="flex-none w-8 font-mono text-xs opacity-70">W{weekNumber(w)}</span>
              <span className="flex-1 min-w-0 truncate font-medium">
                {dayOf(w.from)} → {dayOf(w.to)}
              </span>
              {held[i] !== null && (
                <>
                  <Meter part={held[i]! / most} className="flex-none w-16 @max-[26rem]:w-10" />
                  <span className="flex-none min-w-8 text-right font-mono text-xs tabular-nums">{COUNT(held[i]!)}</span>
                </>
              )}
            </Unit>
          ))}
        </div>
      );
    }
    if (precision === 'year') {
      const oldestShown = Math.max(from ?? thisYear - 5, thisYear - YEARS_BACK);
      const list = Array.from({ length: Math.max(1, thisYear - oldestShown + 1) }, (_, i) => thisYear - i).map((y) => unitOf(`${y}-01-01`, 'year'));
      // A year the library holds nothing of is not a choice — unless it is the pick.
      const units = list.filter((u) => filesOf(u) !== 0 || stateOf(u) !== 'off');
      const held = units.map(filesOf);
      const most = Math.max(1, ...held.map((n) => n ?? 0));
      const many = units.length > 6;
      const focus = Math.max(0, units.findIndex((u) => stateOf(u) !== 'off'));
      return (
        <div role="group" aria-label="Years" onKeyDown={(e) => walkDays(e, many ? 3 : 2)} className={`grid gap-1 ${many ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {units.map((u, i) => (
            <Unit key={u.from} span={u} state={stateOf(u)} disabled={false} tab={i === focus} label={named(u.from.slice(0, 4), held[i])} onPick={() => pick(u)} className={`${many ? 'min-h-[3.9rem]' : 'min-h-[5.5rem]'} px-2.5 pt-2 pb-4 flex flex-col`}>
              <span className={`${many ? 'text-lg' : 'text-2xl'} font-medium leading-tight`}>{u.from.slice(0, 4)}</span>
              {held[i] !== null && (
                <>
                  <span className="font-mono text-xs opacity-75 tabular-nums">{COUNT(held[i]!)} files</span>
                  <Meter part={held[i]! / most} className="absolute left-2.5 right-2.5 bottom-1.5" />
                </>
              )}
            </Unit>
          ))}
        </div>
      );
    }
    const months = monthsOfYear(pageYear);
    const held = months.map(filesOf);
    const most = Math.max(1, ...held.map((n) => n ?? 0));
    const focus = Math.max(0, months.findIndex((m) => stateOf(m) !== 'off'));
    return (
      <div role="group" aria-label="Months of the year" onKeyDown={(e) => walkDays(e, 4)} className={`grid grid-cols-4 gap-1 ${client && busy(pageYear) ? busyClass : ''}`}>
        {months.map((m, i) => (
          <Unit key={m.from} span={m} state={stateOf(m)} disabled={m.from > today} tab={i === focus} label={named(periodWords(m.from, m.to), m.from > today ? null : held[i])} onPick={() => pick(m)} className="min-h-[3.9rem] px-2.5 pt-2 pb-3.5 flex flex-col @max-[26rem]:px-2">
            <span className="text-sm font-medium">{short(m.from)}</span>
            {held[i] !== null && m.from <= today && (
              <>
                <span className="font-mono text-xs opacity-75 tabular-nums">{COUNT(held[i]!)}</span>
                <Meter part={held[i]! / most} className="absolute left-2.5 right-2.5 bottom-1.5 @max-[26rem]:left-2 @max-[26rem]:right-2" />
              </>
            )}
          </Unit>
        ))}
      </div>
    );
  })();

  const setEnd = (end: 'from' | 'to', iso: string) => {
    if (!iso || iso > today) return;
    const next = { from: value.from, to: value.to > today ? today : value.to, [end]: iso };
    setShown(iso.slice(0, 7));
    take(end === 'from' ? { from: iso, to: next.to < iso ? iso : next.to } : { from: next.from > iso ? iso : next.from, to: iso }, false);
  };
  const dateField = (end: 'from' | 'to', label: string, day: string) => (
    <label className="min-w-0 flex flex-col justify-center min-h-14 px-3.5 py-2 [&+&]:border-l border-line-strong focus-within:bg-surface">
      <span className="text-xs text-muted">{label}</span>
      <input type="date" value={day} min={bounds?.from} max={today} onChange={(e) => setEnd(end, e.target.value)} className="w-full min-w-0 p-0 border-0 bg-transparent text-base text-ink focus:outline-none" />
    </label>
  );

  return (
    <div className="@container">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          {question && <span className="text-sm font-semibold">{question}</span>}
          <span className="font-mono text-xs text-muted tabular-nums" aria-live="polite">
            {said}
          </span>
        </div>
        {!locked && <Segmented<Precision> fill label="Precision" value={precision} onChange={changePrecision} options={offered.map((p) => ({ id: p, label: PRECISION_LABEL[p] }))} className="[&>button]:px-1.5" />}
        {precision === 'longer' && (
          <div className="grid grid-cols-2 rounded-control border border-line-strong bg-paper-2 overflow-hidden">
            {dateField('from', 'From', span.from)}
            {dateField('to', 'To', first ? first.to : value.to > today ? today : value.to)}
          </div>
        )}
        <div className="flex items-center gap-1.5 min-h-11">
          <button type="button" aria-label={`The ${stepWord} before`} onClick={() => goTo(before)} disabled={Boolean(minKey && (byMonth ? before < minKey : before.slice(0, 4) < minKey.slice(0, 4)))} className={arrow}>
            {Icons.back}
          </button>
          <span className="flex-1 min-w-0 flex items-center justify-center gap-1.5 text-lg @max-[26rem]:text-base font-semibold tracking-tight">{title}</span>
          <button type="button" aria-label={`The ${stepWord} after`} onClick={() => goTo(after)} disabled={byMonth ? after > today.slice(0, 7) : after.slice(0, 4) > today.slice(0, 4)} className={arrow}>
            {Icons.forward}
          </button>
        </div>
        {/* A finger drags across the cells; only a list of weeks, whose run goes down the page, keeps it from scrolling. */}
        <div {...dragProps} onClickCapture={(e) => (shift.current = e.shiftKey)} className={canDrag ? `select-none ${precision === 'week' ? 'touch-none' : 'touch-pan-y'}` : ''}>
          {grid}
        </div>
        {offers.length > 0 && (
          <div role="group" aria-label="Shortcuts" className="flex flex-wrap gap-1.5">
            {offers.map((s) => {
              const on = s.from === value.from && s.to === value.to;
              return (
                <button
                  key={s.label}
                  type="button"
                  title={s.title}
                  aria-pressed={on}
                  onClick={() => useShortcut(s)}
                  className={`h-[2.125rem] pointer-coarse:h-11 max-w-[13rem] truncate px-3 rounded-full border text-xs cursor-pointer transition-colors ${on ? 'bg-ink border-ink text-paper' : 'bg-transparent border-line-strong text-ink hover:border-accent'}`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        )}
        {!locked && <p className="m-0 text-xs text-muted">{precision === 'longer' ? (first ? 'Now the last month' : 'Two clicks: the first month, then the last') : `Drag across several ${precision}s to take them all`}</p>}
        {template === 'second' && days > 62 && (
          <p className="m-0 text-xs text-warn">{days > MAX_SECOND_DAYS ? `One second a day stops at its first ${MAX_SECOND_DAYS} days` : `One second a day: a film of about ${Math.round(days / 60)} min`}</p>
        )}
      </div>
    </div>
  );
}

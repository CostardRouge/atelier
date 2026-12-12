import { useEffect, useMemo, useRef, useState } from 'react';
import type { WinnowClient } from '../../shared/sources/winnow/client';

/** Years asked for at once: the one on screen first, the others behind it. */
const AT_ONCE = 2;

interface Store {
  client: WinnowClient;
  stop: AbortController;
  /** A year's files per day; null when the instance did not answer. */
  years: Map<number, ReadonlyMap<string, number> | null>;
  asking: Set<number>;
  bounds: { from: string; to: string } | null;
}

export interface DayCounts {
  /** Files per day, over every year in hand; null with no Winnow. */
  counts: ReadonlyMap<string, number> | null;
  /** The oldest and newest day the library holds, once it has answered. */
  bounds: { from: string; to: string } | null;
  known: (year: number) => boolean;
  /** Being asked for, or about to be. */
  busy: (year: number) => boolean;
}

/**
 * A Winnow's files per day, asked a YEAR at a time and once each while the
 * calendar lives: a month, a week, a year and their «busiest» all read the
 * same answers. `wanted` is in order of need.
 */
export function useDayCounts(client: WinnowClient | null, wanted: readonly number[]): DayCounts {
  const store = useRef<Store | null>(null);
  const [version, setVersion] = useState(0);
  const want = useRef(wanted);
  want.current = wanted;
  const pump = useRef(() => {});
  pump.current = () => {
    const s = store.current;
    if (!s || s.stop.signal.aborted) return;
    for (const year of want.current) {
      if (s.asking.size >= AT_ONCE) return;
      if (s.years.has(year) || s.asking.has(year)) continue;
      s.asking.add(year);
      const done = (counts: ReadonlyMap<string, number> | null) => {
        if (s.stop.signal.aborted) return;
        s.asking.delete(year);
        s.years.set(year, counts);
        setVersion((v) => v + 1);
        pump.current();
      };
      s.client.calendar(`${year}-01-01`, `${year}-12-31`, {}, s.stop.signal).then(
        (cal) => {
          if (cal.bounds) s.bounds = { from: cal.bounds.min.slice(0, 10), to: cal.bounds.max.slice(0, 10) };
          done(new Map(cal.days.map((d) => [d.date, d.count])));
        },
        () => done(null),
      );
    }
  };
  useEffect(() => {
    store.current = client ? { client, stop: new AbortController(), years: new Map(), asking: new Set(), bounds: null } : null;
    setVersion((v) => v + 1);
    pump.current();
    return () => store.current?.stop.abort();
  }, [client]);
  const key = wanted.join(',');
  useEffect(() => pump.current(), [key]);

  return useMemo(() => {
    const s = store.current;
    const counts = s ? new Map<string, number>() : null;
    if (s && counts) for (const year of s.years.values()) if (year) for (const [day, n] of year) counts.set(day, n);
    return {
      counts,
      bounds: s?.bounds ?? null,
      known: (year) => Boolean(s?.years.get(year)),
      busy: (year) => Boolean(s && !s.years.has(year)),
    };
    // `version` moves with every answer.
  }, [version]);
}

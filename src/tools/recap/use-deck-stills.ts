import { useEffect, useRef, useState } from 'react';

/**
 * Stills of the few pictures around the one Develop's sheet has open — what
 * its deck draws in the slot a swipe reveals, and under the canvas of a
 * picture just paged to until it has decoded (`DevelopSheet`'s `SheetDeck`).
 *
 * `read` answers from what is ALREADY in hand (a kept print, a file of this
 * visit) and never fetches: a neighbour nobody opens must not cost a proxy,
 * let alone a RAW's original. A picture with nothing in hand has no still,
 * and its slot says its name.
 *
 * Each File is kept while its key is asked for, so the picture a page lands
 * on shows the very still its slot showed — the same object, the same URL,
 * no seam — and is let go once the deck has moved past it.
 */
export function useDeckStills(keys: readonly (string | null)[], read: (key: string) => Promise<File | null>): (key: string | null) => File | null {
  const held = useRef(new Map<string, File>());
  const [, redraw] = useState(0);
  const reader = useRef(read);
  reader.current = read;
  const want = keys.filter((k): k is string => Boolean(k)).join('\u0000');
  useEffect(() => {
    let alive = true;
    const list = want ? want.split('\u0000') : [];
    for (const key of [...held.current.keys()]) if (!list.includes(key)) held.current.delete(key);
    for (const key of list) {
      if (held.current.has(key)) continue;
      void reader
        .current(key)
        .catch(() => null)
        .then((file) => {
          if (!alive || !file || held.current.has(key)) return;
          held.current.set(key, file);
          redraw((n) => n + 1);
        });
    }
    return () => {
      alive = false;
    };
  }, [want]);
  return (key) => (key ? (held.current.get(key) ?? null) : null);
}

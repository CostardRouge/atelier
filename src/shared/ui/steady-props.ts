/**
 * When a big child need NOT render again because its host did (`steady-host.tsx`, performance.md
 * Rule 10). Pure: the host hands the child its callbacks as proxies to the latest ones and an
 * element prop as a slot, so what is left to compare is data.
 *
 * Two hands of props are the same when they hold the same keys and, key by key:
 * - the same value (`Object.is`);
 * - or two functions — the host calls the LATEST through a proxy, so a new closure changes nothing
 *   the child can see (a callback that appears or goes away still counts);
 * - or two arrays of the same length holding the same values — a `useState` tuple handed as one
 *   prop is new on every render of its owner, its two halves are not.
 */
export function sameHandedProps(a: Readonly<Record<string, unknown>>, b: Readonly<Record<string, unknown>>): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) {
    if (!(key in b)) return false;
    if (!sameHanded(a[key], b[key])) return false;
  }
  return true;
}

function sameHanded(x: unknown, y: unknown): boolean {
  if (Object.is(x, y)) return true;
  if (typeof x === 'function' && typeof y === 'function') return true;
  if (Array.isArray(x) && Array.isArray(y)) {
    if (x.length !== y.length) return false;
    for (let i = 0; i < x.length; i++) if (!Object.is(x[i], y[i])) return false;
    return true;
  }
  return false;
}

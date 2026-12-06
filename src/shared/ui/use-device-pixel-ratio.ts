import { useEffect, useState } from 'react';

const read = () => (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);

/**
 * The screen's device pixel ratio, kept current: it changes when the window
 * moves to another display (a Retina laptop beside a 1× monitor) or the page
 * is zoomed, and a stage's 1:1 (`onePixelZoom`) is measured in it. A media
 * query on the ratio it last read fires once when that stops being true, and
 * is set again on the new one.
 */
export function useDevicePixelRatio(): number {
  const [dpr, setDpr] = useState(read);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(`(resolution: ${dpr}dppx)`);
    const changed = () => setDpr(read());
    query.addEventListener('change', changed);
    // A change between the first render and this effect.
    if (read() !== dpr) changed();
    return () => query.removeEventListener('change', changed);
  }, [dpr]);
  return dpr;
}

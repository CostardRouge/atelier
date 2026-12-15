import { useSyncExternalStore } from 'react';
import { displayShowsP3, watchDisplayP3 } from './gamut-display';

/**
 * Whether the window's display shows Display P3, live (`gamut-display.ts`):
 * a window dragged to an sRGB monitor re-renders its host, whose stage then
 * goes back to the sRGB path — what that screen always showed.
 */
export function useDisplayP3(): boolean {
  return useSyncExternalStore(
    (onChange) => watchDisplayP3(() => onChange()),
    displayShowsP3,
    () => false,
  );
}

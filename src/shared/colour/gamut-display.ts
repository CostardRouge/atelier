/**
 * Whether THIS display shows Display P3 — asked, never assumed
 * (`docs/display-p3.md`).
 *
 * `(color-gamut: p3)` is a media query every current browser answers: true on
 * a screen whose gamut covers about P3 (a Mac since 2016, an iPhone since the
 * 7, an iPad Pro), false on an sRGB monitor. It is what decides whether a
 * wide picture's stage renders in P3 at all: on a screen that cannot show
 * it, the stage is the sRGB path, to the bit — what that screen always
 * showed, and what an sRGB export will write.
 *
 * Unlike a display's dynamic range it CAN change under a session — a window
 * dragged from a laptop's panel to an sRGB monitor — so it is asked each
 * time and can be watched. The probe is pure over an environment record so
 * the sentence has a spec.
 */

export interface GamutEnvironment {
  /** `matchMedia(query).matches`, or false where there is no matchMedia. */
  matches: (query: string) => boolean;
}

const P3_QUERY = '(color-gamut: p3)';

/** Whether a display answering `env` shows Display P3. */
export function probeDisplayP3(env: GamutEnvironment): boolean {
  return env.matches(P3_QUERY);
}

/** One sentence for a panel: what a Display P3 file is on this screen. */
export function describeDisplayGamut(p3: boolean): string {
  return p3
    ? 'This display shows Display P3: the stage shows what the file holds.'
    : 'This display is sRGB: the file holds colours this screen cannot show.';
}

/** The real answer for this window, now. */
export function displayShowsP3(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return probeDisplayP3({ matches: (q) => window.matchMedia(q).matches });
}

/** Told when the window's display gains or loses P3 (a move to another screen); returns the unsubscribe. */
export function watchDisplayP3(listener: (p3: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(P3_QUERY);
  const on = () => listener(query.matches);
  query.addEventListener('change', on);
  return () => query.removeEventListener('change', on);
}

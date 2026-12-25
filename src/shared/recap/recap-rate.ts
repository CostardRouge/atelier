/**
 * The FRAME RATE a recap moves at (Nest lab 4, 2026-12-24, his ask: a film at
 * 10 or 5 images a second «qui saccade», and the clips inside at a rate of
 * their own). Two clocks over one film time:
 *
 * - `motion.fps`: how often the FILM's image changes — the camera, the
 *   entrances, the words; 0 is every frame of the file;
 * - `motion.clipFps`: how often the CLIPS' image changes, the looping
 *   background with them; `'same'` follows the film. One rate for all of them.
 *
 * The count of held images restarts at each page, so a picture always lands
 * whole on its page's first image, even at 5. An opener and the signature's
 * end card stay smooth: they are not the recap's own pages.
 *
 * The FILE keeps its 30 or 60 frames, each image repeated — what the networks
 * take. Only 24, which does not divide 30, is written at 24.
 *
 * Pure and DOM-free. Read by the document's reader, so it imports types only.
 */

import type { FilmPlan } from './recap-motion';

/** Images a second; 0 = every frame. */
export type FilmRate = 0 | 24 | 15 | 10 | 5;
export const FILM_RATES: readonly FilmRate[] = [0, 24, 15, 10, 5];
export type ClipsRate = 'same' | FilmRate;
export const CLIPS_RATES: readonly ClipsRate[] = ['same', ...FILM_RATES];

export interface MotionRates {
  fps: FilmRate;
  clipFps: ClipsRate;
}

/** The rate the clips really change at. */
export const clipsRateOf = (m: MotionRates): FilmRate => (m.clipFps === 'same' ? m.fps : m.clipFps);

/** `t` brought back to the image held at that moment. */
export const tick = (t: number, rate: number): number => (rate > 0 ? Math.floor(t * rate + 1e-6) / rate : t);

/** A film moment as it is drawn: the film's own time, and the one its clips are read at. */
export interface FilmMoment {
  t: number;
  clip: number;
}

type Timed = { pages: readonly Pick<FilmPlan['pages'][number], 'start' | 'length' | 'allOn' | 'leaves' | 'whole'>[]; lead?: number };

/**
 * The ONE instant some pages have a still at: a Pile's, all on and none gone
 * yet; a Relay's, its picture whole. Never moved to a held image, which may be
 * a moment too soon or too late. Null for the others.
 */
export const stillAt = (p: Pick<FilmPlan['pages'][number], 'allOn' | 'leaves' | 'whole'>): number | null => (p.whole ? p.allOn : p.leaves ? p.allOn + 0.001 : null);

function pageStart(film: Timed, t: number): number {
  let start = film.pages[0]?.start ?? 0;
  for (const p of film.pages) if (t >= p.start) start = p.start;
  return start;
}

/** What the film shows at `t`: held images counted from the page's first one; the opener untouched. */
export function filmMoment(film: Timed, m: MotionRates, t: number): FilmMoment {
  const clips = clipsRateOf(m);
  if ((!m.fps && !clips) || t < (film.lead ?? 0) || film.pages.some((p) => stillAt(p) === t)) return { t, clip: t };
  const start = pageStart(film, t);
  if (t < start) return { t, clip: t };
  return { t: start + tick(t - start, m.fps), clip: start + tick(t - start, clips) };
}

/**
 * When page `p` is shown at REST: just past everything on — moved to the next
 * held image when the one held then still has something entering.
 */
export function restTime(film: Timed, m: MotionRates, p: number): number {
  const page = film.pages[p];
  const still = page ? stillAt(page) : null;
  if (still !== null) return still;
  const t = (page?.allOn ?? 0) + 0.05;
  if (!page || !m.fps || filmMoment(film, m, t).t >= page.allOn - 1e-6) return t;
  const next = page.start + Math.ceil((page.allOn - page.start) * m.fps - 1e-6) / m.fps + 1e-3;
  // A page too short for one more image keeps to itself.
  return p < film.pages.length - 1 ? Math.min(next, page.start + page.length - 1e-3) : next;
}

/** Held images are sharp: at 15 a second and below, a blurred one reads as a film that struggles. */
export const holdsSharp = (fps: FilmRate): boolean => fps > 0 && fps <= 15;

/** The frames a second the FILE is written at, for a delivery at `delivery` fps. */
export const fileFps = <T extends number>(delivery: T, m: Pick<MotionRates, 'fps'>): T | 24 => (m.fps === 24 ? 24 : delivery);

/** What the two rates come to: «film 10/s, 11 images a move · clips 5/s»; `move` is a Nest's move, in seconds. */
export function describeRates(m: MotionRates, move: number | null = null): string {
  const clips = clipsRateOf(m);
  if (!m.fps && !clips) return 'every frame of the file';
  const images = m.fps && move ? Math.max(1, Math.round(move * m.fps)) : 0;
  const film = m.fps ? `film ${m.fps}/s${images ? `, ${images} image${images === 1 ? '' : 's'} a move` : ''}` : 'film every frame';
  return clips === m.fps ? film : `${film} · ${clips ? `clips ${clips}/s` : 'clips every frame'}`;
}

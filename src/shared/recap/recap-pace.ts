/**
 * How long each picture stays on screen in the film — said beside the Length (his ask of 2026-12-12: pictures picked
 * by hand all show, and if there are too many for the length, «ça sera à moi d'ajuster»). The film never changes
 * itself to keep a pace: the line says it, and warns when it gets too fast to read. Pure.
 */

import type { RecapLayout } from './recap-layout';
import type { FilmPlan } from './recap-motion';

/** Below these a film reads as a flicker: a picture alone on its slide, a slide of several. */
export const FAST = { picture: 0.6, slide: 1 } as const;

export interface Pace {
  slides: number;
  pictures: number;
  /** Each slide is one picture (a Nest, a single-picture rhythm): the line speaks of pictures. */
  oneEach: boolean;
  /** Seconds a slide, and a picture, of the recap's own time — the opener's lead set aside. */
  perSlide: number;
  perPicture: number;
  fast: boolean;
}

/** The film's pace over `pictures` shown, or null when there is nothing to pace (one slide, one picture). */
export function paceOf(film: Pick<FilmPlan, 'total' | 'lead'>, layout: Pick<RecapLayout, 'pages'>, pictures: number): Pace | null {
  const slides = layout.pages.length;
  if (slides < 2 || pictures < 2) return null;
  const body = Math.max(0, film.total - (film.lead ?? 0));
  const oneEach = pictures <= slides;
  const perSlide = body / slides;
  const perPicture = body / pictures;
  return { slides, pictures, oneEach, perSlide, perPicture, fast: oneEach ? perPicture < FAST.picture : perSlide < FAST.slide };
}

/** The line itself: «≈ 0.4 s a picture · 40 pictures», «≈ 3.9 s a slide · 16 slides, 40 pictures». */
export function paceWords(p: Pace): string {
  const s = (v: number) => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
  return p.oneEach ? `≈ ${s(p.perPicture)} s a picture · ${p.pictures} pictures` : `≈ ${s(p.perSlide)} s a slide · ${p.slides} slides, ${p.pictures} pictures`;
}

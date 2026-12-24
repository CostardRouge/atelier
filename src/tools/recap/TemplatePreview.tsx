import { useEffect, useMemo, useRef } from 'react';
import { FORMATS, type RecapTemplate } from '../../shared/recap/recap-doc';
import { layoutRecap } from '../../shared/recap/recap-layout';
import { filledOf, pageAt, planFilm, restAt } from '../../shared/recap/recap-motion';
import { paintRecap } from '../../shared/recap/recap-paint';
import { resolveRecap } from '../../shared/recap/recap-slots';
import { prefersReducedMotion } from '../../shared/ui/reduced-motion';
import { sampleRecap, sampleSources } from './sample-recap';

/**
 * A template drawn by the real painter over sample colour fields: still at its
 * last frame, and PLAYING its entrance while `playing` (a card hovered or
 * focused) — the catalogue shows what a template does, not a picture of it.
 * `whole` plays the film to its end, page after page (the new-recap window),
 * and `period` is what the author has chosen: the title writes it.
 */
export default function TemplatePreview({ template, anchor, height, playing = false, whole = false, period = null }: { template: RecapTemplate; anchor: string; height: number; playing?: boolean; whole?: boolean; period?: { from: string; to: string } | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // When this play began: another period or size goes on with it, never starts it over.
  const started = useRef<number | null>(null);
  const from = period?.from ?? null;
  const to = period?.to ?? null;
  const model = useMemo(() => {
    const doc = sampleRecap(template, anchor, from && to ? { from, to } : null);
    const resolved = resolveRecap(doc);
    const layout = layoutRecap(doc, resolved, anchor);
    const film = planFilm(doc, layout, (slot) => resolved.slots.find((s) => s.id === slot)?.picture?.duration ?? null, filledOf(resolved));
    return { doc, resolved, layout, film };
  }, [template, anchor, from, to]);
  const { width: pw, height: ph } = FORMATS[model.doc.format];
  const width = Math.round((height * pw) / ph);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const g = canvas.getContext('2d');
    if (!g) return;
    const src = sampleSources();
    const draw = (t: number) => paintRecap(g, canvas.width, model.doc, model.resolved, model.layout, model.film, src, { t, page: whole || model.film.peek ? pageAt(model.film, t) : 0 });
    const end = model.film.pages[0]?.allOn ?? model.film.total;
    if (!playing || prefersReducedMotion()) {
      started.current = null;
      // A Relay at rest is one picture: its card shows two of them passing, the spiral half way.
      const passing = model.film.relay?.[3];
      draw(passing ? (passing.at + passing.end) / 2 : restAt(model.film.pages[0], 0.5));
      return;
    }
    let raf = 0;
    started.current ??= performance.now();
    const t0 = started.current;
    // A page whose pictures leave plays to its seam, and so do a Relay and a Peek: half of it would cut it mid-way.
    const loop = model.film.pages[0]?.leaves || model.film.relay || model.film.peek ? model.film.total : whole ? Math.max(end + 1.4, model.film.total) : end + 1.4;
    const tick = () => {
      const t = ((performance.now() - t0) / 1000) % loop;
      draw(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [model, width, height, playing, whole]);

  return <canvas ref={ref} style={{ width, height }} className="block rounded-[4px] shadow-paper-soft" aria-hidden="true" />;
}

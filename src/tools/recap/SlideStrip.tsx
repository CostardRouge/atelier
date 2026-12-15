import { useEffect, useRef } from 'react';
import type { RecapDoc } from '../../shared/recap/recap-doc';
import type { CarouselSlide, RecapLayout } from '../../shared/recap/recap-layout';
import type { FilmPlan } from '../../shared/recap/recap-motion';
import { drawCover, paintRecap, type PaintSources } from '../../shared/recap/recap-paint';
import { paintOpener } from '../../shared/recap/recap-opener-paint';
import { openerRest } from '../../shared/recap/recap-opener-plan';
import type { DeviceAliases, ResolvedRecap } from '../../shared/recap/recap-slots';
import { useListReorder } from '../../shared/ui/use-list-reorder';
import { movedTo } from '../../shared/ui/list-reorder';
import { revealInScroller } from '../../shared/ui/reveal';

const THUMB_W = 46;
/** The time one frame gives the strip's painting: sixty small pages are painted over a few frames, never in one task. */
const PAINT_BUDGET_MS = 6;

/**
 * Every slide of the recap under the stage (carousel lab, A — every
 * template): each painted small by the one painter, its number the one the
 * carousel will show. ALL of them (`recapSlides`) — a Nest or a second a day
 * has more than a carousel's twenty, and a strip cut at twenty left the rest
 * reachable by the arrows only (his report, 2026-12-14); a slide past
 * `carried` says in its tooltip, and by a fainter number, that a carousel
 * stops before it. The slide shown is kept in view as the pages turn. A click shows it; dragging one moves it (the Reel
 * follows) — a mouse past a few pixels, a finger after a still hold, so a
 * finger's swipe still scrolls the strip (`use-list-reorder.ts`); the opener
 * stays first and the Sheets keep their own order; a picture dragged off the stage lands on the slide under the
 * pointer (`data-slide-key`, read by the editor). A clip's slide shows its
 * still and ▶.
 */
export default function SlideStrip({
  doc,
  resolved,
  layout,
  film,
  slides,
  carried,
  sources,
  pending,
  aliases,
  clipSlides,
  version,
  current,
  onShow,
  onOrder,
}: {
  doc: RecapDoc;
  resolved: ResolvedRecap;
  layout: RecapLayout;
  film: FilmPlan;
  slides: readonly CarouselSlide[];
  /** How many of them a carousel carries (Instagram's twenty): the ones after are the film's and the stills'. */
  carried: number;
  /** Frames as they stand — the strip never seeks the stage's clips — and the pictures' SMALL copies (`recap-small.ts`). */
  sources: PaintSources;
  /** A picture's print is on its way (`use-recap-pictures.ts`); moves with `version`. */
  pending: (key: string) => boolean;
  aliases: DeviceAliases;
  clipSlides: ReadonlyMap<string, number>;
  version: number;
  /** The slide the stage shows. */
  current: string | null;
  onShow: (slide: CarouselSlide) => void;
  onOrder: (keys: string[]) => void;
}) {
  const page = layout.pages[0];
  const thumbH = page ? Math.round((THUMB_W * page.height) / page.width) : 82;
  const refs = useRef(new Map<string, HTMLCanvasElement>());
  const movable = doc.template !== 'sheets';
  const reorder = useListReorder<HTMLDivElement>(
    (key, to) => onOrder(movedTo(moving, (s) => s.key, key, to).map((s) => s.key)),
    { axis: 'x', lift: 'press' },
  );
  // The opener is always the first slide: it neither moves nor is moved past.
  const fixed = slides.filter((s) => s.kind === 'opener');
  const moving = slides.filter((s) => s.kind !== 'opener');
  const held = reorder.held;
  const drawn = held ? [...fixed, ...movedTo(moving, (s) => s.key, held.key, held.to)] : slides;

  // Painted a beat after the edits settle, then a few slides a frame: sixty small pages on every keystroke — or in
  // one task once settled — would cost the stage its frames.
  useEffect(() => {
    let frame = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const paint = (s: CarouselSlide) => {
      const c = refs.current.get(s.key);
      if (!c) return;
      c.width = Math.round(THUMB_W * dpr);
      c.height = Math.round(thumbH * dpr);
      const g = c.getContext('2d');
      if (!g) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (s.kind === 'page') {
        paintRecap(g, c.width, doc, resolved, layout, film, sources, { t: (film.pages[s.page]?.allOn ?? 0) + 0.05, page: s.page, aliases, clipSlides });
      } else if (s.kind === 'opener') {
        // Its last frame, as the carousel's first slide shows it.
        if (film.opener) paintOpener(g, c.width, doc, layout, film.opener, sources, openerRest(film.opener));
      } else {
        g.fillStyle = '#141210';
        g.fillRect(0, 0, c.width, c.height);
        const pic = resolved.slots.find((x) => x.id === s.slot)?.picture;
        const still = pic ? sources.still(pic.key) : null;
        if (still) drawCover(g, still, { x: 0, y: 0, w: c.width, h: c.height });
        const r = c.width * 0.16;
        g.fillStyle = 'rgba(16,15,13,0.6)';
        g.beginPath();
        g.arc(c.width / 2, c.height / 2, r, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#f4f0e7';
        g.beginPath();
        g.moveTo(c.width / 2 - r * 0.35, c.height / 2 - r * 0.5);
        g.lineTo(c.width / 2 + r * 0.55, c.height / 2);
        g.lineTo(c.width / 2 - r * 0.35, c.height / 2 + r * 0.5);
        g.fill();
      }
    };
    let next = 0;
    const some = () => {
      const until = performance.now() + PAINT_BUDGET_MS;
      // At least one a frame, whatever it cost.
      do paint(slides[next++]);
      while (next < slides.length && performance.now() < until);
      if (next < slides.length) frame = requestAnimationFrame(some);
    };
    const id = window.setTimeout(() => {
      if (slides.length) some();
    }, 250);
    return () => {
      window.clearTimeout(id);
      cancelAnimationFrame(frame);
    };
  }, [doc, resolved, layout, film, slides, sources, aliases, clipSlides, version, thumbH]);

  // The slide shown stays in view: the arrows, the transport and a click elsewhere turn pages the strip must follow.
  // Its own box alone is scrolled (`reveal.ts`), and never under a row being dragged.
  const dragging = Boolean(held);
  useEffect(() => {
    if (!current || dragging) return;
    const list = reorder.listRef.current;
    const el = [...(list?.querySelectorAll<HTMLElement>('[data-slide-key]') ?? [])].find((x) => x.dataset.slideKey === current);
    revealInScroller(el, { block: null, inline: 'nearest', margin: THUMB_W, scroller: list });
  }, [current, dragging, slides.length]);

  if (slides.length < 2) return null;

  // A slide WAITS while a picture it shows is on its way: a RAW read from its sensor is a download and a decode, and
  // a thumbnail that only stayed empty said nothing was coming (his ask, 2026-12-14).
  const pictureOf = new Map(resolved.slots.map((x) => [x.id, x.picture?.key ?? null]));
  const waits = (s: CarouselSlide): boolean => {
    if (s.kind === 'opener') return false;
    const cells = s.kind === 'clip' ? [s.slot] : (layout.pages[s.page]?.parts ?? []).flatMap((p) => (p.kind === 'cell' ? [p.id] : []));
    return cells.some((id) => {
      const key = pictureOf.get(id);
      return key ? pending(key) : false;
    });
  };

  return (
    <div ref={reorder.listRef} role="list" aria-label="The slides, in their order — drag one to move it" className="flex-none flex gap-1.5 overflow-x-auto px-1 pb-1 pt-0.5 [scrollbar-width:thin]">
      {drawn.map((s, i) => {
        const on = s.key === current;
        const grabs = movable && s.kind !== 'opener';
        const past = i >= carried;
        const waiting = waits(s);
        return (
          <button
            key={s.key}
            type="button"
            role="listitem"
            data-slide-key={s.key}
            {...(grabs ? { 'data-reorder-row': s.key, ...reorder.grip(s.key, moving.indexOf(s)) } : {})}
            onClick={() => onShow(s)}
            aria-current={on}
            aria-label={`Slide ${i + 1}${s.kind === 'clip' ? ', a clip' : s.kind === 'opener' ? ', the opener' : s.key === 'first' ? ', the first' : ''}${past ? `, past the ${carried} a carousel carries` : ''}${waiting ? ', its picture on the way' : ''}`}
            aria-busy={waiting || undefined}
            title={[waiting ? 'Its picture is on its way' : null, past ? `In the film and the stills — a carousel carries the first ${carried} slides` : null].filter(Boolean).join(' · ') || undefined}
            className={`flex-none flex flex-col items-center gap-0.5 p-0 border-0 bg-transparent cursor-pointer font-mono text-3xs tabular-nums ${on ? 'text-accent-ink' : past ? 'text-faint' : 'text-muted'} ${held?.key === s.key ? 'relative z-10 -translate-y-1' : ''}`}
          >
            <span className="relative block">
              <canvas
                ref={(el) => {
                  if (el) refs.current.set(s.key, el);
                  else refs.current.delete(s.key);
                }}
                style={{ width: THUMB_W, height: thumbH }}
                className={`block rounded-[3px] ${on || held?.key === s.key ? 'outline outline-2 outline-accent' : 'outline outline-1 outline-line-strong'}`}
                aria-hidden="true"
              />
              {/* Develop's band's own mark for a picture being fetched (`RollBand`): a veil and a turning ring over
                  the centre. A hairline along a 46 px thumbnail was drawn and read as nothing. Pointer-transparent:
                  the slide answers a click and a drag meanwhile. */}
              {waiting && (
                <span className="absolute inset-0 grid place-items-center rounded-[3px] bg-[rgba(13,12,10,0.5)] pointer-events-none" aria-hidden="true">
                  <span className="w-4 h-4 rounded-full border-2 border-on-media/30 border-t-on-media/95 animate-spin motion-reduce:animate-none" />
                </span>
              )}
            </span>
            <span>
              {i + 1}
              {s.kind === 'clip' ? ' ▶' : s.kind === 'page' && doc.carousel.layouts[s.key] ? ' ·' : ''}
            </span>
          </button>
        );
      })}
    </div>
  );
}

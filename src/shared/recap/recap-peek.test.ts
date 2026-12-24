import { describe, expect, it } from 'vitest';
import { applySettings } from './recap-commands';
import { createRecapDoc, readRecapDoc, withPeekMade, withPictures, withRecap, type RecapDoc, type RecapPicture } from './recap-doc';
import { carouselSlides, layoutRecap } from './recap-layout';
import { clipTime, naturalLength, planFilm, restAt, type ClipLength } from './recap-motion';
import { DEFAULT_PEEK, PEEK_LOOP, PEEK_TAKE, peekKnots, peekNoise, peekShare, peekStart, peekThreshold, readPeek, slideIsVideo, type PeekMade } from './recap-peek';
import { defaultKind } from './recap-publish';
import { filmMoment, restTime } from './recap-rate';
import { resolveRecap } from './recap-slots';
import { hasStyle, styleOf, withStyle } from './recap-style';

const pics = (n: number, clip = -1): RecapPicture[] =>
  Array.from({ length: n }, (_, i) => ({ key: `k:${i}`, origin: 'local', name: `${i}`, kind: i === clip ? 'video' : 'photo', day: '2026-12-01', minute: i, width: 1500, height: 1200, ...(i === clip ? { duration: 3 } : {}) }));

function peek(n: number, made: PeekMade = 'carousel', patch: (d: RecapDoc) => RecapDoc = (d) => d, clip = -1) {
  const list = pics(n, clip);
  let doc = withPictures(createRecapDoc('peek', 'local', { anchor: '2026-12-01', now: 1 }), list);
  doc = withRecap(doc, { count: n, carousel: { ...doc.carousel, byHand: true, chosen: list.map((p) => p.key) }, peek: { ...doc.peek, made } });
  doc = patch(doc);
  const resolved = resolveRecap(doc);
  const layout = layoutRecap(doc, resolved, '2026-12-01');
  const length: ClipLength = Object.assign((slot: string) => resolved.slots.find((s) => s.id === slot)?.picture?.duration ?? null, { play: (slot: string) => resolved.slots.find((s) => s.id === slot)?.picture?.play ?? null });
  return { doc, resolved, layout, length, film: planFilm(doc, layout, length) };
}
const slotOf = (r: ReturnType<typeof peek>, key: string) => r.resolved.slots.find((s) => s.picture?.key === key)!.id;

describe('a tile’s blinking', () => {
  it('closes on the loop, whatever the time a tile stays', () => {
    for (const life of [0.2, 0.9, 2.5]) {
      const n = peekKnots(life);
      for (let c = 0; c < 12; c++) for (const t of [0, 1.7, 5.3]) expect(peekNoise(c, 3, t + PEEK_LOOP, n, 4)).toBeCloseTo(peekNoise(c, 3, t, n, 4), 6);
      // Its last frame is next to its first: no jump at the seam.
      for (let c = 0; c < 12; c++) expect(Math.abs(peekNoise(c, 0, PEEK_LOOP - 1 / 60, n, 4) - peekNoise(c, 0, 0, n, 4))).toBeLessThan(0.2);
    }
  });

  it('is on the share of the time asked', () => {
    const n = peekKnots(0.9);
    for (const share of [0.1, 0.5, 0.9]) {
      const limit = peekThreshold(share);
      let on = 0;
      let all = 0;
      for (let c = 0; c < 30; c++) for (let r = 0; r < 38; r++) for (let t = 0; t < PEEK_LOOP; t += 0.37) {
        all += 1;
        if (peekNoise(c, r, t, n, 4) < limit) on += 1;
      }
      expect(on / all).toBeCloseTo(share, 1);
    }
    expect(peekThreshold(0)).toBe(-1);
    expect(peekThreshold(1)).toBe(2);
  });

  it('stays about as long as asked', () => {
    // The time between two changes, over many tiles at half on.
    const stay = (life: number) => {
      const n = peekKnots(life);
      const limit = peekThreshold(0.5);
      let flips = 0;
      for (let c = 0; c < 40; c++) {
        let was = peekNoise(c, 0, 0, n, 4) < limit;
        for (let t = 0.02; t < PEEK_LOOP; t += 0.02) {
          const is = peekNoise(c, 0, t, n, 4) < limit;
          if (is !== was) flips += 1;
          was = is;
        }
      }
      return (40 * PEEK_LOOP) / flips;
    };
    expect(stay(0.4)).toBeLessThan(stay(0.9));
    expect(stay(0.9)).toBeLessThan(stay(2));
    expect(stay(0.9)).toBeGreaterThan(0.6);
    expect(stay(0.9)).toBeLessThan(1.8);
  });

  it('is rarer away from the edge, and nowhere past its reach', () => {
    expect(peekShare(0.3, 0.37, 0.63, 0.9)).toBe(0);
    expect(peekShare(0.6, 0.37, 0.63, 0.9)).toBeLessThan(peekShare(0.9, 0.37, 0.63, 0.9));
    expect(peekShare(1, 0.37, 0.63, 0.9)).toBeCloseTo(0.9, 6);
  });
});

describe('the carousel', () => {
  it('is a slide a picture, each on its own loop, the last with nothing behind it', () => {
    const { film, layout } = peek(4);
    expect(film.pages.map((p) => p.length)).toEqual([PEEK_LOOP, PEEK_LOOP, PEEK_LOOP, PEEK_LOOP]);
    expect(film.peek?.next).toEqual([1, 2, 3, null]);
    expect(film.peek?.before).toEqual([null, null, null, null]);
    expect(layout.pages).toHaveLength(4);
  });

  it('shows the one before too when asked', () => {
    expect(peek(3, 'carousel', (d) => withRecap(d, { peek: { ...d.peek, sides: 'both' } })).film.peek?.before).toEqual([null, 0, 1]);
  });

  it('follows the order it is given', () => {
    const r = peek(3);
    const keys = r.layout.pages.map((p) => p.key);
    const turned = peek(3, 'carousel', (d) => withRecap(d, { carousel: { ...d.carousel, order: [keys[2], keys[0], keys[1]] } }));
    // The page after the first is now the one that was first: what its tiles show is read off the pages.
    expect(turned.layout.pages.map((p) => p.key)).toEqual([keys[2], keys[0], keys[1]]);
    expect(turned.film.peek?.next[0]).toBe(1);
  });

  it('leaves nothing blinking on the twentieth slide: the carousel ends there', () => {
    const { film } = peek(24);
    expect(film.peek?.next[18]).toBe(19);
    expect(film.peek?.next[19]).toBeNull();
  });

  it('keeps its loops whatever the length of the film', () => {
    expect(peek(3, 'carousel', (d) => withRecap(d, { length: 7 })).film.total).toBe(3 * PEEK_LOOP);
  });

  it('writes a video for each slide that moves, a still for the others', () => {
    const moves = (r: ReturnType<typeof peek>) => carouselSlides(r.doc, r.resolved, r.layout).map((s) => slideIsVideo(s, r.layout, r.resolved, r.film));
    expect(moves(peek(3))).toEqual([true, true, false]);
    // A clip plays under the last slide's grid.
    expect(moves(peek(3, 'carousel', (d) => d, 2))).toEqual([true, true, true]);
    expect(moves(peek(3, 'carousel', (d) => withRecap(d, { peek: { ...d.peek, sides: 'both' } })))).toEqual([true, true, true]);
    expect(defaultKind(peek(3).doc, 3)).toBe('carousel');
    expect(defaultKind(peek(3, 'reel').doc, 3)).toBe('reel');
  });

  it('plays a clip on its slide and behind the one before it', () => {
    const r = peek(3, 'carousel', (d) => d, 1);
    const id = slotOf(r, 'k:1');
    expect(clipTime(r.film.pages[0].clips.get(id), 3, 1)).toBeCloseTo(1, 6);
    expect(clipTime(r.film.pages[1].clips.get(id), 3, PEEK_LOOP + 1)).toBeCloseTo(1, 6);
    // Shorter than the loop, it comes round.
    expect(clipTime(r.film.pages[1].clips.get(id), 3, PEEK_LOOP + 4)).toBeCloseTo(1, 6);
    expect(r.film.pages[2].clips.size).toBe(0);
  });
});

describe('the reel', () => {
  it('lasts each picture’s stay and its passing, the last handing back to the first', () => {
    const { film, doc, layout } = peek(4, 'reel');
    expect(film.total).toBeCloseTo(4 * (DEFAULT_PEEK.hold + PEEK_TAKE), 6);
    expect(film.peek?.next).toEqual([1, 2, 3, 0]);
    expect(film.pages[3].start + film.pages[3].length).toBeCloseTo(film.total, 6);
    expect(naturalLength(doc, layout)).toBeCloseTo(film.total, 6);
  });

  it('starts with no tile, and ends each picture with all of them on', () => {
    for (const reach of [5, 63, 90]) {
      for (const edge of [30, 90, 100]) {
        const { film, doc } = peek(3, 'reel', (d) => withRecap(d, { peek: { ...d.peek, reach, edge } }));
        const page = film.peek!;
        const shares = (u: number) => Array.from({ length: 30 }, (_, c) => peekShare((c + 0.5) / 30, peekStart(page, doc.peek, u), reach / 100, edge / 100));
        expect(Math.max(...shares(0))).toBe(0);
        expect(Math.min(...shares(film.pages[0].length))).toBe(1);
        // While it stays, its tiles are the carousel's.
        expect(peekStart(page, doc.peek, page.hold - 0.01)).toBeCloseTo(1 - reach / 100, 6);
      }
    }
  });

  it('fits the length asked, everything at one pace', () => {
    const { film } = peek(4, 'reel', (d) => withRecap(d, { length: 9.2 }));
    expect(film.total).toBeCloseTo(9.2, 6);
    expect(film.peek!.hold + film.peek!.take).toBeCloseTo(2.3, 6);
  });

  it('runs the first picture’s clip across the seam', () => {
    const r = peek(3, 'reel', (d) => d, 0);
    const w = r.film.pages[0].clips.get(slotOf(r, 'k:0'));
    const end = clipTime(w, 3, r.film.total - 1e-4)!;
    const start = clipTime(w, 3, 0)!;
    expect(Math.min(Math.abs(end - start), 3 - Math.abs(end - start))).toBeLessThan(1e-3);
  });

  it('holds with one picture, and with none', () => {
    expect(peek(1, 'reel').film.pages).toHaveLength(1);
    expect(peek(1, 'reel').film.total).toBeGreaterThan(1);
    expect(peek(0, 'reel').film.total).toBeGreaterThan(0);
    expect(peek(1).film.peek?.next).toEqual([null]);
  });
});

describe('its still', () => {
  it('is the page’s first instant, never moved to a held image', () => {
    const { film, doc } = peek(3, 'reel');
    const m = { ...doc.motion, fps: 5 as const };
    film.pages.forEach((p, i) => {
      expect(restAt(p)).toBe(p.allOn);
      expect(restTime(film, m, i)).toBe(p.allOn);
      expect(filmMoment(film, m, p.allOn).t).toBe(p.allOn);
    });
  });
});

describe('its settings', () => {
  it('reads back what it holds, and brings the rest inside', () => {
    const mine = { ...DEFAULT_PEEK, made: 'reel' as const, cols: 12, glass: false, seed: 9 };
    expect(readPeek(JSON.parse(JSON.stringify(mine)))).toEqual(mine);
    expect(readPeek({ cols: 500, reach: 0, line: 'x', sides: 'all', edge: NaN })).toEqual({ ...DEFAULT_PEEK, cols: 60, reach: 5 });
    expect(readPeek(null)).toEqual(DEFAULT_PEEK);
    const { doc } = peek(2);
    expect(readRecapDoc(JSON.parse(JSON.stringify(doc)), 'local')?.peek).toEqual(doc.peek);
  });

  it('takes the shape of what it is made for, and gives it back', () => {
    const { doc } = peek(2);
    expect(doc.format).toBe('portrait');
    const reel = withPeekMade(doc, 'reel');
    expect([reel.format, reel.peek.made]).toEqual(['story', 'reel']);
    expect(withPeekMade(reel, 'carousel').format).toBe('portrait');
  });

  it('is kept as a style, its draw left to each recap', () => {
    const mine = withRecap(peek(2).doc, { peek: { ...DEFAULT_PEEK, cols: 18, seed: 77 } });
    const next = withStyle(createRecapDoc('peek', 'local', { anchor: '2026-12-05', now: 2 }), styleOf(mine));
    expect(next.peek).toEqual({ ...mine.peek, seed: DEFAULT_PEEK.seed });
    expect(hasStyle(next, styleOf(mine))).toBe(true);
  });

  it('is set by an agent', () => {
    const { doc } = peek(2);
    const r = applySettings(doc, { peek: { made: 'reel', cols: 20 } });
    expect(r.ok && r.doc.peek).toMatchObject({ made: 'reel', cols: 20, reach: DEFAULT_PEEK.reach });
  });
});

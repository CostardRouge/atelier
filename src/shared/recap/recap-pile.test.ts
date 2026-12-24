import { describe, expect, it } from 'vitest';
import { applySettings } from './recap-commands';
import { createRecapDoc, readRecapDoc, withPictures, withRecap, type RecapDoc, type RecapPicture } from './recap-doc';
import { hitTest, layoutRecap } from './recap-layout';
import { naturalLength, planFilm, restAt } from './recap-motion';
import { filmClicks } from './recap-opener-plan';
import { paintRecap, type Ctx2D } from './recap-paint';
import { DEFAULT_PILE, PILE_PATHS, PILE_SECONDS, pileBoxes, pileClicks, pileLook, pileShows, pileTimes, readPile } from './recap-pile';
import { resolveRecap } from './recap-slots';
import { styleOf, withStyle } from './recap-style';

const pic = (i: number, extra: Partial<RecapPicture> = {}): RecapPicture => ({ key: `p:${i}`, origin: 'local', name: `${i}.jpg`, kind: 'photo', day: '2026-12-01', minute: i, width: 1500, height: 1000, ...extra });

/** A pile of `n` pictures, chosen by hand in their order. */
function pileOf(n: number, patch: Partial<RecapDoc> = {}): RecapDoc {
  const pics = Array.from({ length: n }, (_, i) => pic(i, i % 2 ? { width: 1000, height: 1500 } : {}));
  const doc = withPictures(createRecapDoc('pile', 'local', { anchor: '2026-12-01', now: 1 }), pics);
  return withRecap(doc, { range: { from: '2026-12-01', to: '2026-12-31' }, count: n, carousel: { ...doc.carousel, chosen: pics.map((p) => p.key) }, ...patch });
}

const planOf = (doc: RecapDoc) => {
  const resolved = resolveRecap(doc);
  const layout = layoutRecap(doc, resolved);
  return { resolved, layout, film: planFilm(doc, layout) };
};

describe('readPile', () => {
  it('fills what is missing and clamps what is out of range', () => {
    expect(readPile(undefined)).toEqual(DEFAULT_PILE);
    expect(readPile({ size: 900, large: 2.4, most: 1, path: 'zigzag', leave: 'last', clicks: true })).toEqual({ ...DEFAULT_PILE, size: 150, large: 2, most: 4, leave: 'last', clicks: true });
  });
});

describe('a new Pile', () => {
  const doc = createRecapDoc('pile', 'local', { anchor: '2026-12-01', now: 1 });

  it('starts by hand, over a sharp unveiled picture, its title in gold, its clips as stills', () => {
    expect(doc.carousel.byHand).toBe(true);
    expect(doc.carousel.chosen).toEqual([]);
    expect(doc.background).toMatchObject({ kind: 'blur', blur: 0, veil: 0 });
    expect(doc.texts.heading?.preset).toBe('or-cine');
    expect(doc.texts.subheading?.preset).toBe('or-cine');
    expect(doc.clipSlides).toBe(false);
    expect(doc.motion.videos).toBe('poster');
  });

  it('reads back as it was written', () => {
    expect(readRecapDoc(JSON.parse(JSON.stringify(doc)), 'local', 2)).toEqual(doc);
  });

  it('is a page with its title alone while it is empty', () => {
    const { layout, film } = planOf(doc);
    expect(layout.pages).toHaveLength(1);
    expect(layout.pages[0].parts.map((p) => p.id)).toEqual(['subheading', 'heading']);
    expect(film.total).toBe(PILE_SECONDS);
  });
});

describe('where the pictures lie', () => {
  const aspects = Array.from({ length: 43 }, (_, i) => [1.5, 0.67, 1, 0.8][i % 4]);

  it('keeps each picture its own shape', () => {
    for (const path of PILE_PATHS) pileBoxes({ ...DEFAULT_PILE, path }, aspects, 1080, 1920).forEach((b, i) => expect(b.w / b.h).toBeCloseTo(aspects[i], 1));
  });

  it('keeps every centre on the page, on every path and format', () => {
    for (const path of PILE_PATHS)
      for (const H of [1920, 1350, 1080])
        for (const b of pileBoxes({ ...DEFAULT_PILE, path }, aspects, 1080, H)) {
          expect(b.x + b.w / 2).toBeGreaterThan(1080 * 0.1);
          expect(b.x + b.w / 2).toBeLessThan(1080 * 0.9);
          expect(b.y + b.h / 2).toBeGreaterThan(H * 0.05);
          expect(b.y + b.h / 2).toBeLessThan(H * 0.95);
        }
  });

  it('snakes: the first turn goes left, right, left while it goes down', () => {
    const c = pileBoxes(DEFAULT_PILE, aspects, 1080, 1920).map((b) => ({ x: (b.x + b.w / 2) / 1080, y: (b.y + b.h / 2) / 1920 }));
    expect(c[0].x).toBeLessThan(0.35);
    expect(c[4].x).toBeGreaterThan(0.65);
    expect(c[8].x).toBeLessThan(0.35);
    expect(c[30].y).toBeGreaterThan(c[5].y + 0.3);
  });

  it('starts from the right as the mirror of the left', () => {
    const left = pileBoxes(DEFAULT_PILE, aspects, 1080, 1920);
    const right = pileBoxes({ ...DEFAULT_PILE, from: 'right' }, aspects, 1080, 1920);
    left.forEach((b, i) => {
      expect(Math.abs(b.x + b.w / 2 + right[i].x + right[i].w / 2 - 1080)).toBeLessThanOrEqual(2);
      expect(right[i].y).toBe(b.y);
    });
  });

  it('lands the last ones larger, and only them', () => {
    const w = pileBoxes(DEFAULT_PILE, aspects, 1080, 1920).map((b) => b.w);
    expect(Math.min(...w.slice(-3))).toBeGreaterThanOrEqual(540);
    const none = pileBoxes({ ...DEFAULT_PILE, large: 0 }, aspects, 1080, 1920).map((b) => b.w);
    expect(Math.max(...none)).toBeLessThan(640);
  });

  it('lays one picture large in the middle', () => {
    const [b] = pileBoxes({ ...DEFAULT_PILE, large: 0 }, [1], 1080, 1920);
    expect(b).toEqual({ x: 270, y: 690, w: 540, h: 540 });
  });
});

describe('when they come and go', () => {
  it('lands them in order, all of them before the first leaves', () => {
    const t = pileTimes(DEFAULT_PILE, 43, 12);
    for (let i = 1; i < t.length; i++) expect(t[i].at).toBeGreaterThan(t[i - 1].at);
    expect(t[42].at).toBeLessThan(Math.min(...t.map((x) => x.leave)));
    expect(Math.max(...t.map((x) => x.leave))).toBeLessThan(12);
  });

  it('spreads the arrivals toward the end, evenly when steady', () => {
    const gap = (slow: number) => pileTimes({ ...DEFAULT_PILE, slow }, 43, 12).map((x) => x.at).map((a, i, all) => (i ? a - all[i - 1] : 0)).slice(1);
    const slowed = gap(46);
    expect(slowed[41]).toBeGreaterThan(slowed[0] * 4);
    const steady = gap(0);
    expect(steady[41]).toBeCloseTo(steady[0], 6);
  });

  it('leaves first in first out, last in first out, or at once', () => {
    const leaves = (leave: 'first' | 'last' | 'once') => pileTimes({ ...DEFAULT_PILE, leave }, 10, 12).map((x) => x.leave);
    expect(leaves('first')[0]).toBeLessThan(leaves('first')[9]);
    expect(leaves('last')[0]).toBeGreaterThan(leaves('last')[9]);
    expect(new Set(leaves('once')).size).toBe(1);
  });

  it('never holds more on the page than the most asked', () => {
    const t = pileTimes({ ...DEFAULT_PILE, most: 8 }, 40, 12);
    for (let s = 0; s < 12; s += 0.02) expect(t.filter((x) => s >= x.at && s < x.leave).length).toBeLessThanOrEqual(8);
  });
});

describe('the film', () => {
  it('opens and closes on the title alone, and rests on the whole pile', () => {
    for (const length of [null, 3, 20]) {
      for (const entrance of ['cut', 'pop', 'fade'] as const) {
        const doc = pileOf(20, { length, pile: { ...DEFAULT_PILE, entrance } });
        const { film, layout } = planOf(doc);
        const [plan] = film.pages;
        const on = (t: number) => layout.pages[0].parts.filter((p) => p.kind === 'cell' && pileShows(plan, p.id, t)).length;
        expect(film.total).toBe(length ?? PILE_SECONDS);
        expect(on(0)).toBe(0);
        expect(on(film.total - 0.01)).toBe(0);
        const rest = restAt(plan, 1);
        expect(on(rest)).toBe(20);
        for (const span of plan.cells.values()) expect(pileLook(entrance, span, rest)).toEqual({ alpha: 1, scale: 1 });
      }
    }
  });

  it('is as long as the sound’s whole loops when no length is set, its seam kept', () => {
    const sound = { name: 'a.mp3', gain: 1, fade: 0, fit: true, seconds: 5, beat: null };
    const { film } = planOf(pileOf(10, { sound }));
    expect(film.total).toBe(10);
    expect(Math.max(...film.pages[0].leaves!.values())).toBeLessThan(10);
    expect(planOf(pileOf(10, { sound: { ...sound, seconds: 200 } })).film.total).toBe(PILE_SECONDS);
    const doc = pileOf(10, { sound, length: 7 });
    expect(planOf(doc).film.total).toBe(7);
    expect(naturalLength(doc, layoutRecap(doc, resolveRecap(doc)))).toBe(10);
  });

  it('comes after an opener with its departures moved too', () => {
    const doc = pileOf(6);
    const { layout } = planOf(doc);
    const plain = planFilm(doc, layout).pages[0];
    const led = planFilm(doc, layout, undefined, undefined, { kind: 'badge', seconds: 2 } as never).pages[0];
    const id = [...plain.leaves!.keys()][0];
    expect(led.leaves!.get(id)).toBeCloseTo(plain.leaves!.get(id)! + 2);
  });
});

describe('a click on the stage', () => {
  it('takes the picture on top at that moment, before the title under it', () => {
    const { layout, film } = planOf(pileOf(12));
    const [page] = layout.pages;
    const cells = page.parts.filter((p) => p.kind === 'cell');
    const last = cells[cells.length - 1];
    const x = last.box.x + last.box.w / 2;
    const y = last.box.y + last.box.h / 2;
    const at = (t: number) => hitTest(page, x, y, (id) => pileShows(film.pages[0], id, t));
    expect(at(film.pages[0].allOn)).toEqual({ kind: 'cell', id: last.id });
    expect(at(0).kind).not.toBe('cell');
    const heading = page.parts.find((p) => p.id === 'heading')!;
    expect(hitTest(page, heading.box.x + 5, heading.box.y + 5, () => false)).toMatchObject({ kind: 'text', id: 'heading' });
  });
});

describe('the painting', () => {
  /** A context that says in which order pictures and words were drawn. */
  function recorder() {
    const log: string[] = [];
    const g = new Proxy({} as Record<string, unknown>, {
      get: (o, k: string) => {
        if (k in o) return o[k];
        if (k === 'measureText') return (s: string) => ({ width: s.length * 500 });
        if (k === 'drawImage') return () => log.push('picture');
        if (k === 'fillText') return (s: string) => log.push(`text:${s}`);
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop: () => undefined });
        return () => undefined;
      },
      set: (o, k: string, v) => ((o[k] = v), true),
    });
    return { g: g as unknown as Ctx2D, log };
  }
  const src = { still: () => ({ image: {} as CanvasImageSource, width: 1500, height: 1000 }) };

  const drawn = (words: 'over' | 'under', t?: number) => {
    const doc = pileOf(5, { pile: { ...DEFAULT_PILE, words }, background: { ...pileOf(1).background, kind: 'ink' }, heading: { text: 'December', show: true }, subheading: { text: '', show: false } });
    const { resolved, layout, film } = planOf(doc);
    const { g, log } = recorder();
    paintRecap(g, 540, doc, resolved, layout, film, src, { t: t ?? restAt(film.pages[0]), page: 0 });
    return log;
  };

  it('passes the pictures over the title, or under it', () => {
    const over = drawn('over');
    expect(over.filter((x) => x === 'picture')).toHaveLength(5);
    expect(over.lastIndexOf('text:December')).toBeLessThan(over.indexOf('picture'));
    const under = drawn('under');
    expect(under.indexOf('text:December')).toBeGreaterThan(under.lastIndexOf('picture'));
  });

  it('draws the title alone at the seam, never cut to its width', () => {
    expect(new Set(drawn('over', 0))).toEqual(new Set(['text:December']));
  });
});

describe('the clicks', () => {
  it('clicks each arrival and each departure, only when asked', () => {
    const doc = pileOf(6, { pile: { ...DEFAULT_PILE, clicks: true } });
    const { film } = planOf(doc);
    expect(pileClicks(film)).toHaveLength(12);
    expect(filmClicks(doc, film)).toHaveLength(12);
    expect(filmClicks(pileOf(6), film)).toEqual([]);
  });

  it('hears one click where many leave at once', () => {
    const { film } = planOf(pileOf(6, { pile: { ...DEFAULT_PILE, leave: 'once' } }));
    expect(pileClicks(film)).toHaveLength(7);
  });
});

describe('a Pile elsewhere', () => {
  it('keeps its settings as a style, never its shuffle', () => {
    const doc = pileOf(4, { pile: { ...DEFAULT_PILE, path: 'spiral', seed: 99 } });
    const next = withStyle(pileOf(4), styleOf(doc));
    expect(next.pile).toMatchObject({ path: 'spiral', seed: DEFAULT_PILE.seed });
  });

  it('is set by an agent, an impossible value refused', () => {
    const ok = applySettings(pileOf(4), { pile: { path: 'rows', clicks: true } });
    expect(ok.ok && ok.doc.pile.path).toBe('rows');
    expect(applySettings(pileOf(4), { pile: { size: 400 } }).ok).toBe(false);
  });
});

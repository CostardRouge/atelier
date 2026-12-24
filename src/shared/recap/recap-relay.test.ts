import { describe, expect, it } from 'vitest';
import { applySettings } from './recap-commands';
import { createRecapDoc, readRecapDoc, withPictures, withRecap, type RecapDoc, type RecapPicture } from './recap-doc';
import { layoutRecap } from './recap-layout';
import { clipTime, naturalLength, pageAt, planFilm, restAt, type ClipLength } from './recap-motion';
import {
  DEFAULT_RELAY,
  RELAY_KINDS,
  readRelay,
  relayGrid,
  relayLines,
  relayNow,
  relayPassages,
  relayRanks,
  relaySpan,
  relayTile,
  surprisePassage,
  withKind,
  withPassage,
  type RelayPassage,
} from './recap-relay';
import { paintRecap, type Ctx2D } from './recap-paint';
import { filmMoment, restTime } from './recap-rate';
import { resolveRecap } from './recap-slots';
import { styleOf, withStyle } from './recap-style';

const GRID = { C: 7, R: 5 };
const p = (kind: RelayPassage['kind'], from: [number, number], more: Partial<RelayPassage> = {}): RelayPassage => ({ ...DEFAULT_RELAY.one, kind, from, ...more });
const rows = (q: readonly number[], C = 7) => Array.from({ length: q.length / C }, (_, r) => q.slice(r * C, (r + 1) * C));

/** A relay of `n` pictures, chosen by hand in their order. */
function relayOf(n: number, patch: Partial<RecapDoc> = {}, clips: readonly number[] = []): RecapDoc {
  const pics = Array.from({ length: n }, (_, i): RecapPicture => ({ key: `p:${i}`, origin: 'local', name: `${i}.jpg`, kind: clips.includes(i) ? 'video' : 'photo', day: '2026-12-01', minute: i, width: 1500, height: 1000, ...(clips.includes(i) ? { duration: 4 } : {}) }));
  const doc = withPictures(createRecapDoc('relay', 'local', { anchor: '2026-12-01', now: 1 }), pics);
  return withRecap(doc, { range: { from: '2026-12-01', to: '2026-12-31' }, count: n, carousel: { ...doc.carousel, chosen: pics.map((x) => x.key) }, ...patch });
}

const planOf = (doc: RecapDoc) => {
  const resolved = resolveRecap(doc);
  const layout = layoutRecap(doc, resolved);
  const clip: ClipLength = (slot) => resolved.slots.find((s) => s.id === slot)?.picture?.duration ?? null;
  return { resolved, layout, film: planFilm(doc, layout, clip) };
};

describe('relayRanks', () => {
  it('orders the reel’s five patterns as they were read in it', () => {
    // The snake: the middle row from its centre, then up and down mirrored, a tile a step.
    expect(rows(relayRanks(p('snake', [0.5, 0.5]), GRID).q)).toEqual([
      [17, 16, 15, 14, 13, 12, 11],
      [4, 5, 6, 7, 8, 9, 10],
      [3, 2, 1, 0, 1, 2, 3],
      [10, 9, 8, 7, 6, 5, 4],
      [11, 12, 13, 14, 15, 16, 17],
    ]);
    expect(rows(relayRanks(p('wipe', [1, 0]), GRID).q)[0]).toEqual([6, 5, 4, 3, 2, 1, 0]);
    expect(rows(relayRanks(p('wipe', [1, 0]), GRID).q)[4]).toEqual([10, 9, 8, 7, 6, 5, 4]);
    // The chevron: top and bottom ahead, the middle row closes.
    expect(rows(relayRanks(p('chevron', [0, 0.5]), GRID).q).map((r) => r[0])).toEqual([0, 1, 2, 1, 0]);
    const diamond = relayRanks(p('diamond', [0.5, 1]), GRID);
    expect(rows(diamond.q)[4]).toEqual([3, 2, 1, 0, 1, 2, 3]);
    expect(diamond.max).toBe(7);
    const spiral = relayRanks(p('spiral', [0.5, 0.5]), GRID);
    expect(spiral.q[2 * 7 + 3]).toBe(0);
    expect(spiral.q[2 * 7 + 4]).toBe(1);
    expect(spiral.q[1 * 7 + 4]).toBe(2);
  });

  it('ranks every tile from 0, whatever the pattern, the start and the grid', () => {
    for (const grid of [GRID, { C: 3, R: 2 }, { C: 18, R: 32 }]) {
      for (const kind of RELAY_KINDS) {
        for (const from of [[0, 0], [0.5, 0], [1, 0.5], [0.5, 0.5], [0.3, 0.9]] as [number, number][]) {
          for (const back of [false, true]) {
            const { q, max } = relayRanks(p(kind, from, { back }), grid);
            expect(q).toHaveLength(grid.C * grid.R);
            expect(q.every((v) => Number.isInteger(v) && v >= 0 && v <= max)).toBe(true);
            expect(Math.min(...q)).toBe(0);
          }
        }
      }
    }
  });

  it('gives a spiral and a noise one tile a step', () => {
    for (const kind of ['spiral', 'noise'] as const) for (const turn of ['left', 'right'] as const) expect(new Set(relayRanks(p(kind, [0.2, 0.7], { turn }), GRID).q).size).toBe(35);
    expect(relayRanks(p('noise', [0, 0]), GRID, 7).q).not.toEqual(relayRanks(p('noise', [0, 0]), GRID, 8).q);
  });
});

describe('relayPassages', () => {
  it('repeats the sequence to the number of pictures, the last back to the first alone and seen', () => {
    const ps = relayPassages(DEFAULT_RELAY, 10);
    expect(ps.map((x) => x.kind)).toEqual(['snake', 'wipe', 'wipe', 'spiral', 'chevron', 'diamond', 'wipe', 'wipe', 'snake', 'wipe']);
    // The tenth is the sequence's chased wipe: nothing follows it here.
    expect(ps[1].next).toBe('chase');
    expect(ps[9]).toMatchObject({ next: 'after', stay: 1 });
    expect(relayPassages(DEFAULT_RELAY, 1)).toEqual([]);
  });

  it('keeps what was set by hand at its place, and honours a last picture that does not stay', () => {
    const now = relayPassages(DEFAULT_RELAY, 4);
    const relay = withPassage(withPassage(DEFAULT_RELAY, 1, now[1], { kind: 'circle' }), 3, now[3], { stay: 0 });
    expect(relayPassages(relay, 6).map((x) => x.kind)).toEqual(['snake', 'circle', 'wipe', 'spiral', 'chevron', 'diamond']);
    expect(relayPassages(relay, 4)[3].stay).toBe(0);
    expect(relayPassages({ ...relay, sequence: 'one', own: {}, one: p('blinds', [0, 0.5]) }, 3).every((x) => x.kind === 'blinds')).toBe(true);
  });

  it('gives a pattern the time it needs', () => {
    expect(withKind(p('wipe', [0, 0], { len: 0.8 }), 'circle').len).toBe(0.8);
    expect(withKind(p('wipe', [0, 0], { len: 0.8 }), 'spiral').len).toBe(2.5);
    expect(withKind(p('snake', [0, 0], { len: 4 }), 'wipe').len).toBe(1.2);
  });

  it('surprises within the ranges and leaves the rhythm alone', () => {
    for (const r of [0, 0.5, 0.999]) {
      const s = surprisePassage(p('wipe', [0, 0], { next: 'chase', band: 5 }), () => r);
      expect(readRelay({ own: { 0: s } }).own['0']).toEqual(s);
      expect(s).toMatchObject({ next: 'chase', band: 5 });
    }
  });
});

describe('readRelay', () => {
  it('fills what is missing and clamps what is out of range', () => {
    expect(readRelay(undefined)).toEqual(DEFAULT_RELAY);
    const read = readRelay({ cols: 40, dark: 1, line: 'dotted', sequence: 'calm', own: { 2: { kind: 'spiral', from: [3, 'x'], len: 99 }, x: {}, 3: null } });
    expect(read).toMatchObject({ cols: 18, dark: 10, line: 'during', sequence: 'calm' });
    expect(Object.keys(read.own)).toEqual(['2']);
    expect(read.own['2']).toMatchObject({ kind: 'spiral', from: [1, 0], len: 6 });
  });
});

describe('a new Relay', () => {
  it('starts by hand on the feed’s 4:5, seven tiles across, no title', () => {
    const doc = createRecapDoc('relay', 'local', { anchor: '2026-12-01', now: 1 });
    expect(doc.carousel.byHand).toBe(true);
    expect(doc.format).toBe('portrait');
    expect(doc.heading.show).toBe(false);
    expect(relayGrid(doc.relay.cols, 1080, 1350)).toEqual({ C: 7, R: 9 });
    expect(readRecapDoc(JSON.parse(JSON.stringify(doc)), 'local', 2)).toEqual(doc);
  });

  it('is a page per picture', () => {
    const { layout } = planOf(relayOf(5));
    expect(layout.pages).toHaveLength(5);
    expect(layout.pages.every((x) => x.parts.length === 1)).toBe(true);
  });

  it('takes a style with its passages, and an agent’s settings', () => {
    const doc = relayOf(4);
    const styled = withRecap(doc, { relay: { ...doc.relay, cols: 9, own: { 0: p('circle', [0.2, 0.2]) } } });
    expect(withStyle(relayOf(3), styleOf(styled)).relay).toEqual(styled.relay);
    const set = applySettings(doc, { relay: { sequence: 'restless', own: { 1: { kind: 'spiral', from: [0.25, 0.5] } } } });
    expect(set.ok && set.doc.relay.own['1'].kind).toBe('spiral');
    expect(applySettings(doc, { relay: { cols: 50 } }).ok).toBe(false);
  });
});

describe('the film of a Relay', () => {
  it('hands each picture on, the last to the first, and ends once it has been seen', () => {
    const { film } = planOf(relayOf(8));
    const turns = film.relay!;
    expect(turns).toHaveLength(8);
    // Chased: the third wipe starts three steps behind the second; else a passage waits for the one before.
    expect(turns[2].at - turns[1].at).toBeCloseTo(3 * turns[1].step, 6);
    expect(turns[3].at).toBeGreaterThan(turns[2].end);
    expect(film.total).toBeCloseTo(turns[7].end + 1, 6);
    expect(film.pages.map((x) => x.start)).toEqual([0, ...turns.slice(0, 7).map((x) => x.at)]);
    expect(film.pages.reduce((s, x) => s + x.length, 0)).toBeCloseTo(film.total, 6);
    // Its first and last frames are one picture.
    const last = relayTile(turns, 0, film.total - 0.001);
    expect(last.on % 8).toBe(0);
    expect(pageAt(film, turns[4].at + 0.01)).toBe(5);
  });

  it('runs whole at the author’s length', () => {
    for (const length of [6, 60]) {
      const { film } = planOf(relayOf(8, { length }));
      expect(film.total).toBeCloseTo(length, 6);
      expect(film.relay![7].end).toBeLessThanOrEqual(length);
      expect(film.relay![0].at).toBe(0);
    }
    const doc = relayOf(8, { length: 30 });
    expect(naturalLength(doc, planOf(doc).layout)).toBeLessThan(20);
  });

  it('starts every passage on a beat, ends on a bar or at the length set', () => {
    const beat = { period: 0.5, phase: 0.1 };
    const sound = { name: 'x', gain: 1, fade: 0, fit: false, seconds: 200, beat };
    const doc = relayOf(8, { sound, motion: { ...relayOf(1).motion, onBeat: true } });
    const onBeat = (t: number) => Math.abs((t - 0.1) / 0.5 - Math.round((t - 0.1) / 0.5)) < 1e-3;
    const { film } = planOf(doc);
    expect(film.relay!.every((x) => onBeat(x.at))).toBe(true);
    expect(((film.total - 0.1) / 2) % 1).toBeCloseTo(0, 3);
    const set = planOf({ ...doc, length: 12 }).film;
    expect(set.total).toBeCloseTo(12, 6);
    expect(set.relay!.every((x) => onBeat(x.at))).toBe(true);
    // Eight beats do not hold in three seconds: the passages keep their own time.
    const short = planOf({ ...doc, length: 3 }).film;
    expect(short.total).toBeCloseTo(3, 6);
    expect(short.relay![7].end).toBeLessThanOrEqual(3);
  });

  it('follows a sound’s whole loops', () => {
    const sound = { name: 'x', gain: 1, fade: 0, fit: true, seconds: 7, beat: null };
    expect(planOf(relayOf(8, { sound })).film.total).toBeCloseTo(14, 6);
  });

  it('holds a picture alone, and stands with none', () => {
    expect(planOf(relayOf(1)).film).toMatchObject({ total: 3, relay: [] });
    expect(planOf(relayOf(0)).film.pages).toHaveLength(1);
  });

  it('plays each clip while its picture is on the page, the first across the seam', () => {
    const { film, layout } = planOf(relayOf(5, {}, [0, 2]));
    const id = (i: number) => layout.pages[i].parts[0].kind === 'cell' ? (layout.pages[i].parts[0] as { id: string }).id : '';
    const turns = film.relay!;
    const [w] = film.pages[0].clips.get(id(2))!;
    expect(w.from).toBeCloseTo(turns[1].at, 6);
    expect(w.to).toBeGreaterThan(turns[2].end);
    const first = film.pages[3].clips.get(id(0))!;
    const end = clipTime(first, 4, film.total - 1e-4)!;
    expect(clipTime(first, 4, 0)! - end).toBeCloseTo(0, 2);
  });

  it('shows one passage alone, with the one that chases it', () => {
    const { film } = planOf(relayOf(8));
    const ps = relayPassages(DEFAULT_RELAY, 8);
    const turns = film.relay!;
    expect(relaySpan(film, ps, 3)).toEqual([turns[3].at - 0.35, turns[3].end + 0.6]);
    expect(relaySpan(film, ps, 1)![1]).toBeCloseTo(turns[2].end + 0.5, 6);
    expect(relaySpan(film, ps, 0)![0]).toBe(0);
    expect(relaySpan(film, ps, 12)).toBeNull();
    expect(relayNow(turns, turns[3].at + 0.1)).toBe(3);
    expect(relayNow(turns, film.total - 0.01)).toBe(-1);
  });
});

describe('a tile', () => {
  it('cuts, or comes in over the picture it covers', () => {
    const { film } = planOf(relayOf(4));
    const turns = film.relay!;
    const centre = 4 * 7 + 3;
    expect(relayTile(turns, centre, 0)).toEqual({ on: 1, under: 1, e: 1 });
    expect(relayTile(turns, 0, 0)).toMatchObject({ on: 0, e: 1 });
    const soft = turns.map((x) => ({ ...x, tile: 'fade' as const }));
    expect(relayTile(soft, centre, 0.14)).toEqual({ on: 1, under: 0, e: 0.14 / 0.28 });
    expect(relayTile(soft, centre, 0.5).e).toBe(1);
  });

  it('draws the lines while a passage runs, and lets go of them after', () => {
    const { film } = planOf(relayOf(8));
    const turns = film.relay!;
    expect(relayLines('during', turns, turns[4].at, film.total)).toBe(1);
    expect(relayLines('during', turns, turns[7].end + 0.5, film.total)).toBe(0);
    expect(relayLines('never', turns, 1, film.total)).toBe(0);
    expect(relayLines('always', turns, turns[7].end + 0.5, film.total)).toBe(1);
  });
});

describe('a page at rest', () => {
  it('is its picture whole, though it was chased off the page', () => {
    const doc = relayOf(4);
    const { resolved, layout, film } = planOf(doc);
    const drawn: string[] = [];
    const g = new Proxy({ canvas: { width: 270, height: 338 } } as Record<string, unknown>, {
      get: (o, k) => (k in o ? o[k as string] : k === 'drawImage' ? (im: string) => drawn.push(im) : () => undefined),
      set: () => true,
    }) as unknown as Ctx2D;
    paintRecap(g, 270, doc, resolved, layout, film, { still: (key) => ({ image: key as unknown as CanvasImageSource, width: 1500, height: 1000 }) }, { t: restAt(film.pages[2]), page: 2 });
    expect(drawn).toEqual(['p:2']);
  });

  it('keeps that instant when the film holds its images', () => {
    const { film } = planOf(relayOf(4));
    const rates = { fps: 5, clipFps: 'same' } as const;
    film.pages.forEach((x, i) => {
      expect(restTime(film, rates, i)).toBe(x.allOn);
      expect(filmMoment(film, rates, x.allOn).t).toBe(x.allOn);
    });
    expect(filmMoment(film, rates, film.pages[1].start + 0.33).t).toBeCloseTo(film.pages[1].start + 0.2, 6);
  });
});

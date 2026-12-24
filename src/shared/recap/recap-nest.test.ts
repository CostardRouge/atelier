import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NEST,
  apply,
  cameraAt,
  candidates,
  chanceSpot,
  clampSpot,
  colourSpot,
  compose,
  dominantOf,
  insetMap,
  measureGrid,
  nestAt,
  nestChain,
  nestPlan,
  nestState,
  nestTurn,
  oklab,
  placeableStep,
  readNest,
  scaleOf,
  snapTurn,
  spotRules,
  tiltOf,
  turnFits,
  turnMaxSize,
  turnedExtent,
  wrapTurn,
  type NestState,
} from './recap-nest';
import type { RecapLayout } from './recap-layout';
import { DEFAULT_CLIP_PLAY } from './recap-clip-play';
import { clipRate, clipTime } from './recap-motion';

const W = 1080;
const H = 1920;
const close = (a: number, b: number, eps = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(eps);

/** A layout of `n` pages, one full cell each — a Nest's. */
const layoutOf = (n: number): RecapLayout => ({
  pages: Array.from({ length: n }, (_, i) => ({
    key: i ? `q:n:${i}` : 'first',
    width: W,
    height: H,
    bleed: true,
    parts: [{ kind: 'cell', id: `n:${i}`, box: { x: 0, y: 0, w: W, h: H }, col: 0, row: 0, index: i, number: String(i + 1), words: 'bottom' }],
  })),
});

/** An RGBA grid painted by `colour(x, y)`. */
const gridOf = (gw: number, gh: number, colour: (x: number, y: number) => [number, number, number]) => {
  const d = new Uint8ClampedArray(gw * gh * 4);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const [r, g, b] = colour(x, y);
      d.set([r, g, b, 255], (y * gw + x) * 4);
    }
  return measureGrid(d, gw, gh);
};

/** The chain index held whole in a state at rest. */
const held = (st: NestState, n: number) => (st.e <= 0 ? st.k : (st.k + 1) % n);

describe('Nest settings', () => {
  it('read with the lab’s defaults, every number clamped, hand spots kept inside the frame', () => {
    expect(readNest(null)).toEqual(DEFAULT_NEST);
    const r = readNest({ size: 99, move: 0.1, place: 'chance', direction: 'sideways', hand: { 'a>b': { x: 0.99, y: 0.5, s: 0.2 }, bad: { x: 'no' } } });
    expect(r.size).toBe(45);
    expect(r.move).toBe(0.3);
    expect(r.place).toBe('chance');
    expect(r.direction).toBe('pull');
    expect(r.hand).toEqual({ 'a>b': { x: 0.9, y: 0.5, s: 0.2 } });
    expect(clampSpot(0, 0, 2)).toEqual({ x: 0.45, y: 0.45, s: 0.9 });
  });
});

describe('an angle by hand (lab 3)', () => {
  it('wraps into (−180, 180] and snaps to the magnets, or to 15° steps with Shift', () => {
    expect(wrapTurn(190)).toBe(-170);
    expect(wrapTurn(-180)).toBe(180);
    expect(wrapTurn(540)).toBe(180);
    expect(wrapTurn(-0.01)).toBe(0);
    expect(snapTurn(2.6)).toBe(0);
    expect(snapTurn(-88)).toBe(-90);
    expect(snapTurn(-178)).toBe(180);
    expect(snapTurn(177.4)).toBe(180);
    expect(snapTurn(-18.4)).toBe(-18);
    expect(snapTurn(5)).toBe(5);
    expect(snapTurn(22, true)).toBe(15);
    expect(snapTurn(23, true)).toBe(30);
  });

  it('keeps the TURNED inset inside the frame: its extent, the largest that fits, the centre pushed in', () => {
    const a = H / W;
    // Unturned, the extent is the spot's half size on both axes — what `clampSpot` always kept.
    expect(turnedExtent(0.3, 0, a)).toEqual({ ex: 0.15, ey: 0.15 });
    // A quarter turn in a story frame: the box lies across, wider than tall in the frame's fractions.
    const q = turnedExtent(0.3, 90, a);
    close(q.ex, (0.3 * a) / 2);
    close(q.ey, 0.3 / a / 2);
    close(turnMaxSize(90, a), 1 / a);
    expect(turnFits(0.5, 90, a)).toBe(true);
    expect(turnFits(0.6, 90, a)).toBe(false);
    const c = clampSpot(0.95, 0.5, 0.3, 90, a);
    close(c.x, 1 - q.ex);
    expect(c.r).toBe(90);
    // Too big to fit turned, even centred: it is shrunk (the hand refuses such a turn; a stored one is drawn smaller).
    const big = clampSpot(0.5, 0.5, 0.9, 45, a);
    close(big.s, turnMaxSize(45, a));
    // No angle: the spot is clamped as before, with no `r`.
    expect(clampSpot(0.5, 0.5, 0.2)).toEqual({ x: 0.5, y: 0.5, s: 0.2 });
  });

  it('is kept by the reading, and replaces Tilt for that pair in By hand only', () => {
    const r = readNest({ place: 'hand', tilt: 10, hand: { 'a>b': { x: 0.5, y: 0.5, s: 0.2, r: 370 }, 'c>d': { x: 0.5, y: 0.5, s: 0.2, r: 'no' } } });
    expect(r.hand['a>b']).toEqual({ x: 0.5, y: 0.5, s: 0.2, r: 10 });
    expect(r.hand['c>d']).toEqual({ x: 0.5, y: 0.5, s: 0.2 });
    close(nestTurn(r, 0, 'a>b'), (10 * Math.PI) / 180);
    close(nestTurn(r, 1, 'a>b'), (10 * Math.PI) / 180);
    // A pair placed without an angle, and one not placed, keep Tilt.
    expect(nestTurn(r, 1, 'c>d')).toBe(tiltOf(10, 1, 'c>d'));
    expect(nestTurn(r, 1, 'e>f')).toBe(tiltOf(10, 1, 'e>f'));
    // Colour and Chance have Tilt alone, whatever the hand left.
    expect(nestTurn({ ...r, place: 'colour' }, 0, 'a>b')).toBe(tiltOf(10, 0, 'a>b'));
  });

  it('turns the camera: a turned inset spirals the pull-back from the inner picture upright to the host', () => {
    const M = insetMap({ x: 0.5, y: 0.5, s: 0.3 }, Math.PI / 2, W, H);
    const angle = (e: number) => {
      const A = cameraAt(M, e).A;
      return Math.atan2(A[1], A[0]);
    };
    close(angle(0), -Math.PI / 2);
    close(angle(0.5), -Math.PI / 4);
    close(angle(1), 0);
  });
});

describe('the camera', () => {
  const M = insetMap({ x: 0.3, y: 0.7, s: 0.14 }, 0.2, W, H);

  it('holds the inner picture whole at the move’s start, the outer one at its end', () => {
    const start = compose(cameraAt(M, 0), M);
    close(start.A[0], 1);
    close(start.A[1], 0);
    close(start.B[0], 0, 1e-6);
    close(start.B[1], 0, 1e-6);
    const end = cameraAt(M, 1);
    close(end.A[0], 1);
    close(end.B[0], 0);
  });

  it('zooms log-linearly: half way, the scale is the inset’s square root', () => {
    close(scaleOf(cameraAt(M, 0.5)), 1 / Math.sqrt(0.14), 1e-9);
  });

  it('puts the inset’s centre on its spot', () => {
    const c = apply(M, [W / 2, H / 2]);
    close(c[0], 0.3 * W, 1e-9);
    close(c[1], 0.7 * H, 1e-9);
  });
});

describe('the time', () => {
  for (const direction of ['pull', 'dive'] as const)
    for (const loop of [true, false])
      it(`a page opens holding its own picture (${direction}, ${loop ? 'loop' : 'once'})`, () => {
        const n = 4;
        const chain = nestChain(n, direction, loop);
        for (let p = 0; p < n; p++) {
          const st = nestState(p, 0, n, { direction, loop, ease: 'expo' })!;
          expect(chain[held(st, n)]).toBe(p);
          // The inset a hand places lies inside the picture held.
          const k = placeableStep(st, n, loop);
          if (k >= 0) expect((k + 1) % n).toBe(held(st, n));
        }
      });

  it('a move ends on the next picture; looping, the last lands back on the first', () => {
    const n = 3;
    const end = nestState(n - 1, 1, n, { direction: 'pull', loop: true, ease: 'expo' })!;
    expect(nestChain(n, 'pull', true)[held(end, n)]).toBe(0);
    expect(nestState(0, 0, 1, DEFAULT_NEST)).toBeNull();
  });

  it('plans a page per picture, the move after the hold; once, the last page only holds', () => {
    const plan = nestPlan({ hold: 0.25, move: 0.85, loop: false, direction: 'pull' }, layoutOf(3));
    expect(plan.pages.map((p) => p.start)).toEqual([0, 1.1, 2.2]);
    expect(plan.pages[0].cells.get('n:0')).toEqual({ at: 0.25, dur: 0.85 });
    expect(plan.pages[2].cells.get('n:2')).toEqual({ at: 2.2, dur: 0 });
    close(plan.total, 2.7);
    const looped = nestPlan({ hold: 0.25, move: 0.85, loop: true, direction: 'pull' }, layoutOf(3));
    close(looped.total, 3.3);
    const mid = nestAt(looped, layoutOf(3), 1.1 + 0.25 + 0.425);
    expect(mid.p).toBe(1);
    close(mid.u, 0.5, 1e-9);
    expect(nestAt(looped, layoutOf(3), -1)).toEqual({ p: 0, u: 0 });
  });

  it('gives a clip its own time on screen and one window every page carries', () => {
    // The second of three pictures is a ten-second clip asked on screen for three seconds, whole.
    const length = Object.assign((slot: string) => (slot === 'n:1' ? 10 : null), {
      play: (slot: string) => (slot === 'n:1' ? { ...DEFAULT_CLIP_PLAY, mode: 'whole' as const, onScreen: 3 } : null),
    });
    const plan = nestPlan({ hold: 0.25, move: 0.85, loop: true, direction: 'pull' }, layoutOf(3), length);
    // Its page is three seconds: the Nest's move at its end, the rest held; the others keep the Nest's length.
    expect(plan.pages.map((p) => +p.start.toFixed(2))).toEqual([0, 1.1, 4.1]);
    close(plan.pages[1].length, 3);
    expect(plan.pages[1].cells.get('n:1')).toEqual({ at: 1.1 + 2.15, dur: 0.85 });
    close(plan.total, 5.2);
    // The same window on every page: the clip is seen before its page (the host revealed) and after (the inset).
    for (const page of plan.pages) expect(page.clips.get('n:1')).toEqual([{ from: 1.1, to: 4.1, fit: true, hold: true }]);
    expect(plan.pages[0].clips.has('n:0')).toBe(false);
    // Untouched, a clip takes the Nest's own time and plays from its start at 1×.
    const plain = nestPlan({ hold: 0.25, move: 0.85, loop: true, direction: 'pull' }, layoutOf(3), (slot) => (slot === 'n:1' ? 10 : null));
    expect(plain.pages.map((p) => +p.start.toFixed(2))).toEqual([0, 1.1, 2.2]);
    expect(plain.pages[0].clips.get('n:1')).toEqual([{ from: 1.1, to: 2.2, offset: 0, rate: 1, hold: true }]);
  });

  const clipAt = (page: number, play: object, len = 10) => Object.assign((slot: string) => (slot === `n:${page}` ? len : null), { play: (slot: string) => (slot === `n:${page}` ? { ...DEFAULT_CLIP_PLAY, ...play } : null) });
  const nest = { hold: 0.25, move: 0.75, loop: false, direction: 'pull' as 'pull' | 'dive' };
  const passage = (n: typeof nest, page: number, play: object, pages = 4) => {
    const w = nestPlan(n, layoutOf(pages), clipAt(page, play)).pages[0].clips.get(`n:${page}`)!;
    return w.map((x) => [+x.from.toFixed(3), +x.to.toFixed(3)]);
  };

  it('moves a clip while it is uncovered, shrinking, and nested one level deep', () => {
    expect(passage(nest, 1, {})).toEqual([[1, 2]]);
    expect(passage(nest, 1, { revealed: true })).toEqual([[0.25, 2]]);
    expect(passage(nest, 1, { shrinking: false })).toEqual([[1, 1.25]]);
    expect(passage(nest, 1, { revealed: true, nested: true })).toEqual([[0.25, 3]]);
    // The first picture of a Nest that does not loop is uncovered by nothing; the last is nested in nothing.
    expect(passage(nest, 0, { revealed: true })).toEqual([[0, 1]]);
    expect(passage(nest, 3, { nested: true })).toEqual([[3, 3.5]]);
  });

  it('diving in, a clip is nested before its page and grows into it', () => {
    const dive = { ...nest, direction: 'dive' as 'pull' | 'dive' };
    expect(passage(dive, 2, { nested: true })).toEqual([[0.25, 3]]);
    expect(passage(dive, 1, { nested: true })).toEqual([[0, 2]]);
  });

  it('runs a clip across the seam of a loop without a jump', () => {
    const loop = { ...nest, loop: true };
    // Uncovered by the last picture's move, then on screen from the film's first second: laid at both ends.
    expect(passage(loop, 0, { revealed: true })).toEqual([[3.25, 5], [-0.75, 1]]);
    expect(passage(loop, 3, { nested: true })).toEqual([[3, 5], [-1, 1]]);
    const w = nestPlan(loop, layoutOf(4), clipAt(0, { revealed: true })).pages[0].clips.get('n:0')!;
    expect(clipTime(w, 10, 0)!).toBeCloseTo(clipTime(w, 10, 4 - 1e-6)!, 4);
    // Between its two turns it holds the image it stopped on.
    expect(clipTime(w, 10, 2)!).toBeCloseTo(1.75 - 1 / 30, 6);
    expect(clipRate(w, 10, 2)).toBe(0);
  });

  it('loops a whole clip as an inset at the pace of its passage', () => {
    // Ten seconds over its own second, then on inside the next picture: from its start again, no jump.
    const w = nestPlan(nest, layoutOf(4), clipAt(1, { mode: 'whole', nested: true })).pages[0].clips.get('n:1')!;
    expect(clipTime(w, 10, 1.5)!).toBeCloseTo(5, 6);
    expect(clipTime(w, 10, 2.25)!).toBeCloseTo(2.5, 6);
    // Diving in, it reaches its first image as it starts to grow.
    const d = nestPlan({ ...nest, direction: 'dive' }, layoutOf(4), clipAt(2, { mode: 'whole', nested: true })).pages[0].clips.get('n:2')!;
    expect(clipTime(d, 10, 1.25)!).toBeCloseTo(0, 6);
  });

  it('keeps a clip’s time to the move that shows it', () => {
    // A time on screen shorter than the move: the move takes it whole.
    const short = nestPlan({ hold: 0.25, move: 0.85, loop: true, direction: 'pull' }, layoutOf(3), Object.assign((slot: string) => (slot === 'n:1' ? 10 : null), { play: () => ({ ...DEFAULT_CLIP_PLAY, mode: 'still' as const, frame: 2, onScreen: 0.6 }) }));
    expect(short.pages[1].cells.get('n:1')).toEqual({ at: 1.1, dur: 0.6 });
  });
});

describe('where a picture lands', () => {
  const orange: [number, number, number] = [230, 120, 30];
  const blue: [number, number, number] = [30, 70, 200];
  const rules = { size: 0.14, margin: 0.06, top: 0.06, bottom: 0.06, calm: 20 };

  it('by colour: the host’s spot closest to the picture’s colour', () => {
    const host = gridOf(32, 57, (x) => (x < 16 ? orange : blue));
    const spot = colourSpot(host, oklab(...orange), rules);
    expect(spot.x).toBeLessThan(0.5);
    expect(colourSpot(host, oklab(...blue), rules).x).toBeGreaterThan(0.5);
  });

  it('calm areas preferred: the flat half beats the busy one of the same mean', () => {
    const grey = 128;
    const host = gridOf(32, 57, (x, y) => (x < 16 ? ((x + y) % 2 ? [grey + 60, grey + 60, grey + 60] : [grey - 60, grey - 60, grey - 60]) : [grey, grey, grey]));
    const target = oklab(grey, grey, grey);
    expect(colourSpot(host, target, { ...rules, calm: 100 }).x).toBeGreaterThan(0.5);
  });

  it('keeps clear of the margins and of a Reel’s buttons', () => {
    const host = gridOf(32, 57, () => orange);
    const safe = spotRules({ ...DEFAULT_NEST, margin: 6 }, true);
    for (const c of candidates(host, oklab(...orange), safe)) {
      expect(c.y - 0.07).toBeGreaterThanOrEqual(0.12 - 0.02);
      expect(c.y + 0.07).toBeLessThanOrEqual(1 - 0.16 + 0.02);
    }
  });

  it('by chance: the same pair and seed land the same, another seed elsewhere', () => {
    const host = gridOf(32, 57, () => blue);
    const a = chanceSpot(host, rules, 'a>b', 0);
    expect(chanceSpot(host, rules, 'a>b', 0)).toEqual(a);
    const others = [1, 2, 3, 4].map((s) => chanceSpot(host, rules, 'a>b', s));
    expect(others.some((o) => o.x !== a.x || o.y !== a.y)).toBe(true);
  });

  it('the dominant colour: a vivid patch wins over a larger grey mass', () => {
    const pts = [...Array.from({ length: 70 }, () => oklab(120, 125, 118)), ...Array.from({ length: 30 }, () => oklab(...orange))];
    const dom = dominantOf(pts);
    expect(dom[1]).toBeGreaterThan(0.05);
  });
});

/**
 * A Peek DRAWN (`recap-peek.ts` is its model): the picture, the tiles that let
 * its neighbours through, the grid over them.
 *
 * As in a Relay every picture covers the whole page, so a tile is a copy from
 * one place to the SAME place, out of a page laid once (`RelayPages`). Tiles of
 * one column that touch go in one copy: near the edge most of them do.
 */

import { spaceOf } from '../colour/canvas-gamut';
import type { Ctx2D } from './recap-paint';
import { peekKnots, peekNoise, peekShare, peekThreshold, type RecapPeek } from './recap-peek';
import { pagesOf, type Cover, type RelayPages, type RelayPicture } from './recap-relay-paint';

/** A picture seen through the tiles of one side. */
export interface PeekThrough {
  picture: RelayPicture;
  /** Where the tiles begin, a fraction of the page from the side opposite theirs. */
  start: number;
  /** On the left, towards the picture before. */
  left?: boolean;
}

/** Two sides never blink alike, nor two slides: each page is at another moment of the noise. */
const LEFT = 500;
const APART = 3.7;

export interface PeekScene {
  picture: RelayPicture;
  through: readonly PeekThrough[];
  /** The page's place, which sets its moment of the noise. */
  page: number;
  /** Seconds into the page. */
  u: number;
}

/** The page's picture and its tiles over the whole canvas of `g`, in its own pixels. */
export function paintPeek(g: Ctx2D, scene: PeekScene, peek: RecapPeek, k: number, cover: Cover, held: RelayPages = pagesOf(g.canvas)): void {
  const W = g.canvas.width;
  const H = g.canvas.height;
  const space = spaceOf(g);
  const z = W / peek.cols;
  const rows = Math.ceil(H / z - 1e-6);
  const knots = peekKnots(peek.life);
  const t = scene.u + scene.page * APART;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  const base = held.page(scene.picture, W, H, space, k, cover);
  if (base) g.drawImage(base, 0, 0);
  for (const side of scene.through) {
    const under = held.page(side.picture, W, H, space, k, cover);
    if (!under) continue;
    for (let c = 0; c < peek.cols; c++) {
      const limit = peekThreshold(peekShare((c + 0.5) / peek.cols, side.start, peek.reach / 100, peek.edge / 100));
      if (limit < 0) continue;
      const col = side.left ? peek.cols - 1 - c : c;
      const x = Math.round(col * z);
      const w = Math.round((col + 1) * z) - x;
      const on = (r: number) => limit > 1 || peekNoise(col + (side.left ? LEFT : 0), r, t, knots, peek.seed) < limit;
      let from = -1;
      for (let r = 0; r <= rows; r++) {
        const lit = r < rows && on(r);
        if (lit && from < 0) from = r;
        else if (!lit && from >= 0) {
          const y = Math.round(from * z);
          const h = Math.min(H, Math.round(r * z)) - y;
          if (w > 0 && h > 0) g.drawImage(under, x, y, w, h, x, y, w, h);
          from = -1;
        }
      }
    }
  }
  g.restore();
}

/** The size the lines are given for: the reel's own width. */
const LINE_PAGE = 1288;

/** The grid's inner lines over the canvas of `g`: black, a faint light on each side of them. */
export function paintPeekGrid(g: Ctx2D, peek: Pick<RecapPeek, 'cols' | 'line' | 'dark' | 'glass'>): void {
  const W = g.canvas.width;
  const H = g.canvas.height;
  const l = (peek.line * W) / LINE_PAGE;
  if (l <= 0) return;
  const z = W / peek.cols;
  // One path a colour: where two lines cross the veil is laid once.
  const run = (off: number, w: number, style: string) => {
    g.fillStyle = style;
    g.beginPath();
    for (let c = 1; c < peek.cols; c++) g.rect(Math.round(c * z) - w / 2 + off, 0, w, H);
    for (let r = 1; r * z < H - 0.5; r++) g.rect(0, Math.round(r * z) - w / 2 + off, W, w);
    g.fill();
  };
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (peek.glass) {
    run(-l, l * 0.9, 'rgba(255,255,255,0.1)');
    run(l, l * 0.9, 'rgba(255,255,255,0.1)');
  }
  if (peek.dark > 0) run(0, l, `rgba(0,0,0,${peek.dark / 100})`);
  g.restore();
}

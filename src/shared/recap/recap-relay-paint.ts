/**
 * A Relay DRAWN (`recap-relay.ts` is its model): each tile cut out of the
 * picture it shows at this moment, the lines of the grid over them.
 *
 * Every picture covers the whole page, so a tile is a copy from one place to
 * the SAME place: each picture is laid once at the page's size on a canvas of
 * its own, and a frame copies runs of tiles, never a print
 * (`performance.md`, rule 5). Only the pictures passing are held — a page of
 * pixels each — and one that comes back is laid again.
 */

import { spaceOf } from '../colour/canvas-gamut';
import type { Frame } from './recap-frame';
import { relayLines, relayTile, type RelayGrid, type RelayLine, type RelayTurn } from './recap-relay';
import type { Ctx2D, Drawable } from './recap-paint';

/** A picture filling the page, as it is framed. */
export interface RelayPicture {
  key: string;
  drawable: Drawable | null;
  frame: Frame | undefined;
  /** A clip's: the same element shows another image every frame. */
  live: boolean;
  /** Words printed on it (the first picture's title), drawn in the page's own units; they leave with its tiles. */
  words?: (g: Ctx2D) => void;
}

/** Fills the box `w × h` at the origin with a picture. */
export type Cover = (g: Ctx2D, d: Drawable | null, w: number, h: number, frame: Frame | undefined) => void;

type Copy = { picture: RelayPicture; canvas: OffscreenCanvas; g: OffscreenCanvasRenderingContext2D };

/** Three pictures share the page at most in the sequences offered; a fourth is the next one's. */
const HELD = 4;

/** The pictures laid at one canvas's size, the least recently used given up first. */
export class RelayPages {
  private held: Copy[] = [];
  private size = '';

  /** `picture` at `w × h`; null without an OffscreenCanvas (node, a test). `k` is the canvas's pixels to one of the page's. */
  page(picture: RelayPicture, w: number, h: number, space: PredefinedColorSpace, k: number, cover: Cover): OffscreenCanvas | null {
    if (typeof OffscreenCanvas === 'undefined' || w < 1 || h < 1) return null;
    const size = `${w}x${h}|${space}`;
    if (size !== this.size) {
      this.held = [];
      this.size = size;
    }
    const i = this.held.findIndex((c) => c.picture.key === picture.key);
    let copy = i >= 0 ? this.held.splice(i, 1)[0] : undefined;
    const was = copy?.picture;
    const same = was && !picture.live && !picture.words && !was.live && !was.words && was.drawable?.image === picture.drawable?.image && was.frame === picture.frame;
    if (!copy) {
      copy = this.held.length >= HELD ? this.held.shift() : undefined;
      if (!copy) {
        const canvas = new OffscreenCanvas(w, h);
        const g = canvas.getContext('2d', { colorSpace: space });
        if (!g) return null;
        copy = { picture, canvas, g };
      }
    }
    if (!same) {
      const { g } = copy;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      cover(g, picture.drawable, w, h, picture.frame);
      if (picture.words) {
        g.setTransform(k, 0, 0, k, 0, 0);
        picture.words(g);
        g.setTransform(1, 0, 0, 1, 0, 0);
      }
      copy.picture = picture;
    }
    this.held.push(copy);
    return copy.canvas;
  }
}

const pages = new WeakMap<object, RelayPages>();
/** The pages kept beside a canvas: they go with it. */
export function pagesOf(canvas: object): RelayPages {
  let p = pages.get(canvas);
  if (!p) pages.set(canvas, (p = new RelayPages()));
  return p;
}

export interface RelayScene {
  turns: readonly RelayTurn[];
  grid: RelayGrid;
  /** The picture `i` passages after the first (it wraps round the film's own pictures). */
  picture: (i: number) => RelayPicture;
}

/** The tiles at `t` over the whole canvas of `g`, in its own pixels: a tile's edges fall on whole ones, so no seam shows. */
export function paintRelayTiles(g: Ctx2D, scene: RelayScene, t: number, k: number, cover: Cover, held: RelayPages = pagesOf(g.canvas)): void {
  const { C, R } = scene.grid;
  const W = g.canvas.width;
  const H = g.canvas.height;
  const space = spaceOf(g);
  const X = (c: number) => Math.round((c * W) / C);
  const Y = (r: number) => Math.round((r * H) / R);
  // One lookup per picture per frame, so a clip's image is laid once for all its tiles.
  const laid = new Map<string, { image: CanvasImageSource } | null>();
  const imageOf = (i: number) => {
    const picture = scene.picture(i);
    let l = laid.get(picture.key);
    if (l === undefined) {
      const image = held.page(picture, W, H, space, k, cover);
      l = image ? { image } : null;
      laid.set(picture.key, l);
    }
    return l?.image ?? null;
  };
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  const put = (i: number, c0: number, c1: number, r: number, zoom = 1) => {
    const image = imageOf(i);
    if (!image) return;
    const x = X(c0);
    const y = Y(r);
    const w = X(c1) - x;
    const h = Y(r + 1) - y;
    // Growing, the tile opens from its own middle, on the pixels it will show.
    const u = w * zoom;
    const v = h * zoom;
    const a = x + (w - u) / 2;
    const b = y + (h - v) / 2;
    if (u > 0 && v > 0) g.drawImage(image, a, b, u, v, a, b, u, v);
  };
  for (let r = 0; r < R; r++) {
    // Neighbours at rest on the same picture go in one copy.
    let from = 0;
    let on = -1;
    const flush = (to: number) => {
      if (on >= 0 && to > from) put(on, from, to, r);
      on = -1;
    };
    for (let c = 0; c < C; c++) {
      const look = relayTile(scene.turns, r * C + c, t);
      if (look.e >= 1) {
        if (look.on !== on) {
          flush(c);
          from = c;
          on = look.on;
        }
        continue;
      }
      flush(c);
      put(look.under, c, c + 1, r);
      if (scene.turns[look.on - 1].tile === 'fade') {
        g.globalAlpha = look.e;
        put(look.on, c, c + 1, r);
        g.globalAlpha = 1;
      } else put(look.on, c, c + 1, r, 1 - (1 - look.e) ** 3);
    }
    flush(C);
  }
  g.restore();
}

/** The grid's inner lines over the canvas of `g`, black, `alpha` strong. */
export function paintRelayLines(g: Ctx2D, { C, R }: RelayGrid, alpha: number): void {
  if (alpha <= 0) return;
  const W = g.canvas.width;
  const H = g.canvas.height;
  const l = Math.max(1, W * 0.0025);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = `rgba(0,0,0,${alpha})`;
  for (let c = 1; c < C; c++) g.fillRect(Math.round((c * W) / C) - l / 2, 0, l, H);
  // Crossings are drawn once: two veils would show as darker knots.
  for (let r = 1; r < R; r++) {
    const y = Math.round((r * H) / R) - l / 2;
    for (let c = 0; c < C; c++) {
      const x0 = c ? Math.round((c * W) / C) + l / 2 : 0;
      const x1 = c < C - 1 ? Math.round(((c + 1) * W) / C) - l / 2 : W;
      g.fillRect(x0, y, x1 - x0, l);
    }
  }
  g.restore();
}

/** The strength of the lines at `t`, their darkness counted in. */
export const linesAlpha = (relay: { line: RelayLine; dark: number }, turns: readonly RelayTurn[], t: number, loop: number) => (relayLines(relay.line, turns, t, loop) * relay.dark) / 100;


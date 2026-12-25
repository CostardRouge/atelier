/**
 * A Pile DRAWN (`recap-pile.ts` is its model): the pictures that are there at
 * this moment, each whole and plain, the last to land on top.
 *
 * Forty pictures scaled from their prints on every frame is what a phone
 * cannot do, and between two landings nothing moves (`performance.md`, rule
 * 5). So the pictures at rest are laid once on a page of their own, which the
 * frames draw: a landing adds one to it, a departure lays it again — from
 * copies already at their size, never from the prints. Without an
 * OffscreenCanvas (node, a test) they are drawn one by one.
 */

import { spaceOf } from '../colour/canvas-gamut';
import { pileLook, pileShows, type PileEntrance } from './recap-pile';
import { framedDraw, type Frame } from './recap-frame';
import type { Box, RecapPage } from './recap-layout';
import type { PagePlan } from './recap-motion';
import type { Ctx2D, Drawable } from './recap-paint';

export interface PileItem {
  id: string;
  box: Box;
  /** Its picture, or null while it is not in hand. */
  still: Drawable | null;
  frame: Frame | undefined;
}

const WAITING = 'rgba(244,240,231,0.08)';

/** One picture filling its box, by its own frame. */
function lay(g: Ctx2D, item: Pick<PileItem, 'still' | 'frame'>, box: Box): void {
  const { still } = item;
  if (!still || still.width <= 0 || still.height <= 0) {
    g.fillStyle = WAITING;
    g.fillRect(box.x, box.y, box.w, box.h);
    return;
  }
  const d = framedDraw(still.width, still.height, box, item.frame);
  if (!d.angle) {
    g.drawImage(still.image, d.win.sx, d.win.sy, d.win.sw, d.win.sh, box.x, box.y, box.w, box.h);
    return;
  }
  // Turned: drawn larger round its centre, and cut to its box.
  g.save();
  g.beginPath();
  g.rect(box.x, box.y, box.w, box.h);
  g.clip();
  g.translate(d.cx, d.cy);
  g.rotate(d.angle);
  g.drawImage(still.image, d.win.sx, d.win.sy, d.win.sw, d.win.sh, -d.w / 2, -d.h / 2, d.w, d.h);
  g.restore();
}

interface Laid {
  /** The canvas's own pixels, and the space of its colours: a stage on a P3 screen keeps them. */
  width: number;
  height: number;
  space: PredefinedColorSpace;
  page: OffscreenCanvas;
  g: OffscreenCanvasRenderingContext2D;
  /** What lies on `page`, bottom to top. */
  on: PileItem[];
  copies: Map<string, { item: PileItem; copy: OffscreenCanvas }>;
}

/** One page of rest per film plan: it goes with the plan. */
const laid = new WeakMap<PagePlan, Laid>();

const same = (a: PileItem, b: PileItem) => a.id === b.id && a.still?.image === b.still?.image && a.frame === b.frame && a.box === b.box;

function open(width: number, height: number, space: PredefinedColorSpace): { canvas: OffscreenCanvas; g: OffscreenCanvasRenderingContext2D } | null {
  const canvas = new OffscreenCanvas(width, height);
  const g = canvas.getContext('2d', { colorSpace: space });
  if (!g) return null;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  return { canvas, g };
}

/** The page of rest holding exactly `rest`, or null where there is no offscreen canvas. */
function restPage(plan: PagePlan, rest: PileItem[], k: number, width: number, height: number, space: PredefinedColorSpace): OffscreenCanvas | null {
  if (typeof OffscreenCanvas === 'undefined' || width < 1 || height < 1) return null;
  let held = laid.get(plan);
  if (!held || held.width !== width || held.height !== height || held.space !== space) {
    const made = open(width, height, space);
    if (!made) return null;
    held = { width, height, space, page: made.canvas, g: made.g, on: [], copies: new Map() };
    laid.set(plan, held);
  }
  // Only what landed since is added; a picture gone, or changed, lays the page again.
  const kept = held.on.length <= rest.length && held.on.every((item, i) => same(item, rest[i]));
  if (!kept) {
    held.g.clearRect(0, 0, width, height);
    held.on = [];
  }
  for (const item of rest.slice(held.on.length)) {
    const w = Math.max(1, Math.round(item.box.w * k));
    const h = Math.max(1, Math.round(item.box.h * k));
    let made = held.copies.get(item.id);
    if (!made || !same(made.item, item)) {
      const c = open(w, h, space);
      if (!c) return null;
      lay(c.g, item, { x: 0, y: 0, w, h });
      made = { item, copy: c.canvas };
      held.copies.set(item.id, made);
    }
    held.g.drawImage(made.copy, Math.round(item.box.x * k), Math.round(item.box.y * k));
    held.on.push(item);
  }
  return held.page;
}

/** The pictures of the pile at `t`, on `page`; `k` is the canvas's pixels to one of the page's. */
export function paintPile(g: Ctx2D, page: RecapPage, plan: PagePlan, items: readonly PileItem[], entrance: PileEntrance, t: number, k: number): void {
  const there = items.filter((i) => pileShows(plan, i.id, t));
  // They land in order: from the first still landing on, each is drawn by itself.
  let landing = there.findIndex((i) => {
    const span = plan.cells.get(i.id)!;
    return t < span.at + span.dur;
  });
  if (landing < 0) landing = there.length;
  const rest = there.slice(0, landing);
  if (rest.length) {
    const canvas = restPage(plan, rest, k, Math.round(page.width * k), Math.round(page.height * k), spaceOf(g));
    if (canvas) g.drawImage(canvas, 0, 0, page.width, page.height);
    else for (const i of rest) lay(g, i, i.box);
  }
  for (const i of there.slice(landing)) {
    const look = pileLook(entrance, plan.cells.get(i.id)!, t);
    if (look.alpha <= 0) continue;
    const w = i.box.w * look.scale;
    const h = i.box.h * look.scale;
    g.globalAlpha = look.alpha;
    lay(g, i, { x: i.box.x + (i.box.w - w) / 2, y: i.box.y + (i.box.h - h) / 2, w, h });
  }
  g.globalAlpha = 1;
}

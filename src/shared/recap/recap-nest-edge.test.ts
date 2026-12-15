import { describe, expect, it } from 'vitest';
import { edgeAlpha, edgeGeometry, edgeMorph, edgePolygon, edgeReach, fillEdgeMask, insideDistance, isPlainEdge } from './recap-nest-edge';

const W = 1080;
const H = 1920;

describe('a Nest inset’s edge', () => {
  it('settles during the move: nothing while the picture is the frame, whole before it lands', () => {
    expect(edgeMorph(0)).toBe(0);
    expect(edgeMorph(0.12)).toBe(0);
    expect(edgeMorph(0.82)).toBe(1);
    expect(edgeMorph(1)).toBe(1);
    expect(edgeMorph(0.47)).toBeCloseTo(0.5, 6);
  });

  it('is the rectangle it always was by default, corners and all', () => {
    const g = edgeGeometry('rect', W, H, 40, 1);
    expect(g).toEqual({ hw: 540, hh: 960, r: 40, cut: Infinity });
    expect(edgePolygon(g)).toBeNull();
    // The centre is as far in as the half width; an edge is at 0; a corner is outside its rounding.
    expect(insideDistance(g, 0, 0)).toBeCloseTo(540, 6);
    expect(insideDistance(g, 540, 0)).toBeCloseTo(0, 6);
    expect(insideDistance(g, 539, 959)).toBeLessThan(0);
    expect(insideDistance(g, 600, 0)).toBeCloseTo(-60, 6);
  });

  it('makes a true circle on the width, from the whole rectangle', () => {
    expect(edgeGeometry('circle', W, H, 0, 0)).toEqual({ hw: 540, hh: 960, r: 0, cut: Infinity });
    const g = edgeGeometry('circle', W, H, 0, 1);
    expect(g).toEqual({ hw: 540, hh: 540, r: 540, cut: Infinity });
    // On the circle at any angle; the frame's top is cropped.
    for (const a of [0, 0.7, 1.9, 3.1]) expect(insideDistance(g, 540 * Math.cos(a), 540 * Math.sin(a))).toBeCloseTo(0, 6);
    expect(insideDistance(g, 0, 900)).toBeLessThan(0);
    expect(insideDistance(g, 0, 0)).toBeCloseTo(540, 6);
    // Half way: a rounded box between the two.
    const half = edgeGeometry('circle', W, H, 0, 0.5);
    expect(half.hh).toBeCloseTo(750, 6);
    expect(half.r).toBeCloseTo(270, 6);
  });

  it('makes a diamond of the width, cut from the rectangle’s corners', () => {
    expect(edgePolygon(edgeGeometry('diamond', W, H, 0, 0))).toBeNull();
    const g = edgeGeometry('diamond', W, H, 0, 1);
    expect(g.cut).toBeCloseTo(540, 6);
    const pts = edgePolygon(g)!;
    // Four corners, each said twice.
    expect(pts.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`)).toEqual(['0,-540', '0,-540', '540,0', '540,0', '0,540', '0,540', '-540,0', '-540,0']);
    expect(insideDistance(g, 270, 270)).toBeCloseTo(0, 6);
    expect(insideDistance(g, 0, 0)).toBeCloseTo(540 * Math.SQRT1_2, 6);
    expect(insideDistance(g, 400, 400)).toBeLessThan(0);
    // Half way the corners are cut, the sides still stand.
    const mid = edgePolygon(edgeGeometry('diamond', W, H, 0, 0.5))!;
    expect(new Set(mid.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`)).size).toBe(8);
  });

  it('fades from the edge inward along its falloff, and not at all at reach 0', () => {
    expect(edgeReach(0, W, 1)).toBe(0);
    expect(edgeReach(100, W, 1)).toBeCloseTo(486, 6);
    expect(edgeReach(50, W, 0.5)).toBeCloseTo(121.5, 6);
    expect(edgeAlpha(-1, 100, 'linear', 0)).toBe(0);
    expect(edgeAlpha(10, 0, 'linear', 0)).toBe(1);
    expect(edgeAlpha(100, 100, 'linear', 0)).toBe(1);
    expect(edgeAlpha(50, 100, 'linear', 0)).toBeCloseTo(0.5, 9);
    expect(edgeAlpha(50, 100, 'smooth', 0)).toBeCloseTo(0.5, 9);
    expect(edgeAlpha(50, 100, 'steep', 0)).toBeLessThan(0.25);
    // What is left at the edge itself.
    expect(edgeAlpha(0.0001, 100, 'linear', 40)).toBeCloseTo(0.4, 3);
    expect(edgeAlpha(50, 100, 'linear', 40)).toBeCloseTo(0.7, 9);
  });

  it('writes the fade as a mask: clear at the corners of a circle, whole at its heart', () => {
    const mw = 9;
    const mh = 16;
    const out = new Uint8ClampedArray(mw * mh * 4);
    fillEdgeMask(out, mw, mh, W, H, { shape: 'circle', fade: 40, falloff: 'smooth', edgeOpacity: 0 }, 0, 1);
    const alpha = (i: number, j: number) => out[(j * mw + i) * 4 + 3];
    expect(alpha(0, 0)).toBe(0);
    expect(alpha(4, 8)).toBe(255);
    expect(alpha(4, 0)).toBe(0);
    // Near the circle's rim, part of the way.
    expect(alpha(1, 8)).toBeGreaterThan(0);
    expect(alpha(1, 8)).toBeLessThan(255);
  });

  it('knows the edge that asks for nothing', () => {
    expect(isPlainEdge({ shape: 'rect', fade: 0, falloff: 'smooth', edgeOpacity: 0 })).toBe(true);
    expect(isPlainEdge({ shape: 'circle', fade: 0, falloff: 'smooth', edgeOpacity: 0 })).toBe(false);
    expect(isPlainEdge({ shape: 'rect', fade: 10, falloff: 'smooth', edgeOpacity: 0 })).toBe(false);
  });
});

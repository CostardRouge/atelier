import { afterEach, describe, expect, it } from 'vitest';
import { gestureHeld, holdGesture, onGestureEdge, type GestureEdge } from './gesture-hold';

const releases: (() => void)[] = [];
afterEach(() => {
  releases.splice(0).forEach((r) => r());
});

describe('gesture-hold', () => {
  it('says start and end once each', () => {
    const edges: GestureEdge[] = [];
    const off = onGestureEdge((e) => edges.push(e));
    const release = holdGesture();
    expect(gestureHeld()).toBe(true);
    release();
    expect(gestureHeld()).toBe(false);
    expect(edges).toEqual(['start', 'end']);
    off();
  });

  it('a release called twice counts once', () => {
    const edges: GestureEdge[] = [];
    const off = onGestureEdge((e) => edges.push(e));
    const a = holdGesture();
    const b = holdGesture();
    releases.push(b);
    a();
    a();
    expect(gestureHeld()).toBe(true);
    expect(edges).toEqual(['start']);
    off();
  });

  it('nested gestures end with the last one', () => {
    const edges: GestureEdge[] = [];
    const off = onGestureEdge((e) => edges.push(e));
    const a = holdGesture();
    const b = holdGesture();
    a();
    expect(edges).toEqual(['start']);
    b();
    expect(edges).toEqual(['start', 'end']);
    off();
  });

  it('an unsubscribed listener hears nothing', () => {
    const edges: GestureEdge[] = [];
    onGestureEdge((e) => edges.push(e))();
    holdGesture()();
    expect(edges).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import {
  BURST_GAP_MS,
  LINE_PX,
  NOTCH_ZOOM_FLOOR,
  WheelSource,
  normalizeWheel,
  notchFactor,
  wheelCue,
  wheelHandOf,
  type WheelHand,
} from './wheel-source';
import { WHEEL_TRACES, type WheelTraceEvent } from './wheel-source.fixtures';
import { ZoomGestureMachine, type ZoomTarget } from './zoom-gestures';
import { wheelZoomFactor } from './pan-zoom';

const shape = ([t, deltaX, deltaY, deltaMode, wheelDeltaY]: WheelTraceEvent) => ({ t, deltaX, deltaY, deltaMode, wheelDeltaY });

describe('wheelHandOf — one event, no memory', () => {
  it('reads a delta in lines as a notched wheel', () => {
    expect(wheelHandOf({ deltaX: 0, deltaY: 3, deltaMode: 1, t: 0 })).toBe('mouse');
  });

  it('reads a sideways component as a trackpad', () => {
    expect(wheelHandOf({ deltaX: 2, deltaY: 6, wheelDeltaY: -120, t: 0 })).toBe('trackpad');
  });

  it('reads a legacy delta in multiples of 120 as a notch, unless it is the glide’s −3×', () => {
    expect(wheelHandOf({ deltaX: 0, deltaY: 100, wheelDeltaY: -120, t: 0 })).toBe('mouse');
    expect(wheelHandOf({ deltaX: 0, deltaY: 4, wheelDeltaY: -120, t: 0 })).toBe('mouse');
    expect(wheelCue({ deltaX: 0, deltaY: 40, wheelDeltaY: -120, t: 0 }, false)).toBe(null);
  });

  it('falls back on the step size with no legacy delta', () => {
    expect(wheelHandOf({ deltaX: 0, deltaY: 6, t: 0 })).toBe('trackpad');
    expect(wheelHandOf({ deltaX: 0, deltaY: 100, t: 0 })).toBe('mouse');
  });
});

describe('WheelSource — one decision per burst, held both ways', () => {
  it('keeps a glide a glide when one event looks like a notch', () => {
    const s = new WheelSource();
    expect(s.read({ deltaX: 0, deltaY: 8, wheelDeltaY: -24, t: 0 })).toBe('trackpad');
    expect(s.read({ deltaX: 0, deltaY: 3, wheelDeltaY: -9, t: 8 })).toBe('trackpad');
    expect(s.read({ deltaX: 0, deltaY: 100, wheelDeltaY: -120, t: 16 })).toBe('trackpad');
  });

  it('keeps a spin a zoom when an accelerated step is small', () => {
    const s = new WheelSource();
    expect(s.read({ deltaX: 0, deltaY: 100, wheelDeltaY: -120, t: 0 })).toBe('mouse');
    expect(s.read({ deltaX: 0, deltaY: 2, t: 20 })).toBe('mouse');
  });

  it('decides afresh after a quiet longer than a burst’s gap', () => {
    const s = new WheelSource();
    s.read({ deltaX: 0, deltaY: 8, wheelDeltaY: -24, t: 0 });
    expect(s.read({ deltaX: 0, deltaY: 100, wheelDeltaY: -120, t: BURST_GAP_MS + 1 })).toBe('mouse');
  });

  it('takes a lone event nothing decided for a notch, once the next burst begins', () => {
    const s = new WheelSource();
    expect(s.read({ deltaX: 0, deltaY: 4, t: 0 })).toBe('trackpad');
    expect(s.notchSeen).toBe(false);
    expect(s.read({ deltaX: 0, deltaY: 4, t: 500 })).toBe('mouse');
    expect(s.notchSeen).toBe(true);
  });

  it('reads two equal steps far apart as a quantised wheel', () => {
    const s = new WheelSource();
    s.read({ deltaX: 0, deltaY: 6, t: 0 });
    // 30 ms: not sparse, but not streamed either, and the same step.
    expect(s.read({ deltaX: 0, deltaY: 6, t: 30 })).toBe('mouse');
  });

  it('does not take a glide’s first pixel for the session’s notch', () => {
    const s = new WheelSource();
    s.read({ deltaX: 0, deltaY: 4, t: 0 });
    s.read({ deltaX: 0, deltaY: 4, t: 500 }); // a notch of 4 px
    expect(s.read({ deltaX: 0, deltaY: 1, t: 1000 })).toBe('trackpad');
    expect(s.read({ deltaX: 0, deltaY: 8, t: 2000 })).toBe('mouse');
  });

  it('reads a sideways part anywhere in the burst as a trackpad', () => {
    const s = new WheelSource();
    s.read({ deltaX: 0, deltaY: 4, t: 0 });
    s.read({ deltaX: 0, deltaY: 4, t: 500 }); // the session now knows a notch
    expect(s.read({ deltaX: 1, deltaY: 6, t: 1000 })).toBe('trackpad');
  });
});

describe('the traces (`wheel-source.fixtures.ts`)', () => {
  for (const c of WHEEL_TRACES) {
    it(`${c.source}: ${c.name}`, () => {
      if (c.pinch) {
        // A pinch only ever zooms, on the curve — never panned, never floored.
        const zooms: number[] = [];
        const target: ZoomTarget = {
          scaleAt: () => 1,
          zoomTo: (s) => zooms.push(s),
          panBy: () => {
            throw new Error('a pinch panned');
          },
        };
        const m = new ZoomGestureMachine(target, { handPan: true });
        for (const e of c.events) {
          m.onWheel({ x: 0, y: 0, deltaX: e[1], deltaY: e[2], deltaMode: e[3], wheelDeltaY: e[4] ?? undefined, ctrlKey: e[5], metaKey: false, shiftKey: false, t: e[0] });
        }
        expect(zooms).toEqual(c.events.map((e) => wheelZoomFactor(e[2])));
        return;
      }
      const s = new WheelSource();
      const read = c.events.map((e) => s.read(shape(e)));
      const want: (WheelHand | null)[] = c.events.map((_, i) => {
        let hand: WheelHand | null = null;
        for (const [from, h] of c.expect) if (i >= from) hand = h;
        return hand;
      });
      read.forEach((hand, i) => {
        if (want[i] !== null) expect([i, hand]).toEqual([i, want[i]]);
      });
    });
  }
});

describe('normalizeWheel and the notch floor', () => {
  it('turns lines and pages into pixels', () => {
    expect(normalizeWheel({ deltaX: 0, deltaY: 3, deltaMode: 1 })).toEqual({ dx: 0, dy: 3 * LINE_PX });
    expect(normalizeWheel({ deltaX: 1, deltaY: -1, deltaMode: 2 }, 600)).toEqual({ dx: 600, dy: -600 });
    expect(normalizeWheel({ deltaX: 2, deltaY: 5 })).toEqual({ dx: 2, dy: 5 });
  });

  it('holds a notch at least ×1.15 from 1, either way, and leaves a big one alone', () => {
    expect(notchFactor(wheelZoomFactor(-4))).toBe(NOTCH_ZOOM_FLOOR);
    expect(notchFactor(wheelZoomFactor(4))).toBe(1 / NOTCH_ZOOM_FLOOR);
    expect(notchFactor(wheelZoomFactor(-100))).toBe(wheelZoomFactor(-100));
    expect(notchFactor(1)).toBe(1);
  });
});

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { SPOT_RANGE, clampSpot, snapTurn, turnFits, wrapTurn, type NestSpot } from '../../shared/recap/recap-nest';

/**
 * A Nest placed BY HAND on the stage (lab 1, and lab 3 for the turn): paused
 * on a picture, the one inside it shows as an outline — drag it to move it,
 * drag its corner to size it, drag the round knob above it to turn it about
 * its centre (magnets at 0, ±90 and 180°, Shift by 15°, a second press on
 * the knob back to 0°). Focused, the arrows move it and ⌥ ← → turn it.
 *
 * The stage draws the spot the hand holds while it moves (`onLive`); it is
 * written once, when it is let go (one undo step). Every write carries the
 * pair's angle, so the first grab freezes the angle it showed — Tilt's, when
 * it was never turned — and that angle is the pair's from then on.
 */

type Spot = Required<NestSpot>;
type Drag = { kind: 'move' | 'size' | 'turn'; x: number; y: number; from: Spot; a0: number; pointer: number };

/** A second press on the knob within this many ms puts it back to 0° — a double tap under a finger as under a mouse. */
const DOUBLE_MS = 350;

export default function NestHand({
  spot,
  tilt,
  aspect,
  scale,
  width,
  height,
  onPlace,
  onLive,
}: {
  spot: NestSpot;
  /** The angle shown, in radians: the pair's own, else Tilt's. */
  tilt: number;
  /** The frame's height / width. */
  aspect: number;
  scale: number;
  width: number;
  height: number;
  onPlace: (spot: NestSpot) => void;
  onLive?: (spot: NestSpot | null) => void;
}) {
  const shown: Spot = { x: spot.x, y: spot.y, s: spot.s, r: spot.r ?? wrapTurn((tilt * 180) / Math.PI) };
  const [live, setLiveState] = useState<Spot | null>(null);
  const [readout, setReadout] = useState(false);
  const [edge, setEdge] = useState(false);
  const drag = useRef<Drag | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const lastKnob = useRef(0);
  const timers = useRef<{ edge?: number; readout?: number }>({});
  const s = live ?? shown;
  const W = width * scale;
  const H = height * scale;
  const w = s.s * W;
  const h = s.s * H;

  // Gone mid-gesture (the film played, the page changed): the stage stops drawing a spot no hand holds.
  const liveOut = useRef(onLive);
  liveOut.current = onLive;
  useEffect(() => {
    const t = timers.current;
    return () => {
      window.clearTimeout(t.edge);
      window.clearTimeout(t.readout);
      liveOut.current?.(null);
    };
  }, []);

  const setLive = (next: Spot | null) => {
    setLiveState(next);
    onLive?.(next);
  };
  /** The turned box kept inside the frame; its border goes solid a moment when it butts against the edge. */
  const inside = (p: Spot): Spot => {
    const c = clampSpot(p.x, p.y, p.s, p.r, aspect) as Spot;
    if (Math.abs(c.x - p.x) > 1e-6 || Math.abs(c.y - p.y) > 1e-6) {
      setEdge(true);
      window.clearTimeout(timers.current.edge);
      timers.current.edge = window.setTimeout(() => setEdge(false), 500);
    }
    return c;
  };
  /** The same spot at another angle — or null, a turn it cannot take even centred (refused: it keeps the angle it had). */
  const turned = (from: Spot, r: number): Spot | null => (turnFits(from.s, r, aspect) ? inside({ ...from, r }) : null);
  const flashReadout = (ms: number) => {
    setReadout(true);
    window.clearTimeout(timers.current.readout);
    timers.current.readout = window.setTimeout(() => setReadout(false), ms);
  };
  /** The centre of the box on the screen, where a turn is measured from. */
  const centre = () => {
    const b = box.current?.parentElement?.getBoundingClientRect();
    return b ? [b.left + s.x * W, b.top + s.y * H] : [0, 0];
  };

  const start = (kind: Drag['kind']) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button > 0) return;
    e.stopPropagation();
    if (kind === 'turn') {
      const now = performance.now();
      if (now - lastKnob.current < DOUBLE_MS) {
        e.preventDefault();
        lastKnob.current = 0;
        const back = turned(s, 0);
        if (back) onPlace(back);
        flashReadout(700);
        return;
      }
      lastKnob.current = now;
      setReadout(true);
      window.clearTimeout(timers.current.readout);
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const [cx, cy] = centre();
    drag.current = { kind, x: e.clientX, y: e.clientY, from: s, a0: Math.atan2(e.clientY - cy, e.clientX - cx), pointer: e.pointerId };
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (d.kind === 'move') setLive(inside({ ...d.from, x: d.from.x + (e.clientX - d.x) / W, y: d.from.y + (e.clientY - d.y) / H }));
    else if (d.kind === 'size') {
      // About its centre, as before, along the box's own axes: the larger of the two stretches, as a frame keeps its shape.
      const t = (-d.from.r * Math.PI) / 180;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      const lx = dx * Math.cos(t) - dy * Math.sin(t);
      const ly = dx * Math.sin(t) + dy * Math.cos(t);
      const grow = Math.max((2 * lx) / W, (2 * ly) / H);
      setLive(inside({ ...d.from, s: Math.min(SPOT_RANGE.max, Math.max(SPOT_RANGE.min, d.from.s + grow)) }));
    } else {
      const [cx, cy] = centre();
      const a = Math.atan2(e.clientY - cy, e.clientX - cx);
      const next = turned(d.from, snapTurn(d.from.r + ((a - d.a0) * 180) / Math.PI, e.shiftKey));
      if (next) setLive(next);
    }
  };
  const end = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    if (live) onPlace(live);
    setLive(null);
    if (d.kind === 'turn') flashReadout(700);
  };
  const key = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!dir || e.metaKey || e.ctrlKey) return;
    // Taken here: the editor's arrows (the page before or after) stand down for a press already used.
    e.preventDefault();
    e.stopPropagation();
    if (e.altKey) {
      if (!dir[0]) return;
      const next = turned(s, wrapTurn(s.r + dir[0] * (e.shiftKey ? 15 : 1)));
      if (next) onPlace(next);
      flashReadout(900);
      return;
    }
    const step = e.shiftKey ? 0.02 : 0.005;
    onPlace(inside({ ...s, x: s.x + dir[0] * step, y: s.y + dir[1] * step }));
  };

  // The knob and the corner capture their pointer; its moves bubble up to the outline's handlers.
  const handlers = { onPointerMove: move, onPointerUp: end, onPointerCancel: end };
  return (
    <div
      ref={box}
      role="group"
      tabIndex={0}
      aria-label="The picture inside — drag to move it, its corner sizes it, the knob turns it; arrows move, ⌥ arrows turn"
      title="Drag to move the picture inside — its corner sizes it, the knob above turns it"
      className={`absolute border-2 ${edge ? 'border-solid' : 'border-dashed'} border-accent cursor-grab active:cursor-grabbing touch-none outline-none focus-visible:ring-3 focus-visible:ring-accent/35`}
      style={{ left: s.x * W - w / 2, top: s.y * H - h / 2, width: w, height: h, transform: s.r ? `rotate(${s.r}deg)` : undefined }}
      onPointerDown={start('move')}
      onKeyDown={key}
      {...handlers}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 -top-[74px] font-mono text-2xs tabular-nums text-on-media bg-frame/85 px-[7px] py-0.5 rounded-md whitespace-nowrap transition-opacity duration-150 ${readout ? 'opacity-100' : 'opacity-0'}`}
        style={{ transform: `translateX(-50%) rotate(${-s.r}deg)` }}
      >
        <b className="font-semibold">{s.r}°</b>
      </span>
      <span aria-hidden="true" className="pointer-events-none absolute left-1/2 -top-[22px] w-0.5 h-5 -ml-px bg-accent" />
      <span
        aria-hidden="true"
        title="Turn — Shift: 15° steps · double-click: back to 0°"
        className="absolute left-1/2 -top-11 w-11 h-11 -ml-[22px] grid place-items-center cursor-grab active:cursor-grabbing"
        onPointerDown={start('turn')}
      >
        <span className="block w-4 h-4 rounded-full bg-on-media border-[2.5px] border-accent shadow-[0_1px_4px_rgba(0,0,0,0.45)]" />
      </span>
      <span
        aria-hidden="true"
        className="absolute -right-2.5 -bottom-2.5 w-5 h-5 pointer-coarse:w-11 pointer-coarse:h-11 pointer-coarse:-right-5.5 pointer-coarse:-bottom-5.5 flex items-center justify-center cursor-nwse-resize"
        onPointerDown={start('size')}
      >
        <span className="block w-3 h-3 bg-accent border-2 border-white" />
      </span>
    </div>
  );
}

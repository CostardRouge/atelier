import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { SPOT_RANGE, clampSpot, type NestSpot } from '../../shared/recap/recap-nest';

/**
 * A Nest placed BY HAND on the stage (lab 1): paused on a picture, the one
 * inside it shows as an outline — drag it to move it, drag its corner to
 * size it. The canvas keeps drawing the spot it holds; the outline follows
 * the hand and the spot is written once, when it is let go (one undo step).
 */
export default function NestHand({ spot, tilt, scale, width, height, onPlace }: { spot: NestSpot; tilt: number; scale: number; width: number; height: number; onPlace: (spot: NestSpot) => void }) {
  const [live, setLive] = useState<NestSpot | null>(null);
  const drag = useRef<{ corner: boolean; x: number; y: number; from: NestSpot; pointer: number } | null>(null);
  const s = live ?? spot;
  const W = width * scale;
  const H = height * scale;
  const w = s.s * W;
  const h = s.s * H;

  const start = (corner: boolean) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button > 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { corner, x: e.clientX, y: e.clientY, from: s, pointer: e.pointerId };
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const dx = (e.clientX - d.x) / W;
    const dy = (e.clientY - d.y) / H;
    if (d.corner) {
      // The corner sizes it about its centre: the larger of the two stretches, as a frame keeps its shape.
      const grow = Math.max(2 * dx, 2 * dy);
      setLive(clampSpot(d.from.x, d.from.y, Math.min(SPOT_RANGE.max, Math.max(SPOT_RANGE.min, d.from.s + grow))));
    } else setLive(clampSpot(d.from.x + dx, d.from.y + dy, d.from.s));
  };
  const end = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    if (live) onPlace(live);
    setLive(null);
  };

  return (
    <div
      role="presentation"
      title="Drag to move the picture inside — its corner sizes it"
      className="absolute border-2 border-dashed border-accent cursor-grab active:cursor-grabbing touch-none"
      style={{ left: s.x * W - w / 2, top: s.y * H - h / 2, width: w, height: h, transform: tilt ? `rotate(${tilt}rad)` : undefined }}
      onPointerDown={start(false)}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span
        aria-hidden="true"
        className="absolute -right-2.5 -bottom-2.5 w-5 h-5 pointer-coarse:w-11 pointer-coarse:h-11 pointer-coarse:-right-5.5 pointer-coarse:-bottom-5.5 flex items-center justify-center cursor-nwse-resize"
        onPointerDown={start(true)}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <span className="block w-3 h-3 bg-accent border-2 border-white" />
      </span>
    </div>
  );
}

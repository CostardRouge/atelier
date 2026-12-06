import { useRef, useState } from 'react';
import { useDrag } from '../../shared/ui/use-drag';
import { isDoubleTap, type Tap } from '../../shared/develop/roll-strip';

/**
 * The handle between the stage and the band: dragged, it gives the band its
 * size (the host turns the travel into a height or a width through
 * `bandAfterDrag`, and writes it to the device's preference); tapped twice
 * (or Enter), it folds the band to its rail and back — `B`'s gesture for a
 * pointer. A drag surface and nothing else, so it claims every touch on
 * itself (`touch-none` is right here: it is not in a scroll box and writes
 * only a drag); the drag is `useDrag`'s, one finger, Escape giving the size
 * back.
 *
 * The double tap is read from its own taps (`isDoubleTap`), not `dblclick`,
 * which a phone fires late or never on an element that claims every touch.
 * Under a finger the grab reaches 44 px across the hairline it draws
 * (`frontend.md`, every target grabbed on 44 px) without the layout giving
 * the grip more room: the reach overlaps the stage and the band by a few px.
 */
export default function BandGrip({
  axis,
  size,
  label,
  onDrag,
  onEnd,
  onToggle,
}: {
  /** `y` for a band under the picture (dragged up and down), `x` beside it. */
  axis: 'x' | 'y';
  /** The grip's thickness across the axis, in px (`StripMetrics.grip`). */
  size: number;
  label: string;
  /** The pointer's travel from where the drag began, in CSS px. */
  onDrag: (travel: { dx: number; dy: number }) => void;
  onEnd?: () => void;
  onToggle: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const lastTap = useRef<Tap | null>(null);
  const drag = useDrag({
    onStart: () => setDragging(true),
    onMove: ({ dx, dy }) => onDrag({ dx, dy }),
    onEnd: ({ travelled, x, y }) => {
      setDragging(false);
      onEnd?.();
      if (travelled) {
        lastTap.current = null;
        return;
      }
      const tap = { t: performance.now(), x, y };
      if (isDoubleTap(lastTap.current, tap)) {
        lastTap.current = null;
        onToggle();
      } else lastTap.current = tap;
    },
    onCancel: () => {
      // Escape: the size the band had at the press.
      onDrag({ dx: 0, dy: 0 });
      setDragging(false);
      onEnd?.();
    },
  });
  const vertical = axis === 'y';
  return (
    <button
      type="button"
      aria-label={label}
      title={`${label} — drag; double-click to fold (B)`}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        drag.begin(e);
      }}
      className={`relative z-10 group flex-none grid place-items-center p-0 border-0 bg-transparent touch-none select-none ${
        vertical ? 'w-full cursor-row-resize' : 'h-full cursor-col-resize'
      }`}
      style={vertical ? { height: size } : { width: size }}
    >
      {/* The reach under a finger: 44 px across, centred on the grip. */}
      <span
        aria-hidden="true"
        data-grip-reach
        className={`absolute hidden pointer-coarse:block ${vertical ? 'inset-x-0 top-1/2 h-11 -translate-y-1/2' : 'inset-y-0 left-1/2 w-11 -translate-x-1/2'}`}
      />
      <span
        className={`block rounded-full transition-colors ${vertical ? 'w-11 h-1' : 'w-1 h-11'} ${
          dragging ? 'bg-accent' : 'bg-line-strong group-hover:bg-accent group-focus-visible:bg-accent'
        }`}
        aria-hidden="true"
      />
    </button>
  );
}

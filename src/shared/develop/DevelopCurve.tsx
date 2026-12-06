import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { FoldSwitch } from './parked';
import { useDrag } from '../ui/use-drag';
import DevelopFold from './DevelopFold';
import Segmented from '../ui/Segmented';
import { developLinkClass } from './develop-classes';
import {
  addCurvePoint,
  curvePath,
  curveToEdit,
  describeCurvePoint,
  DROP_HOLD_MS,
  isOffSquare,
  moveCurvePoint,
  nudgeCurvePoint,
  pointAt,
  grabRadiusFor,
  removeCurvePoint,
} from './curve-edit';
import {
  CURVE_CHANNELS,
  isIdentityCurve,
  type Curve,
  type CurveChannel,
  type ToneCurves,
} from './curves';
import { histogramShape, type Histogram } from './histogram';

const LABELS: Readonly<Record<CurveChannel, string>> = {
  luma: 'Luma',
  rgb: 'RGB',
  red: 'R',
  green: 'G',
  blue: 'B',
};

/** Each curve's channel last drawn on, by its fold prefix — this tab's memory, never stored. */
const lastCurveChannel = new Map<string, CurveChannel>();

/** The ink a channel's curve is drawn in — the channel's own, so the tab needs no legend. */
const STROKE: Readonly<Record<CurveChannel, string>> = {
  luma: 'rgba(251,248,241,0.92)',
  rgb: 'rgba(251,248,241,0.92)',
  red: 'rgba(233,105,88,0.95)',
  green: 'rgba(120,196,132,0.95)',
  blue: 'rgba(116,161,232,0.95)',
};

const HINT =
  'Luma moves the tone and leaves the colour alone — a grey stays grey. RGB runs all three channels through one curve, which is the classic contrast curve and does deepen colour. R, G and B tint on purpose. Drag a point to move it; tap or click the square to add one; drop one by dragging it off the square, holding it still, or double-clicking it. Arrows nudge the point in focus. Dragging an end inwards sets a black or white point.';

/**
 * The curve editor: one square, the picture's own histogram behind it, the
 * spline over it and its control points on top.
 *
 * The path is SAMPLED from `makeCurve` rather than expressed as béziers
 * (`curvePath`): the spline is monotone cubic and a `C` command would draw a
 * different shape from the one that bakes, which is the class of bug where a
 * picture and its editor quietly disagree.
 *
 * The gesture rules — what a drag may do to a point, what a click near one
 * means — are pure and tested in `curve-edit.ts`, so this file is only the
 * pointer plumbing and the paint.
 */
export default function DevelopCurve({
  value,
  histogram,
  onChange,
  foldPrefix = '',
  switched,
}: {
  value: ToneCurves | null | undefined;
  histogram: Histogram | null;
  onChange: (curves: ToneCurves | null) => void;
  /** Keeps a LAYER's fold apart from the picture's (`layer.`). */
  foldPrefix?: string;
  /** The fold's on/off switch (`parked.ts`); while off, the value given is the one that waits. */
  switched?: FoldSwitch;
}) {
  // The channel last drawn on, per curve (the picture's, a layer's), kept
  // across pictures for the session: it used to reopen on Luma each time.
  const [channel, setChannelState] = useState<CurveChannel>(() => lastCurveChannel.get(foldPrefix) ?? 'luma');
  const setChannel = (c: CurveChannel) => {
    lastCurveChannel.set(foldPrefix, c);
    setChannelState(c);
  };
  const [dragging, setDragging] = useState(-1);
  /** The point dragged is off the square: a release drops it. */
  const [leaving, setLeaving] = useState(false);
  const boxRef = useRef<SVGSVGElement | null>(null);
  /**
   * The curve UNDER THE HAND, advanced on every write.
   *
   * A drag fires pointermove far faster than React re-renders, so a handler
   * reading `curve` from its render closure applies every move of the drag to
   * the curve as it was when the pointer went DOWN — and the last write wins,
   * which silently threw away the point the drag had just added. (Measured: a
   * drag from the middle of the diagonal stored two points instead of three,
   * the far end gone.) The roll editor's rule, and the crop pinch's:
   * `develop-roll.md`, `roadtrip.md`.
   */
  const liveRef = useRef<Curve | null>(null);
  /** The point under the hand. The state above is for the PAINT; a handler
   *  reading it from its closure would still see −1 on the first move. */
  const grabRef = useRef(-1);
  /** Where a press on the square, clear of every point, landed: a point is added there on a tap or once it travels. */
  const pendingRef = useRef<{ x: number; y: number } | null>(null);
  const leavingRef = useRef(false);
  const holdTimer = useRef<number | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  const stored = value?.[channel] ?? null;
  const curve = curveToEdit(stored);
  const touched = CURVE_CHANNELS.filter((c) => !isIdentityCurve(value?.[c]));

  /** Write one channel back, storing null for a curve that does nothing. */
  const write = (next: Curve) => {
    liveRef.current = next;
    const base: ToneCurves = value
      ? { ...value }
      : { luma: null, rgb: null, red: null, green: null, blue: null };
    base[channel] = isIdentityCurve(next) ? null : next;
    const empty = CURVE_CHANNELS.every((c) => base[c] === null);
    onChange(empty ? null : base);
  };

  /** Pointer position in CURVE coordinates, y up, NOT clamped: a hand past the edge reads past it. */
  const rawAt = (e: { clientX: number; clientY: number }): { x: number; y: number } => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0) return { x: 0, y: 0 };
    return { x: (e.clientX - box.left) / box.width, y: 1 - (e.clientY - box.top) / box.height };
  };
  /** The same, clamped to the box. */
  const at = (e: { clientX: number; clientY: number }): { x: number; y: number } => {
    const { x, y } = rawAt(e);
    return { x: x < 0 ? 0 : x > 1 ? 1 : x, y: y < 0 ? 0 : y > 1 ? 1 : y };
  };

  const stopHold = () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };
  useEffect(() => stopHold, []);
  const settle = () => {
    stopHold();
    grabRef.current = -1;
    pendingRef.current = null;
    leavingRef.current = false;
    liveRef.current = null;
    setDragging(-1);
    setLeaving(false);
  };

  /** Take the point at `index` under the hand. */
  const grab = (index: number) => {
    grabRef.current = index;
    setDragging(index);
  };

  // One pointer, named (`use-drag.ts`): a second finger on the square is left
  // alone rather than making the point jump. A press on the square clear of
  // every point adds nothing until it is a TAP or travels — the square lets a
  // vertical swipe scroll the sheet (`touch-pan-y`), and a swipe that the
  // browser takes cancels the drag before a point was ever made.
  const drag = useDrag<ToneCurves | null | undefined>({
    value: () => valueRef.current,
    onMove: ({ x: cx, y: cy, travelled, crossed }) => {
      if (!travelled) return;
      if (crossed) stopHold();
      const pending = pendingRef.current;
      if (pending && crossed) {
        const added = addCurvePoint(liveRef.current ?? curve, pending.x, pending.y);
        pendingRef.current = null;
        write(added.curve);
        grab(added.index);
      }
      const i = grabRef.current;
      if (i < 0) return;
      const raw = rawAt({ clientX: cx, clientY: cy });
      const live = liveRef.current ?? curve;
      // Off the square, the point waits at the edge and a release drops it —
      // never the last two.
      const out = live.length > 2 && isOffSquare(raw.x, raw.y);
      if (out !== leavingRef.current) {
        leavingRef.current = out;
        setLeaving(out);
      }
      const p = at({ clientX: cx, clientY: cy });
      write(moveCurvePoint(live, i, p.x, p.y));
    },
    onEnd: ({ travelled, reason }) => {
      const pending = pendingRef.current;
      const i = grabRef.current;
      // A tap clear of every point adds one; a press the browser took for a scroll adds nothing.
      if (pending && !travelled && reason === 'up') write(addCurvePoint(liveRef.current ?? curve, pending.x, pending.y).curve);
      else if (i >= 0 && leavingRef.current) write(removeCurvePoint(liveRef.current ?? curve, i));
      settle();
    },
    onCancel: ({ start }) => {
      settle();
      // Escape: the curves as the press found them.
      onChange(start ?? null);
    },
  });

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const p = at(e);
    const live = curveToEdit(valueRef.current?.[channel] ?? null);
    // A point's own handle says which point; elsewhere a finger takes a point
    // within 22 px, so a tap beside one never adds another (`grabRadiusFor`);
    // the event says which hand, not the screen.
    const handle = (e.target as Element | null)?.closest?.('[data-curve-point]');
    const box = boxRef.current?.getBoundingClientRect();
    const radius = grabRadiusFor(box ? Math.min(box.width, box.height) : 0, e.pointerType !== 'mouse');
    // Nearest wins, even where two handles overlap.
    const near = pointAt(live, p.x, p.y, radius);
    const found = near >= 0 ? near : handle ? Number(handle.getAttribute('data-curve-point')) : -1;
    if (!drag.begin(e)) return;
    liveRef.current = live;
    e.preventDefault();
    if (found >= 0) {
      grab(found);
      e.currentTarget.querySelector<HTMLElement>(`[data-curve-point="${found}"]`)?.focus({ preventScroll: true });
      // A finger held still on a point drops it — the touch way of the double-click.
      if (e.pointerType !== 'mouse' && live.length > 2) {
        holdTimer.current = window.setTimeout(() => {
          holdTimer.current = null;
          const i = grabRef.current;
          if (i < 0) return;
          write(removeCurvePoint(liveRef.current ?? live, i));
          navigator.vibrate?.(8);
          // The drag goes on to its lift, holding nothing.
          grabRef.current = -1;
          setDragging(-1);
        }, DROP_HOLD_MS);
      }
    } else {
      pendingRef.current = p;
    }
  };

  /** Arrows nudge the point in focus, Delete drops it. */
  const onPointKey = (index: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      write(removeCurvePoint(curve, index));
      return;
    }
    const next = nudgeCurvePoint(curve, index, e.key, e.shiftKey);
    if (!next) return;
    e.preventDefault();
    write(next);
  };

  const heights = histogram ? histogramShape(histogram) : [];
  const n = heights.length;
  const histogramPath =
    n > 0
      ? `M0,1 ${heights.map((v, i) => `L${i / n},${1 - v} L${(i + 1) / n},${1 - v}`).join(' ')} L1,1 Z`
      : '';

  return (
    <DevelopFold
      id={`${foldPrefix}curve`}
      title="Curve"
      info={<p>{HINT}</p>}
      marked={touched.length > 0}
      switched={switched}
      dimOff
      defaultOpen={false}
    >

      <Segmented
        options={CURVE_CHANNELS.map((c) => ({
          id: c,
          // A dot marks a channel that is shaped, so a tab you are not on
          // still says it is doing something. A node rather than a string, so
          // the marker cannot wrap away from the name it belongs to.
          label: touched.includes(c) ? (
            <>
              {LABELS[c]}
              <span aria-hidden="true" className="ml-1 opacity-70">
                ·
              </span>
            </>
          ) : (
            LABELS[c]
          ),
        }))}
        value={channel}
        onChange={setChannel}
        size="sm"
        fill
        label="Curve channel"
      />

      <div className="relative rounded-control bg-frame p-1.5">
        <div className="relative" onPointerDown={onPointerDown}>
          <svg
            ref={boxRef}
            viewBox="0 0 1 1"
            preserveAspectRatio="none"
            // The square sits in a scrolling sheet: a vertical swipe on it is the
            // sheet's (`frontend.md`, «A drag surface inside a scroll box claims
            // only the axis it writes»), and only a point's handle claims the
            // whole gesture (`touch-none` on the handles below).
            className="block w-full aspect-square touch-pan-y cursor-crosshair"
            role="application"
            aria-label={`${LABELS[channel]} curve, ${curve.length} points`}
          >
            {/* The picture's light, behind — the same shape the strip draws. */}
            {n > 0 && <path d={histogramPath} fill="rgba(251,248,241,0.14)" />}
            {/* The straight line: where a point would be if it did nothing. */}
            <path d="M0,1 L1,0" stroke="rgba(251,248,241,0.22)" strokeWidth={1} fill="none" vectorEffect="non-scaling-stroke" />
            <path
              d="M0.25,0 L0.25,1 M0.5,0 L0.5,1 M0.75,0 L0.75,1 M0,0.25 L1,0.25 M0,0.5 L1,0.5 M0,0.75 L1,0.75"
              stroke="rgba(251,248,241,0.09)"
              strokeWidth={1}
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
            {/* `non-scaling-stroke` puts the width in SCREEN pixels, so it is 2
                and not a fraction of the viewBox — at 0.008 the curve was drawn
                sub-pixel and did not appear at all (seen in the pane, not in a
                test: nothing here can fail on an invisible line). */}
            <path
              d={curvePath(curve)}
              stroke={STROKE[channel]}
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
            {curve.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={1 - p.y}
                r={i === dragging ? 0.028 : 0.021}
                fill={i === dragging ? STROKE[channel] : 'rgba(251,248,241,0.92)'}
                stroke="rgba(20,18,15,0.55)"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
                opacity={i === dragging && leaving ? 0.35 : 1}
              />
            ))}
          </svg>
          {/* Each point's HANDLE: what a finger grabs (44 px under one, the
              mouse's size unchanged), what claims the gesture whole, and what
              the keyboard focuses to nudge it. */}
          {curve.map((p, i) => (
            <button
              key={i}
              type="button"
              data-curve-point={i}
              aria-label={`Point ${i + 1}: ${describeCurvePoint(p)}`}
              title={`${describeCurvePoint(p)} — arrows nudge it, Delete drops it`}
              className="absolute size-[18px] pointer-coarse:size-11 -translate-x-1/2 -translate-y-1/2 rounded-full touch-none cursor-grab focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              style={{ left: `${p.x * 100}%`, top: `${(1 - p.y) * 100}%` }}
              onKeyDown={onPointKey(i)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                write(removeCurvePoint(curve, i));
              }}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 font-mono text-3xs tabular-nums text-faint">
        <span>
          {dragging >= 0 && leaving
            ? 'release to drop the point'
            : dragging >= 0 && curve[dragging]
            ? describeCurvePoint(curve[dragging])
            : stored
              ? `${curve.length} points`
              : 'straight'}
        </span>
        <span className="flex-1" />
        {stored && (
          <button type="button" className={developLinkClass} onClick={() => write(curveToEdit(null))}>
            Reset {LABELS[channel]}
          </button>
        )}
        {touched.length > 1 && (
          <button type="button" className={developLinkClass} onClick={() => onChange(null)}>
            Reset all
          </button>
        )}
      </div>
    </DevelopFold>
  );
}

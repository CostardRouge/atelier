import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useDrag } from '../../shared/ui/use-drag';
import { rulerFraction, rulerIndex, rulerKey, rulerTicks } from './roll-ruler';

export interface RollRulerProps {
  /** The pictures the band shows, in its order. */
  count: number;
  /** The open picture among them, or −1. */
  at: number;
  /** What the band shows when a filter is on («Edited»), said beside the count in the accent; null for every picture. */
  filterLabel: string | null;
  /** The pictures the band has on screen (first, last), framed on the ruler; null draws no frame. */
  inView: readonly [number, number] | null;
  /** Open the picture at this index of what the band shows. */
  onPick: (index: number) => void;
}

/**
 * The band head's middle on a phone (`roll-ruler.ts`): the count over a
 * ruler of the pictures the band shows, one tick each, the open one in the
 * accent. A finger dragged along it says which picture it is over (the count
 * and the mark follow) and opens that picture when it lifts — opening on
 * every move would decode a picture per tick. The whole 34 px block is the
 * target (44 px under a finger, reaching past it), so the ticks can stay a
 * hairline. One finger: `useDrag`'s, a second one ignored, and a press the
 * browser takes back for a vertical scroll, or Escape, opens nothing. Arrows, Home and End step it.
 * A hairline FRAME over the ticks says which pictures the band has on screen
 * (his C+, 2026-10-21) — drawn only, never grabbed, and no words for it.
 */
export default function RollRuler({ count, at, filterLabel, inView, onPick }: RollRulerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<number | null>(null);
  const shown = over ?? at;

  const indexAt = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect();
    return box ? rulerIndex(clientX - box.left, box.width, count) : -1;
  };
  const drag = useDrag({
    onStart: ({ x }) => setOver(indexAt(x)),
    onMove: ({ x }) => setOver(indexAt(x)),
    onEnd: ({ reason, x }) => {
      setOver(null);
      // The browser's cancel is its scroll taking the finger: nothing opens.
      if (reason === 'cancel') return;
      const landed = indexAt(x);
      if (landed >= 0 && landed !== at) onPick(landed);
    },
    onCancel: () => setOver(null),
  });
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (count <= 0 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag.begin(e);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = rulerKey(e.key, at, count);
    if (next === null) return;
    // The roll's own ← / → would step a second time.
    e.preventDefault();
    e.stopPropagation();
    if (next !== at) onPick(next);
  };

  const ticks = rulerTicks(count);
  const framed = (i: number) => inView !== null && i >= inView[0] && i <= inView[1];
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Where you are in the roll — drag to travel it"
      aria-valuemin={1}
      aria-valuemax={Math.max(1, count)}
      aria-valuenow={shown >= 0 ? shown + 1 : 1}
      aria-valuetext={`Picture ${shown >= 0 ? shown + 1 : '–'} of ${count}${filterLabel ? `, ${filterLabel}` : ''}`}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      // The ruler writes X only: a vertical swipe stays the page's.
      className="relative pointer-coarse:z-10 flex-1 min-w-0 h-[2.125rem] pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-[5px] pointer-coarse:before:content-[''] flex flex-col justify-center gap-[3px] px-1 cursor-ew-resize select-none touch-pan-y rounded-control outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span className="font-mono text-3xs tracking-[0.1em] uppercase text-muted tabular-nums whitespace-nowrap truncate" aria-hidden="true">
        <span className={over !== null ? 'text-accent-ink' : 'text-ink'}>{shown >= 0 ? String(shown + 1).padStart(2, '0') : '–'}</span>
        {' / '}
        {count}
        {filterLabel && <span className="text-accent-ink"> · {filterLabel}</span>}
      </span>
      <span className="relative flex items-end gap-[2px] h-2" aria-hidden="true">
        {ticks ? (
          Array.from({ length: count }, (_, i) => (
            <span
              key={i}
              className={`flex-1 rounded-[1px] ${
                i === shown ? 'h-2 bg-accent' : `${i % 6 === 0 ? 'h-1.5' : 'h-1'} ${framed(i) ? 'bg-muted' : 'bg-faint'}`
              }`}
            />
          ))
        ) : (
          <>
            <span className="absolute inset-x-0 bottom-0 h-1 rounded-full bg-faint" />
            {shown >= 0 && (
              <span
                className="absolute bottom-0 w-[3px] h-2 -ml-[1.5px] rounded-[1px] bg-accent"
                style={{ left: `${rulerFraction(shown, count) * 100}%` }}
              />
            )}
          </>
        )}
        {inView && count > 0 && (
          <span
            className="absolute -top-[3px] -bottom-[3px] rounded-[3px] border-[1.5px] border-ink-soft pointer-events-none"
            style={{
              left: `calc(${(inView[0] / count) * 100}% - 1px)`,
              width: `calc(${((inView[1] - inView[0] + 1) / count) * 100}% + 2px)`,
            }}
          />
        )}
      </span>
    </div>
  );
}

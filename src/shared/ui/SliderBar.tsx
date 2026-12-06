/**
 * The suite's ONE slider: the row IS the bar (face B of
 * `docs/slider-touch.md`, the maintainer's pick, 2026-10-13).
 *
 * A slider whose track shared the label's line with a pill and a verb was
 * 35 px of travel on a phone, grabbed on 16 px — *«ridicule, on ne peut pas
 * s'en servir»*. The bar takes the panel's whole width, is 36 px tall under a
 * mouse and 44 px under a finger, writes its name at the left and its value
 * at the right, and FILLS from where it goes back to (0 on a bipolar range)
 * to the value, with an accent edge where the value is.
 *
 * The hand is read by `slider-gesture.ts`: a mouse DRAGS relatively and a
 * plain click changes nothing (his call of 2026-12-06), Shift making the drag
 * fine; a finger's TAP places the value where it landed, its sideways DRAG is
 * relative, its vertical move is the sheet's scroll. A click on the number,
 * a finger held still or Enter on the keyboard opens the value as a field to
 * type into; a double-click, or the ↺ that shows once the value departs, puts
 * it back.
 *
 * A native `<input type="range">` stays INSIDE, transparent and
 * pointer-less, so the keyboard, a screen reader, the undo keys' "textless
 * input" rule and Space's focus rule all keep answering exactly as they did.
 *
 * Its focus ring is drawn INSIDE the bar, and only for the keyboard
 * (2026-10-14, his screenshot): an outer ring was cut off by the section's
 * edge, and the press's own focus lit it on every drag.
 *
 * The value's edge is whole, and opens only where it would cross a piece of
 * the bar's text (`slider-edge.ts`), measured after every render and on every
 * resize — written straight to the line's style, never through state.
 *
 * Given a `toggle` (Develop's settings, `docs/slider-peek.md` §7), the dot of
 * a departed value IS a switch, in a slot of its own at the bar's left so it
 * never sits on the name: every name of such a column starts 16 px further
 * in. Switched off, the bar keeps its number, greyed and struck — the
 * picture does not wear it — and moving it brings it back.
 *
 * Given an `onMenu`, the bar has a MENU (Develop's Reset · Hide · Show only,
 * `ParkedMenu.tsx`): a right-click on it, the keyboard's menu key or
 * Shift+F10 while it has the focus, or the switch HELD under a finger — the
 * bar's own hold already types the value.
 */

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Icons } from './icons';
import type { AnchorRect } from './menu-anchor';
import { LONG_PRESS_MS } from './press-intent';
import {
  HOLD_TO_TYPE_MS,
  TYPE_CLICK_MS,
  fillSpan,
  fractionOf,
  intentOf,
  mouseDragged,
  originOf,
  parseTyped,
  snapValue,
  typedScale,
  typedText,
  valueAfterDrag,
  valueAtPoint,
  type SliderRange,
} from './slider-gesture';
import { edgeGap, edgeLeft, edgePaint, type PieceBox } from './slider-edge';
import { holdGesture } from '../history/gesture-hold';

export interface SliderBarProps {
  /** The name drawn inside the bar, at its left. */
  label: ReactNode;
  /** The accessible name, when `label` is not plain text or says less than the setting. */
  name?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** How the value reads at the bar's right. */
  format?: (value: number) => string;
  /** The value already written as words — wins over `format`. */
  printed?: string;
  disabled?: boolean;
  /**
   * Where a double-click and the ↺ put it back. Given, the bar also marks a
   * departed value with a dot and fills from it when it lies in the range.
   */
  reset?: number;
  /** Where the fill starts, when it is not `reset` (or 0 on a bipolar range). */
  origin?: number;
  /** Drawn before the name — a band's hue swatch. */
  lead?: ReactNode;
  /** Drawn after the name, and pressable — an ⓘ. */
  after?: ReactNode;
  /**
   * The value's on/off switch, drawn in place of the departed dot. `off`:
   * the value waits switched off — the bar draws it greyed and struck.
   */
  toggle?: { off: boolean; onToggle: () => void };
  /** Opens the bar's menu, hung from the rect given. */
  onMenu?: (rect: AnchorRect) => void;
  /**
   * Draw the departed dot when there is no `toggle` (default). Develop says
   * `false`: there a dot is ALWAYS the hide-switch, never a mark (pass E, E7).
   */
  dot?: boolean;
}

type Gesture =
  // A mouse press: a click until it travels, then a relative drag from
  // `start` at `x` — re-anchored whenever Shift changes, so fine never jumps.
  | { kind: 'mouse'; id: number; x: number; start: number; moved: boolean; fine: boolean; onNumber: boolean }
  | { kind: 'pending'; id: number; x: number; y: number; timer: number }
  | { kind: 'drag'; id: number; x: number; start: number };

/** Presses on these never reach the bar: the ↺, an ⓘ, the typed field. */
const stop = (e: PointerEvent) => e.stopPropagation();

export default function SliderBar({
  label,
  name,
  value,
  min,
  max,
  step,
  onChange,
  format,
  printed,
  disabled = false,
  reset,
  origin,
  lead,
  after,
  toggle,
  onMenu,
  dot = true,
}: SliderBarProps) {
  const off = Boolean(toggle?.off);
  // The switch held still opens the menu, and its click then switches nothing.
  const switchHold = useRef<{ timer: number; held: boolean } | null>(null);
  const endSwitchHold = () => {
    if (switchHold.current) window.clearTimeout(switchHold.current.timer);
  };
  const range: SliderRange = { min, max, step };
  const shown = Math.min(max, Math.max(min, value));
  const words = printed ?? (format ? format(value) : String(value));
  const departed = reset !== undefined && Math.abs(value - reset) > step / 2;
  const fill = fillSpan(shown, origin ?? originOf(range, reset), range);
  const edge = fractionOf(shown, range);

  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const gesture = useRef<Gesture | null>(null);
  // The handlers read the value through a ref: a drag's pointermoves arrive
  // faster than the parent re-renders, and a stale `value` would make every
  // move write the same number twice.
  const live = useRef({ value, range, onChange });
  live.current = { value, range, onChange };
  const [typing, setTyping] = useState<string | null>(null);
  // A typed value ends ONCE: Enter or Escape gives the focus back to the bar,
  // and the field's own blur would otherwise commit it a second time —
  // Escape's "keep what was there" included.
  const typedOpen = useRef(false);
  const [dragging, setDragging] = useState(false);
  // One drag, one undo step, however long the hand pauses (`gesture-hold.ts`).
  useEffect(() => (dragging ? holdGesture() : undefined), [dragging]);
  // The keyboard's focus, drawn as a ring INSIDE the bar. Never the press's:
  // a press focuses the hidden input from script, after a `pointerdown` whose
  // mouse events were cancelled, and Chrome counts that as `:focus-visible`.
  const [ring, setRing] = useState(false);
  const pressed = useRef(false);
  const scale = typedScale(words, range);
  // The number, which a mouse clicks to type; and the click's wait for a
  // second one (a double-click resets instead).
  const numberRef = useRef<HTMLSpanElement>(null);
  const typeClick = useRef(0);

  // The value's edge opens only across a piece of text it would cross: every
  // child of the row but the spacer, measured against the bar's padding box,
  // which is what the line is positioned in.
  const edgeRef = useRef<HTMLSpanElement>(null);
  const rowRef = useRef<HTMLSpanElement>(null);
  const painted = useRef('');
  const openEdge = useRef(() => {});
  openEdge.current = () => {
    const bar = barRef.current;
    const line = edgeRef.current;
    const row = rowRef.current;
    if (!bar || !line || !row || !bar.clientWidth) return;
    const box = bar.getBoundingClientRect();
    const x0 = box.left + bar.clientLeft;
    const y0 = box.top + bar.clientTop;
    const pieces: PieceBox[] = [];
    for (const child of row.children) {
      if (child instanceof HTMLElement && child.dataset.spacer !== undefined) continue;
      const r = child.getBoundingClientRect();
      pieces.push({ left: r.left - x0, right: r.right - x0, top: r.top - y0, bottom: r.bottom - y0 });
    }
    // Switched off, the edge greys with the fill: the paint written here is
    // the line's whole background, so it carries the colour too.
    const paint = edgePaint(edgeGap(edgeLeft(edge, bar.clientWidth), pieces, bar.clientHeight), off ? 'var(--color-faint)' : undefined);
    if (paint !== painted.current) {
      painted.current = paint;
      line.style.background = paint;
    }
  };
  useLayoutEffect(() => openEdge.current());
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const observer = new ResizeObserver(() => openEdge.current());
    observer.observe(bar);
    // A web font that lands after the first measure changes every width.
    let live = true;
    void document.fonts?.ready.then(() => live && openEdge.current());
    return () => {
      live = false;
      observer.disconnect();
    };
  }, []);

  useEffect(
    () => () => {
      const g = gesture.current;
      if (g?.kind === 'pending') window.clearTimeout(g.timer);
      window.clearTimeout(typeClick.current);
    },
    [],
  );

  const write = (next: number) => {
    const { value: now, range: r, onChange: send } = live.current;
    const snapped = snapValue(next, r);
    if (snapped !== now) send(snapped);
  };

  const pointAt = (clientX: number) => {
    const rect = barRef.current?.getBoundingClientRect();
    return rect ? valueAtPoint(clientX - rect.left, rect.width, live.current.range) : live.current.value;
  };

  const startTyping = () => {
    gesture.current = null;
    setDragging(false);
    typedOpen.current = true;
    setTyping(typedText(live.current.value, scale, live.current.range));
  };

  const endGesture = () => {
    const g = gesture.current;
    if (g?.kind === 'pending') window.clearTimeout(g.timer);
    gesture.current = null;
    setDragging(false);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || typing !== null || e.button !== 0) return;
    // No compatibility mouse events after a finger: the `mousedown` a touch
    // ends with would take the focus back from a value being typed. A
    // finger's SCROLL is not touched by this — `touch-action` decides that.
    e.preventDefault();
    // Focus the hidden input the way a native range is focused by a press,
    // so the arrows answer next — without scrolling a frame (`frontend.md`).
    pressed.current = true;
    setRing(false);
    inputRef.current?.focus({ preventScroll: true });
    window.clearTimeout(typeClick.current);
    if (e.pointerType === 'mouse') {
      // Nothing moves yet: a click is a click (to focus, to aim a
      // double-click, to type), and only travel makes a drag.
      e.currentTarget.setPointerCapture(e.pointerId);
      const onNumber = Boolean(numberRef.current && e.target instanceof Node && numberRef.current.contains(e.target));
      gesture.current = { kind: 'mouse', id: e.pointerId, x: e.clientX, start: live.current.value, moved: false, fine: e.shiftKey, onNumber };
      return;
    }
    const timer = window.setTimeout(() => {
      if (gesture.current?.kind === 'pending') startTyping();
    }, HOLD_TO_TYPE_MS);
    gesture.current = { kind: 'pending', id: e.pointerId, x: e.clientX, y: e.clientY, timer };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (g.kind === 'mouse') {
      if (!g.moved) {
        if (!mouseDragged(e.clientX - g.x)) return;
        g.moved = true;
        setDragging(true);
      }
      const width = barRef.current?.getBoundingClientRect().width ?? 0;
      if (e.shiftKey !== g.fine) {
        // Shift pressed or let go mid-drag: carry on from here at the new rate.
        g.start = valueAfterDrag(g.start, e.clientX - g.x, width, live.current.range, g.fine);
        g.x = e.clientX;
        g.fine = e.shiftKey;
      }
      write(valueAfterDrag(g.start, e.clientX - g.x, width, live.current.range, g.fine));
      return;
    }
    if (g.kind === 'pending') {
      const intent = intentOf(e.clientX - g.x, e.clientY - g.y);
      if (intent === 'pending') return;
      window.clearTimeout(g.timer);
      if (intent === 'scroll') {
        gesture.current = null;
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      gesture.current = { kind: 'drag', id: e.pointerId, x: e.clientX, start: live.current.value };
      setDragging(true);
      return;
    }
    const width = barRef.current?.getBoundingClientRect().width ?? 0;
    write(valueAfterDrag(g.start, e.clientX - g.x, width, live.current.range));
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (g.kind === 'pending') write(pointAt(e.clientX));
    if (g.kind === 'mouse' && !g.moved && g.onNumber) {
      // A click on the number types it — once the time for a double-click
      // (the reset) has passed without one.
      typeClick.current = window.setTimeout(() => {
        if (!disabled) startTyping();
      }, TYPE_CLICK_MS);
    }
    endGesture();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      startTyping();
      return;
    }
    if (!e.shiftKey) return;
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    write(live.current.value + dir * step * 10);
  };

  const commitTyped = (text: string | null) => {
    if (!typedOpen.current) return;
    typedOpen.current = false;
    if (text !== null) {
      const next = parseTyped(text, scale, live.current.range);
      if (next !== null) write(next);
    }
    setTyping(null);
    inputRef.current?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={barRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={endGesture}
      onDoubleClick={() => {
        window.clearTimeout(typeClick.current);
        if (reset !== undefined && !disabled) write(reset);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        // A finger's long press is the typed value's, never the menu's; a key
        // (the menu key, Shift+F10) hangs it from the bar.
        if (!onMenu || disabled || typing !== null || gesture.current) return;
        if ((e.nativeEvent as { pointerType?: string }).pointerType === 'touch') return;
        const box = barRef.current?.getBoundingClientRect();
        const keyed = e.clientX === 0 && e.clientY === 0;
        onMenu(keyed && box ? { left: box.left, right: box.right, top: box.top, bottom: box.bottom } : { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY });
      }}
      data-dragging={dragging || undefined}
      aria-disabled={disabled || undefined}
      data-ring={ring || undefined}
      className={`group/slider relative w-full min-w-0 h-9 pointer-coarse:h-11 overflow-hidden rounded-control border bg-surface select-none touch-pan-y [-webkit-touch-callout:none] transition-colors ${
        disabled
          ? 'opacity-45 pointer-events-none border-line-strong'
          : 'cursor-ew-resize border-line-strong hover:border-ink-soft/40 data-[ring]:border-accent data-[dragging]:border-accent'
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 ${off ? 'bg-line' : 'bg-accent-wash'}`}
        style={{ left: `${fill.left * 100}%`, width: `${fill.width * 100}%` }}
      />
      {/* The value's edge: whole, open only where it crosses the words
          (`openEdge`). Its paint is written by the measure, never here. */}
      <span
        ref={edgeRef}
        aria-hidden="true"
        className={`absolute inset-y-0 w-0.5 ${off ? 'bg-faint' : 'bg-accent'}`}
        style={{ left: `clamp(0px, calc(${edge * 100}% - 1px), calc(100% - 2px))` }}
      />
      {/* The one raw range the lint allows: it is the bar's keyboard and its
          screen-reader half, never seen and never pointed at. */}
      <input
        ref={inputRef}
        // eslint-disable-next-line no-restricted-syntax
        type="range"
        min={min}
        max={max}
        step={step}
        value={shown}
        disabled={disabled}
        tabIndex={typing !== null ? -1 : undefined}
        aria-label={name ?? (typeof label === 'string' ? label : undefined)}
        aria-valuetext={off ? `${words}, switched off` : words}
        onChange={(e) => write(Number(e.target.value))}
        onKeyDown={onKeyDown}
        onFocus={() => setRing(!pressed.current)}
        onBlur={() => {
          pressed.current = false;
          setRing(false);
        }}
        className="absolute inset-0 w-full h-full m-0 opacity-0 pointer-events-none"
      />
      <span ref={rowRef} className={`relative flex items-center h-full gap-1.5 pr-2.5 pointer-events-none ${toggle ? 'pl-7' : 'pl-3'}`}>
        {/* In the bar's own left padding, so every name starts at the same x
            whether or not its row can depart from a default. */}
        {departed && !toggle && dot && <span aria-hidden="true" className="absolute left-1 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-accent" />}
        {/* The switch: its slot is the bar's whole height, so a finger finds
            it, and a press on it never reaches the bar. */}
        {departed && toggle && (
          <button
            type="button"
            tabIndex={-1}
            aria-pressed={!off}
            aria-label={`${off ? 'Show' : 'Hide'} ${name ?? (typeof label === 'string' ? label : 'this setting')}`}
            title={off ? 'Show — the picture and the export wear it again' : 'Hide — the picture and the export leave it out'}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (!onMenu) return;
              const button = e.currentTarget;
              const timer = window.setTimeout(() => {
                if (switchHold.current) switchHold.current.held = true;
                const r = button.getBoundingClientRect();
                onMenu({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
              }, LONG_PRESS_MS);
              switchHold.current = { timer, held: false };
            }}
            onPointerUp={endSwitchHold}
            onPointerCancel={endSwitchHold}
            onPointerLeave={endSwitchHold}
            onContextMenu={(e) => {
              // The press held already opened the menu; the browser's own must not.
              e.preventDefault();
              e.stopPropagation();
            }}
            onDoubleClick={(e) => e.stopPropagation()}
            onClick={() => {
              const hold = switchHold.current;
              switchHold.current = null;
              if (hold?.held) return;
              toggle.onToggle();
            }}
            className="absolute left-0 inset-y-0 w-[26px] grid place-items-center pointer-events-auto cursor-pointer group/switch"
          >
            <span
              aria-hidden="true"
              className={`w-2 h-2 rounded-full transition-[background-color,box-shadow] ${
                off
                  ? 'bg-transparent shadow-[inset_0_0_0_1.5px_var(--color-faint)] group-hover/switch:shadow-[inset_0_0_0_1.5px_var(--color-muted),0_0_0_3px_var(--color-accent-wash)]'
                  : 'bg-accent group-hover/switch:shadow-[0_0_0_3px_var(--color-accent-wash)]'
              }`}
            />
          </button>
        )}
        {lead}
        <span className={`min-w-0 truncate text-sm leading-none ${off ? 'text-muted' : departed ? 'text-ink font-medium' : 'text-ink-soft'}`}>{label}</span>
        {(after || (departed && reset !== undefined)) && (
          <span className="flex-none inline-flex items-center gap-1 pointer-events-auto" onPointerDown={stop} onDoubleClick={(e) => e.stopPropagation()}>
            {after}
            {departed && reset !== undefined && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => write(reset)}
                aria-label={`Reset ${name ?? (typeof label === 'string' ? label : 'this setting')}`}
                title="Reset"
                className={`relative inline-grid place-items-center w-5 h-5 rounded-[6px] ${off ? 'text-muted' : 'text-accent-ink'} cursor-pointer after:absolute after:-inset-1.5 after:content-[''] hover:bg-accent-wash [&>svg]:w-3.5 [&>svg]:h-3.5`}
              >
                {Icons.reset}
              </button>
            )}
          </span>
        )}
        <span data-spacer className="flex-1" />
        {typing !== null ? (
          <input
            // Focused once, selected so the first keystroke replaces it, and
            // never scrolled into view (`shared/ui/focus.ts`).
            ref={(el) => {
              if (el && document.activeElement !== el) {
                el.focus({ preventScroll: true });
                el.select();
              }
            }}
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            value={typing}
            aria-label={`Type ${name ?? (typeof label === 'string' ? label : 'the value')}`}
            onPointerDown={stop}
            onChange={(e) => setTyping(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitTyped(typing);
              else if (e.key === 'Escape') {
                e.stopPropagation();
                commitTyped(null);
              }
            }}
            onBlur={() => commitTyped(typing)}
            className="pointer-events-auto w-[5.5rem] h-7 px-2 text-right font-mono text-xs tabular-nums bg-paper text-ink border border-accent rounded-[8px] focus:outline-none"
          />
        ) : (
          <span
            ref={numberRef}
            title="Click to type a value"
            className={`flex-none whitespace-nowrap font-mono text-xs tabular-nums pointer-fine:pointer-events-auto pointer-fine:cursor-text ${
              off ? 'text-muted line-through decoration-faint' : departed || reset === undefined ? 'text-ink' : 'text-muted'
            }`}
          >
            {words}
          </span>
        )}
      </span>
      {ring && <span aria-hidden="true" className="absolute inset-0 rounded-[inherit] ring-2 ring-inset ring-accent/35 pointer-events-none" />}
    </div>
  );
}

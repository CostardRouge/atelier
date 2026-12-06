import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { dropIndex, edgeScrollStep, gridDropIndex } from './list-reorder';
import { LONG_PRESS_MS, PRESS_SLOP } from './press-intent';
import { scrollerOf } from './reveal';

/** The row being held, and where a drop would put it now. */
export interface HeldRow {
  key: string;
  to: number;
}

/** How the items are drawn: a column, a row, or a grid read left to right then down. */
export type ReorderAxis = 'y' | 'x' | 'grid';

export interface ListReorderOptions {
  axis?: ReorderAxis;
  /**
   * What lifts a row. `grip` (the default): a handle whose only job is to be
   * dragged claims the gesture whole at the press. `press`: the ITEM itself is
   * the handle and is also clicked and scrolled through — a mouse lifts it
   * past a few pixels of travel, a finger only after a still hold (a
   * travelling finger is the list's scroll), and the click a drag ends on is
   * swallowed.
   */
  lift?: 'grip' | 'press';
}

interface Hold {
  key: string;
  pointerId: number;
  pointerType: string;
  from: number;
  to: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  /** Lifted: the row is held and the list drawn in its tentative order. Before it, a press still deciding. */
  lifted: boolean;
  timer: number | null;
  scroller: HTMLElement | null;
  frame: number;
}

/**
 * Reordering a list by dragging a row's GRIP, for a mouse, a pen and a finger
 * alike (the arithmetic is `list-reorder.ts`).
 *
 * The caller draws its rows inside `listRef`, each marked
 * `data-reorder-row={key}`, and spreads `grip(key, index)` on a handle in each
 * row (on the row itself with `lift: 'press'`). While a row is held, `held`
 * says where it would land: the caller draws the list in THAT order (so the
 * rows make room and the numbers read the order a drop writes), and
 * `onMove(key, to)` is called once, on the drop, with the index the row ends
 * up at. A grip that was pressed and let go in place writes nothing, and
 * Escape puts the row back where it was.
 *
 * Choices the code alone would not explain:
 * - **A grip claims the gesture whole** (`touch-action: none`), and only the
 *   grip: a list is a scroll box, and a finger anywhere else on a row still
 *   scrolls it (`frontend.md`, «Rule, learned on Road Trip's stage ruler»).
 *   An item that is its own handle (`press`) claims nothing at the press and
 *   keeps the finger's travel from the browser only once a hold has lifted it
 *   (a non-passive `touchmove`, `frontend.md`'s loupe rule). A held row
 *   scrolls the box itself near its edges, so a long list is crossed without
 *   letting go.
 * - **The moves are read on the WINDOW, never through pointer capture.** The
 *   held row's node is moved in the DOM as the list is redrawn in its new
 *   order, and a capture tied to a node that leaves the tree is released by
 *   some browsers mid-drag; the window hears the pointer wherever it goes.
 */
export function useListReorder<E extends HTMLElement = HTMLElement>(
  onMove: (key: string, to: number) => void,
  options: ListReorderOptions = {},
) {
  const { axis = 'y', lift = 'grip' } = options;
  const listRef = useRef<E | null>(null);
  const [held, setHeld] = useState<HeldRow | null>(null);
  const hold = useRef<Hold | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const axisRef = useRef(axis);
  axisRef.current = axis;
  /** Removes the window listeners of the hold in progress. */
  const detach = useRef<() => void>(() => {});
  /** A drag just ended on this item: the click its lift fires is not a click. */
  const swallow = useRef(false);

  /** Where the held row lands now, measured on the rows as they are drawn. */
  const measure = useCallback(() => {
    const h = hold.current;
    const list = listRef.current;
    if (!h || !h.lifted || !list) return;
    const rows = Array.from(list.querySelectorAll<HTMLElement>('[data-reorder-row]'));
    if (rows.length === 0) return;
    const heldAt = rows.findIndex((row) => row.dataset.reorderRow === h.key);
    const boxes = rows.map((row) => row.getBoundingClientRect());
    const a = axisRef.current;
    const to =
      a === 'grid'
        ? gridDropIndex(boxes, heldAt, h.x, h.y)
        : dropIndex(
            boxes.map((b) => (a === 'x' ? (b.left + b.right) / 2 : (b.top + b.bottom) / 2)),
            heldAt,
            a === 'x' ? h.x : h.y,
          );
    if (to === h.to) return;
    h.to = to;
    setHeld({ key: h.key, to });
  }, []);

  const end = useCallback((commit: boolean) => {
    const h = hold.current;
    if (!h) return;
    hold.current = null;
    cancelAnimationFrame(h.frame);
    if (h.timer !== null) window.clearTimeout(h.timer);
    detach.current();
    detach.current = () => {};
    if (!h.lifted) return;
    setHeld(null);
    // The lift's own click (`press`) lands on an item that was dragged: not a click.
    swallow.current = true;
    window.setTimeout(() => {
      swallow.current = false;
    }, 0);
    if (commit && h.to !== h.from) onMoveRef.current(h.key, h.to);
  }, []);

  // A list unmounted under a held row writes nothing.
  useEffect(() => () => end(false), [end]);

  /** The row is held: drawn in its tentative order, and the box scrolls near its edges. */
  const liftHold = useCallback(
    (h: Hold) => {
      if (h.lifted) return;
      h.lifted = true;
      if (h.timer !== null) window.clearTimeout(h.timer);
      h.timer = null;
      setHeld({ key: h.key, to: h.from });
      const scrollAxis = axisRef.current === 'x' ? 'x' : 'y';
      const firstRow = listRef.current?.querySelector<HTMLElement>('[data-reorder-row]') ?? listRef.current;
      h.scroller = firstRow ? scrollerOf(firstRow, scrollAxis) : null;
      // Near an edge of its scroll box, a held row scrolls it, every frame.
      const tick = () => {
        if (hold.current !== h) return;
        const box = h.scroller;
        if (box) {
          const rect = box.getBoundingClientRect();
          const horizontal = scrollAxis === 'x';
          const start = horizontal ? rect.left + box.clientLeft : rect.top + box.clientTop;
          const step = edgeScrollStep(horizontal ? h.x : h.y, start, start + (horizontal ? box.clientWidth : box.clientHeight));
          if (step !== 0) {
            const before = horizontal ? box.scrollLeft : box.scrollTop;
            if (horizontal) box.scrollLeft = before + step;
            else box.scrollTop = before + step;
            if ((horizontal ? box.scrollLeft : box.scrollTop) !== before) measure();
          }
        }
        h.frame = requestAnimationFrame(tick);
      };
      h.frame = requestAnimationFrame(tick);
    },
    [measure],
  );

  const grip = useCallback(
    (key: string, index: number) => {
      const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
        if (hold.current) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const pressMode = lift === 'press';
        // A grip: no text selected and no field focused by a drag that starts
        // here. An item that is also clicked keeps its press.
        if (!pressMode) e.preventDefault();
        const h: Hold = {
          key,
          pointerId: e.pointerId,
          pointerType: e.pointerType,
          from: index,
          to: index,
          startX: e.clientX,
          startY: e.clientY,
          x: e.clientX,
          y: e.clientY,
          lifted: false,
          timer: null,
          scroller: null,
          frame: 0,
        };
        hold.current = h;

        const move = (ev: PointerEvent) => {
          if (ev.pointerId !== h.pointerId) return;
          // A mouse let go outside the window sends no `pointerup` here; the
          // next move with no button down is that release.
          if (h.pointerType === 'mouse' && ev.buttons === 0) {
            end(true);
            return;
          }
          h.x = ev.clientX;
          h.y = ev.clientY;
          if (!h.lifted) {
            const travelled = Math.hypot(h.x - h.startX, h.y - h.startY) > PRESS_SLOP;
            if (!travelled) return;
            // A finger that travels before its hold is the list's scroll.
            if (h.pointerType !== 'mouse') {
              end(false);
              return;
            }
            liftHold(h);
          }
          measure();
        };
        const up = (ev: PointerEvent) => {
          if (ev.pointerId === h.pointerId) end(true);
        };
        const cancel = (ev: PointerEvent) => {
          if (ev.pointerId === h.pointerId) end(false);
        };
        // Escape puts the row back: the drag's, not a dialog's.
        const key_ = (ev: KeyboardEvent) => {
          if (ev.key !== 'Escape' || !h.lifted) return;
          ev.preventDefault();
          ev.stopImmediatePropagation();
          end(false);
        };
        // Once a hold has lifted an item that does not claim the gesture, the
        // finger's travel is kept from the browser (`touch-action` was decided
        // at the press).
        const touchMove = (ev: TouchEvent) => {
          if (h.lifted && ev.cancelable) ev.preventDefault();
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', cancel);
        window.addEventListener('keydown', key_, true);
        if (pressMode) window.addEventListener('touchmove', touchMove, { passive: false });
        detach.current = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', cancel);
          window.removeEventListener('keydown', key_, true);
          if (pressMode) window.removeEventListener('touchmove', touchMove);
        };

        if (!pressMode) {
          liftHold(h);
          return;
        }
        // A finger (or a pen) lifts the item by holding it still.
        if (e.pointerType !== 'mouse') {
          h.timer = window.setTimeout(() => {
            h.timer = null;
            if (hold.current !== h) return;
            liftHold(h);
            // A tick under the finger where the device has one (Android).
            navigator.vibrate?.(8);
          }, LONG_PRESS_MS);
        }
      };
      const onClickCapture = (e: ReactMouseEvent<HTMLElement>) => {
        if (!swallow.current) return;
        swallow.current = false;
        e.preventDefault();
        e.stopPropagation();
      };
      // A finger's hold on an item would open the browser's own menu.
      const onContextMenu = (e: ReactMouseEvent<HTMLElement>) => {
        if (hold.current?.key === key) e.preventDefault();
      };
      return lift === 'press'
        ? { 'data-reorder-grip': '', onPointerDown, onClickCapture, onContextMenu }
        : { 'data-reorder-grip': '', style: { touchAction: 'none' as const }, onPointerDown };
    },
    [end, measure, liftHold, lift],
  );

  return { listRef, held, grip };
}

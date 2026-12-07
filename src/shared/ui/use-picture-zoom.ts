import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  FITTED,
  MIN_VIEW_ZOOM,
  clampView,
  containedSize,
  pictureFraction,
  pictureRect,
  INSPECT_MAX_ZOOM,
  onePixelZoom,
  stepViewZoom,
  zoomAbout,
  type Box,
  type Point,
  type View,
} from './pan-zoom';
import { zoomLabel, type ZoomControls } from './stage-zoom';
import { useZoomGestures } from './use-zoom-gestures';
import { useWheelPreference } from './wheel-preference';
import { useDevicePixelRatio } from './use-device-pixel-ratio';
import { SpaceHand, describeSpaceKey } from './space-hand';
import type { DragHandler, DragStart } from './zoom-gestures';

interface PictureZoomOptions {
  /** The picture's own size, or null until it is known — it pans nowhere until then. */
  natural: Box | null;
  /** Anything that changes when another picture is shown: the view goes back to the fit. */
  resetKey?: unknown;
  /**
   * How far the view may go, default `INSPECT_MAX_ZOOM` — 4000 %, which is a
   * DEVELOP's ceiling: there the file itself can be decoded whole under the
   * view (the loupe), so magnifying keeps paying. A surface that only ever
   * shows a bounded PREVIEW raster says a smaller number, because past a few
   * times its own pixels there is nothing more in it to find.
   */
  ceiling?: number;
  /**
   * A single pointer the caller keeps for itself (the develop sheet's wipe),
   * decided from what it landed on: the hook neither pans nor captures it. A
   * second finger landing still makes a pinch of the two, and `onTakeover`
   * tells the caller to let go.
   */
  claim?: (target: EventTarget | null) => boolean;
  onTakeover?: () => void;
  /**
   * A FITTED pointer nobody claimed — there is nothing to pan at the fit, so
   * the surface may read it itself (the Develop stage's deck: a swipe to the
   * next picture). Asked after `claim`, never once zoomed, and never for the
   * finger left over from a pinch unless the handler wants it.
   */
  drag?: (start: DragStart) => DragHandler | null;
  /**
   * A sideways wheel at the fit — a trackpad sweep — which has nothing to pan
   * either: `dx` as the machine would pan by (the wheel's `deltaX`, negated).
   * Zoomed, the sweep pans as on every Looking surface.
   */
  sweep?: (dx: number) => void;
  /** Two fingers are on the surface (true), or the last of them lifted (false). */
  onPinch?: (active: boolean) => void;
  /**
   * Space HELD is the hand (`space-hand.ts`): a primary drag moves the
   * picture over any tool. Only on a STILL — on a clip Space is the
   * transport and the middle button is the hand. Off by default: a surface
   * inside a tool whose Space plays something (the look scene) leaves it.
   */
  spaceHand?: boolean;
  /**
   * A gesture's steps stay OUT of React (pass D, D4): the wheel, a pinch and a pan move a live view
   * that `onLive` listeners place on the page themselves, and React hears it once the hand rests
   * (`LIVE_SETTLE_MS`, or the drag or the pinch ending). A big host rendered per step otherwise —
   * Develop's workbench, ~10 ms a move at CPU ×4. Off by default: a host must place what it draws.
   */
  live?: boolean;
}

/** How long a gesture's live view waits for another step before React hears it. */
export const LIVE_SETTLE_MS = 150;

/** The picture's `style.transform` for a view, about its centre. */
export function viewTransform(view: View): string {
  return `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`;
}

export interface PictureZoom {
  viewportRef: RefObject<HTMLDivElement>;
  view: View;
  /** For the picture's `style.transform`, about its centre. */
  transform: string;
  /** The last change came from a button: animate it. A finger is followed as is. */
  settling: boolean;
  zoomed: boolean;
  /** A drag is panning the picture right now. */
  panning: boolean;
  /** Space is held: the primary press is the hand's (a tool's handler stands down, the cursor is a hand). */
  handHeld: boolean;
  /**
   * The scale at which one pixel of the picture covers one device pixel. Above
   * it, what grows is a preview pixel and not detail — which is why it is
   * exposed rather than merely enforced.
   */
  onePixel: number;
  /** The view is past 1:1: a smooth resample is inventing what it draws. */
  magnifying: boolean;
  zoom: ZoomControls;
  /** Where a pointer falls on the picture, as a share of its width and height. */
  fractionAt: (clientX: number, clientY: number) => Point;
  /** Move a zoomed view by a pixel delta — the arrows' way in (`zoom-keys.ts`). */
  pan: (dx: number, dy: number) => void;
  /**
   * Go to `scale` keeping the picture under a CLIENT point still, eased like
   * a button's: a double-click's fit ↔ 100 % (`stage-double-click.ts`).
   */
  zoomAt: (scale: number, clientX: number, clientY: number) => void;
  /**
   * Back to the fit AT ONCE, never animated — for when what the picture IS
   * changed under the view (a crop made from it), so there is no journey to
   * show: the new picture at the fit is what was on screen.
   */
  fit: () => void;
  /** Where the picture sits in the viewport, in its pixels. */
  rect: Box & Point;
  /** The viewport's measured size. */
  viewport: Box;
  /** Told each live step of a gesture (`live`); React's `view` follows when the hand rests. */
  onLive: (listener: (view: View) => void) => () => void;
  /** Where the picture sits for a view, in the viewport's pixels. */
  rectOf: (view: View) => Box & Point;
  /** Whether the view is zoomed NOW, a live gesture included. */
  zoomedNow: () => boolean;
}

/**
 * Looking closely at ONE picture: wheel, trackpad pinch, a two-finger pinch
 * and a drag that pans once zoomed — the lightbox's gestures without its deck.
 *
 * Kept apart from `use-media-viewer.ts` on purpose. That hook pages a deck in
 * every one of its handlers (swipe, sweep, momentum, a page in flight that a
 * gesture must land), and its wheel-latching fixes were paid for one at a
 * time; a surface with a single picture needs none of it. What the two DO
 * share is the reading of the hand — `use-zoom-gestures.ts`, the suite's one
 * pinch/wheel/drag machine — and the arithmetic (`pan-zoom.ts`); this hook
 * only says what the scale is and what to do with a new one.
 *
 * The ceiling is `INSPECT_MAX_ZOOM` — 4000 %, Lightroom's. One pixel of the
 * picture per device pixel (`onePixel`) is no longer the ceiling but a
 * LANDMARK: past it what grows is a preview pixel, and the viewport says so by
 * offering to draw it un-smoothed rather than by refusing to go there.
 */
export function usePictureZoom({
  natural,
  resetKey,
  ceiling = INSPECT_MAX_ZOOM,
  claim,
  onTakeover,
  drag,
  sweep,
  onPinch,
  spaceHand = false,
  live: liveGestures = false,
}: PictureZoomOptions): PictureZoom {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<Box>({ width: 0, height: 0 });
  const [view, setView] = useState<View>(FITTED);
  const [settling, setSettling] = useState(false);
  const [panning, setPanning] = useState(false);
  const [handHeld, setHandHeld] = useState(false);
  const hand = useRef<SpaceHand | null>(null);
  hand.current ??= new SpaceHand();

  const content = useMemo(() => containedSize(natural, viewport), [natural, viewport]);
  // Re-read when the window moves to another display (`useDevicePixelRatio`):
  // 1:1 on a Retina laptop is not 1:1 on the monitor beside it.
  const dpr = useDevicePixelRatio();
  // Where 1:1 falls, and how far past it the view may go. The ceiling used to
  // BE 1:1, which stopped a develop well short of what a photographer inspects
  // at — 4000 % is Lightroom's, and `onePixel` is what tells the viewport when
  // it has crossed into magnifying preview pixels.
  const onePixel = onePixelZoom(natural, content, dpr);
  // The landmark is always reachable, whatever the ceiling: a picture whose
  // own pixels sit past it would otherwise be un-inspectable at 1:1.
  const max = Math.max(onePixel, ceiling);

  // A gesture's view while React has not heard it (`live`), and who places it on the page.
  const liveView = useRef<View | null>(null);
  const listeners = useRef(new Set<(view: View) => void>());
  const settleTimer = useRef(0);
  const shown = liveView.current ?? view;

  // Read by the native listeners, which are bound once.
  const live = useRef({ view: shown, viewport, content, max, claim, onTakeover, drag, sweep, onPinch });
  live.current = { view: shown, viewport, content, max, claim, onTakeover, drag, sweep, onPinch };

  /** React hears the live view, and the gesture's steps go back to it. */
  const settleLive = useCallback(() => {
    window.clearTimeout(settleTimer.current);
    const v = liveView.current;
    if (!v) return;
    liveView.current = null;
    setView(v);
  }, []);
  useEffect(() => () => window.clearTimeout(settleTimer.current), []);
  /** A view change: a gesture's step moves the live view, anything else goes through React. */
  const change = useCallback(
    (next: (v: View) => View, gesture: boolean) => {
      if (gesture && liveGestures) {
        const v = next(live.current.view);
        liveView.current = v;
        live.current.view = v;
        for (const listener of listeners.current) listener(v);
        window.clearTimeout(settleTimer.current);
        settleTimer.current = window.setTimeout(settleLive, LIVE_SETTLE_MS);
        return;
      }
      settleLive();
      setView(next);
    },
    [liveGestures, settleLive],
  );

  useEffect(() => {
    window.clearTimeout(settleTimer.current);
    liveView.current = null;
    setView(FITTED);
    setSettling(false);
  }, [resetKey]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () =>
      setViewport((prev) =>
        prev.width === el.clientWidth && prev.height === el.clientHeight
          ? prev
          : { width: el.clientWidth, height: el.clientHeight },
      );
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Space held is the hand on a still (`space-hand.ts`), bound on the window
  // so it works wherever the focus rests; a blur or the surface turning to a
  // clip lets it go, since the release would never be heard.
  useEffect(() => {
    const h = hand.current!;
    if (!spaceHand) {
      if (h.release()) setHandHeld(false);
      return;
    }
    const onDown = (e: KeyboardEvent) => {
      const was = h.held;
      if (!h.down(describeSpaceKey(e), true)) return;
      e.preventDefault();
      if (!was) setHandHeld(true);
    };
    const onUp = (e: KeyboardEvent) => {
      if (!h.up(e)) return;
      // No button a click left focused activates on the release.
      e.preventDefault();
      setHandHeld(false);
    };
    const onBlur = () => {
      if (h.release()) setHandHeld(false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
      if (h.release()) setHandHeld(false);
    };
  }, [spaceHand]);

  // A box that shrinks, or a ceiling that drops, under a zoomed picture.
  useEffect(() => {
    settleLive();
    setView((v) => clampView(v, viewport, content, max));
  }, [viewport, content, max, settleLive]);

  const panBy = useCallback(
    (dx: number, dy: number, gesture = false) => {
      const l = live.current;
      change((v) => clampView({ scale: v.scale, x: v.x + dx, y: v.y + dy }, l.viewport, l.content, l.max), gesture);
    },
    [change],
  );

  const zoomTo = useCallback(
    (next: number, anchor: Point = { x: 0, y: 0 }, gesture = false) => {
      const l = live.current;
      change((v) => zoomAbout(v, next, anchor, l.viewport, l.content, l.max), gesture);
    },
    [change],
  );

  const anchorOf = useCallback((clientX: number, clientY: number): Point => {
    const el = viewportRef.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return { x: clientX - r.left - el.clientWidth / 2, y: clientY - r.top - el.clientHeight / 2 };
  }, []);

  // The one reading of the hand (`zoom-gestures.ts`): this surface only
  // answers what the scale is, what to do with a new one, and which single
  // pointer it lets the machine pan — a zoomed picture's, never the divider's.
  // Fitted, there is nothing to pan, so a pointer nobody claimed and a
  // sideways sweep are the caller's to read (a deck's), as in the lightbox.
  // What a bare wheel does here is this device's (Develop's settings › Wheel).
  const [wheelPreference] = useWheelPreference();
  useZoomGestures({
    ref: viewportRef,
    wheelPreference,
    // The middle button pans over any tool, and a trackpad's two fingers pan
    // while the pinch zooms (`zoom-gestures.ts`) — his ask, 2026-11-28: with a
    // mask's brush armed, the primary press is the brush's and nothing moved.
    handPan: true,
    target: {
      scaleAt: () => live.current.view.scale,
      zoomTo: (scale, anchor) => zoomTo(scale, anchorOf(anchor.x, anchor.y), true),
      panBy: (dx, dy, _at, by) => {
        const l = live.current;
        if (by === 'wheel' && l.view.scale <= MIN_VIEW_ZOOM) {
          // Fitted there is nothing to pan: a sideways glide is the caller's
          // sweep, an upward or downward one nothing (a trackpad's glide pans
          // here, it no longer zooms — the pinch does).
          if (l.sweep && Math.abs(dx) >= Math.abs(dy)) l.sweep(dx);
          return;
        }
        panBy(dx, dy, true);
      },
      drag: (start) => {
        const l = live.current;
        if (start.pointer && l.claim?.(start.pointer.target)) return null;
        if (l.view.scale > MIN_VIEW_ZOOM) return 'pan';
        return l.drag?.(start) ?? null;
      },
      onTakeover: () => live.current.onTakeover?.(),
      onPinch: (active) => {
        if (!active) settleLive();
        live.current.onPinch?.(active);
      },
      onGesture: () => setSettling(false),
      onDragging: (on) => {
        if (!on) settleLive();
        setPanning(on);
      },
      handHeld: () => hand.current?.held ?? false,
    },
  });

  const byButton = useCallback(
    (next: number) => {
      setSettling(true);
      zoomTo(next);
    },
    [zoomTo],
  );

  const fractionAt = useCallback(
    (clientX: number, clientY: number) =>
      pictureFraction(live.current.view, anchorOf(clientX, clientY), live.current.content),
    [anchorOf],
  );

  const onLive = useCallback((listener: (view: View) => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  const rectOf = useCallback((v: View) => pictureRect(v, live.current.viewport, live.current.content), []);
  const zoomedNow = useCallback(() => live.current.view.scale > MIN_VIEW_ZOOM, []);

  return {
    viewportRef,
    view: shown,
    transform: viewTransform(shown),
    settling,
    zoomed: shown.scale > MIN_VIEW_ZOOM,
    onePixel,
    magnifying: shown.scale > onePixel * 1.001,
    panning,
    handHeld,
    zoom: {
      scale: shown.scale,
      label: zoomLabel(shown.scale),
      canZoomIn: shown.scale < max - 1e-6,
      canZoomOut: shown.scale > MIN_VIEW_ZOOM,
      zoomIn: () => byButton(stepViewZoom(live.current.view.scale, 1, live.current.max)),
      zoomOut: () => byButton(stepViewZoom(live.current.view.scale, -1, live.current.max)),
      reset: () => byButton(MIN_VIEW_ZOOM),
      // A rung a menu names — 1:1 above all, which is a LANDMARK here and not
      // a step the ladder ever lands on. `zoomAbout` clamps it to the ceiling.
      zoomTo: (scale: number) => byButton(scale),
    },
    fractionAt,
    pan: (dx: number, dy: number) => panBy(dx, dy),
    zoomAt: (scale: number, clientX: number, clientY: number) => {
      setSettling(true);
      zoomTo(scale, anchorOf(clientX, clientY));
    },
    fit: () => {
      settleLive();
      setSettling(false);
      setView(FITTED);
    },
    rect: pictureRect(shown, viewport, content),
    viewport,
    onLive,
    rectOf,
    zoomedNow,
  };
}

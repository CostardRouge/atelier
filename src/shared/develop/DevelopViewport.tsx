import { canvasKey } from '../colour/canvas-gamut';
import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { AnchoredMenu } from '../ui/OverflowMenu';
import { describeDevelop, type DevelopSettings } from './develop';
import { developPillClass } from './develop-classes';
import { imageRenderingFor, type PixelView } from '../ui/use-pixel-view';
import TaskEdge from '../ui/TaskEdge';
import { Icons } from '../ui/icons';
import { useCoarsePointer } from '../ui/use-coarse-pointer';
import { DECK_GAP, DECK_SETTLE_MS } from '../ui/use-media-viewer';
import type { DevelopPicture } from './use-develop-picture';
import type { SubjectPin } from '../render/mask';
import type { DeckNeighbour, StageDeckView } from './stage-deck';
import StageFrame from '../ui/StageFrame';

/**
 * A repair patch as the viewport draws it: two discs in the source's own
 * [0,1], the destination and where its pixels come from, with the radius as
 * shares of the frame's width and height (`repair.ts`, `patchExtent`).
 */
export interface RepairRing {
  id: string;
  x: number;
  y: number;
  sx: number;
  sy: number;
  ru: number;
  rv: number;
  kind: 'heal' | 'clone';
  /** The one the panel's sliders edit — drawn in the accent. */
  selected?: boolean;
}

/** The two halves of a ring a hand can take hold of. */
export type RingPart = 'patch' | 'source';

/**
 * A drag on a ring, in the source's own [0,1] — UNBOUNDED, so a hand that
 * strays past the picture's edge still moves the patch to the edge. `onEnd`
 * says whether the pointer travelled at all: a press that did not is a TAP,
 * and a tap on the solid ring takes the patch off (the host's call) — the
 * maintainer's strong preference over a key, the ring's cursor saying so.
 */
export interface RingGesture {
  onStart: (id: string, part: RingPart, point: [number, number]) => void;
  onMove: (point: [number, number]) => void;
  onEnd: (travelled: boolean) => void;
}

/** A spot the dust scan proposes: a heal to accept with a tap, never a patch yet. */
export interface SpotRing {
  x: number;
  y: number;
  ru: number;
}

/** Pixels a pointer may wander before a press on a ring is a drag rather than a tap. */
const RING_SLOP = 3;
/** The same under a finger, which never presses still: a tap that wobbles is still a tap. */
const RING_SLOP_TOUCH = 8;
/** A ring's hit disc is never smaller than this, in screen pixels: a 3 px ring is not a target. */
const RING_HIT = 11;
/** Under a finger, a 44 px disc (`frontend.md`, every target grabbed on 44 px). */
const RING_HIT_COARSE = 22;

/** How a light stroke is drawn on the picture — the fixed `on-media` ink, never a theme colour that goes near-black at night. */
const RING_INK = 'rgba(251,248,241,0.92)';
const CLONE_INK = 'rgba(255,220,120,0.92)';
const RING_HALO = 'rgba(20,18,14,0.55)';
/**
 * The cursor over a solid ring: a native cursor drawn from an SVG — a disc
 * with a minus in it, the same glyph the ring shows under the pointer — so
 * the hand is told what a click does before it clicks. Falls back to the
 * pointer where a data-URI cursor is refused.
 */
const REMOVE_CURSOR = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="8.5" fill="rgba(251,248,241,0.96)" stroke="rgba(20,18,14,0.8)" stroke-width="1.4"/><path d="M6.5 11h9" stroke="rgba(20,18,14,0.9)" stroke-width="2" stroke-linecap="round"/></svg>',
)}") 11 11, pointer`;

/**
 * The cursor while a tap TAKES a region out of a subject: the arrow the
 * browser's `copy` cursor draws, with a minus badge where `copy` puts its
 * plus — the two read as one pair. Falls back to the crosshair.
 */
const SUBTRACT_CURSOR = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M2 2v15l4-4 3 6 2-1-3-6h5z" fill="white" stroke="black" stroke-width="1" stroke-linejoin="round"/><circle cx="17.5" cy="17.5" r="5.5" fill="rgba(20,18,14,0.95)" stroke="white" stroke-width="1"/><path d="M14.8 17.5h5.4" stroke="white" stroke-width="1.8" stroke-linecap="round"/></svg>',
)}") 2 2, crosshair`;

/**
 * The picture being developed: the canvas, the before/after divider and its
 * handle, the state lines (no picture, decoding, a decoder's refusal), and the
 * two pills over it. Everything it shows is `useDevelopPicture`'s; the host
 * decides its SIZE through `className` (a share of the app height in the
 * modal on a phone, the whole stage in the tool).
 */
export default function DevelopViewport({
  picture,
  hasFile,
  emptyText = 'No picture to develop yet.',
  className = '',
  bleed = false,
  offer = null,
  onPick,
  onCropToView,
  pixelView = 'smooth',
  facts = null,
  shot = null,
  parked = null,
  beforeMenu = null,
  marks = null,
  onUnmark,
  tapTone = 'add',
  tool = null,
  rings = null,
  onRing,
  spots = null,
  onSpot,
  scope = null,
  deck = null,
  still = null,
}: {
  picture: DevelopPicture;
  /**
   * The roll as a DECK under this stage (`stage-deck.ts`): where it is
   * displaced to under a swipe, and the two pictures beside the open one,
   * drawn in the slots the hand reveals from their cells' own stills. Null
   * — the modal hosts — draws the picture alone, as before.
   */
  deck?: StageDeckView | null;
  /**
   * The open picture's own cheap still (its cell's thumbnail), drawn UNDER
   * the canvas until the stage has decoded — the lightbox's rule, so a page
   * never opens on black and simply sharpens. The deck's slot and this are
   * the same URL, which is what makes a landed page show no seam.
   */
  still?: string | null;
  /**
   * The media whose TASKS this stage draws on its bottom edge (`TaskEdge`,
   * `tasks.md`): a RAW being fetched for it, its original on its way. The
   * host names it — a picture's asset id, else its file identity.
   */
  scope?: string | null;
  /**
   * The picture's repair patches, drawn as rings that follow the zoom and the
   * pan: the destination solid, its source dashed, joined by a hair. Placed
   * in SOURCE coordinates, where the pass runs — under a warp they sit where
   * the pixels were, exactly as the subject marks do.
   */
  rings?: readonly RepairRing[] | null;
  /**
   * Given, a ring answers its own press: a drag on the destination MOVES the
   * patch (its source travelling with it), a drag on the dashed source moves
   * where it borrows from, a press on either selects it, and a TAP on the
   * solid ring takes the patch off — a click, the maintainer's preference
   * over a key, with a minus cursor over the ring saying so. The slop that
   * tells a tap from a drag is what keeps a move from throwing a patch away.
   */
  onRing?: RingGesture | null;
  /**
   * Spots the dust scan PROPOSES, drawn as dotted rings with a `+`: a
   * candidate is accepted with a tap (`onSpot`) and healed then, never
   * before. In source coordinates like the rings.
   */
  spots?: readonly SpotRing[] | null;
  onSpot?: (index: number) => void;
  /**
   * Points the author PICKED on the picture, in the source's own [0,1] — a
   * subject mask's taps. Drawn as `+` discs that follow the zoom and the pan.
   *
   * They were invisible until 2026-09-19, which made the documented
   * tap-a-marker-to-remove gesture unusable: nothing said where a marker was,
   * so nothing could be aimed at. A point the crop cut away is not drawn.
   */
  marks?: readonly SubjectPin[] | null;
  /**
   * Taking one off. Given, a marker answers its own click and shows `×` — the
   * click's meaning, now that `−` is a kind of pin (a region taken away).
   */
  onUnmark?: (index: number) => void;
  /**
   * What a tap on the picture does while a subject is picked: add a region
   * (the browser's own `copy` cursor, a `+` badge) or take one out (a minus
   * badge of our own) — so the hand is told before it clicks.
   */
  tapTone?: 'add' | 'remove';
  /**
   * The armed tool's own controls, drawn over the picture's top-left corner
   * — where the eye already is while it taps (the subject's `+ Add | −
   * Remove`). The host draws it only while the tool is armed.
   */
  tool?: ReactNode;
  /**
   * The picture's own facts, drawn DOWN its bottom-left corner — what the
   * numbers say, what the picture is, what else is on it. Over the photograph
   * rather than under it, one fact per line: a stage is where the room is, and
   * a corner costs nothing when there is nothing to say (omit it and no box is
   * drawn). The host decides whether they are showing (`I`).
   */
  facts?: readonly string[] | null;
  /**
   * What the CAMERA did — `ƒ/1.7 · 1/240 · ISO 100 · +0.3 EV`
   * (`exif/exif-summary.ts`'s `captureLine`) — drawn at the TOP of the same
   * stack, above a hairline and marked down its edge with the accent.
   *
   * Two authorships in one corner is exactly the thing that had to be kept
   * apart: everything under the rule is this session's and changes on every
   * drag, the line above it is the file's own and can never be edited. Same
   * key (`I`), same chip, one mark saying which hand wrote it.
   */
  shot?: string | null;
  /**
   * What is switched off (`ParkedPill`), at the foot of the same corner — the
   * one piece of it that is pressed, so it takes the pointer back.
   */
  parked?: ReactNode;
  /**
   * What the split's left side shows (`split-before.ts`), chosen on the
   * before label: given, the label is a button while the split is on, and
   * its menu offers As shot and every section or slider set on the picture.
   */
  beforeMenu?: BeforeMenu | null;
  /**
   * How a MAGNIFIED picture is drawn. Only past 1:1 does it change anything,
   * and there it decides whether a magnified pixel looks like a pixel or like
   * a gradient nothing photographed (`use-pixel-view.ts`).
   */
  pixelView?: PixelView;
  /** A file was given, so an absent source means "decoding". */
  hasFile: boolean;
  /** What an empty frame says — the host knows where a picture comes from. */
  emptyText?: string;
  className?: string;
  /**
   * The stage IS the screen's black, edge to edge (a phone's immersive
   * Develop): no rounded card inside it.
   */
  bleed?: boolean;
  /**
   * A question about the picture's OWN action, asked over it at the top —
   * a file just picked, offered to the whole roll. Over the picture so the
   * bar above never gains a control; its own press, never the stage's.
   */
  offer?: ReactNode;
  /**
   * The colour the eyedropper read, in linear light. Given, the viewport
   * answers a click while `picture.picking` is on; omitted, there is no dropper.
   */
  onPick?: (linear: [number, number, number]) => void;
  /**
   * Make what the zoomed view shows the crop. Given only while it would CHANGE
   * something (the host's `zoneFromView`), and drawn as one quiet pill in the
   * top-right corner — iOS Photos' own gesture: you zoom, the crop is offered,
   * nothing has to be found again on the Crop tab.
   */
  onCropToView?: () => void;
}) {
  const { view, source, problem, cube, holding, splitShown, divider, handlers } = picture;
  const picking = Boolean(onPick && picture.picking && source);
  // Under a finger the picture itself is held for its before (`hold-before.ts`):
  // the pill is a mouse's way in and only takes room over a phone's photograph.
  const coarse = useCoarsePointer();
  const ringHit = coarse ? RING_HIT_COARSE : RING_HIT;
  // The ring under the hand: which pointer, where it pressed, whether it has
  // travelled past the slop. One at a time — a second finger is the pinch's.
  const ringDrag = useRef<{ pointerId: number; x: number; y: number; travelled: boolean; slop: number } | null>(null);
  const ringMoved = useRef<string | null>(null);
  // The ring being MOVED, once the press has travelled past the slop: its
  // cursor turns from the `−` a click would mean to a closed hand, and back
  // to the `−` on release — the hand is told what it is doing NOW.
  const [moving, setMoving] = useState<string | null>(null);
  const grab = (ring: RepairRing, part: RingPart) => (e: ReactPointerEvent<SVGElement>) => {
    // The hand's press (the middle button, Space held) moves the picture, never a ring.
    if (!onRing || (e.pointerType === 'mouse' && e.button === 1) || picture.view.handHeld) return;
    e.preventDefault();
    // Its OWN press, never the stage's: a press that reached the paint seam
    // would place a new patch under the one being taken hold of.
    e.stopPropagation();
    if (ringDrag.current) return;
    const at = picture.pointAt(e.clientX, e.clientY, true);
    if (!at) return;
    ringDrag.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, travelled: false, slop: e.pointerType === 'mouse' ? RING_SLOP : RING_SLOP_TOUCH };
    ringMoved.current = ring.id;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* not a live pointer */
    }
    onRing.onStart(ring.id, part, at);
  };
  const ringMove = (e: ReactPointerEvent<SVGElement>) => {
    const d = ringDrag.current;
    if (!d || d.pointerId !== e.pointerId || !onRing) return;
    e.stopPropagation();
    if (!d.travelled && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= d.slop) return;
    if (!d.travelled) setMoving(ringMoved.current);
    d.travelled = true;
    const at = picture.pointAt(e.clientX, e.clientY, true);
    if (at) onRing.onMove(at);
  };
  const ringRelease = (e: ReactPointerEvent<SVGElement>) => {
    const d = ringDrag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    e.stopPropagation();
    ringDrag.current = null;
    ringMoved.current = null;
    setMoving(null);
    onRing?.onEnd(d.travelled);
  };
  const ringHandlers = (ring: RepairRing, part: RingPart) =>
    onRing
      ? {
          onPointerDown: grab(ring, part),
          onPointerMove: ringMove,
          onPointerUp: ringRelease,
          onPointerCancel: ringRelease,
          // `data-ring` is what the zoom machine reads to leave the press
          // alone (`use-develop-picture.ts`, `wipeClaims`).
          'data-ring': part,
          style: {
            pointerEvents: 'all' as const,
            cursor: moving === ring.id ? 'grabbing' : part === 'patch' ? REMOVE_CURSOR : 'move',
          },
        }
      : {};
  // A tap-gesture mask tool is armed: the pointer ADDS a point, and the native
  // `copy` cursor is the browser's own `+` badge saying so.
  const tapping = !picking && picture.painting && picture.paintGesture === 'tap';
  const subtracting = tapping && tapTone === 'remove' && !moving;
  return (
    <StageFrame
      ref={view.viewportRef}
      bleed={bleed}
      className={`min-h-0 touch-none select-none [-webkit-touch-callout:none] ${
        view.handHeld
          ? view.panning
            ? 'cursor-grabbing'
            : 'cursor-grab'
          : picking
          ? 'cursor-crosshair'
          : moving
            ? 'cursor-grabbing'
            : tapping
            ? subtracting
              ? ''
              : 'cursor-copy'
            : view.zoomed
            ? view.panning
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : picture.comparing
              ? 'cursor-col-resize'
              : 'cursor-default'
      } ${className}`}
      style={subtracting && !view.handHeld ? { cursor: SUBTRACT_CURSOR } : undefined}
      // While the dropper is armed it takes the gesture WHOLE: the wipe and the
      // pan are the same pointer, and letting them run too would drag the
      // picture out from under the pick.
      {...(picking ? {} : handlers)}
      onPointerDown={
        picking
          ? (e) => {
              // The middle button pans (`handPan`), as the primary does while
              // Space holds the hand; the dropper waits for a primary press.
              if ((e.pointerType === 'mouse' && e.button === 1) || view.handHeld) return;
              e.preventDefault();
              e.stopPropagation();
              const read = picture.pickAt(e.clientX, e.clientY);
              picture.setPicking(false);
              if (read) onPick!(read);
            }
          : handlers.onPointerDown
      }
    >
      {/* The DECK: the picture's own layers in the middle slot, the two
          pictures beside it in the slots either side, moved as one by the
          deck's offset under a swipe (`stage-deck.ts`). With no deck it is a
          box the size of the stage that moves nothing, and the first child
          as the canvas was — what is drawn and what is hit are unchanged. */}
      <div className="absolute inset-0" style={deckStyle(deck)}>
        {deck?.previous && <DeckSlot at={-1} neighbour={deck.previous} />}
        {deck?.next && <DeckSlot at={1} neighbour={deck.next} />}
        {/* The cheap still UNDER the canvas until the stage has decoded: a
            picture the deck landed on opens on the very still its slot
            showed, and sharpens. Transformed like the canvas, so a decode
            under a zoomed view (a rung switched) lands where the view is. */}
        {hasFile && !source && !problem && still && (
          <img
            src={still}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="absolute inset-0 w-full h-full object-contain block"
            style={{ transform: view.transform }}
          />
        )}
        {/* Keyed on the stage's gamut: a canvas has one context for life, so a
            wide picture after an sRGB one is another element (`canvas-gamut.ts`). */}
        <canvas
          key={`stage-${canvasKey(picture.gamut)}`}
          ref={picture.canvasRef}
          className="absolute inset-0 w-full h-full object-contain"
          style={{
            transform: view.transform,
            // A finger is followed as it moves; a button is animated.
            transition: view.settling ? 'transform 220ms var(--ease-paper)' : undefined,
            // Below 1:1 the browser is DOWNSCALING, where `pixelated` is simply
            // worse — it aliases a picture nobody asked to inspect. The choice
            // only takes effect where it means something.
            imageRendering: view.magnifying ? imageRenderingFor(pixelView) : undefined,
          }}
          aria-label="The picture, corrected"
        />
        {/* The A/B's before: the picture as shot, the same box, fit and
            transform as the stage, cut at the divider by a clip — a drag of
            the divider moves the clip and draws nothing (`wipe-clip.ts`). */}
        <canvas
          key={`before-${canvasKey(picture.gamut)}`}
          ref={picture.beforeCanvasRef}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          style={{
            transform: view.transform,
            transition: view.settling ? 'transform 220ms var(--ease-paper)' : undefined,
            imageRendering: view.magnifying ? imageRenderingFor(pixelView) : undefined,
            clipPath: picture.beforeClip ?? undefined,
            visibility: picture.beforeClip ? undefined : 'hidden',
          }}
          aria-hidden="true"
        />
        {/* The loupe: the file's own pixels, drawn in VIEWPORT space over the
            stage while the view is past the stage's 1:1. Sized 0 and drawing
            nothing when it is not (`use-develop-picture.ts`, «the loupe»). */}
        <canvas
          key={`loupe-${canvasKey(picture.gamut)}`}
          ref={picture.loupe.canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />
        {/* The veil: a map of the picture in the picture's place — the same
            box and transform as the stage canvas, its backing the same size,
            so `object-contain` letterboxes the two alike. Sized 0 when there
            is nothing to show (`use-develop-picture.ts`, «the veil»). */}
        <canvas
          ref={picture.veilCanvasRef}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          style={{
            transform: view.transform,
            transition: view.settling ? 'transform 220ms var(--ease-paper)' : undefined,
          }}
          aria-hidden="true"
        />
      </div>
      {/* While the still stands in for the picture: the lightbox's own bar,
          saying only that what is on screen is not yet the decoded picture.
          Nothing waits on it — the stage answers every gesture meanwhile. */}
      {hasFile && !source && !problem && still && (
        <div
          className="absolute top-0 inset-x-0 h-[2px] overflow-hidden pointer-events-none"
          role="progressbar"
          aria-label="Decoding the picture"
        >
          <div className="h-full w-1/4 bg-accent animate-deck-load" />
        </div>
      )}
      {/* The top-right corner is a COLUMN: the crop verb first, so it never
          moves when the loupe's status comes and goes under it. */}
      {((onCropToView && !picking) || picture.loupe.active) && (
        <div className="absolute top-2 right-2.5 flex flex-col items-end gap-1">
          {onCropToView && !picking && (
            <button
              type="button"
              // Its OWN press: reaching the stage would start a pan under it.
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onCropToView}
              className={`${developPillClass} gap-1.5 bg-surface/86 text-ink-soft cursor-pointer hover:border-accent hover:text-accent-ink`}
              title="Crop to this view — what the screen shows becomes the crop (⇧C)"
            >
              <span className="text-xs leading-none">{Icons.crop}</span>
              crop
            </button>
          )}
          {picture.loupe.active && (
            <span
              className={`${developPillClass} bg-surface/86 text-ink-soft`}
              role="status"
              title="Past the stage's own pixels the file is decoded whole and drawn at its own density"
            >
              {picture.loupe.state === 'decoding'
                ? 'loupe · decoding…'
                : picture.loupe.state === 'ready'
                  ? `loupe · ${picture.loupe.longEdge ?? ''} px`
                  : picture.loupe.state === 'same'
                    ? 'loupe · the file has no more'
                    : picture.loupe.state === 'capped'
                      ? 'loupe · as close as this device goes'
                      : picture.loupe.state === 'cancelled'
                      ? 'loupe · cancelled'
                      : 'loupe · could not decode'}
            </span>
          )}
        </div>
      )}
      {/* The detents (`wipe-detents.ts`): where the middle and the edges are,
          drawn only while the hand drags the divider, the one holding it in
          the accent. Under the handle, and pressed through. */}
      {picture.comparing && divider.ticks && (
        <div className="absolute inset-x-0 pointer-events-none" style={{ top: Math.max(0, divider.bottom - 14), height: 14 }} aria-hidden="true">
          {divider.ticks.map((t, i) => (
            <span
              key={i}
              className={`absolute bottom-0 w-[2px] -ml-px rounded-full ${t.caught ? 'h-3.5 bg-accent' : 'h-2.5 bg-on-media/70'}`}
              style={{ left: t.x }}
            />
          ))}
        </div>
      )}
      {picture.comparing && (
        <div
          ref={picture.wipeHandleRef}
          data-wipe-handle
          className="absolute w-7 -ml-3.5 pointer-coarse:w-11 pointer-coarse:-ml-[22px] cursor-col-resize group"
          style={{ left: divider.x, top: divider.top, height: Math.max(0, divider.bottom - divider.top) }}
          title="Drag to compare with the picture as shot — the middle and the edges hold the line (⌥ drags past them); double-click for the middle"
          aria-hidden="true"
        >
          {splitShown && (
            <span
              className={`absolute inset-y-0 left-1/2 pointer-events-none ${
                divider.caught ? 'w-[2px] -ml-px bg-accent' : 'w-[1.5px] -ml-[0.75px] bg-on-media/90'
              }`}
            />
          )}
          <span
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center w-6 h-6 rounded-full bg-surface/92 border shadow-paper group-hover:border-accent group-hover:text-accent-ink pointer-events-none ${
              divider.caught ? 'border-accent text-accent-ink' : 'border-line-strong text-ink-soft'
            }`}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
            </svg>
          </span>
        </div>
      )}
      {!hasFile && (
        <span className="absolute inset-0 grid place-items-center px-6 text-center font-mono text-2xs text-muted">
          {emptyText}
        </span>
      )}
      {problem && (
        <span className="absolute inset-0 grid place-items-center px-6 text-center font-mono text-2xs text-on-media">
          {problem}
        </span>
      )}
      {hasFile && !source && !problem && !still && (
        <span className="absolute inset-0 grid place-items-center font-mono text-2xs text-muted">decoding…</span>
      )}
      {/* The passive surface: a hairline along the bottom for whatever is
          happening to THIS picture — the words and the Cancel are the pill's. */}
      {scope && <TaskEdge scope={scope} className="z-10" />}
      {/* Under the corner pills' row, never on it: "before · after" grows
          with the wipe and the crop verb comes with a zoom, and on a phone
          either one reached the chip. */}
      {offer && source && (
        <div
          className="absolute top-9 left-1/2 -translate-x-1/2 z-10 max-w-[calc(100%-1.25rem)] inline-flex items-center gap-0.5 pl-1 rounded-full border border-line-strong bg-surface/92 shadow-paper"
          onPointerDown={(e) => e.stopPropagation()}
          // Its own press for the zoom machine too, which listens natively
          // and never sees a React `stopPropagation`: a press between its
          // two buttons must not start the deck.
          data-pan-ignore
          role="status"
        >
          {offer}
        </div>
      )}
      {picking && (
        <span
          className={`absolute top-2 left-2.5 ${developPillClass} bg-surface/92 text-accent-ink border-accent`}
          role="status"
        >
          click something grey
        </span>
      )}
      {tool && source && <div className="absolute top-2 left-2.5 z-10">{tool}</div>}
      {/* The marks and the rings sit ON the picture and travel with the deck:
          a second group under the same offset, pointer-transparent itself so
          every control drawn before it in the frame keeps its press, each
          mark and each ring answering its own. */}
      <div className="absolute inset-0 pointer-events-none" style={deckStyle(deck)}>
      {/* Carried by a wheel's, a pinch's or a pan's live view until React places each mark (D4). */}
      <div ref={picture.overlayRef} className="absolute inset-0 pointer-events-none">
      {source &&
        marks?.map((pin, i) => {
          const at = picture.stagePoint(pin.x, pin.y);
          if (!at || !at.inside) return null;
          const removed = pin.tone === 'remove';
          return (
            <button
              key={`${pin.x},${pin.y},${pin.tone},${i}`}
              type="button"
              // Its OWN press, and it never reaches the stage: the tap path
              // below would hit-test the same marker on state this click has
              // already changed, and remove it twice — which lands as an ADD.
              onPointerDown={
                onUnmark
                  ? (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onUnmark(i);
                    }
                  : undefined
              }
              disabled={!onUnmark}
              // An ADDED point is a paper disc with `+`; a point that TAKES
              // AWAY is an ink disc with `−` (the fixed frame and on-media
              // tokens: a pin sits on a picture, never on the page).
              className={`absolute -translate-x-1/2 -translate-y-1/2 grid place-items-center w-5 h-5 rounded-full shadow-paper group border ${
                removed ? 'bg-frame/92 border-on-media/70 text-on-media' : 'bg-surface/92 border-line-strong text-ink-soft'
              } ${onUnmark ? 'pointer-events-auto cursor-pointer hover:border-accent hover:text-accent-ink' : 'pointer-events-none'}`}
              style={{ left: at.x, top: at.y }}
              title={
                onUnmark
                  ? removed
                    ? 'Put this region back — take the point off'
                    : 'Take this point off the subject'
                  : removed
                    ? 'A region taken out of the subject'
                    : 'A point of the subject'
              }
              aria-label={
                onUnmark
                  ? `Take ${removed ? 'removed ' : ''}subject point ${i + 1} off`
                  : `${removed ? 'Removed s' : 'S'}ubject point ${i + 1}`
              }
            >
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
                {/* What the pin IS at rest (`+` added, `−` taken away), and
                    `×` under the pointer: the icon says what the click will
                    do — take the pin off — rather than what the pin is. */}
                <g className={onUnmark ? 'group-hover:hidden' : ''}>
                  <path d="M5 12h14" />
                  {!removed && <path d="M12 5v14" />}
                </g>
                {onUnmark && <path className="hidden group-hover:inline" d="M7 7l10 10M17 7L7 17" />}
              </svg>
            </button>
          );
        })}
      {source && ((rings && rings.length > 0) || (spots && spots.length > 0)) && (
        <svg
          className="absolute inset-0 w-full h-full overflow-visible"
          style={{ pointerEvents: 'none' }}
          aria-hidden={!onRing && !onSpot}
        >
          {spots?.map((spot, i) => {
            const at = picture.stagePoint(spot.x, spot.y);
            if (!at || !at.inside) return null;
            const edge = picture.stagePoint(spot.x + spot.ru, spot.y);
            const r = edge ? Math.max(4, Math.hypot(edge.x - at.x, edge.y - at.y)) : 6;
            return (
              <g key={`spot-${spot.x},${spot.y}`}>
                <circle cx={at.x} cy={at.y} r={r} fill="none" stroke={RING_HALO} strokeWidth={2.5} />
                <circle cx={at.x} cy={at.y} r={r} fill="none" stroke={RING_INK} strokeWidth={1} strokeDasharray="1.5 2.5" />
                <path
                  d={`M${at.x - 3} ${at.y}h6M${at.x} ${at.y - 3}v6`}
                  stroke={RING_INK}
                  strokeWidth={1.2}
                  strokeLinecap="round"
                  opacity={0.9}
                />
                {onSpot && (
                  <circle
                    cx={at.x}
                    cy={at.y}
                    r={Math.max(r, ringHit)}
                    fill="rgba(251,248,241,0.001)"
                    style={{ pointerEvents: 'all', cursor: 'pointer' }}
                    // Its own press: reaching the stage would place a second
                    // patch under the heal this tap makes.
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onSpot(i);
                    }}
                  >
                    <title>Heal this spot</title>
                  </circle>
                )}
              </g>
            );
          })}
          {rings?.map((ring) => {
            const at = picture.stagePoint(ring.x, ring.y);
            if (!at) return null;
            // The radius in screen pixels: a point one radius to the right,
            // measured as a vector so a rotated framing keeps a circle a circle.
            const edge = picture.stagePoint(ring.x + ring.ru, ring.y);
            const r = edge ? Math.max(3, Math.hypot(edge.x - at.x, edge.y - at.y)) : 6;
            const from = picture.stagePoint(ring.sx, ring.sy);
            const ink = ring.kind === 'heal' ? RING_INK : CLONE_INK;
            const stroke = ring.selected ? 'var(--color-accent)' : ink;
            return (
              <g key={ring.id} className="group">
                {from && (
                  <>
                    <line x1={at.x} y1={at.y} x2={from.x} y2={from.y} stroke={stroke} strokeWidth={1} strokeDasharray="2 3" opacity={0.7} />
                    <circle cx={from.x} cy={from.y} r={r} fill="none" stroke={RING_HALO} strokeWidth={2.5} />
                    <circle
                      cx={from.x}
                      cy={from.y}
                      r={r}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={ring.selected ? 1.6 : 1.2}
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={from.x}
                      cy={from.y}
                      r={Math.max(r, ringHit)}
                      fill="rgba(251,248,241,0.001)"
                      {...ringHandlers(ring, 'source')}
                    >
                      {onRing && <title>Drag to change where this patch borrows from · click to edit the patch</title>}
                    </circle>
                  </>
                )}
                <circle cx={at.x} cy={at.y} r={r} fill="none" stroke={RING_HALO} strokeWidth={3} />
                <circle cx={at.x} cy={at.y} r={r} fill="none" stroke={stroke} strokeWidth={ring.selected ? 2 : 1.4} />
                {ring.selected && <circle cx={at.x} cy={at.y} r={1.6} fill={stroke} />}
                {onRing && (
                  // The `−` the cursor also carries, drawn in the ring under
                  // the pointer: the ring says what the click will do, as the
                  // subject markers do.
                  <path
                    d={`M${at.x - 3.5} ${at.y}h7`}
                    stroke={stroke}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    className="opacity-0 transition-opacity group-hover:opacity-100"
                  />
                )}
                <circle cx={at.x} cy={at.y} r={Math.max(r, ringHit)} fill="rgba(251,248,241,0.001)" {...ringHandlers(ring, 'patch')}>
                  {onRing && <title>Click to take this patch off · drag to move it</title>}
                </circle>
              </g>
            );
          })}
        </svg>
      )}
      </div>
      </div>
      {(shot || (facts && facts.length > 0) || parked) && source && (
        <div
          // Pointer-transparent: the facts sit ON the picture, and the picture
          // under them still answers a drag, a wipe and a paint stroke.
          className="absolute bottom-2 left-2.5 max-w-[60%] pointer-events-none flex flex-col items-start gap-0.5"
          role="status"
        >
          <StageFacts shot={shot} facts={facts} />
          {parked}
        </div>
      )}
      {source && cube && !picking && (
        <>
          {beforeMenu && splitShown && !holding ? (
            <BeforeLabel menu={beforeMenu} />
          ) : (
            <span className={`absolute top-2 left-2.5 ${developPillClass} bg-surface/86 text-ink-soft`}>
              {holding ? 'before' : splitShown ? 'before · after' : 'after'}
            </span>
          )}
          {!coarse && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                picture.setHolding(true);
              }}
              onPointerUp={() => picture.setHolding(false)}
              onPointerLeave={() => picture.setHolding(false)}
              onPointerCancel={() => picture.setHolding(false)}
              className={`absolute bottom-2 right-2.5 ${developPillClass} bg-surface/86 text-ink-soft cursor-pointer hover:border-accent`}
              title="Hold to see the picture as shot — or hold the picture itself"
            >
              ◐ hold for before
            </button>
          )}
        </>
      )}
    </StageFrame>
  );
}

/**
 * Where the deck is: a transform under the hand, animated on a release with
 * the lightbox's own timing. Nothing at all without a deck — an inline style
 * of two `undefined`s, so the modal hosts draw exactly what they drew.
 */
function deckStyle(deck: StageDeckView | null): { transform?: string; transition?: string } | undefined {
  if (!deck) return undefined;
  return {
    transform: `translate3d(${deck.offset}px, 0, 0)`,
    transition: deck.settling ? `transform ${DECK_SETTLE_MS}ms var(--ease-paper)` : undefined,
  };
}

/**
 * One picture beside the open one, in the slot the hand reveals: a whole
 * slot to the left or the right of the stage with the lightbox's paper
 * between, drawing its cell's still fitted as the stage will fit it — so a
 * landed page opens on that very still. A still that has not been baked yet
 * says the picture's name, as the lightbox says "nothing to show".
 */
function DeckSlot({ at, neighbour }: { at: -1 | 1; neighbour: DeckNeighbour }) {
  return (
    <div
      className="absolute inset-0"
      style={{ transform: `translateX(calc(${at * 100}% + ${at * DECK_GAP}px))` }}
      aria-hidden="true"
      data-deck-slot={at < 0 ? 'previous' : 'next'}
    >
      {neighbour.src ? (
        <img
          src={neighbour.src}
          alt=""
          crossOrigin={neighbour.credentialed ? 'use-credentials' : undefined}
          draggable={false}
          decoding="async"
          className="absolute inset-0 w-full h-full object-contain block"
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center px-6 text-center font-mono text-2xs text-muted">
          {neighbour.name}
        </span>
      )}
    </div>
  );
}

/**
 * The line under the picture: what the numbers say, what this picture can give
 * back (`note`), and the gesture that applies right now.
 */
export function DevelopCaption({
  draft,
  note,
  picture,
  also = null,
}: {
  draft: DevelopSettings;
  note?: string | null;
  picture: DevelopPicture;
  /**
   * What ELSE is on the picture that the develop's own numbers do not say —
   * layers, today. Without it the line reads "nothing changes the picture yet"
   * over a picture a layer is visibly changing, because it was written when a
   * cube was the only thing that could change one.
   */
  also?: string | null;
}) {
  const { source, cube, view, painting, paintGesture } = picture;
  const touched = Boolean(cube) || Boolean(also);
  // While a drag PAINTS, it does not compare: offering the wipe would be
  // offering a gesture the picture has already given away.
  const gesture = painting
    ? paintGesture === 'tap'
      ? ' · tap the subject on the picture'
      : ' · drag across the picture to paint the mask'
    : view.zoomed
      ? picture.comparing
        ? ' · drag to look around, the handle on the divider compares'
        : ' · drag to look around'
      : picture.comparing
        ? ' · drag across the picture to compare, wheel or pinch to look closer'
        : ' · wheel or pinch to look closer';
  return (
    <p className="m-0 flex-none font-mono text-2xs text-faint leading-relaxed">
      {describeDevelop(draft)}
      {also ? ` · ${also}` : ''}
      {note ? ` — ${note}` : ''}
      {source && (touched || painting) ? gesture : source ? ' · nothing changes the picture yet' : ''}
    </p>
  );
}

/** The split's before label, as a menu (`split-before.ts`). */
export interface BeforeMenu {
  /** What the left side shows now — `before`, `without Colour`. */
  label: string;
  /** Not "as shot": drawn in the accent, so a left side that is not the original is never mistaken for it. */
  active: boolean;
  choices: readonly { id: string; label: string }[];
  current: string;
  onPick: (id: string) => void;
}

/**
 * The before label, pressable: `before ▾ · after`, or `without Colour ▾ ·
 * after` in the accent. Its own press, never the stage's: the divider and
 * the deck must not take it.
 */
function BeforeLabel({ menu }: { menu: BeforeMenu }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const anchor = useCallback(() => ref.current?.getBoundingClientRect() ?? null, []);
  return (
    <span className={`absolute top-2 left-2.5 ${developPillClass} bg-surface/86 text-ink-soft inline-flex items-center gap-1`}>
      <button
        ref={ref}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        title="What the left side shows"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={`touch-row relative cursor-pointer rounded-[4px] px-0.5 -mx-0.5 [text-transform:inherit] [letter-spacing:inherit] hover:text-accent-ink ${menu.active ? 'text-accent-ink font-semibold' : ''}`}
      >
        {menu.label} ▾
      </button>
      <span aria-hidden="true">· after</span>
      {open && (
        <AnchoredMenu
          anchorRect={anchor}
          within={ref}
          align="start"
          label="What the left side shows"
          onClose={() => setOpen(false)}
          items={menu.choices.map((c, i) => ({
            id: c.id,
            label: c.id === menu.current ? `✓ ${c.label}` : c.label,
            rule: i === 1,
            onSelect: () => menu.onPick(c.id),
          }))}
        />
      )}
    </span>
  );
}

/**
 * The picture's facts as the stage draws them — the camera's line, a rule,
 * then this develop's — on their own so a phone's floating verbs can carry
 * them above the band (pass E, E5: the stage's bottom corner lies under it).
 */
export function StageFacts({ shot, facts }: { shot?: string | null; facts?: readonly string[] | null }) {
  return (
    <>
      {shot && (
        <span className="font-mono text-2xs text-ink bg-surface/84 rounded-[0.25rem] border-l-2 border-accent pl-1.5 pr-1.5 py-0.5 leading-snug">
          {shot}
        </span>
      )}
      {shot && facts && facts.length > 0 && (
        // The rule only exists to separate two things: with one family on
        // the picture there is nothing to divide, and a floating hairline
        // over a photograph is noise.
        <span aria-hidden className="self-stretch h-px bg-surface/50 my-0.5" />
      )}
      {(facts ?? []).map((line) => (
        <span key={line} className="font-mono text-2xs text-ink-soft bg-surface/84 rounded-[0.25rem] px-1.5 py-0.5 leading-snug">
          {line}
        </span>
      ))}
    </>
  );
}

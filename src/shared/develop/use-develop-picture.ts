import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject, type SetStateAction } from 'react';
import type { ProfileRequest, RawProfile } from '../raw/dng-color';
import { toLinear } from '../lut/transfer';
import { filmTextureKey, isSilentTexture, type FilmTexture } from '../film/film-texture';
import type { CubeLut } from '../lib/cube-parser';
import { makeFrameGrader, sameGamut } from '../lut/frame-grader';
import { context2dIn } from '../colour/canvas-gamut';
import type { Gamut } from '../colour/gamut';
import { segmentationView, type SegmentView } from './segment-view';

/** How long the geometry must stand still before the subject model is shown it again. */
const SEGMENT_SETTLE_MS = 300;
import { drawFramed, framePoint, unframePoint, type Framing } from '../media/framing';
import { borderLayout, scaleLayout, type RollBorder } from './border-layout';
import { drawDelivered, drawPictureIn } from './border-paint';
import { holdGrades, type HeldGrader } from '../lut/held-grader';
import { stageFrameSize } from '../overlay/stage-size';
import { THUMB_LONG_EDGE, THUMB_QUALITY, thumbSize } from '../roadtrip/thumbnail';
import { VIEW_ZOOM_STEP, canvasPixelAt, canvasPointAt } from '../ui/pan-zoom';
import { frameSize, isVideoSource, loadBadgeSource, type BadgeSource } from '../roadtrip/badge-render';
import { decodeStill, stageBudget } from '../media/still-decode';
import { openStageStill } from './stage-sources';
import { usePictureZoom, viewTransform, type PictureZoom } from '../ui/use-picture-zoom';
import { HISTOGRAM_SAMPLE_EDGE, luminanceHistogram, type Histogram } from './histogram';
import { HAND_SETTLE_MS, HAND_WARM_MS, handSize, inputsMoved, isHandStep } from './stage-hand';
import { beforeClip, splitDrawn } from './wipe-clip';
import { WIPE_DETENTS, detentOf } from './wipe-detents';

/** The long edge a colour-range sample is read at: fine enough to aim, coarse enough to average grain away. */
const COLOUR_SAMPLE_EDGE = 512;
/**
 * The long edge the picture is rendered at AS A LAYER SEES IT (`drawBelow`) —
 * the colour sample's own size, and four times a row's thumbnail, so the
 * small render is drawn down with smoothing rather than sampled sparsely.
 */
const BELOW_RENDER_EDGE = 512;
/**
 * Whether the hand is on the page — the pointers held down and the last wheel
 * — read by the stage under the hand (`stage-hand.ts`). Watched once, for the
 * whole module, in the capture phase so a control that stops a press cannot
 * hide it; a window that loses the focus forgets its pointers, so a release
 * outside it cannot leave one held for ever.
 */
const handPointers = new Set<number>();
let handWheelAt = -Infinity;
if (typeof window !== 'undefined') {
  const release = (e: PointerEvent) => handPointers.delete(e.pointerId);
  window.addEventListener('pointerdown', (e) => handPointers.add(e.pointerId), true);
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  window.addEventListener('blur', () => handPointers.clear());
  window.addEventListener('wheel', () => (handWheelAt = performance.now()), { capture: true, passive: true });
}
/** The hand has let go: no pointer held, no wheel inside the settle delay. */
function handResting(now: number): boolean {
  return handPointers.size === 0 && now - handWheelAt >= HAND_SETTLE_MS;
}
/** Inside a burst of steps, the histogram is read at most this often… */
const HISTOGRAM_BURST_MS = 400;
/** …or this long after the steps stop. */
const HISTOGRAM_QUIET_MS = 150;
import { measureSource, type SourceStats } from './auto-develop';
import type { Keystone } from '../render/geometry';
import type { LensCorrection, LensProfileTerms } from '../render/lens';
import type { HalfImage } from '../render/half-image';
import {
  cloneGeometry,
  geometryPasses,
  hasGeometry,
  placementKey,
  sameGeometry,
  type PictureGeometry,
} from '../render/picture-geometry';
import { cloneLayer, cloneLayers, drawingLayers, layersInGamut, sameLayer, sameLayers, type AdjustLayer } from './layer';
import { exceptRaster, makeLayerPassCache, type LayerPassCache, type MaskFlash, type MaskOverlayStyle } from './layer-render';
import type { BrushRaster } from '../render/brush-raster';
import type { PixelView } from '../ui/use-pixel-view';
import { decodeRaw, type RawMeta } from '../raw/raw-decoder';
import { rawDecodeEdge } from '../raw/raw-budget';
import { deviceClass } from '../lib/device-class';
import { isAbortError } from '../sources/fetch-options';
import { startTask } from '../tasks/tasks';
import { isDefaultDetail, sameDetail, type DetailSettings } from '../render/detail';
import { detailPasses } from '../render/detail-pass';
import { samePatches, type Patch } from '../render/repair';
import { makeRepairPass } from '../render/repair-pass';
import { makeGainMapPass } from '../render/gain-map-pass';
import type { GainField } from '../render/gain-map';
import type { CameraWarp } from '../render/camera-warp';
import { maxRenderSize } from '../render/graph-grader';
import type { BandPreference } from '../render/band-policy';
import { useBandPreference } from '../render/use-band-preference';
import { fitRenderSize } from '../render/render-size';
import { clipPass } from '../render/clip-pass';
import { makePostVignettePass } from '../render/post-vignette-pass';
import type { FrameAffine, PostCropVignette } from '../render/post-vignette';
import { frameAffine } from './vignette-frame';
import { readoutOf } from '../render/clipping';
import { createReadoutStore, type ReadoutStore } from './readout-store';
import type { DeckHands } from './stage-deck';
import { HOLD_BEFORE_MS, holdArms, holdBroken } from './hold-before';
import { stageDoubleClick, toggleScale } from './stage-double-click';
import { useDrag } from '../ui/use-drag';
import { dropLost, watchLoss } from './grader-slot';
import { makeGraderPool } from './grader-pool';

/** How close to the frame's side the divider's handle may be held, in px. */
const HANDLE_INSET = 14;

/** Where the divider's handle stands in the viewport: on the line, held inside the frame. */
function dividerX(wipe: number, rect: { x: number; width: number }, viewport: { width: number }): number {
  return Math.min(Math.max(rect.x + wipe * rect.width, HANDLE_INSET), Math.max(HANDLE_INSET, viewport.width - HANDLE_INSET));
}
/** How far a finger travels before it moves the divider, in px. */
const TOUCH_SLOP = 6;

/**
 * Whether a press on the picture is this hook's — the divider's, or a tool's
 * — rather than the zoom machine's: at the fitted size, where there is
 * nothing to pan, unless the pointer is FREE (the split off, no tool holding
 * it, and a deck to hand it to — then the machine offers it as a swipe,
 * `stage-deck.ts`); once zoomed, only on the divider's own handle. A control
 * over the picture keeps its press. An ARMED tool (a brush, a subject's tap,
 * the dropper) owns the primary press zoomed or not: a stroke or a pick that
 * also panned the picture under it was the bug of pass B1 — the middle
 * button and a trackpad's glide are how a zoomed view moves under a tool.
 */
function wipeClaims(target: EventTarget | null, zoomed: boolean, free: boolean, armed = false): boolean {
  const el = target as Element | null;
  if (el?.closest?.('button')) return false;
  if (armed) return true;
  // A press on a repair ring is the RING's: the zoom machine listens natively
  // in the capture phase, so the ring's own stopPropagation never reaches it,
  // and a zoomed view panned under every drag of a patch until this said no.
  if (el?.closest?.('[data-ring]')) return true;
  if (el?.closest?.('[data-wipe-handle]')) return true;
  return !zoomed && !free;
}


/** A clip's source is its `<video>` element (`badge-render.ts`); a still's is a bitmap or a canvas. */
function isVideoElement(image: CanvasImageSource): image is HTMLVideoElement {
  return typeof HTMLVideoElement !== 'undefined' && image instanceof HTMLVideoElement;
}

/**
 * Where the loupe is: `same` when the file holds no more than the stage
 * already shows, `capped` when THIS DEVICE holds no more — a phone's RAW is
 * decoded to its ceiling and never whole (`raw-budget.ts`).
 */
export type LoupeState = 'idle' | 'decoding' | 'ready' | 'same' | 'capped' | 'failed' | 'cancelled';

/** What one grader was built from, held to compare the next ask by value. */
interface GraderRecord {
  lut: CubeLut | null;
  geometry: PictureGeometry;
  layers: AdjustLayer[];
  overlay: MaskOverlay | null;
  /** The blink, by identity — one per answered tap. */
  flash: MaskFlash | null;
  /** The clipping view is painted over the picture. */
  clip: boolean;
  /** The sharpen's Masking weight is painted instead of the picture. */
  sharpenMask: boolean;
  /** The post-crop vignette, compared by value. */
  postVignette: PostVignetteInput | null;
  rasters: ReadonlyMap<string, BrushRaster> | null;
  detail: DetailSettings | null;
  repair: Patch[];
  /** The camera's shading grid — compared by IDENTITY: it is read once per file. */
  gain: GainField | null;
  film: FilmTexture | null;
  scale: number;
  w: number;
  h: number;
  grader: HeldGrader;
  /** Stops telling the slot of a lost context — a grader parked for another slot answers to that one. */
  unwatch: () => void;
}

/** The post-crop vignette as the grader takes it: the settings, and where the delivered frame sits. */
export interface PostVignetteInput {
  vignette: PostCropVignette;
  affine: FrameAffine;
  aspect: number;
}

function samePostVignetteInput(a: PostVignetteInput | null, b: PostVignetteInput | null): boolean {
  return a === b || (a !== null && b !== null && JSON.stringify(a) === JSON.stringify(b));
}

/** Show-the-mask: which layer, and drawn as a wash or as its line. */
export interface MaskOverlay {
  layer: AdjustLayer;
  style: MaskOverlayStyle;
}

function sameOverlay(a: MaskOverlay | null, b: MaskOverlay | null): boolean {
  return a && b ? a.style === b.style && sameLayer(a.layer, b.layer) : a === b;
}

/**
 * A grader and the layer-pass cache it draws from — ONE per picture surface,
 * because a pass holds textures on the context it was first drawn with, and a
 * pass shared between two graphs would re-upload on every alternate draw. The
 * stage has one slot; the loupe, over the file's own pixels, another.
 */
interface GraderSlot {
  cache: LayerPassCache;
  current: GraderRecord | null;
  /** Told when this slot's grader loses its WebGL context — the owner repaints (`grader-slot.ts`). */
  onLost?: () => void;
  /** The pool's kind: the slot parks its grader there when the picture goes, and takes one on its first ask. */
  pool?: SlotKind;
}

type SlotKind = 'stage' | 'hand' | 'before' | 'histogram';

/**
 * The graders a picture leaves for the next (`grader-pool.ts`, pass D, D7): the workbench is keyed per
 * picture, and a step to the next one made the stage's, the histogram's and the before side's
 * contexts again. Four seconds is a step's wait and more; a closed editor lets them go.
 */
const graderPool = makeGraderPool<GraderRecord>(4000);

/** The slot's grader parked for the next picture's slot of the same kind; the slot is emptied. */
function parkSlot(slot: GraderSlot | null): void {
  const cur = slot?.current;
  if (!slot || !cur) return;
  slot.current = null;
  cur.unwatch();
  if (slot.pool) graderPool.park(slot.pool, cur);
  else cur.grader.dispose();
}

/** An empty slot takes the grader the last picture parked: built for another picture, it is rebuilt in place. */
function adoptParked(slot: GraderSlot): void {
  if (slot.current || !slot.pool) return;
  const cur = graderPool.take(slot.pool);
  if (!cur) return;
  // Nothing it was built from is this picture's: a scale no call passes makes the next ask swap the
  // passes in (and a look of another size rebuild it), and the held copy is another picture's.
  cur.scale = Number.NaN;
  cur.grader.invalidate();
  cur.unwatch = watchLoss(slot, cur.grader);
  slot.current = cur;
}

/**
 * The grader for `s` with everything the picture carries — reused while what
 * it was built from stands still, its passes swapped when only they moved,
 * rebuilt when the look or the size did.
 */
function graderFrom(
  slot: GraderSlot,
  lut: CubeLut | null,
  s: BadgeSource,
  geometry: PictureGeometry,
  stack: readonly AdjustLayer[],
  /**
   * The layer whose mask is painted over the picture, resolved from the WHOLE
   * list and not from `stack`: a layer that does not draw yet — a fresh
   * subject, its sliders still at zero — is exactly the one whose mask the
   * author needs to see before giving it anything to do.
   */
  overlay: MaskOverlay | null,
  rasters: ReadonlyMap<string, BrushRaster> | null,
  detail: DetailSettings | null,
  scale: number,
  repair: readonly Patch[] | null = null,
  film: FilmTexture | null = null,
  /** The camera's own shading grid, read from the file and never edited. */
  gain: GainField | null = null,
  /** One point's region, blinking after the model answered a tap. */
  flash: MaskFlash | null = null,
  /**
   * Paint what is clipped (`clip-pass.ts`) — a way of LOOKING, so only the
   * stage and the loupe ever ask; everything that measures or leaves passes
   * nothing and gets the picture.
   */
  clip = false,
  /** Paint the sharpen's Masking weight (`makeSharpenPass`) — a way of LOOKING, like `clip`. */
  sharpenMask = false,
  /**
   * The post-crop vignette — part of the picture, unlike the two above, so
   * every caller that measures or delivers passes it too.
   */
  postVignette: PostVignetteInput | null = null,
): HeldGrader | null {
    // A RAW decoded into one gamut is drawn only through a cube of the same
    // (`docs/display-p3.md`): for the beat between a gamut's change and its
    // decode landing, nothing is graded and the caller draws the picture as shot.
    if (s.gpu && (s.gamut ?? null) !== (lut?.gamut ?? null)) return null;
    // A layer's develop reads the gamut the picture's numbers are in.
    stack = layersInGamut(stack, lut?.gamut);
    const overlayOf = overlay?.layer ?? null;
    const overlayExcept = overlayOf ? exceptRaster(overlayOf, rasters) : null;
    // The grader the last picture left, if this slot has none yet (D7).
    adoptParked(slot);
    // A grader whose context the browser took back draws nothing: let it go,
    // and build another below.
    dropLost(slot);
    const cur = slot.current;
    // Geometry or a layer with NO look still needs the GPU: both are passes,
    // not cubes, so "no lut" stopped meaning "nothing to render" the day
    // geometry arrived.
    const patches = repair ?? [];
    const needsGpu =
      Boolean(lut) ||
      hasGeometry(geometry) ||
      Boolean(gain) ||
      stack.length > 0 ||
      Boolean(overlayOf?.mask) ||
      Boolean(overlayExcept) ||
      Boolean(flash) ||
      clip ||
      sharpenMask ||
      Boolean(postVignette) ||
      !isDefaultDetail(detail) ||
      patches.length > 0 ||
      // A texture with nothing but grain in it is still a render: the node is
      // the only thing that draws it, so "no lut and no pass" stopped meaning
      // "nothing to do" the day the film node arrived.
      !isSilentTexture(film);
    // Nothing to render: the source is handed back as it is. The grader the
    // slot already holds is KEPT, never disposed here — it goes with the
    // source or the hook. Disposing it was the stage's freeze (2026-10-02):
    // with a mask outline or a blink as the ONLY reason for the GPU, every
    // histogram read, snapshot and `delivered()` asks for the picture WITHOUT
    // those looking passes, found nothing to render, threw the context away,
    // and the next paint built a new one — shaders compiled, the 4K source or
    // the RAW's half-floats uploaded again, on every slider step and every
    // blink. Measured headless: 22 contexts for a 12-step drag of Tolerance.
    if (!needsGpu) return null;
    // Compared by VALUE: the panel hands down a new object on every slider
    // step, and identity would rebuild the grader per frame of a drag.
    // A new LOOK on the same picture is swapped in place: a develop slider
    // bakes a new cube per step, and a rebuilt grader was a new WebGL2
    // context per step (the audit of 2026-09-22).
    // — but only a look of the grader's own GAMUT: its canvas is tagged for
    // life (`sameGamut`), so another gamut's cube falls through to a rebuild,
    // as a picture of another size does.
    if (cur && cur.lut !== lut && cur.w === s.width && cur.h === s.height && cur.grader.setLut && sameGamut(cur.grader, lut)) {
      cur.grader.setLut(lut);
      cur.lut = lut;
    }
    const sized = cur && cur.lut === lut && cur.w === s.width && cur.h === s.height;
    if (
      sized &&
      sameOverlay(cur.overlay, overlay) &&
      cur.flash === flash &&
      cur.clip === clip &&
      cur.sharpenMask === sharpenMask &&
      samePostVignetteInput(cur.postVignette, postVignette) &&
      cur.rasters === rasters &&
      sameGeometry(cur.geometry, geometry) &&
      sameLayers(cur.layers, stack) &&
      sameDetail(cur.detail, detail) &&
      samePatches(cur.repair, patches) &&
      cur.gain === gain &&
      cur.scale === scale &&
      filmTextureKey(cur.film) === filmTextureKey(film)
    ) {
      return cur.grader;
    }
    const ar = s.width / s.height;
    const cache = slot.cache;
    // The layers BEFORE the overlay: the overlay takes a painted mask's map
    // from the entry `passes` has just refreshed, so a stroke drawn while its
    // mask is shown is walked once, not twice.
    const layerList = cache.passes(stack, ar, rasters);
    const overlayPass = overlay
      ? cache.overlay(overlay.layer, ar, rasters?.get(overlay.layer.id) ?? null, overlay.style, overlayExcept)
      : null;
    const flashPass = cache.flash(flash, ar);
    // Noise and fringe BEFORE the cube, on the source; sharpen AFTER every
    // warp and layer, so nothing resamples it (`detail.ts`, «Order»).
    // Repair FIRST, on the source: a copied pixel then takes the same
    // develop, look, warp and layer as its neighbours, and a denoise sees a
    // repaired picture.
    const { pre: detailPre, post } = detailPasses(detail, scale, sharpenMask);
    const repairPass = makeRepairPass(patches, ar);
    // The camera's own shading goes FIRST of all, ahead of the repair: a
    // copied pixel is then copied from data the lens has been taken out of,
    // and a develop is measured on a picture that is not 2.5 stops down in
    // the corners (`render-gain-map.md`).
    // Its gains are per channel: multiplied in sRGB's primaries whatever the decode's gamut (`gain-map-pass.ts`).
    const gainPass = makeGainMapPass(gain, lut?.gamut ?? null);
    const pre = [...(gainPass ? [gainPass] : []), ...(repairPass ? [repairPass] : []), ...detailPre];
    const passes = [
      ...geometryPasses(geometry, ar),
      ...layerList,
      ...post,
      // The post-crop vignette after the sharpen — an effect on the finished
      // picture, shaped in its delivered frame.
      ...(postVignette ? [makePostVignettePass(postVignette.vignette, postVignette.affine, postVignette.aspect)!] : []),
      // After everything that shapes the picture, so it marks what the
      // picture really holds; under the mask's wash and blink, which are
      // looked at on top of it.
      ...(clip ? [clipPass] : []),
      ...(overlayPass ? [overlayPass] : []),
      ...(flashPass ? [flashPass] : []),
    ];
    // Only the PASSES moved, so swap them rather than rebuilding: the
    // context, its programs and (for a bitmap) the uploaded source all
    // survive, which is what makes a warp or a mask draggable at all. A new
    // LOOK is still a new grader — the cube is baked, not a pass.
    if (sized && cur.grader.setPasses) {
      cur.grader.setPasses(passes, pre);
      // The texture is swapped the same way and for the same reason: the
      // grain and halation sliders move on every step of a drag, and a
      // rebuilt grader is a new WebGL2 context per step.
      if (cur.grader.setFilm && filmTextureKey(cur.film) !== filmTextureKey(film)) {
        cur.grader.setFilm(film);
      }
      cur.film = film;
      cur.geometry = cloneGeometry(geometry);
      cur.layers = cloneLayers(stack);
      cur.overlay = overlay ? { layer: cloneLayer(overlay.layer), style: overlay.style } : null;
      cur.flash = flash;
      cur.clip = clip;
      cur.sharpenMask = sharpenMask;
      cur.postVignette = postVignette;
      cur.rasters = rasters;
      cur.detail = detail ? { ...detail } : null;
      cur.repair = patches.map((p) => ({ ...p }));
      cur.gain = gain;
      cur.scale = scale;
      return cur.grader;
    }
    cur?.grader.dispose();
    // A null cube is legitimate now: `u_hasLut` is false and the passes are
    // the whole of the work. The grader's own signature keeps the cube first
    // because sixteen callers pass one.
    const grader = holdGrades(
      makeFrameGrader(lut as CubeLut, s.width, s.height, 1, passes, pre, film),
    );
    slot.current = {
      lut,
      geometry: cloneGeometry(geometry),
      layers: cloneLayers(stack),
      overlay: overlay ? { layer: cloneLayer(overlay.layer), style: overlay.style } : null,
      flash,
      clip,
      sharpenMask,
      postVignette,
      rasters,
      detail: detail ? { ...detail } : null,
      repair: patches.map((p) => ({ ...p })),
      gain,
      film,
      scale,
      w: s.width,
      h: s.height,
      grader,
      unwatch: () => {},
    };
    slot.current.unwatch = watchLoss(slot, grader);
    return grader;
}

/** What a RAW decode measured, handed to the host once per decode. */
export interface RawDecodedInfo {
  gain: number;
  width: number;
  height: number;
  /** The sensor's own size, before any half-size decode or box average. */
  sourceWidth: number;
  sourceHeight: number;
  halved: boolean;
  meta: RawMeta;
  /**
   * The decoded sensor itself — the stage's own plane, sRGB-encoded with the
   * sensor's white at 1 — and the file it came from: what an Auto base curve
   * is measured on (`measure-base-curve.ts`), so nothing decodes twice.
   */
  half: HalfImage;
  file: File;
  /** The camera profile this decode folded in — what a picture asking `'resolve'` stores. */
  profile: RawProfile | null;
}

/** The crop a host wants the viewport to show: the aspect box and the framing inside it. */
export interface DevelopFrame {
  /** w / h of the box. */
  aspectRatio: number;
  framing: Framing;
  /** The border it is delivered on, when it has one — the viewport shows the file. */
  border?: RollBorder | null;
}

export interface DevelopPicture {
  /** The decoded picture, within the stage budget; null while decoding. */
  source: BadgeSource | null;
  /**
   * The CLIP's own element when the picture is a clip, else null — what a
   * host's transport plays, pauses and seeks. The stage follows it by itself:
   * a frame presented, a seek landed, a pause (`useDevelopPicture`, «a clip
   * plays»). Muted, like every decoder element in the suite.
   */
  video: HTMLVideoElement | null;
  /**
   * Moves when a CLIP comes to REST on another frame (a pause, a seek while
   * paused) — what a surface that draws `delivered()` itself (the crop
   * stage) repaints on, since the element it reads changes under it without
   * anything else React can see. 0 and still for a photograph.
   */
  frameSeq: number;
  /** Why it could not be decoded, in the decoder's words. */
  problem: string | null;
  canvasRef: RefObject<HTMLCanvasElement>;
  /**
   * The stage canvas's own size in pixels — the RENDER size, within the stage
   * budget and never the file's. What tells a panel whether a grain cell can
   * be resolved here at all (`film-texture.ts`, `grainShowable`). Null while
   * there is nothing decoded.
   */
  canvasSize: { w: number; h: number } | null;
  /** The cube it is painted through: develop → look → output. */
  cube: CubeLut | null;
  /**
   * The gamut the stage draws in — its cube's (`CubeLut.gamut`): the sensor
   * is decoded into it and the three picture canvases are made in it, so the
   * viewport KEYS them on it (`canvasKey`); null for sRGB.
   */
  gamut: Gamut | null;
  view: PictureZoom;
  /**
   * Share of the picture, from the left, painted AS SHOT — the "before" side;
   * 0 = no split, the whole picture corrected.
   */
  wipe: number;
  /** The before side is drawn: a divider placed, or one under the hand (`splitDrawn`). */
  splitShown: boolean;
  /**
   * The as-shot picture on a canvas of its own, laid over the stage's in the
   * same box and transform, and cut at the divider by `beforeClip` — the
   * wipe moves a clip and redraws nothing.
   */
  beforeCanvasRef: RefObject<HTMLCanvasElement>;
  /** The divider's handle: a drag places it directly, and React hears where it was left (D4). */
  wipeHandleRef: RefObject<HTMLDivElement>;
  /** The marks and rings drawn over the picture: carried by a live gesture's transform (D4). */
  overlayRef: RefObject<HTMLDivElement>;
  /** The before layer's `clip-path`; null while there is no split to show. */
  beforeClip: string | null;
  holding: boolean;
  setHolding: (on: boolean) => void;
  /** Something to compare: a picture, and a cube that changes it. */
  comparing: boolean;
  /**
   * The luminance histogram of the picture AS DELIVERED (graded, whole) —
   * never of the split or of "before", which are ways of looking, not what
   * goes out. Null until a picture has been read.
   */
  histogram: Histogram | null;
  /**
   * The picture AS SHOT, measured once — what Auto reads (`auto-develop.ts`).
   * Never the graded result: Auto SETS the numbers rather than nudging them,
   * so pressing it twice must give the same answer instead of compounding.
   */
  stats: SourceStats | null;
  /**
   * A drag on the picture lays a stroke rather than moving the divider — so a
   * caption that offers the wipe can stop offering it.
   */
  painting: boolean;
  /** What a press on the picture does while `painting` — for the caption. */
  paintGesture: 'drag' | 'tap';
  /** The eyedropper is armed: the next click on the picture picks a neutral. */
  picking: boolean;
  setPicking: (on: boolean) => void;
  /**
   * The colour under a client point, in LINEAR light, averaged over a small
   * neighbourhood — or null when there is nothing to read. AS SHOT: a dropper
   * must sample the picture, not the correction already on it, or every pick
   * would be measured against the last one.
   */
  pickAt: (clientX: number, clientY: number) => [number, number, number] | null;
  /**
   * The picture AS SHOT drawn small, within `longEdge`, on a fresh canvas —
   * for a verb that reads the whole picture once on a click (Auto level's
   * gradients, a subject asked about with no point). Null while nothing is
   * decoded. The stats' own read, made on demand at the size the caller asks.
   */
  asShotSample: (longEdge: number) => HTMLCanvasElement | null;
  /**
   * The colour at a [0,1] point as the layer `layerId` sees it — the picture
   * under that layer, before anything above it — ENCODED 0..1, for a colour
   * range's sample. Null off a picture.
   */
  sampleColour: (point: readonly [number, number], layerId: string) => [number, number, number] | null;
  /**
   * The picture as the layer `layerId` sees it — under it, before anything
   * above —, drawn within `longEdge`: what a brightness or a colour mask is
   * measured on, for the list's thumbnail of that mask (`layer-thumb.ts`).
   * Null off a picture.
   */
  layerInput: (layerId: string, longEdge: number) => ImageData | null;
  /**
   * The picture the subject model is shown: the source bent by the lens, the
   * keystone and the camera's warp, small, SETTLED a moment after the last
   * geometry change so a slider drag does not ask the model per step. The
   * source itself when there is no geometry; null when nothing is segmented.
   * Beside it, the value naming its frame (`SegmentView`).
   */
  segmentView: SegmentView | null;
  /**
   * Decode the picture again from its file — after the stored exposure was
   * dropped and the session's held decodes with it, so the RAW is metered
   * anew. Nothing else changes: the same file, the same size.
   */
  redecode: () => void;
  /**
   * Where a client point lands in the SOURCE picture, as [0,1]; null outside
   * it. What a painted mask's strokes are made of. With `unbounded`, a point
   * past the picture's edge is answered as it is (below 0, above 1) instead
   * of refused — what a DRAG of something already on the picture needs, so
   * a hand that strays over the edge still moves it to the edge.
   */
  pointAt: (clientX: number, clientY: number, unbounded?: boolean) => [number, number] | null;
  /**
   * The VEIL (`veil` option): a canvas over the stage carrying a map of the
   * picture in the picture's own place — the dust map, today — drawn through
   * the same crop as the stage so it lands on the photograph to the pixel.
   * Sized 0 when there is nothing to draw.
   */
  veilCanvasRef: RefObject<HTMLCanvasElement>;
  /**
   * The other way: where a point of the SOURCE picture, as [0,1], is drawn on
   * the stage — in the VIEWPORT's own pixels, so a marker can be positioned
   * beside the divider and follow the same zoom and pan.
   *
   * Computed from the view's arithmetic (`view.rect`), never from a measured
   * `getBoundingClientRect()`: during a render the canvas still carries the
   * PREVIOUS transform, so a measured marker would lag the picture by a frame
   * on every pan. `inside` is false for a point the crop cut away.
   */
  stagePoint: (sx: number, sy: number) => { x: number; y: number; inside: boolean } | null;
  /**
   * Where the divider and its handle are drawn, in viewport pixels. `caught`:
   * a detent holds the line (`wipe-detents.ts`); `ticks`: where the detents
   * are, drawn only while the hand drags the divider (null otherwise).
   */
  divider: { x: number; top: number; bottom: number; caught: boolean; ticks: { x: number; caught: boolean }[] | null };
  /**
   * A small JPEG of the picture AS DELIVERED — graded, whole, never the split
   * or "before" — for a filmstrip cell or a gallery card. Null while nothing is
   * decoded, or when the browser refuses the encode.
   */
  snapshot: (longEdge?: number) => Promise<Blob | null>;
  /**
   * The picture AS DELIVERED — graded whole through the one held grader — for
   * a host that draws it its own way (the Develop tool's crop stage frames
   * it into an aspect box). Null while nothing is decoded. Read at call time,
   * like `snapshot`, and its IDENTITY changes whenever what it would draw
   * does — so a caller repaints by depending on this function alone.
   */
  delivered: () => CanvasImageSource | null;
  /**
   * The picture AS DELIVERED under ANOTHER cube — the same source, passes
   * and instant, a different look — COPIED out, since the held grader's
   * canvas is only its last render and the stage's own cube goes back in
   * before this returns. What the HDR preview renders its darker rendition
   * with (`hdr-preview.ts`): one GPU pass, no second decode.
   */
  deliveredWith: (cube: CubeLut | null) => HTMLCanvasElement | null;
  /**
   * The loupe (`loupe` option): a viewport-sized canvas drawn over the stage
   * with the file's own pixels while the view is past the stage's 1:1.
   */
  loupe: {
    canvasRef: RefObject<HTMLCanvasElement>;
    /** The view is magnified past the stage and the loupe is on. */
    active: boolean;
    state: LoupeState;
    /** The decoded file's long edge, once known. */
    longEdge: number | null;
  };
  /**
   * The pixel under a mouse or a pen, as the stage shows it — 8-bit, what
   * the file will hold — or null off the picture. A store, not a value: it
   * moves with the pointer, and only the line that says it re-renders.
   */
  readout: ReadoutStore;
  /** The wipe gesture and the readout, for the viewport element. */
  handlers: {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerLeave: (e: ReactPointerEvent<HTMLElement>) => void;
    /** A finger held still is the HOLD's: Android's long-press menu must not open over it. */
    onContextMenu: (e: ReactMouseEvent<HTMLElement>) => void;
    /** A double-click puts the divider back in the middle. */
    onDoubleClick: (e: ReactMouseEvent<HTMLElement>) => void;
  };
}

/** Where the A/B divider is, held above a keyed picture: `useState(0)`'s pair. */
export type SplitHold = readonly [number, Dispatch<SetStateAction<number>>];

/**
 * ONE picture being developed: decoded to the stage budget, graded through the
 * host's cube, painted with the before/after split, zoomed and panned.
 *
 * State only; `DevelopViewport` draws it. Kept apart so the modal and the
 * Develop tool lay the same picture out differently (a sheet column, a
 * filmstrip) without a second copy of the grader's lifetime rules:
 *
 * - **A develop is judged on a screen, never at 48 megapixels**: the source is
 *   decoded to the stage's budget (`still-decode.ts`, a phone's smaller than
 *   a computer's) and the export decodes the file again.
 * - **One grader**, re-made only when the cube or the source's size changes —
 *   a WebGL2 context per repaint is never reclaimed — and it HOLDS its grade,
 *   so dragging the wipe or holding "before" does not grade again per step.
 * - **Fitted, a drag places the divider; zoomed, the drag pans** and the
 *   divider keeps a handle. A finger does not move the divider until it has
 *   travelled (or lifts as a tap), and a second finger is the pinch's.
 */
export function useDevelopPicture({
  file,
  videoTimeSeconds = 0,
  cube,
  frame = null,
  keystone = null,
  lens = null,
  lensProfile = null,
  layers = null,
  showMaskOf = null,
  maskStyle = 'fill',
  flashMask = null,
  paint = null,
  subjectMasks = null,
  segmenting = false,
  compare = true,
  raw = null,
  onRawDecoded,
  onRawAborted,
  taskScope = null,
  detail = null,
  pixelScale = 1,
  loupe = false,
  calibration = null,
  pixelView = 'smooth',
  repair = null,
  film = null,
  veil = null,
  clipping = false,
  sharpenMask = false,
  vignette = null,
  swipe = null,
  split = null,
  beforeCube = null,
}: {
  /**
   * Where the divider is, held by the HOST — `useState(0)` above the
   * component a host keys per picture — so a page to the next picture keeps
   * the split where the author left it, to see before → after down a whole
   * roll without placing the line again on each one. Omitted, the hook holds
   * its own and every picture opens on its whole corrected self.
   */
  split?: SplitHold | null;
  /**
   * What the split's LEFT side shows, when it is not the picture as shot:
   * the cube of this picture's develop WITHOUT a section or a slider
   * (`split-before.ts`, the host's `composeWith`). Null — the default — is
   * the as-shot picture, drawn for free. Given, the left side is graded
   * through a grader of its own with the stage's every pass but the views
   * (mask wash, flash, clipping), once per change at rest — never per
   * divider move, never per step under the hand.
   */
  beforeCube?: CubeLut | null;
  /**
   * The roll's DECK under the stage (`stage-deck.ts`, `use-stage-deck.ts`):
   * where a FREE pointer goes — fitted, the split off, no tool holding it.
   * The lightbox's rule read here: at the fit there is nothing to pan and
   * nothing to place, so a drag across the picture is the next or the
   * previous one, and a sideways trackpad sweep the same. Null — the modal
   * hosts, a roll of one — leaves a free press doing nothing, as before.
   */
  swipe?: DeckHands | null;
  /**
   * The post-crop vignette (`render/post-vignette.ts`), shaped in the frame
   * `frame` describes — part of the picture: the histogram, `delivered()` and
   * a snapshot all carry it.
   */
  vignette?: PostCropVignette | null;
  /**
   * Paint where the sharpen reaches (its Masking weight) instead of the
   * picture — Lightroom's Alt-drag on Masking. A way of LOOKING: never
   * delivered, never measured.
   */
  sharpenMask?: boolean;
  /**
   * Paint what is clipped over the picture — red where a channel has gone to
   * white, blue where every channel has gone to black (`render/clipping.ts`).
   * A way of LOOKING like the wipe: never delivered, never measured.
   */
  clipping?: boolean;
  file: File | null;
  /**
   * A map drawn OVER the picture, in the picture's own [0,1] — the dust map
   * at its scan size. The hook frames it exactly as it frames the stage and
   * exposes the canvas (`veilCanvasRef`); the viewport lays it on top. Null
   * draws nothing and costs nothing.
   */
  veil?: { image: CanvasImageSource; width: number; height: number } | null;
  videoTimeSeconds?: number;
  cube: CubeLut | null;
  /**
   * What this picture's TASKS are scoped to (`tasks.md`): the decode of its
   * RAW and the loupe's decode of the file register under it, so the stage's
   * edge and the masthead's pill say "Opening DSC00123.ARW" with a Cancel.
   */
  taskScope?: string | null;
  /**
   * The RAW's decode was CANCELLED from the pill — the host takes the picture
   * back to its render, since a base whose data never arrived is not a base.
   */
  onRawAborted?: () => void;
  /**
   * Develop from the SENSOR's data instead of `file`'s 8-bit render: the RAW
   * to decode (`shared/raw/raw-decoder.ts`) and the gain the develop already
   * stores, or null to measure it. The decode replaces `file`'s as the source;
   * `file` stays what the picture IS for everything else.
   */
  raw?: { file: File; gain: number | null; profile?: ProfileRequest } | null;
  /** The decode's measurement, once per decode — what the host stores as `rawGain`. */
  onRawDecoded?: (info: RawDecodedInfo) => void;
  /** Denoise, defringe, sharpen (`render/detail.ts`): noise before the look, sharpen after everything. */
  detail?: DetailSettings | null;
  /**
   * Draw the FILE's own pixels under a magnified view: past the stage's 1:1
   * the loupe decodes the picture whole (capped at what the GPU takes),
   * grades it through the same chain at its own density and draws the
   * visible window at one file pixel per device pixel. What a develop —
   * denoise above all — is honestly judged on (`docs/photo-editor.md` F5).
   */
  loupe?: boolean;
  /** How the loupe draws past the FILE's 1:1: smoothed, or pixels as pixels. */
  pixelView?: PixelView;
  /** Heal and clone patches (`render/repair.ts`), drawn first on the source. */
  repair?: readonly Patch[] | null;
  /**
   * The grade's film TEXTURE — grain and halation — drawn by ONE node LAST of
   * all (`render-film.md`). Its cell is a fraction of the render's height, so
   * a cell finer than the stage can resolve fades out rather than aliasing:
   * the loupe, at one file pixel per device pixel, is where grain is judged.
   */
  film?: FilmTexture | null;
  /**
   * The stage's pixels per SOURCE pixel (≤ 1): a kernel is stated in source
   * pixels, and the preview scales it so a 1 px sharpen reads roughly as one
   * on a picture shown at half its density. The loupe is the honest judge.
   */
  pixelScale?: number;
  /**
   * The perspective correction, applied on the GPU AFTER the look and BEFORE
   * the crop frames what is left. Unlike the crop it is not a way of LOOKING:
   * it is part of the picture, so the histogram and `delivered()` see it too.
   */
  keystone?: Keystone | null;
  /**
   * The lens correction, warped in BEFORE the keystone — `picture-geometry.ts`
   * holds that order for every renderer at once.
   */
  lens?: LensCorrection | null;
  /**
   * The lens's MEASURED profile, where it applies to this picture
   * (`lens/lens-profile.ts`, `profileInEffect`) — composed in the same pass
   * under the sliders.
   */
  lensProfile?: LensProfileTerms | null;
  /**
   * The CAMERA's own calibration at the rung this picture stands on
   * (`raw/calibration.ts`): the shading grid, drawn FIRST on the decoded
   * sensor data, and the rectilinear warp, drawn before the lens. Both are
   * read out of the file and neither is ever edited, so they arrive together
   * and leave together.
   */
  calibration?: { gain: GainField | null; warp: CameraWarp | null } | null;
  /**
   * Adjustment layers, bottom to top. They run AFTER the one cube — a local
   * correction is set on the picture as it is displayed, not in the log space
   * a conversion LUT reads (`render-core.md`).
   */
  layers?: readonly AdjustLayer[] | null;
  /**
   * Paint one layer's mask over the picture in red. It is the layer pass again
   * with a one-colour cube, so what is shown is the mask the render really
   * uses. Never reaches `delivered()` or the histogram — it is a way of
   * LOOKING, like the wipe.
   */
  showMaskOf?: string | null;
  /** How that mask is shown: a red wash, or the line where it crosses one half. */
  maskStyle?: MaskOverlayStyle;
  /**
   * One point's own region, blinking — the host toggles it on and off after
   * the model answers a tap. A way of LOOKING like the overlay: never
   * delivered, never measured.
   */
  flashMask?: MaskFlash | null;
  /**
   * Alpha maps for the SUBJECT layers, resolved by the model — the one mask
   * kind the renderer cannot compute for itself (`use-subject-masks.ts`).
   */
  subjectMasks?: ReadonlyMap<string, BrushRaster> | null;
  /**
   * A subject is picked on this picture: `segmentView` is then made — the
   * picture as its geometry bends it, the frame a tap lands in and a layer
   * samples its mask in (`segment-view.ts`). Nothing is rendered otherwise.
   */
  segmenting?: boolean;
  /**
   * Painting: a drag on the picture becomes a stroke instead of moving the
   * divider. The host owns the strokes, because they belong to a layer in its
   * document — this only turns the pointer into a point of the SOURCE picture
   * and says when the stroke starts and ends.
   */
  paint?: {
    /**
     * `alt`: the modifier held at the press — what flips a subject tap from
     * adding to taking away, read off the very event so no key state can lag.
     */
    onStart: (point: [number, number], mods?: { alt: boolean }) => void;
    onMove: (point: [number, number]) => void;
    onEnd: () => void;
    /**
     * The stroke is TAKEN BACK: a second finger came down (a pinch starting
     * over it) or Escape was pressed mid-stroke. The host puts the mask back
     * as it was at `onStart`; without it the stroke merely ends.
     */
    onCancel?: () => void;
    /**
     * What the gesture IS, for the caption: a painted mask is dragged, a
     * subject is tapped. Offering a drag for something you tap is offering the
     * wrong gesture as confidently as offering the wipe was.
     */
    gesture?: 'drag' | 'tap';
  } | null;
  /**
   * Show the picture CROPPED — the Develop tool keeps its crop visible while
   * the light is set. Only the viewport's paint and zoom read it: the
   * histogram, `delivered()` and `snapshot()` stay the whole picture.
   */
  frame?: DevelopFrame | null;
  /**
   * Whether the before/after split is offered at all. The host's own switch:
   * a divider is a second thing on the picture, and there are hours of work
   * where it is only in the way.
   *
   * Turning it off does not FORGET where the divider was — it stops splitting
   * (`shownWipe` goes to 0, the whole picture delivered) and puts the line
   * back exactly where it was when it comes on again. A divider that was
   * never placed (at 0, no split) comes back in the middle, so turning the
   * compare on always shows one.
   */
  compare?: boolean;
}): DevelopPicture {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const beforeCanvasRef = useRef<HTMLCanvasElement>(null);
  const [source, setSource] = useState<BadgeSource | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // Where the divider sits, 0..1 from the left; the picture is AS SHOT on its
  // left and corrected on its right, so it reads before → after. 0 is no split
  // at all — the divider at the far left leaves the whole picture corrected.
  // The host's when it holds it (`split`), so a new picture keeps the line.
  const ownWipe = useState(0);
  const [wipe, setWipe] = split ?? ownWipe;
  const [holding, setHolding] = useState(false);
  const [picking, setPickingState] = useState(false);
  /**
   * While a MASK TOOL holds the pointer, the split is suspended — the whole
   * picture is delivered and the divider is not drawn.
   *
   * The maintainer's report: *"when I pick a segmentation layer i can not see
   * and it also move the compare line"*. Both halves are this. A picture left
   * split at 0.5 shows the layer's effect on ONE side, so a subject tapped on
   * the other side visibly did nothing; and a tap that missed the frame fell
   * through to the wipe and threw the divider. The grey dropper was already
   * right — it takes the pointer whole — and this is the same rule for the
   * other two tools. The wipe is REMEMBERED, not reset: it is back where it
   * was the moment the tool is put down.
   */
  const suspended = Boolean(paint) || picking;
  const splitOffered = compare && !suspended;
  const shownWipe = splitOffered ? wipe : 0;
  const [wipeDragging, setWipeDragging] = useState(false);
  // Whether there is a before side at all: what the stage's PAINT follows.
  // Where the divider is goes only to the before layer's clip, so a drag of
  // the divider repaints nothing (`wipe-clip.ts`).
  const splitShown = splitDrawn(shownWipe, splitOffered, wipeDragging);

  // Read at decode time, not listed as a dep: the gain is measured by the
  // first decode and STORED by the host right after, and a re-decode for the
  // number the decode itself produced would be two seconds for nothing.
  const rawGainRef = useRef(raw?.gain ?? null);
  rawGainRef.current = raw?.gain ?? null;
  // The camera profile likewise (C4): a picture asking `'resolve'` stores the
  // matrix its decode came to, and the decode is held under both.
  const rawProfileRef = useRef<ProfileRequest>(raw?.profile ?? null);
  rawProfileRef.current = raw?.profile ?? null;
  // What the stage's source was decoded WITH, by value: a profile chosen,
  // changed or undone (C8) re-decodes the stage, where the gain never does —
  // but `'resolve'` turning into what it resolved to is the same colour, and
  // decodes nothing.
  const askedProfileKey = profileKeyOf(raw?.profile ?? null);
  const decodedProfileKey = useRef<string | null>(null);
  // The gamut the sensor is decoded INTO is the stage's CUBE's — the host
  // decides one thing, the cube it bakes (`renderGamut`, `composeWith`), and
  // the decode and the canvases follow it here, so they cannot disagree. A
  // change decodes again, as a file's does.
  const rawGamut: Gamut | null = cube?.gamut === 'p3' ? 'p3' : null;
  const onRawDecodedRef = useRef(onRawDecoded);
  onRawDecodedRef.current = onRawDecoded;
  const onRawAbortedRef = useRef(onRawAborted);
  onRawAbortedRef.current = onRawAborted;
  const taskScopeRef = useRef(taskScope);
  taskScopeRef.current = taskScope;
  const rawFile = raw?.file ?? null;
  // A source that was REPLACED is released one commit later, never in the
  // decode effect's own cleanup: the paint effect below runs in that same
  // commit whenever another of its inputs moved with the file — the stage's
  // scale, say, when the delivered file changes under it — and it would draw
  // a bitmap already closed (`studio.md`, «released one commit after»).
  const retired = useRef<BadgeSource[]>([]);
  // Bumped to decode the same file again — the RAW metered anew once its
  // stored exposure is gone (`redecode`).
  const [decodeNonce, setDecodeNonce] = useState(0);
  const redecode = useCallback(() => setDecodeNonce((n) => n + 1), []);
  // The file each decoded source came from, as a value — part of the name of
  // the model's view (`SegmentView`). Recorded with the source rather than
  // read from `file` later: the two change in different commits.
  const sourceNames = useRef(new WeakMap<BadgeSource, string>());

  useEffect(() => {
    let cancelled = false;
    setSource(null);
    setProblem(null);
    // The source about to be decoded has no profile yet: a profile asked
    // before it lands is not a CHANGE, and must not decode it a second time.
    decodedProfileKey.current = null;
    if (!file) return;
    let loaded: BadgeSource | null = null;
    // The decode is a TASK on this picture's edge. A RAW's can be cancelled —
    // the decoder drops its turn — and the host is told; a render's decode is
    // the browser's own and only says that it is happening.
    const controller = new AbortController();
    const decoded = rawFile ?? file;
    const decodedName = `${rawFile ? 'sensor' : 'file'}:${decoded.name}|${decoded.size}|${decoded.lastModified}`;
    const opening = rawFile
      ? null
      : startTask({ label: `Opening ${file.name}`, scope: taskScopeRef.current, detail: null });
    const load: Promise<BadgeSource> = rawFile
      ? decodeRaw(rawFile, {
          budgetPixels: stageBudget(),
          gain: rawGainRef.current,
          profile: rawProfileRef.current,
          gamut: rawGamut,
          // The GPU's cap and, on a phone, the device's own ceiling
          // (`raw-budget.ts`): a RAW is the one source decoded in the tab's
          // own memory, and a phone's tab was killed for the whole of it.
          maxEdge: rawDecodeEdge('stage', deviceClass(), maxRenderSize()),
          signal: controller.signal,
          scope: taskScopeRef.current,
          // Held for the session at this size: a picture stepped back to is
          // not decoded, nor spiked for, twice.
          hold: true,
        }).then((d) => {
          // The as-shot picture for every 2D draw; the half-floats for the GPU.
          const canvas = document.createElement('canvas');
          canvas.width = d.width;
          canvas.height = d.height;
          if (d.bytes) context2dIn(canvas, d.gamut)?.putImageData(d.bytes, 0, 0);
          if (!cancelled) {
            decodedProfileKey.current = profileKeyOf(d.profile);
            onRawDecodedRef.current?.({
              gain: d.gain,
              width: d.width,
              height: d.height,
              sourceWidth: d.sourceWidth,
              sourceHeight: d.sourceHeight,
              halved: d.halved,
              meta: d.meta,
              half: d.half,
              file: rawFile,
              profile: d.profile,
            });
          }
          return { image: canvas, width: d.width, height: d.height, gpu: d.half, gamut: d.gamut, release: () => {} };
        })
      : isVideoSource(file)
        ? loadBadgeSource(file, videoTimeSeconds, { budgetPixels: stageBudget() })
        : // A still is held for the session and BORROWED (`stage-sources.ts`):
          // a picture stepped back to, or warmed ahead by the roll, is not
          // decoded again, and `release` hands it back rather than closing it.
          openStageStill(file);
    void load
      .then((s) => {
        if (cancelled) {
          s.release();
          return;
        }
        loaded = s;
        sourceNames.current.set(s, decodedName);
        setSource(s);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (isAbortError(e)) {
          // Nothing to say on the stage: the host takes the picture back to
          // its render and says so where it says things.
          onRawAbortedRef.current?.();
          return;
        }
        setProblem(e instanceof Error ? e.message : String(e));
      })
      .finally(() => opening?.done());
    return () => {
      cancelled = true;
      // A picture stepped away from while its RAW decodes: the turn is
      // dropped like a cancel, and nobody is told — nothing was asked.
      controller.abort();
      if (loaded) retired.current.push(loaded);
    };
  }, [file, videoTimeSeconds, rawFile, decodeNonce, rawGamut]);
  useEffect(() => {
    if (!rawFile || askedProfileKey === 'resolve' || decodedProfileKey.current === null) return;
    if (askedProfileKey === decodedProfileKey.current) return;
    decodedProfileKey.current = null;
    setDecodeNonce((n) => n + 1);
  }, [askedProfileKey, rawFile]);
  useEffect(() => {
    const stale = retired.current;
    if (!stale.length) return;
    // The CURRENT source can be on the list: a decode that landed in the same
    // commit as the next change of `file` (the proxy arriving as the RAW does)
    // was retired by that change's cleanup while it is what the state now
    // holds. It waits for the next change, or for the unmount.
    retired.current = stale.filter((s) => s === source);
    for (const s of stale) if (s !== source) s.release();
  }, [source]);
  // On unmount nothing re-renders: what is still retired goes with the hook.
  useEffect(
    () => () => {
      for (const s of retired.current) s.release();
      retired.current = [];
    },
    [],
  );

  // The calibration's two FIELDS, never the wrapper: `calibrationAt` hands the
  // host a fresh `{ gain, warp }` per call, and keying anything below on that
  // object made the histogram effect re-run on every render — and it SETS
  // state, so a RAW on the gain-map rung rendered, read the GPU back and
  // rendered again at frame rate for as long as it was open. The grid and the
  // warp themselves come from the probe's one record and stand still.
  const gainField = calibration?.gain ?? null;
  const warpField = calibration?.warp ?? null;
  // The two warps as one record, memoised by VALUE — every effect below takes
  // it as a dep, and the panels hand down a fresh object per slider step.
  const geometry = useMemo<PictureGeometry>(
    () => ({ cameraWarp: warpField, lens, lensProfile, keystone }),
    [warpField, lens, lensProfile, keystone],
  );
  // What the subject model is shown (`segment-view.ts`): the geometry's frame,
  // settled — each new FRAME re-asks the model for every point — with the
  // value that names it, set in the same call so the two never disagree.
  const [segmentView, setSegmentView] = useState<SegmentView | null>(null);
  const hasSegmentSource = useRef(false);
  hasSegmentSource.current = segmentView !== null;
  useEffect(() => {
    if (!segmenting || !source) {
      setSegmentView(null);
      return;
    }
    const image = source.image as TexImageSource;
    const named = (g: PictureGeometry | null) =>
      `${sourceNames.current.get(source) ?? ''}|${source.width}x${source.height}|${placementKey(g)}`;
    if (!hasGeometry(geometry)) {
      setSegmentView({ image, key: named(null) });
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        setSegmentView({
          image: segmentationView(source.image, { width: source.width, height: source.height }, geometry),
          key: named(geometry),
        });
      } catch {
        // No WebGL2: the unwarped picture is still better than no subject.
        setSegmentView({ image, key: named(null) });
      }
      // The first view is made at once — a first tap must not wait on a
      // drag that is not happening; only a CHANGE of geometry settles.
    }, hasSegmentSource.current ? SEGMENT_SETTLE_MS : 0);
    return () => window.clearTimeout(timer);
  }, [segmenting, source, geometry]);

  // Only the layers that DRAW: a parked one must not rebuild the grader, and
  // must not cost a pass.
  // DEFERRED, like the global develop's bake (`use-lut-stack.ts`): a layer's
  // slider bakes its 33³ cube per step, and done in the paint it was one
  // synchronous bake per input event. Baked here instead, in a render React
  // may abandon for the next step, and found by the paint already made.
  const deferredLayers = useDeferredValue(layers);
  const stack = useMemo(() => drawingLayers(deferredLayers), [deferredLayers]);
  // The layer whose mask is shown, from the whole list: `stack` holds only the
  // layers that draw, and a subject still at zero is the one to look at.
  const overlay = useMemo<MaskOverlay | null>(() => {
    const layer = showMaskOf
      ? (layers ?? []).find((l) => l.id === showMaskOf && (l.mask || l.except || (l.parts ?? []).length))
      : null;
    return layer ? { layer, style: maskStyle } : null;
  }, [layers, showMaskOf, maskStyle]);

  // The layer passes, remembered between changes: a cube, a raster and a pass
  // are kept per layer while the values they were built from stand still, so
  // an opacity nudge on one layer costs one small pass and nothing else
  // (`layer-render.ts`). One per hook, like the grader it feeds.
  const stageSlot = useRef<GraderSlot>({ cache: makeLayerPassCache(), current: null, pool: 'stage' });
  // The stage UNDER THE HAND, graded at half its size (`stage-hand.ts`) —
  // a grader of its own, built on the first drag and borrowing the stage
  // cache's cubes like the histogram's slot.
  const handSlot = useRef<GraderSlot | null>(null);
  // The split's left side WITHOUT a setting (`beforeCube`): a grader of its
  // own, built when first asked and let go when the left is as shot again.
  const beforeSlot = useRef<GraderSlot | null>(null);
  // The deferred bake of the layers' cubes (see `stack` above).
  useMemo(() => stageSlot.current.cache.prime(stack), [stack]);
  // The post-crop vignette the picture HAS, for every grader call below —
  // computed once the frame is known, further down.
  const postVignetteRef = useRef<PostVignetteInput | null>(null);
  const graderFor = useCallback(
    (
      lut: CubeLut | null,
      s: BadgeSource,
      geometry: PictureGeometry,
      stack: readonly AdjustLayer[],
      overlay: MaskOverlay | null,
      rasters: ReadonlyMap<string, BrushRaster> | null,
      detail: DetailSettings | null,
      scale: number,
      patches: readonly Patch[] | null,
      texture: FilmTexture | null,
      gain: GainField | null,
      flash: MaskFlash | null = null,
      clip = false,
      maskView = false,
    ): HeldGrader | null =>
      graderFrom(
        stageSlot.current,
        lut,
        s,
        geometry,
        stack,
        overlay,
        rasters,
        detail,
        scale,
        patches,
        texture,
        gain,
        flash,
        clip,
        maskView,
        // Read through a ref: every caller — the paint, the histogram, a
        // snapshot, `delivered()` — draws the vignette the picture HAS.
        postVignetteRef.current,
      ),
    [],
  );
  useEffect(
    () => () => {
      parkSlot(stageSlot.current);
    },
    [],
  );

  const frameRatio = frame && frame.aspectRatio > 0 ? frame.aspectRatio : null;
  const framing = frame?.framing ?? null;
  // Keyed by VALUE: a host hands down a fresh record per slider step.
  const vignetteKey = vignette && vignette.amount !== 0 ? JSON.stringify(vignette) : '';
  const postVignette = useMemo<PostVignetteInput | null>(() => {
    if (!vignetteKey || !source || source.width <= 0 || source.height <= 0) return null;
    const v = JSON.parse(vignetteKey) as PostCropVignette;
    const aspect = frameRatio ?? source.width / source.height;
    return { vignette: v, affine: frameAffine(source.width, source.height, aspect, framing), aspect };
  }, [vignetteKey, source, frameRatio, framing]);
  postVignetteRef.current = postVignette;
  const border = frame?.border ?? null;
  // The delivered canvas in the crop's own units (a crop of frameRatio × 1).
  const delivered1 = useMemo(
    () => (frameRatio ? borderLayout(frameRatio, 1, border) : null),
    [frameRatio, border],
  );
  // What the canvas holds: the whole picture, or its crop at the same density
  // (the crop's long edge is the stage budget's long edge).
  const canvasSize = useMemo(() => {
    if (!source || source.width <= 0 || source.height <= 0) return null;
    const whole = stageFrameSize(source.width, source.height, stageBudget());
    return delivered1 ? frameSize(delivered1.w / delivered1.h, Math.max(whole.w, whole.h)) : whole;
  }, [source, delivered1]);

  // A CLIP's element, when the source is one: the same object at every frame,
  // so what it shows moves without anything React can see.
  const video = source && isVideoElement(source.image) ? source.image : null;
  // The stage's paint, as a function the clip's frame loop can call too: a
  // playing clip repaints once per frame it presents, without a React render
  // per frame of the whole workbench. The effect below calls it when an input
  // moves; the loop further down calls it when only the frame did.
  /** The grader of the stage under the hand, at `half` — built on first use. */
  const handGrader = (half: { width: number; height: number }): HeldGrader | null => {
    if (!source) return null;
    if (!handSlot.current) handSlot.current = { cache: makeLayerPassCache(stageSlot.current.cache), current: null, onLost: stageSlot.current.onLost, pool: 'hand' };
    return graderFrom(
      handSlot.current,
      cube,
      { ...source, ...half },
      geometry,
      stack,
      overlay,
      subjectMasks,
      detail,
      pixelScale * (half.width / source.width),
      repair,
      film,
      gainField,
      flashMask,
      clipping,
      sharpenMask,
      postVignetteRef.current,
    );
  };
  // Built ahead, while the page is idle after a new picture's first paint:
  // the second grader's context, its shaders and the source's upload were a
  // hitch of their own at the start of every first drag (1.3 s headless,
  // SwiftShader). One half render, drawn nowhere.
  const warmHand = () => {
    if (!source || holding) return;
    const half = handSize(source.width, source.height);
    if (half) handGrader(half)?.render(source.gpu ?? source.image, video ? video.currentTime : undefined);
  };
  const warmRef = useRef(warmHand);
  warmRef.current = warmHand;
  const paintStage = (underHand = false) => {
    const canvas = canvasRef.current;
    if (!canvas || !source || !canvasSize) return;
    const { w, h } = canvasSize;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = context2dIn(canvas, rawGamut);
    if (!ctx) return;
    // Under the hand the picture is graded at HALF the stage's size through
    // a grader of its own and drawn up (`stage-hand.ts`); the stage's own
    // grader, and the picture it holds, wait for the hand to rest.
    const half = underHand && !holding ? handSize(source.width, source.height) : null;
    let grader: HeldGrader | null = null;
    if (half) {
      grader = handGrader(half);
    } else if (!holding) {
      grader = graderFor(cube, source, geometry, stack, overlay, subjectMasks, detail, pixelScale, repair, film, gainField, flashMask, clipping, sharpenMask);
    }
    // A clip is graded AT its instant: the held grade is keyed on it, or a
    // playing clip would be served the first frame's grade for ever — and
    // the film's grain re-rolls on it (`held-grader.ts`).
    const graded = grader ? grader.render(source.gpu ?? source.image, video ? video.currentTime : undefined) : source.image;
    const gw = grader && half ? half.width : source.width;
    const gh = grader && half ? half.height : source.height;
    const layout = delivered1 && framing ? scaleLayout(delivered1, w / delivered1.w) : null;
    if (layout && framing) {
      ctx.clearRect(0, 0, w, h);
      drawDelivered(ctx, graded, gw, gh, framing, layout, border);
    } else {
      ctx.drawImage(graded, 0, 0, gw, gh, 0, 0, w, h);
    }
    // The wipe: the untouched picture to the LEFT of the divider, the way the
    // shader's own split works — before on the left, after on the right. It
    // is a canvas of its OWN over this one, drawn whole and cut at the
    // divider by a CSS clip (`beforeClip`): a drag of the divider moves the
    // clip and draws nothing. Drawing the before half into the stage per
    // pointer move was a stage-size `drawImage` and a readback each time —
    // ≈ 45 of the ≈ 60 ms a move cost, measured headless (2026-10-24, his
    // «ça saccade un petit peu»). The divider itself is drawn over the
    // canvas, in the page, so it stays a hairline at any zoom.
    paintBefore(Boolean(grader) && splitShown, w, h, layout, Boolean(half));
  };
  // The before layer, drawn again only when what it SHOWS changed — the
  // picture, its size, its frame, a clip's frame: a slider step regrades the
  // stage and leaves the as-shot picture where it is.
  const beforeDrawn = useRef<unknown[] | null>(null);
  const releaseBefore = () => {
    beforeSlot.current?.current?.grader.dispose();
    beforeSlot.current = null;
  };
  const paintBefore = (shown: boolean, w: number, h: number, layout: ReturnType<typeof scaleLayout> | null, underHand = false) => {
    const canvas = beforeCanvasRef.current;
    if (!canvas || !source) return;
    if (!shown || !beforeCube) releaseBefore();
    if (shown && beforeCube) {
      // Under the hand the left side waits for the rest, as the stage's whole
      // grade does: a second full render per step would halve the drag.
      if (underHand && canvas.width === w && canvas.height === h) return;
      if (!beforeSlot.current) beforeSlot.current = { cache: makeLayerPassCache(stageSlot.current.cache), current: null, onLost: stageSlot.current.onLost, pool: 'before' };
      const grader = graderFrom(
        beforeSlot.current,
        beforeCube,
        source,
        geometry,
        stack,
        null,
        subjectMasks,
        detail,
        pixelScale,
        repair,
        film,
        gainField,
        null,
        false,
        false,
        postVignetteRef.current,
      );
      if (!grader) return;
      const graded = grader.render(source.gpu ?? source.image, video ? video.currentTime : undefined);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = context2dIn(canvas, rawGamut);
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      if (layout && framing) drawPictureIn(ctx, graded, source.width, source.height, framing, layout);
      else ctx.drawImage(graded, 0, 0, source.width, source.height, 0, 0, w, h);
      // Drawn from another grade: the as-shot path must draw itself again.
      beforeDrawn.current = null;
      return;
    }
    if (!shown) {
      // Released, not kept: a stage-size canvas nobody sees is memory a phone
      // needs (`device-memory.md`).
      if (canvas.width || canvas.height) {
        canvas.width = 0;
        canvas.height = 0;
      }
      beforeDrawn.current = null;
      return;
    }
    const inputs: unknown[] = [source, w, h, framing, delivered1, video ? video.currentTime : null];
    if (beforeDrawn.current && !inputsMoved(beforeDrawn.current, inputs) && canvas.width === w && canvas.height === h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = context2dIn(canvas, rawGamut);
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    if (layout && framing) drawPictureIn(ctx, source.image, source.width, source.height, framing, layout);
    else ctx.drawImage(source.image, 0, 0, source.width, source.height, 0, 0, w, h);
    beforeDrawn.current = inputs;
  };
  const paintRef = useRef(paintStage);
  paintRef.current = paintStage;
  // A context the browser took back (`grader-slot.ts`): the stage paints again
  // at the next frame, on a new one, and the before layer with it — its own
  // inputs did not move, so it would otherwise keep the black it last drew.
  stageSlot.current.onLost ??= () =>
    requestAnimationFrame(() => {
      beforeDrawn.current = null;
      paintRef.current();
    });
  // The readout's re-read, set once the readout exists (further down): after
  // THIS effect's paint, never on every render — the hook's host re-renders
  // several times per slider step (the draft, the deferred layers, a raster
  // landing, the thumbnails), and each read of one pixel off a 2D canvas that
  // was just drawn from the WebGL one is a GPU sync; six per step, measured
  // (2026-10-02). A clip's own frame loop reads nothing: a pointer at rest
  // over a playing clip would pay that sync per presented frame.
  const readAfterPaint = useRef<() => void>(() => {});
  // The hand (`stage-hand.ts`): when the last re-grade was, the inputs it was
  // graded with, and the timer that grades the stage whole once the hand rests.
  const hand = useRef<{ at: number; inputs: unknown[] | null; source: BadgeSource | null; timer: number; warm: number }>({
    at: -Infinity,
    inputs: null,
    source: null,
    timer: 0,
    warm: 0,
  });
  useEffect(
    () => () => {
      window.clearTimeout(hand.current.timer);
      window.clearTimeout(hand.current.warm);
      parkSlot(handSlot.current);
      handSlot.current = null;
      parkSlot(beforeSlot.current);
      beforeSlot.current = null;
    },
    [],
  );
  useEffect(() => {
    const h = hand.current;
    const inputs: unknown[] = [cube, geometry, stack, overlay, flashMask, clipping, sharpenMask, postVignette, subjectMasks, detail, pixelScale, repair, film, gainField];
    const samePicture = h.source === source;
    const regraded = samePicture && inputsMoved(h.inputs, inputs);
    const step =
      regraded && isHandStep({ held: handPointers.size > 0, wheelAt: handWheelAt, paintedAt: h.at }, performance.now());
    h.inputs = inputs;
    h.source = source;
    // A step, or anything else drawn while the hand is still on (the split
    // turned on mid-drag): half, and whole again once it rests. A new picture,
    // a lone change, a playing clip: whole at once.
    if ((step || (h.timer !== 0 && samePicture)) && !(video && !video.paused)) {
      if (step) window.clearTimeout(h.timer);
      paintRef.current(true);
      // Timed from the END of the paint: a step waits behind the render, so
      // on a slow device two steps start further apart than the window
      // even mid-drag — measured, a 550 ms render never counted as the hand.
      if (regraded) h.at = performance.now();
      if (step || h.timer === 0) {
        // Whole again once the hand RESTS: never while a pointer is still
        // held or a wheel still turns — on a slow device React's work between
        // two steps outlasts the delay, and a whole render fired mid-drag was
        // the second the drag stood still (1.3 s headless).
        const settle = () => {
          if (handResting(performance.now())) {
            h.timer = 0;
            paintRef.current();
            readAfterPaint.current();
          } else {
            h.timer = window.setTimeout(settle, HAND_SETTLE_MS);
          }
        };
        h.timer = window.setTimeout(settle, HAND_SETTLE_MS);
      }
      return;
    }
    window.clearTimeout(h.timer);
    h.timer = 0;
    paintRef.current();
    if (regraded) h.at = performance.now();
    readAfterPaint.current();
    if (!samePicture) {
      window.clearTimeout(h.warm);
      h.warm = window.setTimeout(() => {
        h.warm = 0;
        if (hand.current.source === source) warmRef.current();
      }, HAND_WARM_MS);
    }
  }, [
    source,
    canvasSize,
    delivered1,
    framing,
    border,
    cube,
    beforeCube,
    splitShown,
    holding,
    geometry,
    stack,
    overlay,
    flashMask,
    clipping,
    sharpenMask,
    postVignette,
    subjectMasks,
    detail,
    pixelScale,
    repair,
    // The TEXTURE is a dep like any other: `graderFor` is a stable callback,
    // so a value only it reads would never repaint the stage — the trap
    // `render-geometry.md` records for the keystone's own callback. The gain
    // grid likewise: a rung climbed from `gain` to `gain map` changes it and
    // nothing else.
    film,
    gainField,
    graderFor,
  ]);

  // --- a clip plays ----------------------------------------------------------
  // Whoever plays or seeks the element (the sheet's transport, Space), the
  // stage follows: one paint per frame the video PRESENTS while it plays
  // (`requestVideoFrameCallback`, an animation frame where there is none),
  // one when a seek lands, one when it stops. `restedFrame` moves only when the
  // picture comes to REST on another frame — a pause, a seek while paused —
  // so the histogram and Auto's as-shot read measure the frame on screen
  // without a React render per frame of playback.
  const [restedFrame, setRestedFrame] = useState(0);
  useEffect(() => {
    if (!video) return;
    let alive = true;
    let rvfc = 0;
    let raf = 0;
    const byFrame = typeof video.requestVideoFrameCallback === 'function';
    const stop = () => {
      if (rvfc) video.cancelVideoFrameCallback(rvfc);
      if (raf) cancelAnimationFrame(raf);
      rvfc = 0;
      raf = 0;
    };
    const next = () => {
      if (byFrame) rvfc = video.requestVideoFrameCallback(tick);
      else raf = requestAnimationFrame(tick);
    };
    const tick = () => {
      rvfc = 0;
      raf = 0;
      if (!alive || video.paused) return;
      paintRef.current();
      next();
    };
    const onPlay = () => {
      stop();
      next();
    };
    const onRest = () => {
      stop();
      paintRef.current();
      setRestedFrame((n) => n + 1);
    };
    const onSeeked = () => {
      paintRef.current();
      if (video.paused) setRestedFrame((n) => n + 1);
    };
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onRest);
    video.addEventListener('ended', onRest);
    video.addEventListener('seeked', onSeeked);
    if (!video.paused) next();
    return () => {
      alive = false;
      stop();
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onRest);
      video.removeEventListener('ended', onRest);
      video.removeEventListener('seeked', onSeeked);
    };
  }, [video]);

  // A/B turned ON with the divider at the far left would change nothing on
  // screen — the press would look dead. It opens on the middle then, the
  // Studio's own A/B; a divider the author already placed stays where it was.
  const compareWas = useRef(compare);
  useEffect(() => {
    if (compare && !compareWas.current) setWipe((w) => (w > 0 ? w : 0.5));
    compareWas.current = compare;
  }, [compare]);

  // The histogram, read off a small copy of the graded picture one frame
  // after it changes — so a slider step paints first and measures second.
  // INSIDE a burst of steps (a slider under the hand) it waits for the steps
  // to stop, or reads every `HISTOGRAM_BURST_MS` at most: a read is a second
  // render and a READBACK, which waits for the GPU to finish the stage's own
  // render — 11 reads in a 1.6 s drag took 0.93 s of the main thread in a
  // production build, measured headless (2026-10-14, his «pas du tout
  // fluide»). Keyed on the picture and the cube only: the wipe and "hold for
  // before" do not change what is delivered. A clip that comes to rest on
  // another frame (`restedFrame`) is measured again.
  const [histogram, setHistogram] = useState<Histogram | null>(null);
  const histogramReadAt = useRef(-Infinity);
  const sampleRef = useRef<HTMLCanvasElement | null>(null);
  // Measured through a grader of ITS OWN at the sample's size, never the
  // stage's: the stage draws with the looking passes (a mask's wash, a blink,
  // the clipping) and this asks without them, so measuring through the
  // stage's slot swapped its passes twice per slider step and rendered the
  // whole stage twice — and with nothing shown, the second render of an
  // unchanged picture is what makes the held grader copy the stage to the
  // CPU (`held-grader.ts`), every step (the 2026-10-02 audit, PERF-02). A
  // 160 px render instead, borrowing the stage cache's cubes like the
  // thumbnails' slot; the kernels scale with it, which at this size is noise.
  const histSlot = useRef<GraderSlot | null>(null);
  useEffect(
    () => () => {
      parkSlot(histSlot.current);
      histSlot.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!source || source.width <= 0 || source.height <= 0) {
      setHistogram(null);
      return;
    }
    const measure = () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fallback);
      histogramReadAt.current = performance.now();
      const fitted = fitRenderSize(source.width, source.height, HISTOGRAM_SAMPLE_EDGE);
      const w = Math.max(1, fitted.width);
      const h = Math.max(1, fitted.height);
      if (!sampleRef.current) sampleRef.current = document.createElement('canvas');
      const sample = sampleRef.current;
      if (sample.width !== w || sample.height !== h) {
        sample.width = w;
        sample.height = h;
      }
      const ctx = sample.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      try {
        if (!histSlot.current) histSlot.current = { cache: makeLayerPassCache(stageSlot.current.cache), current: null, pool: 'histogram' };
        const sized: BadgeSource = { ...source, width: w, height: h };
        // The picture as delivered — the post-crop vignette included, which
        // the stage's call passed and this one used to leave out.
        const grader = graderFrom(
          histSlot.current,
          cube,
          sized,
          geometry,
          stack,
          null,
          subjectMasks,
          detail,
          pixelScale * (w / source.width),
          repair,
          film,
          gainField,
          null,
          false,
          false,
          postVignette,
        );
        const graded = grader
          ? grader.render(source.gpu ?? source.image, video ? video.currentTime : undefined)
          : source.image;
        const gw = grader ? w : source.width;
        const gh = grader ? h : source.height;
        ctx.drawImage(graded, 0, 0, gw, gh, 0, 0, w, h);
        setHistogram(luminanceHistogram(ctx.getImageData(0, 0, w, h).data));
      } catch {
        // A frame released under us, or a picture the canvas may not read
        // back: the strip keeps its last reading rather than breaking the sheet.
      }
    };
    // At rest: the next frame, or a moment later where frames are not being
    // drawn (a hidden pane still shows the sheet's numbers), whichever comes
    // first. In a burst: when the steps stop, or when the burst's read is due.
    const since = performance.now() - histogramReadAt.current;
    const burst = since < HISTOGRAM_BURST_MS;
    const raf = burst ? 0 : requestAnimationFrame(measure);
    const fallback = window.setTimeout(measure, burst ? Math.min(HISTOGRAM_QUIET_MS, HISTOGRAM_BURST_MS - since) : 120);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fallback);
    };
  }, [source, cube, geometry, stack, subjectMasks, detail, pixelScale, repair, film, gainField, postVignette, video, restedFrame]);

  // The AS-SHOT measurement Auto reads. Keyed on the source alone — no cube,
  // no grader — so it is one read per picture and is unmoved by anything the
  // author has already dialled in. A clip's is the frame it RESTS on: Auto
  // measures what is on screen when it is pressed.
  const [stats, setStats] = useState<SourceStats | null>(null);
  const statsRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!source || source.width <= 0 || source.height <= 0) {
      setStats(null);
      return;
    }
    const k = Math.min(1, HISTOGRAM_SAMPLE_EDGE / Math.max(source.width, source.height));
    const w = Math.max(1, Math.round(source.width * k));
    const h = Math.max(1, Math.round(source.height * k));
    if (!statsRef.current) statsRef.current = document.createElement('canvas');
    const sample = statsRef.current;
    if (sample.width !== w || sample.height !== h) {
      sample.width = w;
      sample.height = h;
    }
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    try {
      ctx.drawImage(source.image, 0, 0, source.width, source.height, 0, 0, w, h);
      setStats(measureSource(ctx.getImageData(0, 0, w, h).data, undefined, true));
    } catch {
      // Same as the histogram's: a released frame or an unreadable picture
      // leaves Auto without an answer rather than breaking the panel.
      setStats(null);
    }
  }, [source, restedFrame]);

  const asShotSample = useCallback(
    (longEdge: number): HTMLCanvasElement | null => {
      if (!source || source.width <= 0 || source.height <= 0) return null;
      const k = Math.min(1, longEdge / Math.max(source.width, source.height));
      const w = Math.max(1, Math.round(source.width * k));
      const h = Math.max(1, Math.round(source.height * k));
      // Halved step by step, never in one draw: the browser's default
      // downscale is a bilinear SUBSAMPLE, and at 3× it turned a 4° horizon
      // into a staircase that Auto level read as 5.9° (measured, headless).
      // Each halving averages every source pixel, so an edge stays an edge.
      let image: CanvasImageSource = source.image;
      let cw = source.width;
      let ch = source.height;
      try {
        while (cw > 2 * w) {
          const nw = Math.max(w, Math.round(cw / 2));
          const nh = Math.max(h, Math.round(ch / 2));
          const step = document.createElement('canvas');
          step.width = nw;
          step.height = nh;
          const sctx = step.getContext('2d');
          if (!sctx) return null;
          sctx.imageSmoothingQuality = 'high';
          sctx.drawImage(image, 0, 0, cw, ch, 0, 0, nw, nh);
          image = step;
          cw = nw;
          ch = nh;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, 0, 0, cw, ch, 0, 0, w, h);
        return canvas;
      } catch {
        return null;
      }
    },
    [source],
  );

  // --- the eyedropper -------------------------------------------------------
  const setPicking = setPickingState;
  const pickRef = useRef<HTMLCanvasElement | null>(null);
  const pickAt = useCallback(
    (clientX: number, clientY: number): [number, number, number] | null => {
      const canvas = canvasRef.current;
      if (!canvas || !source || !canvasSize) return null;
      const { w, h } = canvasSize;
      // `object-contain` letterboxes the BITMAP inside the element box, and the
      // element box already carries the zoom/pan transform — `canvasPointAt`
      // undoes the letterbox and the rect undoes the transform for free. The
      // PIXEL is a floor (`canvasPixelAt`), the same one the readout names:
      // this used to round, and sampled one pixel over in the second half.
      const point = canvasPointAt(canvas.getBoundingClientRect(), w, h, clientX, clientY);
      const pixel = point && canvasPixelAt(point, w, h);
      if (!pixel) return null;
      const [x, y] = pixel;

      // The UNGRADED picture, drawn through the very same branch the viewport
      // paints with — so no inverse of the framing transform has to be derived,
      // and a crop cannot make the dropper read the wrong pixel.
      if (!pickRef.current) pickRef.current = document.createElement('canvas');
      const off = pickRef.current;
      if (off.width !== w || off.height !== h) {
        off.width = w;
        off.height = h;
      }
      const ctx = off.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      try {
        if (frameRatio && framing) {
          ctx.clearRect(0, 0, w, h);
          drawFramed(ctx, source.image, source.width, source.height, w, h, framing);
        } else {
          ctx.drawImage(source.image, 0, 0, source.width, source.height, 0, 0, w, h);
        }
        // A 5x5 average, the dropper every developer has: one pixel of a
        // photograph is noise, and a white balance set from noise wanders.
        const half = 2;
        const sx = Math.max(0, x - half);
        const sy = Math.max(0, y - half);
        const sw = Math.min(w, x + half + 1) - sx;
        const sh = Math.min(h, y + half + 1) - sy;
        const data = ctx.getImageData(sx, sy, sw, sh).data;
        let r = 0;
        let g = 0;
        let b = 0;
        const n = sw * sh;
        for (let i = 0; i < n; i += 1) {
          r += toLinear(data[i * 4] / 255, 'srgb');
          g += toLinear(data[i * 4 + 1] / 255, 'srgb');
          b += toLinear(data[i * 4 + 2] / 255, 'srgb');
        }
        return n ? [r / n, g / n, b / n] : null;
      } catch {
        return null;
      }
    },
    [source, canvasSize, frameRatio, framing],
  );

  // --- the colour a layer sees ----------------------------------------------
  /**
   * The colour at a [0,1] point of the picture AS A LAYER SEES IT — graded,
   * warped, with the layers BELOW it and nothing above: what a colour-range
   * mask on that layer compares against (`mask.ts`, `ColourMask`). The stage
   * canvas would be the wrong thing to read: it carries this layer's own
   * change, the ones above it, the finishing passes that run after every
   * layer (the sharpen, presence, the post-crop vignette, the grain) and the
   * mask's own wash — a sample taken there would move the range every time a
   * slider did. A 5×5 average at a small size, like the white-balance dropper.
   */
  // Drawn through a grader of ITS OWN, small (`BELOW_RENDER_EDGE`), never the
  // stage's: this used to call `graderFor` on the stage slot, which swapped
  // the stage's passes to the layers below — releasing every pass above, the
  // overlay, the film — and, where nothing below needed the GPU, disposed the
  // stage's whole context. Every thumbnail pass then cost the stage a rebuild
  // (2026-10-02). The slot borrows the stage cache's CUBES (`cubeOf`) so a
  // layer's 33³ bake is never made twice; its passes are its own, since a
  // pass holds textures on the one context it drew on.
  const belowSlot = useRef<GraderSlot | null>(null);
  useEffect(
    () => () => {
      belowSlot.current?.current?.grader.dispose();
      belowSlot.current = null;
    },
    [],
  );
  const drawBelow = useCallback(
    (layerId: string, canvas: HTMLCanvasElement, longEdge: number): CanvasRenderingContext2D | null => {
      if (!source || source.width <= 0 || source.height <= 0) return null;
      const all = layers ?? [];
      const at = all.findIndex((l) => l.id === layerId);
      const below = drawingLayers(at < 0 ? all : all.slice(0, at));
      const k = Math.min(1, longEdge / Math.max(source.width, source.height));
      const w = Math.max(1, Math.round(source.width * k));
      const h = Math.max(1, Math.round(source.height * k));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      try {
        if (!belowSlot.current) belowSlot.current = { cache: makeLayerPassCache(stageSlot.current.cache), current: null };
        // The render size: the sample's, never the stage's — a mask's
        // thumbnail and a 5×5 colour average need no 4K render. The source
        // itself is uploaded whole, once per identity, like the stage's.
        const fitted = fitRenderSize(source.width, source.height, BELOW_RENDER_EDGE);
        const sized: BadgeSource = { ...source, width: fitted.width, height: fitted.height };
        // The finishing passes run after every layer, so none of them is what
        // a layer reads: no detail, no film, no post-crop vignette. The
        // repair and the camera's shading come first and are kept, as is the
        // geometry: a mask is measured on the warped frame it is drawn in.
        const grader = graderFrom(belowSlot.current, cube, sized, geometry, below, null, subjectMasks, null, 1, repair, null, gainField);
        const graded = grader ? grader.render(source.gpu ?? source.image) : source.image;
        const gw = grader ? fitted.width : source.width;
        const gh = grader ? fitted.height : source.height;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(graded, 0, 0, gw, gh, 0, 0, w, h);
        return ctx;
      } catch {
        return null;
      }
    },
    [source, layers, cube, geometry, subjectMasks, repair, gainField],
  );
  const colourRef = useRef<HTMLCanvasElement | null>(null);
  const sampleColour = useCallback(
    (point: readonly [number, number], layerId: string): [number, number, number] | null => {
      if (!colourRef.current) colourRef.current = document.createElement('canvas');
      const canvas = colourRef.current;
      const ctx = drawBelow(layerId, canvas, COLOUR_SAMPLE_EDGE);
      if (!ctx) return null;
      const w = canvas.width;
      const h = canvas.height;
      try {
        const x = Math.min(w - 1, Math.max(0, Math.floor(point[0] * w)));
        const y = Math.min(h - 1, Math.max(0, Math.floor(point[1] * h)));
        const half = 2;
        const sx = Math.max(0, x - half);
        const sy = Math.max(0, y - half);
        const sw = Math.min(w, x + half + 1) - sx;
        const sh = Math.min(h, y + half + 1) - sy;
        const data = ctx.getImageData(sx, sy, sw, sh).data;
        let r = 0;
        let g = 0;
        let b = 0;
        const n = sw * sh;
        for (let i = 0; i < n; i += 1) {
          r += data[i * 4];
          g += data[i * 4 + 1];
          b += data[i * 4 + 2];
        }
        return n ? [r / n / 255, g / n / 255, b / n / 255] : null;
      } catch {
        return null;
      }
    },
    [drawBelow],
  );
  const inputRef = useRef<HTMLCanvasElement | null>(null);
  const layerInput = useCallback(
    (layerId: string, longEdge: number): ImageData | null => {
      if (!inputRef.current) inputRef.current = document.createElement('canvas');
      const canvas = inputRef.current;
      const ctx = drawBelow(layerId, canvas, longEdge);
      if (!ctx) return null;
      try {
        return ctx.getImageData(0, 0, canvas.width, canvas.height);
      } catch {
        return null;
      }
    },
    [drawBelow],
  );

  /**
   * Where a client point lands in the SOURCE picture, as [0,1] — null outside
   * it, which is how a stroke painted off the edge of a crop is refused rather
   * than clamped onto the border.
   *
   * `pickAt` dodges the inverse by re-drawing the picture and reading a pixel,
   * which answers "what colour" without answering "where". A stroke has to
   * know where, so this goes through `unframePoint`.
   */
  const pointAt = useCallback(
    (clientX: number, clientY: number, unbounded = false): [number, number] | null => {
      const canvas = canvasRef.current;
      if (!canvas || !source || !canvasSize) return null;
      const { w, h } = canvasSize;
      // The same letterbox undo as `pickAt`, fractional: a mask's point is
      // placed between pixels, and a drag may leave the picture.
      const point = canvasPointAt(canvas.getBoundingClientRect(), w, h, clientX, clientY);
      if (!point) return null;
      const [x, y] = point;
      if (!unbounded && (x < 0 || y < 0 || x > w || y > h)) return null;
      if (!frameRatio || !framing) {
        return [x / w, y / h];
      }
      const [sx, sy] = unframePoint(x, y, source.width, source.height, w, h, framing);
      if (!unbounded && (sx < 0 || sy < 0 || sx > source.width || sy > source.height)) return null;
      return [sx / source.width, sy / source.height];
    },
    [source, canvasSize, frameRatio, framing],
  );

  // --- the veil: a map of the picture, in the picture's place ---------------
  // The host hands a small canvas in SOURCE coordinates (the dust map at its
  // scan size); it is drawn through the stage's own crop into a canvas of the
  // stage's size, so the same CSS box and transform put it on the photograph
  // exactly. A way of LOOKING, like the wipe: `delivered()` never sees it.
  const veilCanvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = veilCanvasRef.current;
    if (!canvas) return;
    if (!veil || !source || !canvasSize) {
      if (canvas.width || canvas.height) {
        canvas.width = 0;
        canvas.height = 0;
      }
      return;
    }
    const { w, h } = canvasSize;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const layout = delivered1 && framing ? scaleLayout(delivered1, w / delivered1.w) : null;
    if (layout && framing) drawPictureIn(ctx, veil.image, veil.width, veil.height, framing, layout);
    else ctx.drawImage(veil.image, 0, 0, veil.width, veil.height, 0, 0, w, h);
  }, [veil, source, canvasSize, delivered1, framing]);

  // Read through refs: a snapshot is asked for after a quiet delay, and must
  // take the cube of THAT moment, not the one the closure was made with.
  //
  // Their IDENTITY still tracks every input, though, and that is load-bearing:
  // a consumer repaints when `delivered` changes (`FramingStage`), so a
  // callback that never changed left the crop stage showing a warp-less
  // picture until the cube or the crop moved. Fresh values through the ref,
  // a new function when what it would draw changes — both, not either.
  const latest = useRef({ source, cube, geometry, stack, subjectMasks, detail, pixelScale, repair, film, gain: gainField });
  latest.current = { source, cube, geometry, stack, subjectMasks, detail, pixelScale, repair, film, gain: gainField };
  const delivered = useCallback((): CanvasImageSource | null => {
    const { source: s, cube: lut, geometry: geo, stack: ly, subjectMasks: rs, detail: dt, pixelScale: sc, repair: rp, film: fx, gain: gn } = latest.current;
    if (!s || s.width <= 0 || s.height <= 0) return null;
    // Never the overlay: this is what LEAVES, and a red wash is a way of
    // looking, like the wipe. A clip is graded AT its instant, as the stage
    // does — the held grade is keyed on it, or the crop stage would show the
    // first frame it ever drew whatever the transport did.
    const grader = graderFor(lut, s, geo, ly, null, rs, dt, sc, rp, fx, gn);
    return grader ? grader.render(s.gpu ?? s.image, isVideoElement(s.image) ? s.image.currentTime : undefined) : s.image;
  }, [graderFor, source, cube, geometry, stack, subjectMasks, detail, pixelScale, repair, film, gainField, postVignette]);
  const deliveredWith = useCallback(
    (lut: CubeLut | null): HTMLCanvasElement | null => {
      const { source: s, cube: own, geometry: geo, stack: ly, subjectMasks: rs, detail: dt, pixelScale: sc, repair: rp, film: fx, gain: gn } = latest.current;
      if (!s || s.width <= 0 || s.height <= 0) return null;
      const grader = graderFor(lut, s, geo, ly, null, rs, dt, sc, rp, fx, gn);
      const graded = grader ? grader.render(s.gpu ?? s.image, isVideoElement(s.image) ? s.image.currentTime : undefined) : s.image;
      const out = document.createElement('canvas');
      out.width = s.width;
      out.height = s.height;
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(graded, 0, 0);
      // The stage's own cube back in the slot: the next paint, and the next
      // `delivered()`, then render the picture as it is and not as asked here.
      graderFor(own, s, geo, ly, null, rs, dt, sc, rp, fx, gn);
      return out;
    },
    [graderFor, source, cube, geometry, stack, subjectMasks, detail, pixelScale, repair, film, gainField, postVignette],
  );
  const snapshot = useCallback(
    async (longEdge = THUMB_LONG_EDGE): Promise<Blob | null> => {
      const { source: s, cube: lut, geometry: geo, stack: ly, subjectMasks: rs, detail: dt, pixelScale: sc, repair: rp, film: fx, gain: gn } = latest.current;
      if (!s || s.width <= 0 || s.height <= 0) return null;
      const { w, h } = thumbSize(s.width, s.height, longEdge);
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      try {
        const grader = graderFor(lut, s, geo, ly, null, rs, dt, sc, rp, fx, gn);
        const graded = grader ? grader.render(s.gpu ?? s.image, isVideoElement(s.image) ? s.image.currentTime : undefined) : s.image;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(graded, 0, 0, s.width, s.height, 0, 0, w, h);
      } catch {
        return null;
      }
      return new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', THUMB_QUALITY));
    },
    [graderFor, source, cube, geometry, stack, subjectMasks, detail, pixelScale, repair, film, gainField, postVignette],
  );

  const dragging = useRef<{ startX: number; live: boolean } | null>(null);
  const fingers = useRef(0);
  // A press held still on the picture shows it as shot (`hold-before.ts`):
  // armed on the press, turned on by its timer, and once on it LOCKS the
  // gesture — the deck neither follows nor pages, the divider stays, and the
  // lift is no tap — until the press ends.
  const hold = useRef<{ id: number; x: number; y: number; timer: number | null; on: boolean } | null>(null);
  /** Ends the hold in progress; whether it had turned the picture to its before. */
  const endHold = useCallback((): boolean => {
    const h = hold.current;
    if (!h) return false;
    if (h.timer !== null) window.clearTimeout(h.timer);
    hold.current = null;
    if (h.on) setHolding(false);
    return h.on;
  }, []);
  useEffect(() => () => void endHold(), [endHold]);
  // Nothing of this hook's owns a fitted pointer — the split is off and no
  // tool holds it — and there is a deck to hand it to: the machine offers the
  // press as a swipe, and a sideways sweep pages (`swipe`). With the split
  // on, the press places the divider as ever; with a tool armed, the tool's.
  const free = !compare && !suspended && Boolean(swipe);
  const freeRef = useRef(free);
  freeRef.current = free;
  const armedRef = useRef(suspended);
  armedRef.current = suspended;
  const swipeRef = useRef(swipe);
  swipeRef.current = swipe;
  const natural = useMemo(() => (canvasSize ? { width: canvasSize.w, height: canvasSize.h } : null), [canvasSize]);
  const view = usePictureZoom({
    natural,
    resetKey: source,
    // Space held is the hand on a still; on a clip Space is the transport.
    spaceHand: Boolean(source) && !video,
    // A gesture's steps are placed below without a render (D4, «the live view»).
    live: true,
    claim: (target) => wipeClaims(target, view.zoomedNow(), freeRef.current, armedRef.current),
    drag: (start) => {
      if (!freeRef.current) return null;
      const deck = swipeRef.current?.drag(start) ?? null;
      if (!deck) return null;
      // Under a hold the deck stays put and its lift is no tap: cancelled,
      // whatever the finger did, it settles back where it was.
      return {
        move: (m) => {
          if (!hold.current?.on) deck.move(m);
        },
        end: (e) => deck.end(hold.current?.on ? { ...e, cancelled: true } : e),
      };
    },
    sweep: (dx) => {
      if (freeRef.current) swipeRef.current?.sweep(dx);
    },
    onPinch: (active) => swipeRef.current?.onPinch(active),
    onTakeover: () => {
      dragging.current = null;
    },
  });

  // --- the loupe: the file's own pixels under a magnified view ---------------
  // The stage works to a pixel budget, so past its 1:1 a smooth resample is
  // inventing a gradient between preview pixels and "pixels" merely enlarges
  // them; neither is what a denoise looks like in the file. The loupe decodes
  // the picture WHOLE (capped at what the GPU takes) into a second grader with
  // the same look, warps, layers and detail, and draws the visible window at
  // the file's density — a canvas in VIEWPORT space over the stage's, under
  // the same placement arithmetic, so it lands exactly on the picture. The
  // decode is held while the view stays close and released a moment after it
  // leaves, so the steady state costs nothing.
  const loupeSlot = useRef<GraderSlot>({ cache: makeLayerPassCache(), current: null });
  const loupeCanvasRef = useRef<HTMLCanvasElement>(null);
  const [full, setFull] = useState<{ source: BadgeSource; file: File; rawFile: File | null; fileWidth: number; gamut: Gamut | null } | null>(null);
  const [loupeState, setLoupeState] = useState<LoupeState>('idle');
  const isClip = Boolean(file && isVideoSource(file));
  const loupeWanted = loupe && Boolean(source) && view.magnifying && !isClip;
  const sourceRef = useRef(source);
  sourceRef.current = source;
  useEffect(() => {
    if (!loupeWanted || !file) return;
    if (full && full.file === file && full.rawFile === rawFile && (!rawFile || full.gamut === rawGamut)) return;
    // A RAW decoded WHOLE is exactly what a phone cannot hold — the stage
    // already works its sensor at the device's ceiling (`raw-budget.ts`), so
    // there is nothing closer to decode: the loupe says so instead of trying
    // and taking the tab down with it. A render's loupe is the browser's own
    // decode and stays.
    // And on a phone the same holds for EVERY picture (2026-09-24, his "raw
    // sur iphone plante quand je zoom"): the stage already stands at a 4K
    // budget, and a whole 48-megapixel decode plus two full-size float16
    // targets is more than a phone's tab is given.
    if (deviceClass() === 'constrained') {
      setLoupeState('capped');
      return;
    }
    let cancelled = false;
    setLoupeState('decoding');
    // A task of its own — the file decoded whole is the dearest thing the
    // stage ever does — with a Cancel: a RAW's drops the decoder's turn, a
    // render's lets the browser finish and throws the bitmap away.
    const controller = new AbortController();
    const looking = startTask({
      label: `Looking closer at ${file.name}`,
      scope: taskScopeRef.current,
      detail: 'the file at its own density',
      cancel: () => controller.abort(),
    });
    const load: Promise<{ source: BadgeSource; fileWidth: number }> = rawFile
      ? decodeRaw(rawFile, {
          gain: rawGainRef.current,
          profile: rawProfileRef.current,
          gamut: rawGamut,
          maxEdge: rawDecodeEdge('loupe', deviceClass(), maxRenderSize()),
          signal: controller.signal,
          quiet: true,
          hold: true,
        }).then((d) => {
          const canvas = document.createElement('canvas');
          canvas.width = d.width;
          canvas.height = d.height;
          if (d.bytes) context2dIn(canvas, d.gamut)?.putImageData(d.bytes, 0, 0);
          return {
            source: { image: canvas, width: d.width, height: d.height, gpu: d.half, gamut: d.gamut, release: () => {} },
            fileWidth: d.sourceWidth,
          };
        })
      : decodeStill(file, { maxEdge: maxRenderSize() }).then(({ bitmap, natural }) => ({
          // Decoded straight at what the GPU takes on one edge — never the
          // whole file and a resampled copy beside it. The FILE's width is the
          // kernel scale's denominator: a picture the GPU had to shrink is
          // denoised and sharpened at its own strength, not the stage's.
          source: { image: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() },
          fileWidth: natural.width,
        }));
    void load
      .then(({ source: s, fileWidth }) => {
        if (cancelled || controller.signal.aborted) {
          s.release();
          if (!cancelled) setLoupeState('cancelled');
          return;
        }
        setFull((prev) => {
          prev?.source.release();
          return { source: s, file, rawFile, fileWidth, gamut: rawGamut };
        });
        const stage = sourceRef.current;
        setLoupeState(stage && s.width <= stage.width ? 'same' : 'ready');
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoupeState(isAbortError(e) ? 'cancelled' : 'failed');
      })
      .finally(() => looking.done());
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [loupeWanted, file, rawFile, full, rawGamut]);
  // Released a moment after the view comes back under 1:1, and at once when
  // the picture changes — a 24-megapixel decode is not kept for a look that
  // ended.
  useEffect(() => {
    if (loupeWanted) return;
    if (!full && loupeState === 'idle') return;
    const t = window.setTimeout(() => {
      setFull((prev) => {
        prev?.source.release();
        return null;
      });
      loupeSlot.current.current?.grader.dispose();
      loupeSlot.current.current = null;
      setLoupeState('idle');
    }, 3000);
    return () => window.clearTimeout(t);
  }, [loupeWanted, full, loupeState]);
  useEffect(
    () => () => {
      loupeSlot.current.current?.grader.dispose();
      loupeSlot.current.current = null;
    },
    [],
  );
  useEffect(() => {
    // The decode belongs to one file and one camera profile: a step to the
    // next picture, or another profile (C8), drops it —
    // and the full-density grader built over it, whose WebGL2 context the
    // release timer above never reaches once the state is back to idle.
    setFull((prev) => {
      prev?.source.release();
      return null;
    });
    loupeSlot.current.current?.grader.dispose();
    loupeSlot.current.current = null;
    setLoupeState('idle');
  }, [file, rawFile, askedProfileKey === 'resolve' ? null : askedProfileKey]);
  const loupeActive = loupeWanted && loupeState !== 'idle';
  const { rect: loupeRect, viewport: loupeViewport } = view;
  // Whether the loupe's frame is drawn whole or in bands is a render
  // preference the graph reads at render time (`render/band-policy.ts`); the
  // loupe repaints when it moves, since the switch is for the stripes the
  // author is looking at right then.
  const { preference: bandPreference } = useBandPreference();
  const loupeBandsRef = useRef<BandPreference | null>(null);
  useEffect(() => {
    const canvas = loupeCanvasRef.current;
    if (!canvas) return;
    const ready = loupeWanted && full && loupeState === 'ready' && source && canvasSize;
    if (!ready) {
      if (canvas.width || canvas.height) {
        canvas.width = 0;
        canvas.height = 0;
      }
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const vw = Math.round(loupeViewport.width * dpr);
    const vh = Math.round(loupeViewport.height * dpr);
    if (!vw || !vh) return;
    if (canvas.width !== vw || canvas.height !== vh) {
      canvas.width = vw;
      canvas.height = vh;
    }
    const ctx = context2dIn(canvas, rawGamut);
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    // Past the FILE's own 1:1 the choice is the author's: a pixel as a pixel,
    // or the browser's gradient between two.
    ctx.imageSmoothingEnabled = pixelView !== 'pixels';
    ctx.imageSmoothingQuality = 'high';
    const f = full.source;
    // The mask view and the tap's blink ride the loupe too: it covers the
    // stage past 1:1, so without them picking a subject while zoomed showed
    // neither the outline nor the fill.
    const grader = holding
      ? null
      : graderFrom(loupeSlot.current, cube, f, geometry, stack, overlay, subjectMasks, detail, f.width / full.fileWidth, repair, film, gainField, flashMask, clipping, sharpenMask, postVignette);
    // The band preference moved since this loupe was last graded: the held
    // copy was drawn whole or in bands under the old one, and redrawing it is
    // the whole point of the switch — a striped loupe that stayed striped
    // after "Whole" would read as a switch that does nothing.
    if (grader && loupeBandsRef.current !== null && loupeBandsRef.current !== bandPreference) grader.invalidate();
    loupeBandsRef.current = bandPreference;
    const graded = grader ? grader.render(f.gpu ?? f.image) : f.image;
    // The stage canvas (w×h) sits at `rect` in the viewport: the same picture
    // is drawn from the file's pixels under that very transform, in device
    // pixels, so it lands on the stage's to the pixel.
    const { w, h } = canvasSize;
    ctx.setTransform((loupeRect.width / w) * dpr, 0, 0, (loupeRect.height / h) * dpr, loupeRect.x * dpr, loupeRect.y * dpr);
    const layout = delivered1 && framing ? scaleLayout(delivered1, w / delivered1.w) : null;
    const draw = (img: CanvasImageSource) => {
      if (layout && framing) drawPictureIn(ctx, img, f.width, f.height, framing, layout);
      else ctx.drawImage(img, 0, 0, f.width, f.height, 0, 0, w, h);
    };
    draw(graded);
    if (grader && shownWipe > 0) {
      const x = Math.round(shownWipe * w);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, x, h);
      ctx.clip();
      draw(f.image);
      ctx.restore();
    }
  }, [
    loupeWanted,
    full,
    loupeState,
    source,
    canvasSize,
    delivered1,
    framing,
    cube,
    geometry,
    stack,
    overlay,
    flashMask,
    subjectMasks,
    detail,
    repair,
    film,
    gainField,
    holding,
    shownWipe,
    pixelView,
    clipping,
    sharpenMask,
    postVignette,
    bandPreference,
    loupeRect.x,
    loupeRect.y,
    loupeRect.width,
    loupeRect.height,
    loupeViewport.width,
    loupeViewport.height,
  ]);

  // --- the readout: the pixel under the pointer ----------------------------
  // Read off the STAGE canvas, one pixel, once per frame at most: what is
  // read is what is shown, the crop, the border and the before side
  // included — and with the clipping view on, a painted pixel is told as the
  // clip it marks (`readoutOf`), never as the mark's own numbers.
  const [readout] = useState(createReadoutStore);
  const readoutAt = useRef<{ x: number; y: number } | null>(null);
  const readoutFrame = useRef(0);
  const readoutState = useRef({ clipping, shownWipe, canvasSize });
  readoutState.current = { clipping, shownWipe, canvasSize };
  const readPixel = useCallback(() => {
    readoutFrame.current = 0;
    const at = readoutAt.current;
    const canvas = canvasRef.current;
    const { clipping: clip, canvasSize: size } = readoutState.current;
    // The divider under the hand, while a drag has not yet told React where it is.
    const split = liveWipe.current ?? readoutState.current.shownWipe;
    if (!at || !canvas || !size) {
      readout.set(null);
      return;
    }
    const { w, h } = size;
    // The letterbox undo `pickAt` makes, the same pixel it samples.
    const point = canvasPointAt(canvas.getBoundingClientRect(), w, h, at.x, at.y);
    if (!point) return;
    const pixel = canvasPixelAt(point, w, h);
    if (!pixel) {
      readout.set(null);
      return;
    }
    const [x, y] = pixel;
    const before = split > 0 && x < split * w;
    const read = (c: HTMLCanvasElement | null) =>
      c && c.width === w && c.height === h ? c.getContext('2d')?.getImageData(x, y, 1, 1).data : undefined;
    try {
      // The before side is its own layer, which holds the picture alone: the
      // border under it is the stage's.
      let px = before ? read(beforeCanvasRef.current) : undefined;
      if (!px || px[3] === 0) px = read(canvas);
      const [r, g, b, a] = px ?? [];
      // A transparent pixel is outside the delivered frame (a crop's margin
      // before the border is drawn): nothing there to read.
      if (a === undefined || a === 0) {
        readout.set(null);
        return;
      }
      readout.set({ readout: readoutOf(r, g, b, clip && !before), before });
    } catch {
      readout.set(null);
    }
  }, [readout]);
  const trackReadout = (e: ReactPointerEvent<HTMLElement>) => {
    // A finger is panning or placing the divider, not pointing at a pixel —
    // and neither is a mouse dragging the divider: a read is a GPU readback,
    // and the pixel under the line is not what the hand is looking at.
    if (e.pointerType === 'touch' || dragging.current?.live) return;
    readoutAt.current = { x: e.clientX, y: e.clientY };
    if (!readoutFrame.current) readoutFrame.current = requestAnimationFrame(readPixel);
  };
  // A new picture, a slider step, the clipping view: the pixel under a
  // pointer that has not moved is read again from what is now drawn — once
  // per PAINT of the stage (the effect above), not per render.
  readAfterPaint.current = () => {
    if (readoutAt.current && !readoutFrame.current) readoutFrame.current = requestAnimationFrame(readPixel);
  };
  useEffect(
    () => () => {
      cancelAnimationFrame(readoutFrame.current);
    },
    [],
  );

  /** The last press's kind: a double-click from a finger does not zoom (`stage-double-click.ts`). */
  const lastPress = useRef('');
  // A stroke follows ONE pointer (`use-drag.ts`): another finger is a pinch
  // starting, and the stroke is taken back rather than painted with both
  // hands (`docs/develop-pass-2026-12.md` C2). Its moves are read on the
  // window, so a hand that strays over the edge and comes back carries on the
  // same stroke, which is what every editor does.
  const paintHand = useRef(paint);
  paintHand.current = paint;
  const pointAtRef = useRef(pointAt);
  pointAtRef.current = pointAt;
  const stroke = useDrag({
    secondPointer: 'yield',
    onMove: ({ x, y }) => {
      const at = pointAtRef.current(x, y);
      if (at) paintHand.current?.onMove(at);
    },
    // A cancelled stroke (the browser's) still ENDS: leaving it open would
    // have the next press continue a stroke the author thought was finished.
    onEnd: () => paintHand.current?.onEnd(),
    onCancel: () => {
      const p = paintHand.current;
      if (p?.onCancel) p.onCancel();
      else p?.onEnd();
    },
  });
  // The divider's detents (`wipe-detents.ts`, his D2): the middle and the
  // edges hold the line while the hand is within reach, measured across the
  // picture as drawn; ⌥ drags past them. The ticks show only while a drag
  // is under way, and the one holding is said in the accent.
  const [wipeCaught, setWipeCaught] = useState<number | null>(null);
  const wipeCaughtRef = useRef<number | null>(null);
  // The divider UNDER THE HAND (pass D, D4): a drag moves it here and places the before layer's clip
  // and the handle itself, and React hears where it was left when the hand lifts. Setting the split
  // per move rendered the roll editor that holds it and the whole workbench — ~13 ms a move at ×4.
  // The loupe draws its own split in its canvas, so past 1:1 a drag still goes through React.
  const liveWipe = useRef<number | null>(null);
  const wipeHandleRef = useRef<HTMLDivElement>(null);
  const placeWipe = (at: number) => {
    const { comparing, canvasSize: size, viewport: box, rect: r } = dividerState.current;
    const clip = comparing ? beforeClip(at, size, box) : null;
    const canvas = beforeCanvasRef.current;
    if (canvas) {
      canvas.style.clipPath = clip ?? '';
      canvas.style.visibility = clip ? '' : 'hidden';
    }
    const handle = wipeHandleRef.current;
    if (handle) handle.style.left = `${dividerX(at, r, box)}px`;
  };
  const wipeFrom = (e: ReactPointerEvent<HTMLElement>, live: boolean) => {
    const { wipe: next, caught } = detentOf(view.fractionAt(e.clientX, e.clientY).x, view.rect.width, e.altKey);
    // A tick under the finger where the device has one (Android), once per catch.
    if (live && caught !== null && caught !== wipeCaughtRef.current) navigator.vibrate?.(8);
    const caughtNow = live ? caught : null;
    if (caughtNow !== wipeCaughtRef.current) setWipeCaught(caughtNow);
    wipeCaughtRef.current = caughtNow;
    setWipeDragging(live);
    if (live && !loupeActive) {
      liveWipe.current = next;
      placeWipe(next);
    } else {
      liveWipe.current = null;
      setWipe(next);
    }
  };
  const endWipe = () => {
    if (liveWipe.current !== null) setWipe(liveWipe.current);
    liveWipe.current = null;
    wipeCaughtRef.current = null;
    setWipeCaught(null);
    setWipeDragging(false);
  };
  const handlers: DevelopPicture['handlers'] = {
    onPointerDown: (e) => {
      // The middle button is the zoom machine's pan (`handPan`), over any
      // tool: never a stroke, a pick, a wipe or a hold — nor the primary one
      // while Space holds the hand.
      lastPress.current = e.pointerType;
      if ((e.pointerType === 'mouse' && e.button === 1) || view.handHeld) return;
      const touch = e.pointerType === 'touch';
      if (touch) fingers.current += 1;
      // A second finger is the pinch's (`onTakeover`), never a wipe — nor a hold.
      if (touch && fingers.current > 1) endHold();
      if (dragging.current || (touch && fingers.current > 1)) return;
      if (
        !hold.current &&
        source &&
        cube &&
        holdArms({ pointerType: e.pointerType, button: e.button, fingers: fingers.current, suspended, compare }) &&
        !(e.target as Element | null)?.closest?.('button, [data-ring], [data-wipe-handle]')
      ) {
        const h = { id: e.pointerId, x: e.clientX, y: e.clientY, timer: null as number | null, on: false };
        h.timer = window.setTimeout(() => {
          h.timer = null;
          if (hold.current !== h) return;
          h.on = true;
          setHolding(true);
          // A tick under the finger where the device has one (Android); iOS gives the web none.
          navigator.vibrate?.(8);
        }, HOLD_BEFORE_MS);
        hold.current = h;
      }
      // Painting takes the pointer ahead of the wipe, and only from the
      // picture itself: a control laid over it keeps its press, and a point
      // outside the frame starts nothing.
      if (paint && !(e.target as Element | null)?.closest?.('button')) {
        const at = pointAt(e.clientX, e.clientY);
        if (at && stroke.begin(e)) {
          paint.onStart(at, { alt: e.altKey });
          return;
        }
      }
      // The split is off, or a mask tool has the pointer: there is no divider
      // to place, and a drag that moved an invisible line would be a bug the
      // author could only find by turning compare back on.
      if (!compare || suspended) return;
      if (!wipeClaims(e.target, view.zoomed, free)) return;
      dragging.current = { startX: e.clientX, live: !touch };
      // A pointer the browser no longer knows (a synthetic one) throws rather
      // than answering; the wipe works without the capture either way.
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* not a live pointer */
      }
      if (!touch) wipeFrom(e, true);
    },
    onPointerMove: (e) => {
      trackReadout(e);
      const h = hold.current;
      if (h && h.id === e.pointerId) {
        // Held: the finger may wander, nothing under it moves.
        if (h.on) return;
        if (holdBroken(e.clientX - h.x, e.clientY - h.y)) endHold();
      }
      // The stroke's moves are the window's (`stroke` above).
      if (stroke.active()) return;
      const d = dragging.current;
      if (!d) return;
      if (!d.live && Math.abs(e.clientX - d.startX) > TOUCH_SLOP) d.live = true;
      if (d.live) wipeFrom(e, true);
    },
    onPointerUp: (e) => {
      if (e.pointerType === 'touch') fingers.current = Math.max(0, fingers.current - 1);
      const held = hold.current?.id === e.pointerId && endHold();
      // The stroke ends on the window's lift.
      if (stroke.active()) return;
      // A finger that never travelled was a tap: it places the divider —
      // unless it was holding the before.
      if (dragging.current && !dragging.current.live && !held) wipeFrom(e, false);
      if (dragging.current) endWipe();
      dragging.current = null;
    },
    onPointerCancel: (e) => {
      if (e.pointerType === 'touch') fingers.current = Math.max(0, fingers.current - 1);
      if (hold.current?.id === e.pointerId) endHold();
      if (dragging.current) endWipe();
      dragging.current = null;
    },
    onPointerLeave: (e) => {
      readoutAt.current = null;
      readout.set(null);
      // A mouse that leaves the frame would lift where the stage never hears it.
      if (e.pointerType !== 'touch' && hold.current?.id === e.pointerId) endHold();
    },
    onContextMenu: (e) => {
      if (hold.current) e.preventDefault();
    },
    onDoubleClick: (e) => {
      // Where a press places the divider — the split on, the picture fitted
      // or the press on the handle — a double one puts it back in the
      // middle, its first detent; elsewhere, with no tool holding the
      // pointer, it toggles the fit ↔ 100 % about the pointer (pass B5).
      const target = e.target as Element | null;
      const what = stageDoubleClick({
        armed: suspended || Boolean(paint),
        compare,
        zoomed: view.zoomed,
        onHandle: Boolean(target?.closest?.('[data-wipe-handle]')),
        onControl: Boolean(target?.closest?.('button, [data-ring]')),
        touch: lastPress.current === 'touch',
      });
      if (what === 'wipe') setWipe(0.5);
      else if (what === 'zoom') view.zoomAt(toggleScale(view.view.scale, view.onePixel, VIEW_ZOOM_STEP), e.clientX, e.clientY);
    },
  };

  // The divider, where the picture is — held inside the frame so its handle
  // can always be reached, even when the line itself is panned out of view.
  const { rect, viewport } = view;

  const stagePoint = useCallback(
    (sx: number, sy: number) => {
      if (!source || !canvasSize) return null;
      const { w, h } = canvasSize;
      if (!(w > 0) || !(h > 0) || !(rect.width > 0) || !(rect.height > 0)) return null;
      const [x, y] =
        frameRatio && framing
          ? framePoint(sx * source.width, sy * source.height, source.width, source.height, w, h, framing)
          : [sx * w, sy * h];
      return {
        x: rect.x + (x / w) * rect.width,
        y: rect.y + (y / h) * rect.height,
        inside: x >= 0 && y >= 0 && x <= w && y <= h,
      };
    },
    [source, canvasSize, frameRatio, framing, rect.x, rect.y, rect.width, rect.height],
  );
  const comparingNow = Boolean(source && cube && !holding && compare && !suspended);
  // A render during a drag (a detent caught) draws the divider where the hand IS, not where React last heard.
  const wipeShown = liveWipe.current ?? shownWipe;
  const shownWipeRef = useRef(shownWipe);
  shownWipeRef.current = shownWipe;
  const dividerState = useRef({ comparing: comparingNow, canvasSize, viewport, rect });
  dividerState.current = { comparing: comparingNow, canvasSize, viewport, rect };

  // --- the live view (pass D, D4) ---------------------------------------------
  // A wheel, a pinch or a pan moves the view without a render (`usePictureZoom`'s `live`): the
  // picture's canvases take its transform, and what is drawn in VIEWPORT space from the last
  // render's rect — the marks and rings, the loupe — is carried by one transform from that rect to
  // the live one, until React hears the view and draws them where they belong. The divider's handle
  // is placed on the line.
  const overlayRef = useRef<HTMLDivElement>(null);
  const renderedRect = useRef(rect);
  useLayoutEffect(() => {
    renderedRect.current = rect;
    for (const el of [overlayRef.current, loupeCanvasRef.current]) if (el && el.style.transform) el.style.transform = '';
  });
  const { onLive, rectOf } = view;
  useEffect(
    () =>
      onLive((v) => {
        const transform = viewTransform(v);
        for (const el of [canvasRef.current, beforeCanvasRef.current, veilCanvasRef.current]) if (el) el.style.transform = transform;
        const from = renderedRect.current;
        const to = rectOf(v);
        if (!(from.width > 0)) return;
        const k = to.width / from.width;
        const carry = `translate(${to.x - k * from.x}px, ${to.y - k * from.y}px) scale(${k})`;
        for (const el of [overlayRef.current, loupeCanvasRef.current]) {
          if (!el) continue;
          el.style.transformOrigin = '0 0';
          el.style.transform = carry;
        }
        const handle = wipeHandleRef.current;
        const { viewport: box } = dividerState.current;
        if (handle) {
          handle.style.left = `${dividerX(liveWipe.current ?? shownWipeRef.current, to, box)}px`;
          handle.style.top = `${Math.max(0, to.y)}px`;
          handle.style.height = `${Math.max(0, Math.min(box.height, to.y + to.height) - Math.max(0, to.y))}px`;
        }
      }),
    [onLive, rectOf],
  );
  const divider = {
    x: dividerX(wipeShown, rect, viewport),
    top: Math.max(0, rect.y),
    bottom: Math.min(viewport.height, rect.y + rect.height),
    caught: wipeCaught !== null,
    ticks: wipeDragging
      ? WIPE_DETENTS.map((d) => ({
          x: dividerX(d, rect, viewport),
          caught: d === wipeCaught,
        }))
      : null,
  };

  return {
    source,
    video,
    frameSeq: restedFrame,
    problem,
    canvasRef,
    canvasSize,
    cube,
    gamut: rawGamut,
    view,
    wipe: shownWipe,
    splitShown,
    beforeCanvasRef,
    wipeHandleRef,
    overlayRef,
    beforeClip: comparingNow ? beforeClip(wipeShown, canvasSize, viewport) : null,
    holding,
    setHolding,
    comparing: comparingNow,
    histogram,
    stats,
    painting: Boolean(paint),
    paintGesture: paint?.gesture ?? 'drag',
    picking,
    setPicking,
    pickAt,
    asShotSample,
    sampleColour,
    layerInput,
    segmentView,
    redecode,
    pointAt,
    veilCanvasRef,
    stagePoint,
    divider,
    snapshot,
    delivered,
    deliveredWith,
    loupe: {
      canvasRef: loupeCanvasRef,
      active: loupeActive,
      state: loupeState,
      longEdge: full ? Math.max(full.source.width, full.source.height) : null,
    },
    readout,
    handlers,
  };
}

/** A camera profile by what it APPLIES — '' for none, `'resolve'` for a pending one. */
function profileKeyOf(profile: ProfileRequest | RawProfile | null): string {
  if (!profile) return '';
  if (profile === 'resolve') return 'resolve';
  return JSON.stringify([profile.matrix, profile.hueSat?.weight ?? null, Boolean(profile.look), profile.dcp?.hash ?? null]);
}

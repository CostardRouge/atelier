/**
 * Drives the overlay editor's canvas stage.
 *
 * One `requestAnimationFrame` loop composites the live video frame and the
 * overlays (via the shared `drawOverlays`) onto a canvas sized to the video's
 * intrinsic resolution; CSS scales it to fit. To avoid repainting a 4K canvas
 * when nothing changed, it only redraws while the video is playing or when a
 * `needsRedraw` flag is raised (element edits, selection, seeks).
 *
 * Pointer handlers hit-test the same boxes `drawOverlays` produces, so dragging
 * grabs exactly what's drawn. Positions update as normalized coords, clamped to
 * the frame, with light corner snapping.
 */

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { Cue } from '../telemetry/srt-parser';
import { findCue } from '../telemetry/find-cue';
import type { CubeLut } from '../lib/cube-parser';
import { createLutRenderer, type LutRenderer } from '../lut/lut-gl';
import { makeFrameGrader } from '../lut/frame-grader';
import { holdGrades, type HeldGrader } from '../lut/held-grader';
import type { RenderPass } from '../render/graph';
import type { Interpolation } from '../lut/interpolate';
import {
  boxForId,
  drawOverlays,
  hitTest,
  measureOverlays,
} from './draw-overlays';
import { drawGuides } from './draw-guides';
import { stageFrameSize } from './stage-size';
import { stageBudget } from '../media/still-decode';
import { snap, snapToGrid, type GuidesState } from './guides';
import type { OverlayElement } from './overlay-types';
import type { StyleTheme } from './title-styles';
import type { Scene } from './scenes';
import type { Shade } from '../shades/shades';
import type { TimeShift } from '../telemetry/time-format';
import { useDrag } from '../ui/use-drag';

interface StageParams {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /**
   * A decoded still to compose instead of the video's current frame — what a
   * photo project puts on the stage. When it is set the stage has no clock:
   * the frame never changes on its own, so the loop only repaints on an edit,
   * and every render happens at t = 0. The deck should reach here already
   * settled (see still-frame.ts); nothing else about editing changes.
   */
  still?: ImageBitmap | null;
  /**
   * The passes a STILL is drawn through around its cube — the rest of a
   * Develop picture's edit (`carried-edit.ts`) — or null. `key` names what
   * they draw; `at` builds them for the size the stage grades at. A still
   * that carries them is graded by a pass grader held for it, once per
   * change, since a still has no clock; a clip never takes this path.
   */
  stillPasses?: { key: string; at: (width: number, height: number) => { pre: RenderPass[]; passes: RenderPass[] } } | null;
  cues: Cue[];
  elements: OverlayElement[];
  selectedId: string | null;
  /** Editor-only composition guides (safe zones + grid); preview only. */
  guides: GuidesState;
  /** Optional LUT to grade the preview through (matches the export). */
  lut: CubeLut | null;
  /** LUT strength multiplier (0..3; 1 = 100%). */
  intensity: number;
  /** Lattice lookup for the LUT; see shared/lut/interpolate.ts. */
  interpolation?: Interpolation;
  /** Source key (object URL); resets the loop and canvas when it swaps. */
  resetKey: unknown;
  /** Bump to force a repaint after async work (e.g. fonts finished loading). */
  redrawSignal?: unknown;
  /** The project's title-style theme (null → element styles as-is). */
  theme?: StyleTheme | null;
  /** The project's capture-time correction, for clock/date/timestamp. */
  timeShift?: TimeShift | null;
  /** The project's scenes — the intro's window, scrim and solo. */
  scenes?: readonly Scene[];
  /** The project's shades over the whole picture (`ProjectDoc.shades`). */
  shades?: readonly Shade[];
  /**
   * Media time of the clip's in point: element windows are counted from the
   * first frame the export will keep, not from the media's zero.
   */
  originSeconds?: number;
  /**
   * A/B compare: when true, a draggable divider wipes between the ORIGINAL
   * frame (left) and the composed one — LUT + overlays — (right). Dragging on
   * the canvas moves the divider; element editing resumes when it's off.
   */
  compare?: boolean;
  onSelect: (id: string | null) => void;
  /**
   * A press on an element that never became a drag — a TAP, which is a
   * request to edit that element and not merely to point at it. Selection
   * happens on pointer DOWN (the drag has to start from it), so it cannot be
   * the signal that raises a phone's inspector sheet: the sheet would rise
   * over the stage the moment a drag began. This fires on release instead.
   */
  onActivate?: (id: string) => void;
  /** Commit a dragged element's new normalized position. */
  onMove: (id: string, x: number, y: number) => void;
  /**
   * A shade whose centre the stage is PLACING (the panel's "Place on the
   * picture"): where it sits, in frame fractions, and the axis it moves
   * along. While set, a press anywhere on the picture moves that centre and
   * nothing else — no element is picked, no divider moves — and the handle
   * is drawn as editor chrome. Absent or null: the stage edits elements.
   */
  shadeHandle?: { x: number; y: number; axis: 'x' | 'y' | 'both' } | null;
  /** Where a press or drag put the centre, in frame fractions, clamped to the frame. */
  onPlaceShade?: (x: number, y: number) => void;
}

/**
 * The stage's press. Its moves and its lift are `useDrag`'s, heard on the
 * window: ONE finger moves an element, the wipe or a shade's centre, a second
 * finger is ignored, and Escape puts the element or the divider back.
 */
interface StageHandlers {
  onPointerDown: (e: React.PointerEvent) => void;
}

export function useOverlayStage(params: StageParams): StageHandlers {
  const { videoRef, canvasRef, onSelect, onActivate, onMove } = params;

  // Live refs so the rAF loop and pointer handlers read fresh values without
  // re-subscribing every render.
  const cuesRef = useRef(params.cues);
  const elementsRef = useRef(params.elements);
  const selectedRef = useRef(params.selectedId);
  const guidesRef = useRef(params.guides);
  const lutRef = useRef(params.lut);
  const intensityRef = useRef(params.intensity);
  const interpolationRef = useRef(params.interpolation);
  const themeRef = useRef(params.theme ?? null);
  const shiftRef = useRef(params.timeShift ?? null);
  const scenesRef = useRef(params.scenes);
  const shadesRef = useRef(params.shades);
  const shadeHandleRef = useRef(params.shadeHandle ?? null);
  const onPlaceShadeRef = useRef(params.onPlaceShade);
  const originRef = useRef(params.originSeconds ?? 0);
  const compareRef = useRef(params.compare ?? false);
  const stillRef = useRef(params.still ?? null);
  const stillPassesRef = useRef(params.stillPasses ?? null);
  const splitRef = useRef(0.5);
  cuesRef.current = params.cues;
  elementsRef.current = params.elements;
  selectedRef.current = params.selectedId;
  guidesRef.current = params.guides;
  lutRef.current = params.lut;
  intensityRef.current = params.intensity;
  interpolationRef.current = params.interpolation;
  themeRef.current = params.theme ?? null;
  shiftRef.current = params.timeShift ?? null;
  scenesRef.current = params.scenes;
  shadesRef.current = params.shades;
  shadeHandleRef.current = params.shadeHandle ?? null;
  onPlaceShadeRef.current = params.onPlaceShade;
  originRef.current = params.originSeconds ?? 0;
  compareRef.current = params.compare ?? false;
  stillRef.current = params.still ?? null;
  stillPassesRef.current = params.stillPasses ?? null;

  const needsRedraw = useRef(true);

  /**
   * What the stage is composing over: a decoded still when there is one, else
   * the video's current frame. One reader, so the draw loop, the hit test and
   * the A/B wipe can never disagree about which picture (and which instant) is
   * on screen.
   */
  const readFrame = useCallback((): {
    src: CanvasImageSource;
    w: number;
    h: number;
    t: number;
  } | null => {
    const still = stillRef.current;
    if (still) return { src: still, w: still.width, h: still.height, t: 0 };
    const video = videoRef.current;
    if (!video || !video.videoWidth) return null;
    return {
      src: video,
      w: video.videoWidth,
      h: video.videoHeight,
      t: video.currentTime,
    };
  }, [videoRef]);

  // Lazily-created GPU grader (the same renderer LUT Studio uses). Reused across
  // frames; the LUT texture is only re-uploaded when the LUT changes.
  const graderRef = useRef<{
    renderer: LutRenderer;
    canvas: HTMLCanvasElement | OffscreenCanvas;
  } | null>(null);
  const graderTried = useRef(false);

  const ensureGrader = useCallback(() => {
    if (graderRef.current) return graderRef.current;
    if (graderTried.current) return null; // already failed (no WebGL2)
    graderTried.current = true;
    const canvas: HTMLCanvasElement | OffscreenCanvas =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(1, 1)
        : document.createElement('canvas');
    const renderer = createLutRenderer(canvas);
    if (!renderer) return null;
    // A renderer built after a lost context gets the look at once — the
    // look effect below only runs when the look CHANGES.
    const look = lookRef.current;
    if (look.lut) {
      renderer.setLut(look.lut);
      renderer.setIntensity(look.intensity);
      if (look.interpolation) renderer.setInterpolation(look.interpolation);
    }
    graderRef.current = { renderer, canvas };
    // A context the browser takes back — iOS drops WebGL contexts when the
    // app is backgrounded, a desktop under GPU pressure does too — leaves a
    // renderer that draws nothing. The next frame rebuilds it from scratch
    // instead of a graded preview that stays blank until the editor is
    // remounted.
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (graderRef.current?.canvas !== canvas) return;
      graderRef.current.renderer.dispose();
      graderRef.current = null;
      graderTried.current = false;
      needsRedraw.current = true;
    });
    return graderRef.current;
  }, []);
  /** The look last asked for, so a renderer rebuilt after a lost context wears it. */
  const lookRef = useRef<{
    lut: typeof params.lut;
    intensity: number;
    interpolation: typeof params.interpolation;
  }>({ lut: null, intensity: 1, interpolation: undefined });

  // Upload the LUT / intensity / lookup when they change (not per frame), and
  // repaint. The lookup is a live uniform switch: no texture re-upload.
  useEffect(() => {
    lookRef.current = { lut: params.lut, intensity: params.intensity, interpolation: params.interpolation };
    if (params.lut) {
      const r = ensureGrader()?.renderer;
      r?.setLut(params.lut);
      r?.setIntensity(params.intensity);
      if (params.interpolation) r?.setInterpolation(params.interpolation);
    }
    needsRedraw.current = true;
  }, [params.lut, params.intensity, params.interpolation, ensureGrader]);

  // Release GL resources on unmount.
  useEffect(
    () => () => {
      graderRef.current?.renderer.dispose();
      graderRef.current = null;
      passGraderRef.current?.grader.dispose();
      passGraderRef.current = null;
    },
    [],
  );

  /**
   * The still's pass grader, when it carries passes: held for the still, its
   * size, its passes and its look, so a repaint draws the held grade and a
   * new look is swapped in place rather than a new WebGL2 context.
   */
  const passGraderRef = useRef<{ key: string; lut: CubeLut | null; grader: HeldGrader } | null>(null);
  /** The still the held pass grade was taken from. */
  const stillGradedRef = useRef<ImageBitmap | null>(null);
  const passGraderFor = useCallback(
    (still: ImageBitmap, w: number, h: number, lut: CubeLut | null): HeldGrader | null => {
      const wanted = stillPassesRef.current;
      const cur = passGraderRef.current;
      if (!wanted) {
        cur?.grader.dispose();
        passGraderRef.current = null;
        return null;
      }
      const key = `${wanted.key}|${w}x${h}`;
      if (cur && cur.key === key && stillGradedRef.current === still) {
        if (cur.lut !== lut && cur.grader.setLut) {
          cur.grader.setLut(lut);
          cur.lut = lut;
        }
        return cur.grader;
      }
      cur?.grader.dispose();
      const { pre, passes } = wanted.at(w, h);
      const grader = holdGrades(makeFrameGrader(lut as CubeLut, w, h, intensityRef.current, passes, pre));
      passGraderRef.current = { key, lut, grader };
      stillGradedRef.current = still;
      return grader;
    },
    [],
  );
  // Where a press landed, in CSS pixels, and on what — so a release can tell
  // a tap from a drag without the drag state having to survive the release.
  const press = useRef<{ id: string; x: number; y: number } | null>(null);
  const drag = useRef<{
    id: string;
    startPx: number;
    startPy: number;
    startX: number;
    startY: number;
  } | null>(null);

  // Any edit to elements/selection (or an external redraw signal, e.g. fonts
  // finished loading) should trigger a repaint, even while paused. `cues`
  // belongs here too: correcting a clip's cadence hands down a re-derived cue
  // list with the same clip on screen, and without a repaint the canvas would
  // keep the old speeds while the inspector already shows the new ones — and
  // the autosaved thumbnail would bake the stale frame.
  useEffect(() => {
    needsRedraw.current = true;
  }, [
    params.elements,
    params.selectedId,
    params.redrawSignal,
    params.guides,
    params.theme,
    params.timeShift,
    params.scenes,
    params.shades,
    // The placing handle is chrome, and moves with the centre it marks.
    params.shadeHandle?.x,
    params.shadeHandle?.y,
    params.shadeHandle?.axis,
    params.originSeconds,
    params.compare,
    params.cues,
    // A still never announces itself the way a video's `seeked`/`loadeddata`
    // do: swapping the decoded picture IS the only signal there is.
    params.still,
    params.stillPasses?.key,
  ]);

  // Composite + (optional) selection outline. Returns false if not ready.
  const drawFrame = useCallback((): boolean => {
    const canvas = canvasRef.current;
    const frame = readFrame();
    if (!canvas || !frame) return false;
    // Not the media's own density: the stage's pixel budget (`stage-size.ts`).
    // A clip is inside it and unchanged; a 48-megapixel still is not, and drawn
    // at its own size it costs a 194 MB canvas plus, with a LUT on, a texture
    // and a drawing buffer of the same size — which is the whole of an
    // iPhone's budget. Everything below reads the CANVAS's size, so the
    // overlays, the hit test and the wipe all follow it.
    const stage = stageFrameSize(frame.w, frame.h, stageBudget());
    if (canvas.width !== stage.w) canvas.width = stage.w;
    if (canvas.height !== stage.h) canvas.height = stage.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const vw = canvas.width;
    const vh = canvas.height;
    // Source pixels per stage pixel: 1 for anything inside the budget.
    const density = vw > 0 ? frame.w / vw : 1;
    const cue = findCue(cuesRef.current, frame.t);

    // Grade through the LUT first (if any), so the preview matches the export;
    // the <video> frame (like a bitmap decoded `from-image`) is already
    // display-oriented, as the export's output is.
    const lut = lutRef.current;
    let source: CanvasImageSource = frame.src;
    const still = stillRef.current;
    const held = still ? passGraderFor(still, vw, vh, lut) : null;
    if (held && still) {
      // A still carrying passes: graded once through its own pass grader and
      // drawn from the held copy until the still, its size, its passes or its
      // look change. A frame past the budget is scaled into the stage first,
      // as below, so the grader takes the stage's size.
      let graded: CanvasImageSource = still;
      if (density > 1) {
        ctx.drawImage(still, 0, 0, vw, vh);
        graded = canvas;
      }
      source = held.render(graded);
    } else if (lut) {
      let g = graderRef.current;
      if (!g) {
        g = ensureGrader();
        g?.renderer.setLut(lut);
        g?.renderer.setIntensity(intensityRef.current);
        if (interpolationRef.current) {
          g?.renderer.setInterpolation(interpolationRef.current);
        }
      }
      if (g) {
        // What the grader uploads. A frame inside the budget goes straight to
        // the texture — that is the fast path, and the one a <video> wants.
        // A bigger one is scaled into the stage canvas first and uploaded from
        // there, so the texture is the stage's size and not the media's: a
        // 48-megapixel photograph uploaded whole is 194 MB of GPU memory, and
        // past `MAX_TEXTURE_SIZE` on an older phone it is not uploadable at
        // all. Handing over the canvas keeps the picture the right way up on
        // its own: `UNPACK_FLIP_Y_WEBGL` applies to a canvas, which is exactly
        // what the shader's ImageBitmap compensation expects (`lut-gl.ts`).
        let graded: CanvasImageSource = frame.src;
        if (density > 1) {
          ctx.drawImage(frame.src, 0, 0, vw, vh);
          graded = canvas;
        }
        g.renderer.resize(vw, vh);
        g.renderer.draw(graded as TexImageSource);
        source = g.canvas;
      }
    }
    ctx.drawImage(source, 0, 0, vw, vh);
    drawOverlays(ctx, elementsRef.current, cue, vw, vh, {
      theme: themeRef.current,
      timeShift: shiftRef.current,
      cues: cuesRef.current,
      timeSeconds: frame.t,
      scenes: scenesRef.current,
      shades: shadesRef.current,
      originSeconds: originRef.current,
      // The selected element is drawn even outside its window, ghosted: a
      // title that lives in the first three seconds must stay reachable with
      // the playhead anywhere else. Editor-only — no export sets this.
      ghostId: selectedRef.current,
    });

    // A/B wipe (editor-only): the ORIGINAL frame covers the left of the
    // divider, so the composite (LUT + overlays) reads as the "after".
    if (compareRef.current) {
      const splitX = Math.round(splitRef.current * vw);
      if (splitX > 0) {
        // The source rectangle is in the MEDIA's pixels, the destination in
        // the stage's: they are the same number only while the frame is inside
        // the budget, so the cut has to be converted or a scaled-down still
        // would show the left tenth of itself blown across the divider.
        ctx.drawImage(
          frame.src,
          0,
          0,
          Math.min(frame.w, Math.round(splitX * density)),
          frame.h,
          0,
          0,
          splitX,
          vh,
        );
      }
      ctx.save();
      ctx.fillStyle = '#d9442a';
      const lw = Math.max(2, vh * 0.004);
      ctx.fillRect(splitX - lw / 2, 0, lw, vh);
      const r = Math.max(8, vh * 0.02);
      ctx.beginPath();
      ctx.arc(splitX, vh / 2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${r}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⇄', splitX, vh / 2);
      ctx.restore();
    }

    // Editor-only guides, painted over the composite (never via drawOverlays,
    // so they stay out of the export).
    drawGuides(ctx, guidesRef.current, vw, vh);

    // A shade's centre being placed: its line (a band) or its cross (a
    // radial), in the selection's ink — chrome, never in an export.
    const handle = shadeHandleRef.current;
    if (handle) drawShadeHandle(ctx, handle, vw, vh);

    const sel = selectedRef.current;
    // Only the selected element is measured: a box depends on its element
    // alone, and measuring the whole list laid every title out a second time
    // on every repaint — every played frame — just to outline one of them.
    const selEl = sel ? elementsRef.current.find((e) => e.id === sel) : undefined;
    if (sel && selEl) {
      const boxes = measureOverlays(ctx, [selEl], cue, vw, vh, {
        theme: themeRef.current,
        timeShift: shiftRef.current,
        scenes: scenesRef.current,
        originSeconds: originRef.current,
        timeSeconds: frame.t,
        ghostId: sel,
      });
      const box = boxForId(boxes, sel);
      if (box) {
        ctx.save();
        ctx.strokeStyle = '#d9442a';
        ctx.lineWidth = Math.max(1.5, vh * 0.003);
        ctx.setLineDash([vh * 0.012, vh * 0.012]);
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.restore();
      }
    }
    return true;
  }, [canvasRef, readFrame, ensureGrader]);

  // The render loop. rAF (not rVFC) so paused edits repaint too; it skips the
  // 4K composite when idle and clean — and, while playing, when the video has
  // not advanced since the last paint: a 24 or 30 fps clip on a 60 Hz screen
  // (120 on a phone) used to composite the whole frame two to five times per
  // real frame, each pass uploading it to the GPU for the look and reading
  // it back, for a picture identical to the one already on the canvas.
  useEffect(() => {
    const video = videoRef.current;
    needsRedraw.current = true;
    let painted = -1;

    let raf = 0;
    const loop = () => {
      const v = videoRef.current;
      // A still is never "playing": it repaints on an edit and stays put,
      // which is what keeps a 45-megapixel canvas off the rAF treadmill.
      const playing = !stillRef.current && !!v && !v.paused && !v.ended;
      const at = v ? v.currentTime : -1;
      if ((playing && at !== painted) || needsRedraw.current) {
        if (drawFrame()) {
          needsRedraw.current = false;
          painted = at;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const markDirty = () => {
      needsRedraw.current = true;
    };
    video?.addEventListener('seeked', markDirty);
    video?.addEventListener('loadeddata', markDirty);
    video?.addEventListener('timeupdate', markDirty);

    return () => {
      cancelAnimationFrame(raf);
      video?.removeEventListener('seeked', markDirty);
      video?.removeEventListener('loadeddata', markDirty);
      video?.removeEventListener('timeupdate', markDirty);
    };
  }, [videoRef, drawFrame, params.resetKey]);

  // Map a pointer event to video-pixel coordinates on the canvas.
  const toVideoPixels = useCallback(
    (e: { clientX: number; clientY: number }): { px: number; py: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      return {
        px: (e.clientX - rect.left) * (canvas.width / rect.width),
        py: (e.clientY - rect.top) * (canvas.height / rect.height),
      };
    },
    [canvasRef],
  );

  /** Hands the placed centre under a canvas point to the editor. */
  const placeShadeAt = useCallback(
    (px: number, py: number) => {
      const canvas = canvasRef.current;
      const write = onPlaceShadeRef.current;
      if (!canvas || !write || !shadeHandleRef.current) return;
      write(Math.min(1, Math.max(0, px / canvas.width)), Math.min(1, Math.max(0, py / canvas.height)));
    },
    [canvasRef],
  );

  /** Where the pointer is now, for the drag in hand. */
  const dragTo = useCallback(
    (e: PointerEvent) => {
      const d = drag.current;
      const canvas = canvasRef.current;
      const pt = toVideoPixels(e);
      if (!d || !canvas || !pt) return;
      if (d.id === SHADE_DRAG) {
        placeShadeAt(pt.px, pt.py);
        return;
      }
      if (d.id === '__wipe__') {
        splitRef.current = Math.min(1, Math.max(0, pt.px / canvas.width));
        needsRedraw.current = true;
        return;
      }
      const rawX = Math.min(1, Math.max(0, d.startX + (pt.px - d.startPx) / canvas.width));
      const rawY = Math.min(1, Math.max(0, d.startY + (pt.py - d.startPy) / canvas.height));
      // Hold Alt to bypass snapping for fine placement. With grid-snap on, snap
      // the anchor to the grid lines; otherwise keep the light edge/center snap.
      const grid = guidesRef.current.grid;
      let nx = rawX;
      let ny = rawY;
      if (!e.altKey) {
        if (grid.snap) {
          nx = snapToGrid(rawX, grid.cols);
          ny = snapToGrid(rawY, grid.rows);
        } else {
          nx = snap(rawX);
          ny = snap(rawY);
        }
      }
      onMove(d.id, nx, ny);
    },
    [canvasRef, toVideoPixels, onMove, placeShadeAt],
  );

  // One finger at a time (`frontend.md`, «A drag goes through useDrag»): a
  // second one used to take the drag over mid-way, and any finger's lift
  // ended it. Its slop (4 px) is the tap the release tells from a drag.
  // `begin` and `active` are stable: the press handler stays one function.
  const { begin: follow, active: following } = useDrag({
    onMove: ({ event }) => dragTo(event),
    onEnd: ({ reason, travelled }) => {
      const p = press.current;
      press.current = null;
      drag.current = null;
      if (p && reason === 'up' && !travelled) onActivate?.(p.id);
    },
    onCancel: () => {
      // Escape: the element or the divider where the press found it. A
      // shade's centre has no start here to go back to; it stays.
      const d = drag.current;
      press.current = null;
      drag.current = null;
      if (!d) return;
      if (d.id === '__wipe__') {
        splitRef.current = d.startX;
        needsRedraw.current = true;
      } else if (d.id !== SHADE_DRAG) onMove(d.id, d.startX, d.startY);
    },
  });

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      // A second finger on the stage is no new press.
      if (following()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const canvas = canvasRef.current;
      const frame = readFrame();
      const pt = toVideoPixels(e);
      if (!canvas || !frame || !pt) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Placing a shade's centre takes the whole picture, ahead of the
      // compare divider and the elements: the author asked for it, and a
      // press that selected a title instead would read as placing not working.
      if (shadeHandleRef.current && onPlaceShadeRef.current) {
        e.preventDefault();
        drag.current = { id: SHADE_DRAG, startPx: pt.px, startPy: pt.py, startX: 0, startY: 0 };
        follow(e);
        placeShadeAt(pt.px, pt.py);
        return;
      }

      if (compareRef.current) {
        // Compare mode: any drag moves the wipe divider.
        const was = splitRef.current;
        splitRef.current = Math.min(1, Math.max(0, pt.px / canvas.width));
        needsRedraw.current = true;
        drag.current = {
          id: '__wipe__',
          startPx: pt.px,
          startPy: pt.py,
          startX: was,
          startY: 0,
        };
        follow(e);
        return;
      }

      const cue = findCue(cuesRef.current, frame.t);
      const boxes = measureOverlays(ctx, elementsRef.current, cue, canvas.width, canvas.height, {
        theme: themeRef.current,
        timeShift: shiftRef.current,
        scenes: scenesRef.current,
        originSeconds: originRef.current,
        timeSeconds: frame.t,
        ghostId: selectedRef.current,
      });
      const id = hitTest(boxes, pt.px, pt.py);
      onSelect(id);
      press.current = id ? { id, x: e.clientX, y: e.clientY } : null;

      if (id) {
        const el = elementsRef.current.find((x) => x.id === id);
        if (el) {
          drag.current = {
            id,
            startPx: pt.px,
            startPy: pt.py,
            startX: el.x,
            startY: el.y,
          };
        }
        // A press on an element is followed even when it is not moved, so its
        // release can be told a tap.
        follow(e);
      }
    },
    [canvasRef, readFrame, toVideoPixels, onSelect, placeShadeAt, follow, following],
  );

  return { onPointerDown };
}

/** The drag id a shade's centre moves under — never an element's. */
const SHADE_DRAG = '__shade__';

/**
 * The placing handle: a dashed line across the frame on a band's centre line,
 * or a cross in a ring on a radial's centre. Drawn twice, ink then paper, so
 * it reads over a white sky and a black coat alike.
 */
function drawShadeHandle(
  ctx: CanvasRenderingContext2D,
  handle: { x: number; y: number; axis: 'x' | 'y' | 'both' },
  vw: number,
  vh: number,
): void {
  const x = handle.x * vw;
  const y = handle.y * vh;
  const unit = Math.max(1, Math.min(vw, vh) * 0.003);
  ctx.save();
  for (const [colour, width, dash] of [
    ['rgba(0,0,0,0.55)', unit * 3, []],
    ['#d9442a', unit * 1.5, [unit * 6, unit * 4]],
  ] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.setLineDash([...dash]);
    ctx.beginPath();
    if (handle.axis === 'y') {
      ctx.moveTo(0, y);
      ctx.lineTo(vw, y);
    } else if (handle.axis === 'x') {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, vh);
    } else {
      const r = unit * 10;
      ctx.moveTo(x - r * 1.6, y);
      ctx.lineTo(x + r * 1.6, y);
      ctx.moveTo(x, y - r * 1.6);
      ctx.lineTo(x, y + r * 1.6);
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.stroke();
  }
  ctx.restore();
}


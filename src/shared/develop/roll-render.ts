/**
 * The still export a roll makes: ONE picture, decoded at its own density,
 * graded whole (develop → look → output, the one cube), then its crop drawn at
 * the source's own density (`deliveredLayout`: the zone, never blown up to an
 * aspect box) through `drawFramed` — crop, straighten and flip, the same
 * transform the crop stage drew with — on its border's canvas
 * (`border-paint.ts`), and encoded as a JPEG at the roll's quality.
 *
 * The seam `docs/develop-tool.md` §6 named ("a still export that takes a
 * framing"): it lives here over `drawFramed` rather than on
 * `exportPhotoVariant`, which composes overlays for a Studio variant sized by
 * the SHORT side and has no caller passing a framing yet. Grading before the
 * crop is the existing rule (`photo-frame.ts`): grading the cropped frame
 * would give a different result at every output size.
 *
 * Memory: a 48 MP still is decoded whole here, one at a time, and closed
 * before the next — the open item in `MEMORY.md` about big photographs
 * applies, and is accepted for a delivery.
 */

import type { ProfileRequest } from '../raw/dng-color';
import { isSilentTexture, type FilmTexture } from '../film/film-texture';
import type { CubeLut } from '../lib/cube-parser';
import { makeFrameGrader } from '../lut/frame-grader';
import type { Keystone } from '../render/geometry';
import type { LensCorrection, LensProfileTerms } from '../render/lens';
import { hasGeometry } from '../render/picture-geometry';
import { drawingLayers, subjectLayersForRender, type AdjustLayer } from './layer';
import { needsSubjectRasters, resolveSubjectRasters } from './subject-rasters';
import { segmentationView } from './segment-view';
import type { BrushRaster } from '../render/brush-raster';
import { DEFAULT_FRAMING, type Framing } from '../media/framing';
import { fitPhotoForRender } from '../media/photo-frame';
import { decodeStill, stillSize } from '../media/still-decode';
import { loadClipMeta } from '../media/video-metadata';
import { isClipName } from '../library/assets';
import { decodeRaw } from '../raw/raw-decoder';
import { rawDecodeCap, rawDecodeEdge } from '../raw/raw-budget';
import { deviceClass } from '../lib/device-class';
import { isDefaultDetail, type DetailSettings } from '../render/detail';
import type { Patch } from '../render/repair';
import { getDitherPreference } from '../render/graph';
import { maxRenderSize } from '../render/graph-grader';
import { pictureAspectRatio } from './crop-aspect';
import { drawDelivered } from './border-paint';
import type { RollBorder } from './border-layout';
import { deliveredLayout, type PictureSize } from './roll-export';
import { decodeEdgeFor, longEdgeFor, type ExportFormat, type ExportTarget } from './export-targets';
import { bytesFromCodes16, codes16FromBytes, compositeBytesOver, resampleHalfInto, snapRect } from './deliver-half';
import { encodePng16 } from '../media/png-write';
import { toHalf, type HalfImage } from '../render/half-image';
import type { ExportExif } from '../exif/stamp-exif';
import { iccFor } from '../exif/icc-p3';
import { canvasColorSpace, type Gamut, type GamutChoice } from '../colour/gamut';
import { layersInGamut } from './layer';
import { OUTPUT_SHARPEN_AMOUNT, sharpenBands } from './output-sharpen';
import { watermarkLayout, type Watermark } from './watermark';
import type { GainField } from '../render/gain-map';
import type { CameraWarp } from '../render/camera-warp';
import { encodeUltraHdr, type UltraHdrResult } from '../hdr/ultra-hdr-export';
import type { PostCropVignette } from '../render/post-vignette';
import { picturePasses } from './picture-passes';

export interface RollRenderOptions {
  /** The run's cancel: a RAW's decode drops its turn on it (the render is one draw and never looks). */
  signal?: AbortSignal;
  framing: Framing | null;
  aspect: string;
  /** The canvas round the crop (`border-layout.ts`), or null for the crop alone. */
  border: RollBorder | null;
  /**
   * The picture's own cube — its develop under its own look — or null as shot.
   * Its GAMUT is the delivery's (`CubeLut.gamut`, `docs/display-p3.md`): a
   * cube composed for Display P3 has its RAW decoded into P3, its files drawn
   * on P3 canvases and tagged with the P3 profile. The caller decides it, by
   * the develop it bakes the cube from (`withGamut`), and never with `hdr`.
   */
  lut: CubeLut | null;
  /**
   * Where the file goes, at what size and quality — one or more
   * (`export-targets.ts`). The picture is decoded and graded ONCE; each
   * target is a cut, a resize, a sharpen and an encode of that one render.
   */
  targets: readonly DeliverTarget[];
  /**
   * The watermark for this picture — its line already resolved against the
   * identity and the capture — drawn on the targets that ask for it. Null
   * or an empty line draws nothing.
   */
  watermark?: { text: string; style: Watermark } | null;
  /**
   * The perspective correction, warped in BEFORE the crop frames the result —
   * the stage's own order, so the file is what was on screen.
   */
  keystone?: Keystone | null;
  /** The lens correction, warped in BEFORE the keystone — `picture-geometry.ts`. */
  lens?: LensCorrection | null;
  /** The lens's measured profile where it applies — `lens/lens-profile.ts`, `profileInEffect`. */
  lensProfile?: LensProfileTerms | null;
  /** Adjustment layers, bottom to top, applied after the look — `layer-render.ts`. */
  layers?: readonly AdjustLayer[] | null;
  /** Denoise, defringe, sharpen — `render/detail.ts`; kernels in the decode's own pixels. */
  detail?: DetailSettings | null;
  /** Heal and clone patches — `render/repair.ts`; drawn first, on the source. */
  repair?: readonly Patch[] | null;
  /** The post-crop vignette — `render/post-vignette.ts`, shaped in the frame `framing` + `aspect` cut. */
  vignette?: PostCropVignette | null;
  /**
   * The roll's film TEXTURE — grain and halation — drawn by ONE node LAST
   * (`render-film.md`). At the density the picture is GRADED at, which is the
   * source's or the GPU's cap: a grain cell is a fraction of the frame's
   * height, so the delivery's own resample lands it exactly where the stage
   * showed it. The HDR rendition takes the same texture, or its gain map
   * would be measured against a picture with no grain in it.
   */
  film?: FilmTexture | null;
  /**
   * Deliver from the SENSOR's data (`DevelopSettings.base: 'raw'`): the RAW
   * to decode and the gain the develop stores, which `lut` already carries.
   * Decoded whole, or at half size when the half still has twice the long
   * edge asked for (a crop may keep a fraction of the frame). The file passed
   * beside it is then only what the picture IS; nothing of it is decoded.
   */
  /** The sensor to develop from, its stored gain, and the camera profile its decode folds in (`decodeProfileOf`). */
  raw?: { file: File; gain: number; profile?: ProfileRequest } | null;
  /**
   * How many times the asked long edge a RAW's half-size decode must still
   * hold to be taken: 2 by default, the margin a crop may need; 1 for a
   * picture delivered whole (a print), which never crops — else a 2048 px
   * print decodes all 36 megapixels of a DJI sensor (`sensor-outside-develop.md`).
   */
  rawMargin?: number;
  /**
   * The camera's own calibration to apply to that RAW (`raw/calibration.ts`),
   * at the rung the picture stands on — or the top one the file can reach,
   * which is what an export climbs to. Read only on the RAW path: a render or
   * a proxy has already had it applied by the camera, and applying it twice
   * would lift the corners into white.
   */
  calibration?: { gain: GainField | null; warp: CameraWarp | null } | null;
  /**
   * Deliver an Ultra HDR JPEG: `lut` is the picture's cube developed `stops`
   * DARKER — the same numbers with the exposure lowered — which is where the
   * sensor's highlights above the SDR white are still readable
   * (`shared/hdr/gain-map.ts`, `hdrRendition`). The picture is rendered
   * twice, framed the same, and the two become the base and the map.
   */
  hdr?: { lut: CubeLut | null; stops: number } | null;
  /**
   * The delivered JPEG's metadata, applied HERE and not after: an Ultra HDR
   * file is the base JPEG plus segments whose offsets count from the base's
   * own bytes, so a segment inserted afterwards (an EXIF block) shifts the
   * gain map out from under its MPF entry. The stamp is given the SDR base
   * and the delivered size, and runs before the container is written.
   */
  stamp?: ((jpeg: Blob, delivered: PictureSize) => Promise<Blob>) | null;
  /** Called once, before the model is asked for this picture's subjects — the run's progress line says so. */
  onSubjects?: (() => void) | null;
  /**
   * The metadata a 16-bit PNG carries, for its delivered size — the same
   * block, packet and profile `stamp` writes into a JPEG, as chunks
   * (`png-write.ts`). A run that stamps passes both; a PNG target with
   * neither leaves bare.
   */
  exifFor?: ((delivered: PictureSize) => ExportExif) | null;
}

/** What `deliver` needs of a target: its size, its quality, its screen sharpening, its format. */
export type DeliverTarget = Pick<ExportTarget, 'size' | 'quality' | 'sharpen'> & { watermark?: boolean; format?: ExportFormat };

/** One target's file. */
export interface RollOutput {
  blob: Blob;
  width: number;
  height: number;
  hdr: Pick<UltraHdrResult, 'ultra' | 'headroom' | 'checked' | 'reason'> | null;
  /** What was written — a target asking for a 16-bit PNG this device could not make left a JPEG, said in `note`. */
  format: ExportFormat;
  /** The gamut the file's pixels and profile are in: `'p3'`, or null for sRGB. */
  gamut: Gamut | null;
  /** Why the file is not what the target asked, when it is not. */
  note: string | null;
}

export interface RollRendered {
  /**
   * Every target's file, in the targets' order. The fields below repeat the
   * FIRST one's, which is what a run reports about the picture.
   */
  outputs: RollOutput[];
  blob: Blob;
  /** What the HDR delivery came to, when one was asked — `ultra` false means the plain JPEG left, with the reason. */
  hdr: Pick<UltraHdrResult, 'ultra' | 'headroom' | 'checked' | 'reason'> | null;
  width: number;
  height: number;
  /** The decoded source's own size — what the frame was cut from. */
  source: PictureSize;
  /** The gamut every file of this picture left in — its cube's (`CubeLut.gamut`); null for sRGB. */
  gamut: Gamut | null;
  /**
   * The density the picture was really graded and cut at: `source`, unless
   * the GPU could not take it whole (`fitPhotoForRender`), in which case it
   * is smaller and the caller says so — a delivery must never claim pixels it
   * resampled away.
   */
  gradedAt: PictureSize;
  /**
   * The file's own pixels — the sensor's on the RAW path — and which limit the
   * decode ran into when `source` is smaller than them: the GPU's edge cap,
   * or a phone's own ceiling (`raw-budget.ts`). Null when the picture was
   * decoded to what was asked.
   */
  sensor: PictureSize | null;
  capped: 'device' | 'gpu' | null;
  /**
   * The subject masks this delivery asked the model for, and how many it
   * answered (`subject-rasters.ts`). A layer left unanswered draws nothing in
   * the file, and the run says which picture lost one.
   */
  subjects?: { asked: number; resolved: number };
}

// The pass chain lives in its own module so a host that only DRAWS a
// picture (Trips, the Studio — item 34) does not take the export with it.
export { picturePasses, type PassSettings, type PicturePasses } from './picture-passes';

/** The subjects of a delivery, segmented on `image`, and the count the run reports. */
async function segmentFor(
  opts: RollRenderOptions,
  image: () => TexImageSource,
): Promise<{ rasters: Map<string, BrushRaster> | null; subjects: { asked: number; resolved: number } }> {
  if (!needsSubjectRasters(opts.layers)) return { rasters: null, subjects: { asked: 0, resolved: 0 } };
  opts.onSubjects?.();
  const rasters = await resolveSubjectRasters(opts.layers, image());
  return { rasters, subjects: { asked: subjectLayersForRender(opts.layers).length, resolved: rasters.size } };
}

/** A measured picture: the pixels, and whether they are a RAW's own render. */
export interface MeasuredPicture extends PictureSize {
  /**
   * True when what was measured is the JPEG the camera wrote inside a RAW
   * rather than the file's own pixels — `decodeStill`'s answer for a RAW, which
   * is the ONLY thing a browser can draw of a DNG. A delivery plan that says
   * `File 8064 px` over a 960 px render would be lying about the one number
   * the plan is for.
   */
  viaRawPreview: boolean;
}

/**
 * The picture's own pixel size, read from its HEADER (`stillSize`) — never a
 * decode: it used to decode the whole picture to read two numbers, once per
 * open picture for the *Delivers* row and once more per picture of an export,
 * right before the render decoded it again. Upright, exactly as
 * `renderRollPicture` will decode it: the delivery plan is drawn from this
 * size, and a portrait measured sideways would plan a crop the render then
 * cuts from the other axis. A RAW is measured by the render inside it, the
 * only thing a browser draws of a DNG. Null when nothing reads it.
 */
export async function measurePicture(file: File): Promise<MeasuredPicture | null> {
  // A CLIP is measured by its element — `videoWidth`/`videoHeight`, the
  // display size the browser already turned upright — and nothing is decoded
  // past its metadata (`loadClipMeta`, no thumbnail).
  if (isClipName(file.name) || file.type.startsWith('video/')) {
    try {
      const meta = await loadClipMeta(file, { thumbnail: false });
      return meta.width > 0 && meta.height > 0 ? { width: meta.width, height: meta.height, viaRawPreview: false } : null;
    } catch {
      return null;
    }
  }
  const size = await stillSize(file);
  return size ? { width: size.width, height: size.height, viaRawPreview: size.viaRawPreview } : null;
}

export async function renderRollPicture(file: File, asked: RollRenderOptions): Promise<RollRendered> {
  // A layer's develop is told the gamut the picture's numbers are in, once, here.
  const gamut = deliveryGamut(asked);
  const opts = gamut ? { ...asked, layers: layersInGamut(asked.layers, gamut) } : asked;
  if (opts.raw) return renderFromRaw(opts.raw, opts);
  // Decoded at what this device delivers from (`exportEdge`'s arithmetic): the GPU's cap on
  // a computer — the file whole, as before — and on a phone the ceiling a RAW
  // already obeys, since a 48-megapixel JPEG graded whole is ~1.6 GB there. A
  // picture decoded under its own pixels says so in the run, like a RAW.
  const klass = deviceClass();
  const gpuMax = maxRenderSize();
  const { bitmap, natural } = await decodeStill(file, { maxEdge: rawDecodeEdge('export', klass, gpuMax) });
  const naturalEdge = Math.max(natural.width, natural.height);
  const shrunk = naturalEdge > Math.max(bitmap.width, bitmap.height);
  const capped = shrunk ? rawDecodeCap(naturalEdge, 'export', klass, gpuMax) : null;
  try {
    const source = { width: bitmap.width, height: bitmap.height };
    // The warps run at SOURCE density, with the look, before `drawFramed` cuts
    // the frame — a keystone resampled after the crop would be resampling a
    // resample. Their ORDER is `picture-geometry.ts`'s to state, once, so this
    // and the stage cannot drift. And geometry with no look still needs the
    // GPU, so the grader is built for either.
    const ar = source.width / source.height;
    const stack = drawingLayers(opts.layers);
    const patches = opts.repair ?? [];
    const needsGpu =
      Boolean(opts.lut) ||
      hasGeometry(opts) ||
      stack.length > 0 ||
      !isDefaultDetail(opts.detail) ||
      Boolean(opts.vignette?.amount) ||
      patches.length > 0 ||
      !isSilentTexture(opts.film);
    // "Source density" stops at the GPU's own edge cap: a picture past it is
    // fitted first, and the size it was really graded at is reported.
    const fit = needsGpu ? await fitPhotoForRender(bitmap) : null;
    const gradedAt = fit ? { width: fit.width, height: fit.height } : source;
    // The subjects, segmented on the picture being delivered — an export
    // built without them dropped every Subject layer from the file.
    // Shown the picture as its GEOMETRY bends it — the frame the author tapped
    // in and the layer pass samples (`segment-view.ts`).
    const { rasters, subjects } = await segmentFor(opts, () => segmentationView(bitmap, source, opts));
    // Kernels are in the SOURCE's pixels: a picture fitted to the GPU's cap
    // scales them, exactly as the stage does.
    // Kernels are stated in the FILE's pixels, as on the stage and in the RAW
    // branch below: a decode the export edge capped must not sharpen harder.
    const scale = gradedAt.width / (natural.width || source.width);
    const chain = picturePasses(opts, ar, scale, rasters, false);
    const grader = needsGpu && fit
      ? makeFrameGrader(opts.lut as CubeLut, fit.width, fit.height, 1, chain.passes, chain.pre, opts.film ?? null)
      : null;
    // The darker render for the gain map takes a grader of its own with a
    // fresh chain: a pass holds textures on the context it first drew on.
    const dark = opts.hdr && fit ? picturePasses(opts, ar, scale, rasters, false) : null;
    const darkGrader = opts.hdr && fit && dark
      ? makeFrameGrader(opts.hdr.lut as CubeLut, fit.width, fit.height, 1, dark.passes, dark.pre, opts.film ?? null)
      : null;
    try {
      const graded = grader && fit ? grader.render(fit.image) : bitmap;
      const darker = darkGrader && fit ? copyOf(darkGrader.render(fit.image)) : null;
      // The 16-bit picture, read off the chain's float buffers AFTER the 8-bit
      // render (the graph's targets are its own; a read-back draws the chain
      // again, whole) — only where a target asks for it.
      const half = wantsHalf(opts) ? (grader && fit ? grader.renderHalf(fit.image) : halfOfBitmap(bitmap)) : null;
      return { ...(await deliver(graded, source, gradedAt, opts, darker, half)), subjects, ...(capped ? { sensor: natural, capped } : {}) };
    } finally {
      grader?.dispose();
      darkGrader?.dispose();
      fit?.release();
    }
  } finally {
    bitmap.close();
  }
}

/**
 * The RAW path: the sensor's data decoded at the size the delivery needs
 * and within what the GPU takes, graded through the picture's own cube (its
 * measured gain and its numbers are IN it) and the same passes, then cut and
 * bordered exactly as a render is. Decode and delivery agree by construction:
 * both come from `deliver`.
 */
async function renderFromRaw(raw: { file: File; gain: number; profile?: ProfileRequest }, opts: RollRenderOptions): Promise<RollRendered> {
  const klass = deviceClass();
  // Known before the decode only when every target asks a long edge: a short
  // edge, an area or a percentage waits for the picture's own shape.
  const decodeEdge = decodeEdgeFor(opts.targets.map((t) => ({ ...t, name: '', watermark: Boolean(t.watermark), format: t.format ?? 'jpeg' })));
  const gpuMax = maxRenderSize();
  const decoded = await decodeRaw(raw.file, {
    minLongEdge: decodeEdge ? decodeEdge * (opts.rawMargin ?? 2) : null,
    gain: raw.gain,
    profile: raw.profile,
    // Into the gamut the cube's codes are in — never another.
    gamut: deliveryGamut(opts),
    // The GPU's cap and, on a phone, the device's own export ceiling
    // (`raw-budget.ts`): a whole sensor is what a phone's tab dies of.
    maxEdge: rawDecodeEdge('export', klass, gpuMax),
    // Under the run's own task, which names the picture; the run's cancel
    // drops this decode's turn.
    signal: opts.signal,
    quiet: true,
    // The 2D as-shot picture is the stage's; a delivery grades the half image
    // and never draws it — four bytes a pixel not made.
    withBytes: false,
  });
  const source = { width: decoded.width, height: decoded.height };
  const sensor = { width: decoded.sourceWidth, height: decoded.sourceHeight };
  // Fewer pixels than the sensor has, and not because the delivery asked for
  // fewer (a long edge the half still covers twice over): one of the two
  // limits was met, and the run says which.
  const sensorEdge = Math.max(sensor.width, sensor.height);
  const decodedEdge = Math.max(source.width, source.height);
  const askedLess = Boolean(decodeEdge) && decodedEdge >= (decodeEdge ?? 0);
  const capped = decodedEdge < sensorEdge && !askedLess ? rawDecodeCap(sensorEdge, 'export', klass, gpuMax) : null;
  const ar = source.width / source.height;
  // A half-float picture is not something the model can be shown: it sees the
  // picture through its own cube, as the author does, and bent by the same
  // geometry — the camera's warp included — rendered once apart, small.
  const { rasters, subjects } = await segmentFor(opts, () =>
    segmentationView(decoded.half, source, withCalibration(opts), opts.lut as CubeLut),
  );
  // The decode may be half the sensor: a kernel stated in sensor pixels scales with it.
  const scale = source.width / decoded.sourceWidth;
  // The shading grid multiplies in the decode's gamut — the cube's (`gain-map-pass.ts`).
  const chain = picturePasses({ ...opts, gamut: deliveryGamut(opts) }, ar, scale, rasters, true);
  // A RAW is never drawn without the GPU: its half-floats have no 2D form,
  // and its develop is never default (the gain alone is a stage).
  const grader = makeFrameGrader(opts.lut as CubeLut, source.width, source.height, 1, chain.passes, chain.pre, opts.film ?? null);
  const dark = opts.hdr ? picturePasses(opts, ar, scale, rasters, true) : null;
  const darkGrader = opts.hdr && dark
    ? makeFrameGrader(opts.hdr.lut as CubeLut, source.width, source.height, 1, dark.passes, dark.pre, opts.film ?? null)
    : null;
  try {
    // Copied out: two graders' canvases are two contexts, but the SDR one is
    // read by `deliver` after the darker has drawn, and a grader's canvas is
    // only its LAST render.
    const darker = darkGrader ? copyOf(darkGrader.render(decoded.half)) : null;
    const graded = grader.render(decoded.half);
    const half = wantsHalf(opts) ? grader.renderHalf(decoded.half) : null;
    return { ...(await deliver(graded, source, source, opts, darker, half)), sensor, capped, subjects };
  } finally {
    grader.dispose();
    darkGrader?.dispose();
  }
}

/**
 * The geometry with the camera's own warp in it. One place, so the HDR
 * rendition cannot be warped differently from the base it is measured
 * against — which would put its gain map a few pixels out at the corners.
 */
function withCalibration(opts: RollRenderOptions) {
  return { ...opts, cameraWarp: opts.calibration?.warp ?? null };
}

/** The gamut a delivery is made in: its cube's. An HDR delivery is sRGB — asked with a wide cube it is a caller's mistake, said. */
function deliveryGamut(opts: Pick<RollRenderOptions, 'lut' | 'hdr'>): Gamut | null {
  const gamut = opts.lut?.gamut ?? null;
  if (gamut && opts.hdr) throw new Error('An Ultra HDR delivery is made in sRGB: bake its cube without a gamut.');
  return gamut;
}

/** A 2D context in the delivery's colour space — the default one for sRGB, to the letter. */
function context2d(canvas: HTMLCanvasElement, gamut: GamutChoice, readsBack: boolean): CanvasRenderingContext2D | null {
  if (gamut !== 'p3') return canvas.getContext('2d', readsBack ? { willReadFrequently: true } : undefined);
  return canvas.getContext('2d', { colorSpace: canvasColorSpace('p3'), ...(readsBack ? { willReadFrequently: true } : {}) });
}

/** Bytes as an `ImageData` of the delivery's colour space: an untagged one is sRGB, and a P3 canvas would convert it. */
function imageDataIn(bytes: Uint8ClampedArray<ArrayBuffer>, width: number, height: number | undefined, gamut: GamutChoice): ImageData {
  if (gamut !== 'p3') return height === undefined ? new ImageData(bytes, width) : new ImageData(bytes, width, height);
  // The constructor refuses an explicit `undefined` height: a band's own is its bytes over its width.
  return new ImageData(bytes, width, height ?? bytes.length / 4 / width, { colorSpace: canvasColorSpace('p3') });
}

/** A grader's canvas copied to a 2D canvas, so a second render cannot replace it. */
function copyOf(image: CanvasImageSource): HTMLCanvasElement {
  const w = 'width' in image && typeof image.width === 'number' ? image.width : 0;
  const h = 'height' in image && typeof image.height === 'number' ? image.height : 0;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not copy the darker render.');
  ctx.drawImage(image, 0, 0);
  return canvas;
}

/**
 * Whether a JPEG target is cut from the FLOAT picture (2026-10-06): one with a
 * size — a reduced copy, Web or Feed — on a device that holds the float
 * picture whole, and outside an HDR delivery, whose gain map is measured
 * against the 8-bit base drawn the old way. Its resize then happens before
 * the one rounding to 8 bits, dithered like the GPU's, instead of after it.
 */
function cutsFromFloat(target: DeliverTarget, opts: Pick<RollRenderOptions, 'hdr'>): boolean {
  return (target.format ?? 'jpeg') === 'jpeg' && target.size !== null && !opts.hdr && deviceClass() !== 'constrained';
}

/**
 * The JPEG quality under which a cut from the float picture rounds PLAINLY:
 * measured on the gate's ramp, a dither at 0.85 does worse than none once the
 * JPEG has quantised it (0.69 code of error against 0.44, `render-core.md`) —
 * and 0.85 is the Web preset's. At 0.9 and up it does better.
 */
const DITHER_MIN_QUALITY = 0.9;

/** Whether any target wants the picture in 16 bits — and this device can hold one whole. */
function wantsHalf(opts: RollRenderOptions): boolean {
  if (deviceClass() === 'constrained') return false;
  return opts.targets.some((t) => t.format === 'png16' || cutsFromFloat(t, opts));
}

/** An 8-bit picture as half-floats — a 16-bit file of a picture nothing graded holds the file's 8 bits, widened. */
function halfOfBitmap(bitmap: ImageBitmap): HalfImage | null {
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0);
  const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  const out = new Uint16Array(bitmap.width * bitmap.height * 3);
  // A half-float of k/255 for each code: the same encoded value the GPU reads.
  const table = new Uint16Array(256);
  for (let k = 0; k < 256; k += 1) table[k] = halfBits(k / 255);
  for (let i = 0, o = 0; i < bitmap.width * bitmap.height; i += 1, o += 3) {
    out[o] = table[data[i * 4]];
    out[o + 1] = table[data[i * 4 + 1]];
    out[o + 2] = table[data[i * 4 + 2]];
  }
  return { kind: 'half', width: bitmap.width, height: bitmap.height, data: out };
}

/** Cut, border and encode a graded picture for every target — the one place the file's frame is made. */
async function deliver(
  graded: CanvasImageSource,
  source: PictureSize,
  gradedAt: PictureSize,
  opts: RollRenderOptions,
  darker: HTMLCanvasElement | null = null,
  half: HalfImage | null = null,
): Promise<RollRendered> {
  if (opts.targets.length === 0) throw new Error('This export has no target.');
  const outputs: RollOutput[] = [];
  for (const target of opts.targets) {
    outputs.push(
      target.format === 'png16'
        ? await deliverPng16(half, graded, source, gradedAt, opts, target)
        : await deliverOne(graded, source, gradedAt, opts, target, darker, half),
    );
  }
  const first = outputs[0];
  return {
    outputs,
    blob: first.blob,
    width: first.width,
    height: first.height,
    source,
    gradedAt,
    gamut: deliveryGamut(opts),
    hdr: first.hdr,
    sensor: null,
    capped: null,
  };
}

async function deliverOne(
  graded: CanvasImageSource,
  source: PictureSize,
  gradedAt: PictureSize,
  opts: RollRenderOptions,
  target: DeliverTarget,
  darker: HTMLCanvasElement | null,
  half: HalfImage | null = null,
): Promise<RollOutput> {
  const ratio = pictureAspectRatio(opts.aspect, source.width, source.height);
  const framing = opts.framing ?? DEFAULT_FRAMING;
  // The target's size read against this picture's own delivered frame.
  const cap = longEdgeFor(target.size, deliveredLayout(source, ratio, opts.framing, opts.border, null).out);
  const { out, layout } = deliveredLayout(source, ratio, opts.framing, opts.border, cap);
  if (out.w <= 0 || out.h <= 0) throw new Error('This picture has no pixels to deliver.');
  const canvas = document.createElement('canvas');
  canvas.width = out.w;
  canvas.height = out.h;
  // The file is drawn in the gamut its cube's codes are in: on a P3 canvas
  // the grader's P3 canvas lands as it is, and `toBlob` encodes P3.
  const gamut = deliveryGamut(opts);
  // A reduced copy is cut from the float picture: read back in this case.
  const fromFloat = Boolean(half) && cap !== null && cutsFromFloat(target, opts);
  const ctx = context2d(canvas, gamut, !(target.sharpen === 'off' && !fromFloat));
  if (!ctx) throw new Error('Could not create a 2D canvas for export.');
  ctx.imageSmoothingQuality = 'high';
  if (fromFloat && half) {
    // The border alone by the one painter, the picture resampled into the
    // crop's rectangle in float (`deliver-half.ts`, the 16-bit PNG's own cut),
    // then rounded to 8 bits ONCE, at this size — with the GPU's dither where
    // the JPEG keeps it.
    const blank = document.createElement('canvas');
    blank.width = 1;
    blank.height = 1;
    drawDelivered(ctx, opts.border?.fill === 'blur' ? graded : blank, gradedAt.width, gradedAt.height, framing, layout, opts.border);
    const codes = codes16FromBytes(ctx.getImageData(0, 0, out.w, out.h).data, out.w, out.h);
    resampleHalfInto(codes, out.w, snapRect(layout, out.w, out.h), half, framing);
    const dither = getDitherPreference() !== 'off' && target.quality >= DITHER_MIN_QUALITY;
    const bytes = bytesFromCodes16(codes, out.w, out.h, dither);
    ctx.putImageData(imageDataIn(bytes, out.w, out.h, gamut), 0, 0);
  } else {
    drawDelivered(ctx, graded, gradedAt.width, gradedAt.height, framing, layout, opts.border);
  }
  // Sharpened for the SCREEN after the resize — the resize is what softened it.
  sharpenCanvas(ctx, out.w, out.h, OUTPUT_SHARPEN_AMOUNT[target.sharpen], gamut);
  // The mark AFTER the sharpening — it is not detail to bring back.
  const mark = target.watermark && opts.watermark?.text ? opts.watermark : null;
  if (mark) drawWatermark(ctx, out.w, out.h, mark.text, mark.style);
  if (darker && opts.hdr) {
    // The darker render, framed, bordered and sharpened the same, so the map
    // lines up with the base pixel for pixel and edge for edge.
    const dark = document.createElement('canvas');
    dark.width = out.w;
    dark.height = out.h;
    const dctx = dark.getContext('2d', target.sharpen === 'off' ? undefined : { willReadFrequently: true });
    if (!dctx) throw new Error('Could not create a 2D canvas for the HDR export.');
    dctx.imageSmoothingQuality = 'high';
    drawDelivered(dctx, darker, gradedAt.width, gradedAt.height, framing, layout, opts.border);
    sharpenCanvas(dctx, out.w, out.h, OUTPUT_SHARPEN_AMOUNT[target.sharpen]);
    // The same mark on the darker half, so the gain map is flat where it is.
    if (mark) drawWatermark(dctx, out.w, out.h, mark.text, mark.style);
    const delivered = { width: out.w, height: out.h };
    const result = await encodeUltraHdr(canvas, dark, opts.hdr.stops, target.quality, opts.stamp ? (b) => opts.stamp!(b, delivered) : null);
    return {
      blob: result.blob,
      width: out.w,
      height: out.h,
      hdr: { ultra: result.ultra, headroom: result.headroom, checked: result.checked, reason: result.reason },
      format: 'jpeg',
      gamut: null,
      note: null,
    };
  }
  const encoded = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', target.quality));
  if (!encoded) throw new Error('The browser could not encode this picture.');
  const blob = opts.stamp ? await opts.stamp(encoded, { width: out.w, height: out.h }) : encoded;
  return { blob, width: out.w, height: out.h, hdr: null, format: 'jpeg', gamut, note: null };
}

/**
 * A target's 16-bit PNG: the frame `deliverOne` makes, cut in FLOAT
 * (`deliver-half.ts`) from the chain's own buffers rather than drawn through
 * an 8-bit canvas. The border is painted by the same painter on a canvas
 * with no picture in it and widened; the picture is resampled into the
 * crop's rectangle at 16 bits; a watermark is drawn on a cleared canvas and
 * laid over by its alpha. No screen sharpening and no gain map: a master.
 * Without a half-float render — a phone, or a GPU that cannot read its
 * float target back — the target's JPEG leaves instead, and says so.
 */
async function deliverPng16(
  half: HalfImage | null,
  graded: CanvasImageSource,
  source: PictureSize,
  gradedAt: PictureSize,
  opts: RollRenderOptions,
  target: DeliverTarget,
): Promise<RollOutput> {
  if (!half) {
    const jpeg = await deliverOne(graded, source, gradedAt, { ...opts, hdr: null }, { ...target, format: 'jpeg', sharpen: 'off' }, null);
    return {
      ...jpeg,
      note: deviceClass() === 'constrained' ? 'a 16-bit PNG is not made on a phone, so its JPEG left' : 'this GPU could not hand its 16-bit picture back, so a JPEG left',
    };
  }
  const ratio = pictureAspectRatio(opts.aspect, source.width, source.height);
  const framing = opts.framing ?? DEFAULT_FRAMING;
  const cap = longEdgeFor(target.size, deliveredLayout(source, ratio, opts.framing, opts.border, null).out);
  const { out, layout } = deliveredLayout(source, ratio, opts.framing, opts.border, cap);
  if (out.w <= 0 || out.h <= 0) throw new Error('This picture has no pixels to deliver.');
  // The border alone, by the one painter, with nothing where the picture goes.
  const canvas = document.createElement('canvas');
  canvas.width = out.w;
  canvas.height = out.h;
  const gamut = deliveryGamut(opts);
  const ctx = context2d(canvas, gamut, true);
  if (!ctx) throw new Error('Could not create a 2D canvas for export.');
  ctx.imageSmoothingQuality = 'high';
  const blank = document.createElement('canvas');
  blank.width = 1;
  blank.height = 1;
  // A blur border is blurred FROM the picture: the graded 8-bit render serves
  // for that, as it does the file's thumbnail — only the crop is in 16 bits.
  drawDelivered(ctx, opts.border?.fill === 'blur' ? graded : blank, gradedAt.width, gradedAt.height, framing, layout, opts.border);
  const codes = codes16FromBytes(ctx.getImageData(0, 0, out.w, out.h).data, out.w, out.h);
  resampleHalfInto(codes, out.w, snapRect(layout, out.w, out.h), half, framing);
  const mark = target.watermark && opts.watermark?.text ? opts.watermark : null;
  if (mark) {
    ctx.clearRect(0, 0, out.w, out.h);
    drawWatermark(ctx, out.w, out.h, mark.text, mark.style);
    compositeBytesOver(codes, out.w, out.h, ctx.getImageData(0, 0, out.w, out.h).data);
  }
  const exif = opts.exifFor ? opts.exifFor({ width: out.w, height: out.h }) : null;
  // The half picture's codes are the cube's own — the profile says which gamut that is.
  const bytes = await encodePng16(codes, out.w, out.h, { exif: exif?.block ?? null, xmp: exif?.xmp ?? null, icc: iccFor(gamut) });
  return { blob: new Blob([bytes as BlobPart], { type: 'image/png' }), width: out.w, height: out.h, hdr: null, format: 'png16', gamut, note: null };
}

/** IEEE binary16 bits of a number in [0,1] — `half-image.ts`'s `toHalf`, named for what it does here. */
function halfBits(v: number): number {
  return toHalf(v);
}

/** The fonts a mark is drawn in: the suite's own sans where the page has it, else the system's. */
const WATERMARK_FONT = '"Space Grotesk", "Helvetica Neue", Helvetica, Arial, sans-serif';

/**
 * One line of text on the file (`watermark.ts`): its tone at its opacity, with
 * a soft shadow of the opposite tone so it reads over a sky and a coat alike.
 */
function drawWatermark(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, style: Watermark): void {
  const at = watermarkLayout(w, h, style);
  ctx.save();
  ctx.font = `500 ${at.fontPx}px ${WATERMARK_FONT}`;
  ctx.textAlign = at.align;
  ctx.textBaseline = at.baseline;
  ctx.globalAlpha = style.opacity;
  const light = style.tone === 'light';
  ctx.shadowColor = light ? 'rgba(0, 0, 0, 0.45)' : 'rgba(255, 255, 255, 0.45)';
  ctx.shadowBlur = Math.max(1, at.fontPx * 0.18);
  ctx.fillStyle = light ? '#ffffff' : '#000000';
  ctx.fillText(text, at.x, at.y, w - 2 * Math.round(Math.min(w, h) * 0.02));
  ctx.restore();
}

/**
 * The output sharpening, in bands of rows (`sharpenBands`) — the same pixels
 * as the whole canvas done at once, without a second copy of a 60-megapixel
 * file in memory.
 */
function sharpenCanvas(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, gamut: GamutChoice = null): void {
  sharpenBands(
    {
      read: (top, rows) => ctx.getImageData(0, top, w, rows).data,
      write: (rows, top) => ctx.putImageData(imageDataIn(rows, w, undefined, gamut), 0, top),
    },
    w,
    h,
    amount,
  );
}

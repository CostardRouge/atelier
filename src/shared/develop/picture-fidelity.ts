/**
 * What a picture IS, for the Develop sheet's chip — and the sentence about
 * what it can give back. An 8-bit picture clips at white; only a RAW keeps
 * what the sensor saw above it, and a RAW that has not been opened on its
 * sensor is on screen through the render its camera wrote inside it.
 *
 * It names the BITS and the PIXELS both (2026-09-20). A DJI `dji_fly_*.DNG`
 * carries a 960 × 540 render against an 8064 × 4536 sensor plane — 0.5 of
 * 36.6 megapixels, 8.4× short on the long edge — so "camera render" alone let
 * a picture look pixelated with nothing on screen saying why. The number is
 * the answer, in the idiom the suite already uses: say what is really there,
 * never a figure nobody measured.
 *
 * Shared by Trips, the Studio and the Develop tool: the second consumer is
 * what moved it out of the piece editor (the `StylePanel` rule).
 */

import type { GamutChoice } from '../colour/gamut';
import { captureFileType, classifyPart, isClipName, isRawImage } from '../library/assets';
import { baseRung, type DevelopBase } from './develop';
import { imageTypeLabel } from '../media/image-meta';
import { mediaOrigin } from '../projects/media-identity';
import type { RenderPrecision } from '../render/graph';
import { WORKING_PREVIEW_EDGE, isWorkingPreview } from './working-preview';
import { renderPrintMark, sensorStillMark } from './sensor-still-mark';
import { SENSOR_CURVE_LABELS } from './sensor-curve';

export interface PictureFidelity {
  /** The chip beside the sheet's title, or null with no picture. */
  chip: string | null;
  /** One line under the picture, or null when there is nothing to warn about. */
  note: string | null;
}

/**
 * The pixels a host has actually measured for the picture it is showing.
 * Absent, every sentence below is exactly what it was before the size was
 * said — a host that has not decoded yet claims nothing.
 */
export interface FidelityPixels {
  /** What was decoded, and is on screen. */
  width: number;
  height: number;
  /**
   * True when those pixels are the JPEG a camera wrote INSIDE a RAW rather
   * than the file's own — `DecodedStill.viaRawPreview`, which until now was
   * returned by `photo-frame.ts` and read by nobody.
   */
  viaRawPreview?: boolean;
  /**
   * The pixels the FILE itself holds, when a source or a probe knows them and
   * they are larger: a proxy's original, a RAW's sensor plane. What makes the
   * shortfall sayable rather than merely suspected.
   */
  full?: { width: number; height: number } | null;
}

/** `36.6` for an 8064 × 4536 plane — one decimal, always, so a column lines up. */
export function megapixels(width: number, height: number): number {
  return (width * height) / 1e6;
}

/** `8064 × 4536 · 36.6 MP`, or null when nothing was measured. */
export function pixelsLabel(pixels: { width: number; height: number } | null | undefined): string | null {
  if (!pixels || pixels.width <= 0 || pixels.height <= 0) return null;
  return `${pixels.width} × ${pixels.height} · ${megapixels(pixels.width, pixels.height).toFixed(1)} MP`;
}

/**
 * How far what is on screen falls short of what the file holds:
 * `8.4× short on the long edge of its 8064 × 4536`. Null when the two are the
 * same picture — or when the shown pixels already reach it, which is the
 * ordinary case and deserves no sentence at all.
 */
export function shortfallLabel(
  shown: { width: number; height: number },
  full: { width: number; height: number } | null | undefined,
): string | null {
  if (!full || full.width <= 0 || full.height <= 0 || shown.width <= 0) return null;
  const shownLong = Math.max(shown.width, shown.height);
  const fullLong = Math.max(full.width, full.height);
  if (fullLong <= shownLong * 1.02) return null;
  return `${(fullLong / shownLong).toFixed(1)}× short on the long edge of its ${full.width} × ${full.height}`;
}

/** `· 960 × 540`, for a chip; empty when nothing was measured. */
function chipPixels(pixels: FidelityPixels | null | undefined): string {
  return pixels && pixels.width > 0 && pixels.height > 0 ? ` · ${pixels.width} × ${pixels.height}` : '';
}

/** The size and the shortfall as one clause, for a note; empty when neither is known. */
function sizeClause(pixels: FidelityPixels | null | undefined): string {
  const label = pixelsLabel(pixels);
  if (!label) return '';
  const short = pixels ? shortfallLabel(pixels, pixels.full) : null;
  return short ? ` — ${label}, ${short}` : ` — ${label}`;
}

/**
 * `base` is the RUNG of the material ladder the develop stands on
 * (`develop.ts`): above `proxy` the picture on screen is the SENSOR's data
 * decoded to linear light (`shared/raw/`), whatever the file in hand is — a
 * local DNG, or a proxy whose RAW original was fetched — and the higher rungs
 * add the camera's own calibration on top.
 *
 * `pixels` is what the host measured, and is optional on purpose: the
 * sentence never invents a size it was not given.
 *
 * `gpu` is what this machine's render chain computes in between two passes
 * (`renderPrecisionHere`). Where it is `byte` — a GPU that cannot render to
 * half-floats, so the graph fell to 8 bits rather than failing — every
 * picture says so, the chip in two words and the note in one sentence: the
 * picture's own bits are not the whole story when every step after the first
 * rounds them again. Absent or `float16`, nothing is added.
 *
 * `gamut` is the one the STAGE draws the picture in (`renderGamut`,
 * `docs/display-p3.md`): Display P3 is said — two letters on the chip, a
 * clause in the note — because it is the one thing about the picture the
 * eye cannot check on an sRGB screen and should not have to guess on a P3
 * one. Absent or sRGB, nothing is added.
 */
export function pictureFidelity(
  file: File | null,
  base: DevelopBase | null | undefined = null,
  pixels: FidelityPixels | null = null,
  gpu: RenderPrecision | null = null,
  gamut: GamutChoice = null,
): PictureFidelity {
  const narrow = fidelityOf(file, base, pixels);
  const own: PictureFidelity =
    gamut === 'p3' && narrow.chip
      ? {
          chip: `${narrow.chip} · P3`,
          note: `${narrow.note ? `${narrow.note}. ` : ''}Drawn in Display P3 on this screen: the colours the sensor saw past sRGB are shown, and an export asked for Display P3 keeps them`,
        }
      : narrow;
  if (gpu !== 'byte' || !own.chip) return own;
  return {
    chip: `${own.chip} · 8-bit GPU`,
    note: `${own.note ? `${own.note}. And ` : ''}this device’s GPU computes in 8 bits, not float16: what a step pushes above white is clipped before the next can bring it back, and a smooth sky may band`,
  };
}

function fidelityOf(
  file: File | null,
  base: DevelopBase | null | undefined,
  pixels: FidelityPixels | null,
): PictureFidelity {
  if (!file) return { chip: null, note: null };
  if (baseRung(base) > 0) {
    const adds =
      base === 'gainMapWarp'
        ? ' · gain map + warp'
        : base === 'gainMap'
          ? ' · gain map'
          : '';
    const applied =
      base === 'gainMapWarp'
        ? ', with the shading and the rectilinear warp its file was calibrated for'
        : base === 'gainMap'
          ? ', with the shading its file was calibrated for'
          : ', with none of the calibration its file carries';
    return {
      chip: `RAW · 16-bit linear${adds}${chipPixels(pixels)}`,
      note: `the sensor’s own data, decoded to linear light${applied}: what it kept above the displayed white is here to bring back${sizeClause(pixels)}`,
    };
  }
  // A RAW's SENSOR read for a host (Recap, Trips, the Studio) reaches this sheet as a JPEG of
  // what it rendered: named for what it is, never «JPEG · 8-bit» (`sensor-still-mark.ts`).
  const sensor = sensorStillMark(file);
  if (sensor) {
    const adds = sensor.rung === 'gainMapWarp' ? ' · gain map + warp' : sensor.rung === 'gainMap' ? ' · gain map' : '';
    const of = `${sensor.sensor.width} × ${sensor.sensor.height}`;
    // A base curve chosen for it is part of what the picture is: said on the chip, where it is chosen.
    const curve = sensor.curve ? SENSOR_CURVE_LABELS[sensor.curve].toLowerCase() : null;
    return {
      chip: `RAW · sensor${adds}${curve ? ` · ${curve}` : ''} · 8-bit${chipPixels(pixels)}`,
      note: `the sensor of ${sensor.raw} (${of}), decoded by Develop’s engine${
        sensor.developed ? ' with the develop made on it in Develop,' : ''
      }${curve ? ` on the ${curve} base curve,` : ''} and handed to this sheet in 8 bits: highlights above white are gone here — the Develop tool reaches them${sizeClause(pixels)}`,
    };
  }
  // A host's kept PRINT of a picture's render — Winnow's proxy, or the JPEG inside a RAW — is named
  // for what it was made from too: «JPEG · 8-bit» over a DNG on its proxy said nothing true.
  const print = renderPrintMark(file);
  if (print?.via === 'proxy') {
    return {
      chip: `proxy · 8-bit${chipPixels(pixels)}`,
      note: `an 8-bit proxy of ${print.of}: highlights above white are already gone here${sizeClause(pixels)}`,
    };
  }
  if (print) {
    return {
      chip: `${imageTypeLabel(print.of)} · camera render${chipPixels(pixels)}`,
      note: `the JPEG your camera wrote inside ${print.of}, not the sensor data: 8-bit, so highlights above white are already gone from it${sizeClause(pixels)}`,
    };
  }
  if (isWorkingPreview(file)) {
    return {
      chip: `working preview · ${WORKING_PREVIEW_EDGE}${chipPixels(pixels)}`,
      note: `its working preview, ${WORKING_PREVIEW_EDGE} px at most — reopen its folder to develop and export the file itself${sizeClause(pixels)}`,
    };
  }
  const origin = mediaOrigin(file);
  // A CLIP, by its name (a fetched file carries no type): a source's proxy of
  // one is a small re-encode made to PLAY, and the rush is a row of the
  // name's menu — the note says where the pixels are, not only that these are few.
  const clip = isClipName(file.name) || file.type.startsWith('video/');
  if (origin?.fidelity === 'proxy') {
    if (clip) {
      return {
        chip: `proxy · clip${chipPixels(pixels)}`,
        note: `a proxy of the clip from ${origin.sourceId}, re-encoded small to play: the rush itself is a row under the name above, fetched once and held when chosen${sizeClause(pixels)}`,
      };
    }
    return {
      chip: `proxy · 8-bit${chipPixels(pixels)}`,
      note: `an 8-bit proxy from ${origin.sourceId}: highlights above white are already gone here${sizeClause(pixels)}`,
    };
  }
  if (clip) {
    return { chip: `${captureFileType(file.name)} · clip${chipPixels(pixels)}`, note: null };
  }
  // BEFORE the media-type test: a RAW off a disk usually carries an empty
  // type, so asking the type first called every DNG a clip. It is on screen at
  // all only through the render its camera wrote inside it
  // (`shared/exif/raw-probe.ts`), and "8-bit" alone would let that pass for
  // the file's own pixels — as would the render's size with nothing to
  // measure it against, which is why the sensor's own goes in `full`.
  if (isRawImage(file.name) || pixels?.viaRawPreview) {
    const size = pixelsLabel(pixels);
    const short = pixels ? shortfallLabel(pixels, pixels.full) : null;
    const measured = size ? `${size}${short ? `, ${short}` : ''} — and 8-bit` : '8-bit';
    return {
      chip: `${imageTypeLabel(file.name)} · camera render${chipPixels(pixels)}`,
      note: `the JPEG your camera wrote inside the RAW, not the sensor data: ${measured}, so highlights above white are already gone from it`,
    };
  }
  // By NAME before by type: a file fetched from an instance carries an empty
  // type (`materialize` hands an original over with none), and calling a
  // JPEG a clip on that account is exactly the sentence this must never say.
  if (classifyPart(file.name) !== 'image' && !file.type.startsWith('image/')) {
    return { chip: `file · 8-bit${chipPixels(pixels)}`, note: null };
  }
  return {
    chip: `${imageTypeLabel(file.name)} · 8-bit${chipPixels(pixels)}`,
    note: `an 8-bit picture: highlights above white are already gone${sizeClause(pixels)}`,
  };
}

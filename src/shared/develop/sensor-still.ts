/**
 * A RAW's SENSOR as an 8-bit picture, for every instrument that is not the
 * Develop tool (`sensor-outside-develop.md`) — Recap's print and export,
 * Trips' and the Studio's stage and export.
 *
 * It runs through Develop's own pieces — the camera profile resolved by the
 * stage's decode (`meterRaw`, held for the session), the TOP rung of the
 * calibration its own file carries (a DJI DNG's gain map and warp: without
 * them the corners sit 2.5 stops low and the frame is 4.93 % wider than the
 * camera's), and `renderRollPicture`'s RAW path, so LibRaw, its tiles, its
 * bands and a phone's budgets are the decoder's own. No second decoder.
 *
 * **What it OPENS on (2026-12-14).** A DNG opens on its own intent
 * (`dng-intent.ts`): the exposure its tags ask for and its profile's tone
 * curve — or the default one — as one curve applied per channel, at a gain of
 * 1. That is what Lightroom, a Mac and darktable draw from the same file, and
 * what the camera's own render is closest to; the metered gain under our
 * Standard curve, which this brick used until then, sat up to 1.2 stops off
 * it on real DJI files (`docs/dji-dng-rendering.md`). Any other RAW — and a
 * DNG whose intent needs a gain table map — still opens as a roll's follower
 * on `opensOn: 'sensor'` leaves Develop: the gain metered as the stage meters
 * it, `openOnSensor`'s curve. A host may ask for another curve by name
 * (`SensorStillOptions.curve`, `sensor-curve.ts`): the Develop tool's
 * Standard, High contrast, Lifted shadows or Linear, drawn as that tool draws
 * them. As taken it also carries the detail its file's tags ask for — colour
 * noise reduced by the capture's own noise model, the demosaiced sensor
 * sharpened (`auto-detail.ts`, `openingDetail`).
 *
 * What comes back is the picture AS TAKEN, 8 bits, the way the camera's render
 * would have been handed over: the host's own develop, look and export run on
 * it unchanged, so its stage and its export agree by construction. Recovering
 * highlights in the sensor's range stays the Develop tool's.
 *
 * The last few made are held for the session (by file, size and edge) so a
 * stage that re-renders does not decode again.
 */

import { markSensorStill } from './sensor-still-mark';
import { composeLutStack } from '../lut/lut-stack';
import { deviceClass } from '../lib/device-class';
import { rawDecodeEdge, type RawPurpose } from '../raw/raw-budget';
import { calibrationAt, readRawCalibration, rungsFor, topRung } from '../raw/calibration';
import { fileKey } from '../raw/decoded-cache';
import { maxRenderSize } from '../render/graph-grader';
import { meterRaw } from './roll-choice-source';
import { renderRollPicture } from './roll-render';
import { openOnSensor } from './raw-choice';
import { appliedProfile, decodeProfileOf, DEFAULT_DEVELOP, isRawDevelop, type DevelopBase, type DevelopSettings } from './develop';
import { isRawImage } from '../library/assets';
import { rawSizes } from '../exif/raw-probe';
import { knownIdentity, mediaOrigin } from '../projects/media-identity';
import { fetchSourceFile, sensorSourceFor } from './sensor-source';
import { dngIntent } from './dng-intent';
import { openingDetail } from './auto-detail';
import { readHeadProfile } from './profile-curve';
import { autoFactsOf, autoMaterial, materialOf, type RawMaterial } from './raw-choice';
import type { SensorCurve } from './sensor-curve';
import { normaliseGamut, type Gamut, type GamutChoice } from '../colour/gamut';

export interface SensorStill {
  /** The picture as taken, a JPEG of at most the asked long edge. */
  blob: Blob;
  width: number;
  height: number;
  /** The sensor's own pixels, as shown. */
  sensor: { width: number; height: number };
  /** The gain it was rendered at: 1 for a DNG on its own intent (the exposure is in its curve), else the metered one. */
  gain: number;
  /** The calibration applied: the top rung its file carries. */
  rung: DevelopBase;
  /** The gamut its pixels and its JPEG's profile are in (`SensorStillOptions.gamut`); null for sRGB. */
  gamut: Gamut | null;
}

export interface SensorStillOptions {
  /** The long edge wanted; the device's own ceiling for `purpose` and the GPU's cap bound it. */
  edge: number;
  /** A stage's print (`stage`) or a delivery (`export`) — which budget of `raw-budget.ts` applies. */
  purpose?: Exclude<RawPurpose, 'loupe'>;
  signal?: AbortSignal;
  /** JPEG quality, 0..1. */
  quality?: number;
  /**
   * A develop made on this RAW's sensor in the Develop tool, taken by the
   * host (`offerWithSensor`): rendered WHOLE from the sensor — its rung, its
   * stored gain, its white, its profile, its curve and its numbers, the cube
   * Develop's own export builds — so the host draws it as Develop delivers it
   * and adds only its look and its passes. Absent: as taken (`openOnSensor`).
   */
  develop?: DevelopSettings | null;
  /**
   * The base curve it is drawn with as taken (`sensor-curve.ts`): `file`, what
   * a DNG asks for, or one of the Develop tool's curves at the gain it meters.
   * Absent: `file` — which a RAW that states no intent answers with Standard.
   * A taken `develop` carries its own curve; this is not read then.
   */
  curve?: SensorCurve | null;
  /**
   * The gamut it is made in (`docs/display-p3.md`): `'p3'` keeps what the
   * sensor and the develop put past sRGB, in a JPEG the browser tags Display
   * P3 — drawn into an sRGB canvas it is converted and clipped there, never
   * wrong. Absent: sRGB, the bytes this brick always made.
   */
  gamut?: GamutChoice;
}

const HELD = 6;
const held = new Map<string, Promise<SensorStill>>();

/** The long edge a sensor still is made at on this device for `edge` asked. */
export function sensorStillEdge(edge: number, purpose: Exclude<RawPurpose, 'loupe'> = 'stage'): number {
  return Math.max(1, Math.round(Math.min(edge, rawDecodeEdge(purpose, deviceClass(), maxRenderSize()))));
}

/** `file`'s sensor as an 8-bit picture of at most `edge` on its long side. */
export function sensorStill(file: File, opts: SensorStillOptions): Promise<SensorStill> {
  const purpose = opts.purpose ?? 'stage';
  const edge = sensorStillEdge(opts.edge, purpose);
  const develop = opts.develop && isRawDevelop(opts.develop) ? opts.develop : null;
  const curve = develop ? null : (opts.curve ?? 'file');
  const gamut = normaliseGamut(opts.gamut);
  const key = `${fileKey(file)}|${edge}|${opts.quality ?? 0.92}|${develop ? JSON.stringify(develop) : '-'}|${curve ?? '-'}${gamut ? `|${gamut}` : ''}`;
  const hit = held.get(key);
  if (hit) {
    held.delete(key);
    held.set(key, hit);
    return hit;
  }
  const made = makeSensorStill(file, edge, { ...opts, develop, curve, gamut });
  held.set(key, made);
  // A failed or cancelled one is never held.
  made.catch(() => held.delete(key));
  while (held.size > HELD) held.delete(held.keys().next().value as string);
  return made;
}

/** Forget every sensor still held — the decoder's own cache is `dropDecodedRaws`'. */
export function dropSensorStills(): void {
  held.clear();
}

async function makeSensorStill(file: File, edge: number, opts: SensorStillOptions): Promise<SensorStill> {
  const own = opts.develop ?? null;
  const metered = await meterRaw(file, opts.signal, own ? decodeProfileOf(own) ?? 'resolve' : 'resolve');
  const cal = await readRawCalibration(file);
  // A taken develop keeps its rung where the file still carries it, else the top it can reach (`raw.md`).
  const rung = own && own.base && rungsFor(cal).includes(own.base) ? own.base : topRung(cal);
  // As taken, a DNG is drawn as its own tags ask (`dng-intent.ts`); a develop taken from Develop is itself.
  // A curve chosen by name is the Develop tool's: its curve on luminance, at the gain the stage meters.
  const named = !own && opts.curve && opts.curve !== 'file' ? opts.curve : null;
  const head = own ? null : await readHeadProfile(file);
  const intent = own || named ? null : dngIntent(head);
  // As taken, it also takes the noise reduction and the sharpening its file's own tags ask for
  // (`openingDetail`, 2026-12-15) — what a Mac or Lightroom apply to every RAW, and what a camera's
  // render already carries. A develop taken from Develop brings no detail record: none is invented for it.
  const detail = own ? null : openingDetail(head);
  const gain = own && own.rawGain && own.rawGain > 0 ? own.rawGain : intent ? 1 : metered.gain;
  const profile = (own && appliedProfile(own)) ?? metered.profile ?? null;
  const develop = {
    ...(own ?? openOnSensor(named ? { ...DEFAULT_DEVELOP, baseCurve: { kind: named } } : null)),
    base: rung,
    rawGain: gain,
    ...(profile ? { rawProfile: profile } : {}),
    ...(intent ? { baseCurve: intent.curve } : {}),
  };
  // Its gamut is the render's, not the record's: a develop taken from Develop is drawn in the one asked.
  const gamut = normaliseGamut(opts.gamut);
  const lut = composeLutStack([], 'none', 'tetrahedral', develop, gamut);
  const out = await renderRollPicture(file, {
    signal: opts.signal,
    framing: null,
    aspect: 'original',
    border: null,
    lut,
    detail,
    targets: [{ size: { mode: 'long', value: edge }, quality: opts.quality ?? 0.92, sharpen: 'off', format: 'jpeg' }],
    raw: { file, gain, profile },
    // A still delivered whole is never cropped: its half-size decode is enough as soon as it holds the edge.
    rawMargin: 1,
    calibration: calibrationAt(rung, cal),
  });
  return {
    blob: out.blob,
    width: out.width,
    height: out.height,
    sensor: out.sensor ?? out.source,
    gain,
    rung,
    gamut: out.gamut,
  };
}

// ---- a host's file, on its sensor -------------------------------------------------

/**
 * Whether a RAW stands behind `file` at all: the file itself, the proxy's own
 * original, or the capture's companion on its instance (`sensor-source.ts`).
 * What decides whether a host offers the material menu.
 */
export function sensorReachable(file: File | null): boolean {
  if (!file) return false;
  if (isRawImage(file.name)) return true;
  return sensorSourceFor(file, mediaOrigin(file), [], knownIdentity(file)?.assetId ?? null) !== null;
}

/**
 * The material `file` is read from, `own` being the host's stored choice:
 * Auto otherwise — the sensor only for a RAW in hand whose render is under
 * half its sensor (`raw-choice.ts`); a proxy whose RAW must be downloaded
 * stays on its proxy.
 */
export async function materialForFile(file: File, own: RawMaterial | null | undefined): Promise<RawMaterial> {
  if (own) return own;
  if (!isRawImage(file.name)) return 'render';
  return materialOf(null, null, autoMaterial(autoFactsOf(true, await rawSizes(file))));
}

/**
 * `file`'s sensor as a JPEG `File` named after it — what a host draws and
 * exports in place of the file when a picture is on its sensor. The RAW is the
 * file in hand, or fetched once (the proxy's original, the companion) and held
 * for the session. Null when no RAW stands behind it.
 */
export async function sensorStillFile(file: File, opts: SensorStillOptions): Promise<File | null> {
  let raw: File | null = isRawImage(file.name) ? file : null;
  if (!raw) {
    const assetId = knownIdentity(file)?.assetId ?? null;
    const source = sensorSourceFor(file, mediaOrigin(file), [], assetId);
    if (!source) return null;
    raw = await fetchSourceFile(source, assetId, opts.signal);
  }
  const still = await sensorStill(raw, opts);
  const out = new File([still.blob], `${raw.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg', lastModified: raw.lastModified });
  // Said for what it is wherever it is shown — the Develop sheet's chip reads it (`sensor-still-mark.ts`).
  return markSensorStill(out, { raw: raw.name, sensor: still.sensor, rung: still.rung, developed: Boolean(opts.develop && isRawDevelop(opts.develop)) });
}

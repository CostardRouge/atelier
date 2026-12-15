/**
 * The profile a Display P3 file carries (`docs/display-p3.md`): `icc-srgb.ts`'s
 * compact v4 display profile with Display P3's colorants — the same D50 white,
 * the same `chad`, the same parametric sRGB curve, which is the whole of what
 * Display P3 is beside sRGB. The colorants are COMPUTED from the primaries
 * (`colour/gamut.ts`, Bradford to D50) and rounded to the four decimals the
 * published profiles print, so the bytes are the same every time.
 *
 * Without it a wide file is a guess: an untagged JPEG is read as sRGB, and
 * every colour this work kept would be drawn duller than sRGB had it.
 *
 * Pure and DOM-free.
 */

import { colorantsD50, type GamutChoice } from '../colour/gamut';
import { displayProfile, srgbIcc, type ProfileColorants } from './icc-srgb';

const round4 = (v: number) => Math.round(v * 10000) / 10000;

export function displayP3Profile(): Uint8Array<ArrayBuffer> {
  const c = colorantsD50('p3');
  const colorants: ProfileColorants = {
    r: [round4(c.r[0]), round4(c.r[1]), round4(c.r[2])],
    g: [round4(c.g[0]), round4(c.g[1]), round4(c.g[2])],
    b: [round4(c.b[0]), round4(c.b[1]), round4(c.b[2])],
  };
  return displayProfile('Display P3', colorants);
}

let cached: Uint8Array<ArrayBuffer> | null = null;

/** The one Display P3 profile, built once. */
export function displayP3Icc(): Uint8Array<ArrayBuffer> {
  if (!cached) cached = displayP3Profile();
  return cached;
}

/** The profile a file of this gamut carries. */
export function iccFor(gamut: GamutChoice): Uint8Array<ArrayBuffer> {
  return gamut === 'p3' ? displayP3Icc() : srgbIcc();
}

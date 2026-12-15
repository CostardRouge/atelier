/**
 * The colour space a roll's export is asked in, and what each picture then
 * leaves in (`docs/display-p3.md`).
 *
 * The roll says ONE thing — sRGB, as every roll stored before it, or Display
 * P3 — and each picture answers for itself: a P3 file is made only of a
 * picture whose working gamut is P3 (`DevelopSettings.gamut`: a RAW on its
 * sensor, opened or switched wide) and whose RAW is in hand. Every other
 * picture leaves sRGB, as it is — a P3 container round sRGB colours is a
 * bigger promise than the file keeps — and the run says how many of each.
 * An Ultra HDR file is sRGB in this pass: its gain map is measured and
 * checked in sRGB (`hdr.md`).
 *
 * Pure and DOM-free.
 */

import { renderGamut, type Gamut } from '../colour/gamut';
import { gamutOf, type DevelopSettings } from './develop';

export type RollSpace = 'srgb' | 'p3';

export const ROLL_SPACES: readonly { id: RollSpace; label: string }[] = [
  { id: 'srgb', label: 'sRGB' },
  { id: 'p3', label: 'Display P3' },
];

/** A stored value read back: anything but `'p3'` is sRGB, so a roll written before the choice exports as it did. */
export function readRollSpace(raw: unknown): RollSpace {
  return raw === 'p3' ? 'p3' : 'srgb';
}

/**
 * The gamut ONE picture leaves in. `develop` is the picture's stored one;
 * `fromRaw` says its sensor is what the run decodes (a RAW out of reach
 * leaves from its render, which is sRGB); `hdr` that this picture leaves as
 * Ultra HDR.
 */
export function exportGamut(
  develop: DevelopSettings | null | undefined,
  space: RollSpace,
  how: { fromRaw: boolean; hdr: boolean },
): Gamut | null {
  return renderGamut(how.fromRaw ? gamutOf(develop) : null, space === 'p3' && !how.hdr);
}

/** What a run asked for Display P3 came to. */
export interface SpaceRun {
  /** Pictures the run delivered. */
  asked: number;
  /** Those that left in Display P3. */
  wide: number;
  /** Those that stayed sRGB because they left as Ultra HDR. */
  hdr: number;
}

/** The last run's Display P3 outcome in one line, or null when sRGB was asked. */
export function describeSpaceRun(run: SpaceRun | null | undefined): string | null {
  if (!run) return null;
  if (run.asked === 0) return null;
  const head = `${run.wide} of ${run.asked} left in Display P3`;
  if (run.wide === run.asked) return head;
  const rest = run.asked - run.wide;
  const hdr = Math.min(run.hdr, rest);
  const narrow = rest - hdr;
  const why: string[] = [];
  if (narrow > 0) why.push(`${narrow} ${narrow === 1 ? 'is an sRGB picture' : 'are sRGB pictures'}`);
  if (hdr > 0) why.push(`${hdr} left as Ultra HDR, which is sRGB`);
  return `${head} — ${why.join(', ')}`;
}

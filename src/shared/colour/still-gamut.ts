/**
 * Which gamut a STILL's file says its pixels are in — read from its bytes,
 * never guessed from its name (`docs/display-p3.md`, step 9).
 *
 * An iPhone writes Display P3 since the iPhone 7: a HEIC with a `colr` box
 * (an ICC profile, or `nclx` primaries 12), or a JPEG with an `APP2` ICC
 * profile. The browser honours both when it DRAWS such a file; this module
 * only answers the question Atelier must ask before it decides to keep the
 * colours wide — is this picture P3? — so the develop can run in it and the
 * stage and the export not clip it.
 *
 * Only Display P3 is recognised. Anything else — sRGB, no profile, Adobe RGB,
 * a profile this reader does not follow — answers null: the picture is
 * handled as it always was.
 *
 * Pure and DOM-free: hand it the first bytes of a file (`STILL_HEAD_BYTES`).
 */

import { colorantsD50, type Gamut } from './gamut';

/** Enough of a file to hold its profile: a JPEG's EXIF can take 64 KB before it, an iPhone HEIC's `meta` sits at its head. */
export const STILL_HEAD_BYTES = 512 * 1024;

/** How close a colorant must be to Display P3's, in XYZ under D50: profiles round to four decimals, and differ in their adaptation. */
const COLORANT_SLACK = 0.006;

/** CICP / nclx colour primaries 12: SMPTE EG 432-1, Display P3's (DCI-P3 primaries, D65 white). */
const CICP_P3 = 12;

const text = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));
const u16 = (b: Uint8Array, at: number) => (b[at] << 8) | b[at + 1];
const u32 = (b: Uint8Array, at: number) => ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0;
const s15 = (b: Uint8Array, at: number) => (u32(b, at) | 0) / 65536;

/** The gamut an ICC profile describes, by its colorants: `'p3'` for Display P3, else null. */
export function gamutOfIcc(icc: Uint8Array): Gamut | null {
  if (icc.length < 132 || text(icc, 36, 4) !== 'acsp') return null;
  const n = u32(icc, 128);
  if (n > 200 || 132 + n * 12 > icc.length) return null;
  const tags = new Map<string, number>();
  for (let i = 0; i < n; i += 1) {
    const at = 132 + i * 12;
    tags.set(text(icc, at, 4), u32(icc, at + 4));
  }
  const xyz = (sig: string): [number, number, number] | null => {
    const at = tags.get(sig);
    if (at === undefined || at + 20 > icc.length || text(icc, at, 4) !== 'XYZ ') return null;
    return [s15(icc, at + 8), s15(icc, at + 12), s15(icc, at + 16)];
  };
  const r = xyz('rXYZ');
  const g = xyz('gXYZ');
  const b = xyz('bXYZ');
  if (!r || !g || !b) return null;
  const p3 = colorantsD50('p3');
  const near = (a: readonly number[], want: readonly number[]) => a.every((v, k) => Math.abs(v - want[k]) <= COLORANT_SLACK);
  return near(r, p3.r) && near(g, p3.g) && near(b, p3.b) ? 'p3' : null;
}

/** A JPEG's ICC profile, its `APP2` chunks put back in their order; null without one. */
function jpegIcc(b: Uint8Array): Uint8Array | null {
  const chunks: { seq: number; body: Uint8Array }[] = [];
  let at = 2;
  while (at + 4 <= b.length && b[at] === 0xff) {
    const marker = b[at + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const length = u16(b, at + 2);
    const end = at + 2 + length;
    if (length < 2) break;
    if (marker === 0xe2 && end <= b.length && length > 16 && text(b, at + 4, 12) === 'ICC_PROFILE\0') {
      chunks.push({ seq: b[at + 16], body: b.subarray(at + 18, end) });
    }
    at = end;
  }
  if (!chunks.length) return null;
  chunks.sort((x, y) => x.seq - y.seq);
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.body.length, 0));
  let o = 0;
  for (const c of chunks) {
    out.set(c.body, o);
    o += c.body.length;
  }
  return out;
}

interface Box {
  type: string;
  /** Where the box's content starts (after its header). */
  body: number;
  end: number;
}

/** The ISO-BMFF boxes between `from` and `to`. */
function boxes(b: Uint8Array, from: number, to: number): Box[] {
  const out: Box[] = [];
  let at = from;
  while (at + 8 <= to) {
    let size = u32(b, at);
    const type = text(b, at + 4, 4);
    let body = at + 8;
    if (size === 1) {
      if (at + 16 > to) break;
      // A 64-bit size: a box this big is past the head, which is all we read.
      size = u32(b, at + 8) * 2 ** 32 + u32(b, at + 12);
      body = at + 16;
    } else if (size === 0) {
      size = to - at;
    }
    if (size < 8) break;
    const end = Math.min(to, at + size);
    out.push({ type, body, end });
    at = at + size;
  }
  return out;
}

/** A HEIF's (or AVIF's) colour boxes, `meta › iprp › ipco › colr`: P3 when any one says so. */
function heifGamut(b: Uint8Array): Gamut | null {
  const meta = boxes(b, 0, b.length).find((x) => x.type === 'meta');
  if (!meta) return null;
  // `meta` is a full box: four bytes of version and flags before its children.
  const iprp = boxes(b, meta.body + 4, meta.end).find((x) => x.type === 'iprp');
  const ipco = iprp ? boxes(b, iprp.body, iprp.end).find((x) => x.type === 'ipco') : null;
  if (!ipco) return null;
  for (const colr of boxes(b, ipco.body, ipco.end).filter((x) => x.type === 'colr')) {
    const kind = text(b, colr.body, 4);
    if (kind === 'nclx' && colr.body + 6 <= colr.end) {
      if (u16(b, colr.body + 4) === CICP_P3) return 'p3';
    } else if ((kind === 'prof' || kind === 'rICC') && gamutOfIcc(b.subarray(colr.body + 4, colr.end)) === 'p3') {
      return 'p3';
    }
  }
  return null;
}

/** A PNG's `cICP` chunk, primaries 12. An `iCCP` is deflated and is not read: such a PNG answers null. */
function pngGamut(b: Uint8Array): Gamut | null {
  let at = 8;
  while (at + 12 <= b.length) {
    const length = u32(b, at);
    const type = text(b, at + 4, 4);
    if (type === 'cICP' && length >= 4) return b[at + 8] === CICP_P3 ? 'p3' : null;
    if (type === 'IDAT' || type === 'IEND') return null;
    at += 12 + length;
  }
  return null;
}

/**
 * The gamut a still's head says: `'p3'` for a JPEG, a HEIF/AVIF or a PNG that
 * declares Display P3, null for anything else.
 */
export function gamutOfStill(head: Uint8Array): Gamut | null {
  if (head.length >= 4 && head[0] === 0xff && head[1] === 0xd8) {
    const icc = jpegIcc(head);
    return icc ? gamutOfIcc(icc) : null;
  }
  if (head.length >= 12 && text(head, 4, 4) === 'ftyp') return heifGamut(head);
  if (head.length >= 8 && head[0] === 0x89 && text(head, 1, 3) === 'PNG') return pngGamut(head);
  return null;
}

/** The first bytes of a file, as `gamutOfStill` reads them. */
export async function stillGamutOf(file: Blob): Promise<Gamut | null> {
  return gamutOfStill(new Uint8Array(await file.slice(0, STILL_HEAD_BYTES).arrayBuffer()));
}

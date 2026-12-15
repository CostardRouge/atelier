import { describe, expect, it } from 'vitest';
import { displayP3Icc } from '../exif/icc-p3';
import { srgbIcc, withIccProfile } from '../exif/icc-srgb';
import { gamutOfIcc, gamutOfStill, stillGamutOf } from './still-gamut';

const bare = () => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xda, 0x00, 0x02, 1, 2, 3, 0xff, 0xd9]);

function u32(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}
function box(type: string, body: number[]): number[] {
  return [...u32(8 + body.length), ...Array.from(type, (c) => c.charCodeAt(0)), ...body];
}
/** A HEIF head: `ftyp`, then `meta › iprp › ipco › colr`. */
function heif(colr: number[]): Uint8Array {
  const ftyp = box('ftyp', Array.from('heic\0\0\0\0mif1heic', (c) => c.charCodeAt(0)));
  const meta = box('meta', [0, 0, 0, 0, ...box('hdlr', new Array(24).fill(0)), ...box('iprp', box('ipco', [...box('ispe', new Array(12).fill(0)), ...colr]))]);
  return Uint8Array.from([...ftyp, ...meta]);
}
const nclx = (primaries: number) => box('colr', [...Array.from('nclx', (c) => c.charCodeAt(0)), 0, primaries, 0, 13, 0, 6, 0x80]);
const prof = (icc: Uint8Array) => box('colr', [...Array.from('prof', (c) => c.charCodeAt(0)), ...icc]);

describe('the gamut a still says it is in', () => {
  it('reads an ICC profile by its colorants', () => {
    expect(gamutOfIcc(displayP3Icc())).toBe('p3');
    expect(gamutOfIcc(srgbIcc())).toBeNull();
    expect(gamutOfIcc(new Uint8Array(40))).toBeNull();
  });

  it('reads a JPEG’s profile, split over chunks or not', () => {
    expect(gamutOfStill(withIccProfile(bare(), displayP3Icc()))).toBe('p3');
    expect(gamutOfStill(withIccProfile(bare(), srgbIcc()))).toBeNull();
    expect(gamutOfStill(bare())).toBeNull();
    // The same profile in two APP2 chunks, given out of order.
    const icc = displayP3Icc();
    const half = Math.ceil(icc.length / 2);
    const chunk = (seq: number, body: Uint8Array) => {
      const id = Array.from('ICC_PROFILE\0', (c) => c.charCodeAt(0));
      const length = 2 + id.length + 2 + body.length;
      return [0xff, 0xe2, length >> 8, length & 0xff, ...id, seq, 2, ...body];
    };
    const split = Uint8Array.from([0xff, 0xd8, ...chunk(2, icc.subarray(half)), ...chunk(1, icc.subarray(0, half)), 0xff, 0xda, 0, 2, 0xff, 0xd9]);
    expect(gamutOfStill(split)).toBe('p3');
  });

  it('reads a HEIF’s colour box: nclx primaries 12, or a profile', () => {
    expect(gamutOfStill(heif(nclx(12)))).toBe('p3');
    expect(gamutOfStill(heif(nclx(1)))).toBeNull();
    expect(gamutOfStill(heif(prof(displayP3Icc())))).toBe('p3');
    expect(gamutOfStill(heif(prof(srgbIcc())))).toBeNull();
    // An iPhone writes both: either one saying P3 is enough.
    expect(gamutOfStill(heif([...nclx(1), ...prof(displayP3Icc())]))).toBe('p3');
    expect(gamutOfStill(heif([]))).toBeNull();
  });

  it('reads a PNG’s cICP, and leaves anything else alone', () => {
    const png = (chunks: number[]) => Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...chunks]);
    const chunk = (type: string, body: number[]) => [...u32(body.length), ...Array.from(type, (c) => c.charCodeAt(0)), ...body, 0, 0, 0, 0];
    expect(gamutOfStill(png([...chunk('IHDR', new Array(13).fill(0)), ...chunk('cICP', [12, 13, 0, 1])]))).toBe('p3');
    expect(gamutOfStill(png([...chunk('IHDR', new Array(13).fill(0)), ...chunk('cICP', [1, 13, 0, 1])]))).toBeNull();
    expect(gamutOfStill(png([...chunk('IHDR', new Array(13).fill(0)), ...chunk('IDAT', [1])]))).toBeNull();
    expect(gamutOfStill(Uint8Array.from([0x49, 0x49, 42, 0]))).toBeNull();
  });

  it('reads a file’s head', async () => {
    expect(await stillGamutOf(new Blob([withIccProfile(bare(), displayP3Icc())]))).toBe('p3');
  });
});

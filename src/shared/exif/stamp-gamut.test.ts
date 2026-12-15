import { describe, expect, it } from 'vitest';
import { buildExifBlock, EXIF_UNCALIBRATED } from './exif-build';
import { retagExifBlock } from './exif-block';
import { displayP3Icc } from './icc-p3';
import { readIccProfile, srgbIcc } from './icc-srgb';
import { exportExifBlock, stampExif } from './stamp-exif';

/** EXIF `ColorSpace` (0xA001) read off a TIFF block. */
function colorSpaceOf(block: Uint8Array): number | null {
  const view = new DataView(block.buffer, block.byteOffset, block.byteLength);
  const little = view.getUint16(0, false) === 0x4949;
  const ifd0 = view.getUint32(4, little);
  let pointer = 0;
  for (let i = 0, n = view.getUint16(ifd0, little); i < n; i += 1) {
    const at = ifd0 + 2 + i * 12;
    if (view.getUint16(at, little) === 0x8769) pointer = view.getUint32(at + 8, little);
  }
  if (!pointer) return null;
  for (let i = 0, n = view.getUint16(pointer, little); i < n; i += 1) {
    const at = pointer + 2 + i * 12;
    if (view.getUint16(at, little) === 0xa001) return view.getUint16(at + 8, little);
  }
  return null;
}

const bare = () => new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x04, 0x00, 0x00, 0xff, 0xda, 0x00, 0x02, 1, 2, 3, 0xff, 0xd9]);
const delivered = { width: 1600, height: 900 };

describe('a file that says its gamut', () => {
  it('writes sRGB as it always did, and «uncalibrated» for Display P3', () => {
    expect(colorSpaceOf(buildExifBlock({ make: 'DJI' }))).toBe(1);
    expect(colorSpaceOf(buildExifBlock({ make: 'DJI' }, { colorSpace: EXIF_UNCALIBRATED }))).toBe(0xffff);
    expect(colorSpaceOf(exportExifBlock(null, { make: 'DJI' }, delivered, {}).block!)).toBe(1);
    const wide = exportExifBlock(null, { make: 'DJI' }, delivered, { gamut: 'p3' });
    expect(wide.gamut).toBe('p3');
    expect(colorSpaceOf(wide.block!)).toBe(0xffff);
    expect('gamut' in exportExifBlock(null, { make: 'DJI' }, delivered, { gamut: null })).toBe(false);
  });

  it('writes it over a camera’s own block too, where the block has the entry', () => {
    const camera = buildExifBlock({ make: 'DJI', model: 'FC7303' });
    expect(colorSpaceOf(retagExifBlock(camera, { colorSpace: EXIF_UNCALIBRATED }))).toBe(0xffff);
    expect(colorSpaceOf(retagExifBlock(camera, { pixelWidth: 10, pixelHeight: 10 }))).toBe(1);
  });

  it('carries the profile of its gamut, one profile, whatever the encoder wrote', async () => {
    const narrow = exportExifBlock(null, { make: 'DJI' }, delivered, {});
    const wide = exportExifBlock(null, { make: 'DJI' }, delivered, { gamut: 'p3' });
    const a = new Uint8Array(await (await stampExif(new Blob([bare()]), narrow, delivered)).arrayBuffer());
    const b = new Uint8Array(await (await stampExif(new Blob([bare()]), wide, delivered)).arrayBuffer());
    expect(readIccProfile(a)).toEqual(srgbIcc());
    expect(readIccProfile(b)).toEqual(displayP3Icc());
    // Stamped again in the other gamut, the first profile is REPLACED.
    const c = new Uint8Array(await (await stampExif(new Blob([b]), narrow, delivered)).arrayBuffer());
    expect(readIccProfile(c)).toEqual(srgbIcc());
  });
});

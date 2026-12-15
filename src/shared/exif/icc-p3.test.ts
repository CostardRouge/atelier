import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { colorantsD50 } from '../colour/gamut';
import { displayP3Icc, displayP3Profile, iccFor } from './icc-p3';
import { readIccProfile, srgbIcc, srgbProfile, withIccProfile } from './icc-srgb';

const s15 = (view: DataView, at: number) => view.getInt32(at) / 65536;

function tagAt(p: Uint8Array, sig: string): number {
  const view = new DataView(p.buffer, p.byteOffset);
  const n = view.getUint32(128);
  for (let i = 0; i < n; i += 1) {
    const at = 132 + i * 12;
    if (String.fromCharCode(...p.subarray(at, at + 4)) === sig) return view.getUint32(at + 4);
  }
  return -1;
}

describe('the Display P3 profile', () => {
  it('leaves the sRGB profile the bytes it always was', () => {
    // Pinned on the profile as it was before the builder took colorants.
    expect(createHash('sha256').update(srgbProfile()).digest('hex')).toBe('7a8c39588a251172c32503c6ae873845909fb097b4d3c15d15fbb8e271d2974b');
  });

  it('is the sRGB profile with other colorants and another name', () => {
    const p = displayP3Profile();
    const s = srgbProfile();
    const view = new DataView(p.buffer);
    expect(view.getUint32(0)).toBe(p.length);
    expect(view.getUint32(128)).toBe(10);
    // The white, the adaptation and the curve are sRGB's, byte for byte.
    for (const sig of ['wtpt', 'chad', 'rTRC']) {
      const a = tagAt(p, sig);
      const b = tagAt(s, sig);
      const size = sig === 'chad' ? 44 : sig === 'wtpt' ? 20 : 32;
      expect(p.subarray(a, a + size)).toEqual(s.subarray(b, b + size));
    }
    expect(displayP3Profile()).toEqual(p);
    expect(displayP3Icc()).toBe(displayP3Icc());
  });

  it('states the colorants the gamut module computes, to four decimals', () => {
    const p = displayP3Profile();
    const view = new DataView(p.buffer);
    const c = colorantsD50('p3');
    for (const [sig, want] of [['rXYZ', c.r], ['gXYZ', c.g], ['bXYZ', c.b]] as const) {
      const at = tagAt(p, sig);
      for (let k = 0; k < 3; k += 1) expect(s15(view, at + 8 + k * 4)).toBeCloseTo(want[k], 4);
    }
    // The red colorant is the one that tells it from sRGB at a glance.
    expect(s15(view, tagAt(p, 'rXYZ') + 8)).toBeCloseTo(0.5151, 3);
  });

  it('is named, so a reader lists it', () => {
    const p = displayP3Profile();
    const at = tagAt(p, 'desc');
    const view = new DataView(p.buffer);
    const length = view.getUint32(at + 20);
    let name = '';
    for (let i = 0; i < length; i += 2) name += String.fromCharCode(view.getUint16(at + 28 + i));
    expect(name).toBe('Display P3');
  });

  it('is the one profile a JPEG of its gamut carries', () => {
    expect(iccFor(null)).toBe(srgbIcc());
    expect(iccFor('p3')).toBe(displayP3Icc());
    const bare = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x04, 0x00, 0x00, 0xff, 0xda, 0x00, 0x02, 1, 2, 3, 0xff, 0xd9]);
    const first = withIccProfile(bare);
    const swapped = withIccProfile(first, displayP3Icc());
    expect(readIccProfile(swapped)).toEqual(displayP3Icc());
    expect(swapped.length - first.length).toBe(displayP3Icc().length - srgbIcc().length);
  });
});

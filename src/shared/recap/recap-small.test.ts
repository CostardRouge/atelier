import { describe, expect, it } from 'vitest';
import { SMALL_EDGE, smallKey, smallSize } from './recap-small';

describe('a picture’s small copy', () => {
  it('is kept under its print’s key, after a # — pruned and kept with its picture', () => {
    expect(smallKey('winnow:nas:12')).toBe('winnow:nas:12#s');
    expect(smallKey('winnow:nas:12#sensor3')).toBe('winnow:nas:12#sensor3#s');
    // What `pruneMedia` reads a picture's key back with.
    for (const k of [smallKey('p:1'), smallKey('p:1#sensor3')]) expect(k.replace(/#.*$/, '')).toBe('p:1');
  });

  it('holds the print’s shape on its long side, and never grows a small print', () => {
    expect(smallSize(2048, 1365)).toEqual({ width: SMALL_EDGE, height: 213 });
    expect(smallSize(1152, 2048)).toEqual({ width: 180, height: SMALL_EDGE });
    expect(smallSize(200, 100)).toEqual({ width: 200, height: 100 });
    expect(smallSize(0, 0)).toEqual({ width: 1, height: 1 });
  });
});

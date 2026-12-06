import { describe, expect, it } from 'vitest';
import { DEFAULT_DEVELOP, type DevelopSettings } from './develop';
import { cubeDevelop, tailToDefer } from './draft-cube';
import { straightMono } from './mixer';

const HEAD: DevelopSettings = { ...DEFAULT_DEVELOP, exposure: 0.4, contrast: 12 };
// Black and white is a tail: baked into the lattice, never on the head.
const TAILED: DevelopSettings = { ...HEAD, mono: straightMono() };
const OLDER_TAIL: DevelopSettings = { ...TAILED, exposure: 0.2 };

describe('the draft cube', () => {
  it('defers nothing while the develop has no tail', () => {
    expect(tailToDefer(HEAD)).toBeNull();
    expect(tailToDefer(DEFAULT_DEVELOP)).toBeNull();
  });

  it('defers the develop once it has a tail', () => {
    expect(tailToDefer(TAILED)).toBe(TAILED);
  });

  it('bakes a head-only draft at once, whatever the deferred value still holds', () => {
    expect(cubeDevelop(HEAD, null)).toBe(HEAD);
    expect(cubeDevelop(HEAD, OLDER_TAIL)).toBe(HEAD);
  });

  it('bakes a tailed draft from the deferred value, the draft itself until there is one', () => {
    expect(cubeDevelop(TAILED, OLDER_TAIL)).toBe(OLDER_TAIL);
    expect(cubeDevelop(TAILED, TAILED)).toBe(TAILED);
    expect(cubeDevelop(TAILED, null)).toBe(TAILED);
  });
});

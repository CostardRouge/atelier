import { describe, expect, it } from 'vitest';
import { asksOwner, showsOwner } from './owner-door';

describe('the owner door', () => {
  it('is asked by ?owner, with or without a value, among other parameters', () => {
    expect(asksOwner('owner')).toBe(true);
    expect(asksOwner('owner=1')).toBe(true);
    expect(asksOwner('instance=https%3A%2F%2Fw.example&owner')).toBe(true);
    expect(asksOwner('')).toBe(false);
    expect(asksOwner('owners=1')).toBe(false);
  });

  it('shows the Account section on a remembered device or while signed in, never to a visitor', () => {
    expect(showsOwner(false, false)).toBe(false);
    expect(showsOwner(true, false)).toBe(true);
    expect(showsOwner(false, true)).toBe(true);
  });
});

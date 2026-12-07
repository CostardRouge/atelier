import { describe, expect, it } from 'vitest';
import { sameHandedProps } from './steady-props';

describe('sameHandedProps', () => {
  const data = { id: 'a' };
  it('holds equal values and any two functions as the same', () => {
    expect(sameHandedProps({ data, on: () => 1, n: 2 }, { data, on: () => 2, n: 2 })).toBe(true);
  });
  it('sees a changed value', () => {
    expect(sameHandedProps({ data }, { data: { id: 'a' } })).toBe(false);
    expect(sameHandedProps({ n: 1 }, { n: 2 })).toBe(false);
  });
  it('sees a callback appear or go away', () => {
    expect(sameHandedProps({ on: undefined }, { on: () => 1 })).toBe(false);
    expect(sameHandedProps({ on: () => 1 }, {})).toBe(false);
    expect(sameHandedProps({}, { on: () => 1 })).toBe(false);
  });
  it('compares a tuple by its halves', () => {
    const set = () => undefined;
    expect(sameHandedProps({ split: [0.5, set] }, { split: [0.5, set] })).toBe(true);
    expect(sameHandedProps({ split: [0.5, set] }, { split: [0.6, set] })).toBe(false);
    expect(sameHandedProps({ split: [0.5] }, { split: [0.5, set] })).toBe(false);
  });
  it('tells NaN as itself', () => {
    expect(sameHandedProps({ n: NaN }, { n: NaN })).toBe(true);
  });
});

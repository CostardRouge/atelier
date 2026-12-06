import { describe, expect, it } from 'vitest';
import { stageDoubleClick, toggleScale } from './stage-double-click';

const base = { armed: false, compare: false, zoomed: false, onHandle: false, onControl: false, touch: false };

describe('stageDoubleClick', () => {
  it('toggles the zoom with nothing armed and no split', () => {
    expect(stageDoubleClick(base)).toBe('zoom');
    expect(stageDoubleClick({ ...base, zoomed: true })).toBe('zoom');
  });

  it('gives the divider its own: the handle at any zoom, the whole picture at the fit', () => {
    expect(stageDoubleClick({ ...base, compare: true })).toBe('wipe');
    expect(stageDoubleClick({ ...base, compare: true, zoomed: true, onHandle: true })).toBe('wipe');
    expect(stageDoubleClick({ ...base, compare: true, zoomed: true })).toBe('zoom');
  });

  it('is nobody’s over a control, under an armed tool, or from a finger', () => {
    expect(stageDoubleClick({ ...base, onControl: true })).toBe(null);
    expect(stageDoubleClick({ ...base, armed: true, compare: true })).toBe(null);
    expect(stageDoubleClick({ ...base, touch: true })).toBe(null);
  });
});

describe('toggleScale', () => {
  it('goes to 100 % from the fit and back', () => {
    expect(toggleScale(1, 3.2, 1.5)).toBe(3.2);
    expect(toggleScale(3.2, 3.2, 1.5)).toBe(1);
    expect(toggleScale(1.4, 3.2, 1.5)).toBe(1);
  });

  it('takes one step where 100 % is no closer than the fit', () => {
    expect(toggleScale(1, 1, 1.5)).toBe(1.5);
  });
});

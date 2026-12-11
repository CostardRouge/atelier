import { describe, expect, it } from 'vitest';
import { FAST, paceOf, paceWords } from './recap-pace';

const pages = (n: number) => ({ pages: Array.from({ length: n }, () => ({}) as never) });

describe('the film’s pace', () => {
  it('speaks of pictures when each slide is one, set apart from the opener’s lead', () => {
    const p = paceOf({ total: 17, lead: 2 }, pages(40), 40)!;
    expect(p.oneEach).toBe(true);
    expect(p.perPicture).toBeCloseTo(0.375);
    expect(p.fast).toBe(true);
    expect(paceWords(p)).toBe('≈ 0.4 s a picture · 40 pictures');
  });
  it('speaks of slides when they hold several, fast below a second a slide', () => {
    const slow = paceOf({ total: 62.7 }, pages(16), 40)!;
    expect(slow.fast).toBe(false);
    expect(paceWords(slow)).toBe('≈ 3.9 s a slide · 16 slides, 40 pictures');
    expect(paceOf({ total: 15 }, pages(16), 40)!.fast).toBe(FAST.slide > 15 / 16);
  });
  it('says nothing over one slide or one picture', () => {
    expect(paceOf({ total: 7 }, pages(1), 12)).toBeNull();
    expect(paceOf({ total: 7 }, pages(3), 1)).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { defaultCarousel, readCarousel } from './recap-carousel';
import { createRecapDoc, readRecapDoc, withPictures, withRecap, type RecapDoc, type RecapPicture } from './recap-doc';
import { ruleBand, ruleReport, ruleWords } from './recap-rule';
import { resolveRecap } from './recap-slots';
import { readyRecap } from './recap-suggest';

const pic = (key: string, day: string, over: Partial<RecapPicture> = {}): RecapPicture => ({ key, origin: 'winnow', name: `${key}.jpg`, kind: 'photo', day, minute: 780, device: 'ILCE-7CM2', ...over });
const at = (doc: RecapDoc, day: string) => resolveRecap(doc).slots.find((s) => s.id === day)!;
const rules = (doc: RecapDoc, patch: Partial<RecapDoc['carousel']>) => withRecap(doc, { carousel: { ...doc.carousel, ...patch } });

const POOL = [
  // The 1st: the sharper one is far from midday.
  pic('noon', '2026-11-01', { sharp: 10 }),
  pic('sharp', '2026-11-01', { sharp: 90, minute: 1200 }),
  // The 2nd: a screenshot alone.
  pic('screen', '2026-11-02', { device: undefined }),
  // The 3rd: one he marked, that nothing named a camera for.
  pic('kept', '2026-11-03', { device: undefined, fav: true }),
  // The 4th: a pick and a ♥.
  pic('pick', '2026-11-04', { picked: true }),
  pic('fav', '2026-11-04', { fav: true }),
  // The 5th: a clip and a photo, equal.
  pic('clip', '2026-11-05', { kind: 'video' }),
  pic('photo', '2026-11-05', { minute: 1000 }),
];
const month = () => withPictures(createRecapDoc('month', 'local', { anchor: '2026-11-01', now: 1 }), POOL);

describe('the rule on a template’s own days', () => {
  it('follows his preferences, then a photo, then midday', () => {
    expect(at(month(), '2026-11-01').picture?.key).toBe('sharp');
    expect(at(rules(month(), { rules: { leave: {}, prefer: ['fav', 'pick'] } }), '2026-11-01').picture?.key).toBe('noon');
    expect(at(month(), '2026-11-04').picture?.key).toBe('fav');
    expect(at(rules(month(), { rules: { leave: {}, prefer: ['pick', 'fav'] } }), '2026-11-04').picture?.key).toBe('pick');
    expect(at(month(), '2026-11-05').picture?.key).toBe('photo');
  });

  it('leaves a screenshot out, never one he marked, and still offers it to his hand', () => {
    const day = at(month(), '2026-11-02');
    expect(day.picture).toBeNull();
    expect(day.candidates.map((p) => p.key)).toEqual(['screen']);
    expect(at(rules(month(), { rules: { leave: { screen: false }, prefer: ['fav'] } }), '2026-11-02').picture?.key).toBe('screen');
    expect(at(month(), '2026-11-03').picture?.key).toBe('kept');
  });

  it('draws from the ♥ only when asked: «Auto» never empties a day for want of one', () => {
    expect(resolveRecap(month()).slots.filter((s) => !s.flow && s.picture)).toHaveLength(4);
    const favs = resolveRecap(rules(month(), { picksOnly: 'favs' })).slots.filter((s) => !s.flow && s.picture);
    expect(favs.map((s) => s.picture!.key)).toEqual(['kept', 'fav']);
  });

  it('leaves a recap made before as it was', () => {
    const { ownPlaces: _o, ...kept } = month().carousel;
    void _o;
    const old = withPictures(readRecapDoc({ ...month(), pictures: [], carousel: kept }, 'local')!, POOL);
    expect(old.carousel.ownPlaces).toBe(false);
    expect(at(old, '2026-11-01').picture?.key).toBe('noon');
    expect(at(old, '2026-11-02').picture?.key).toBe('screen');
    expect(readCarousel(defaultCarousel('month'), 'month').ownPlaces).toBe(true);
    // A new one made in its dress follows the rule: it has printed nothing yet.
    const next = readyRecap({ key: 'month:2026-12', template: 'month', anchor: '2026-12-01', range: null, label: 'December 2026', as: null, model: old } as unknown as Parameters<typeof readyRecap>[0], 'local', 5);
    expect(next.carousel.ownPlaces).toBe(true);
  });

  it('plays a day’s clip first in One second a day, the stats of a Wrapped never empty', () => {
    const second = withRecap(withPictures(createRecapDoc('second', 'local', { now: 1 }), POOL), { range: { from: '2026-11-01', to: '2026-11-30' } });
    expect(at(second, '2026-11-05').picture?.key).toBe('clip');
    const screens = withRecap(withPictures(createRecapDoc('wrapped', 'local', { now: 1 }), [pic('a', '2026-11-02', { device: undefined })]), { range: { from: '2026-11-01', to: '2026-11-30' } });
    expect(at(screens, 'w:best').picture?.key).toBe('a');
  });
});

describe('what the rule says', () => {
  it('counts what it left out, day by day', () => {
    const doc = month();
    expect(ruleReport(doc, resolveRecap(doc).inScope, 8)).toMatchObject({ left: { screen: 1 }, kept: 7, favs: 2, picks: 1, draws: 'all' });
  });

  it('counts the picks against the places the template fills', () => {
    const grid = withRecap(withPictures(createRecapDoc('grid', 'local', { now: 1 }), POOL), { range: { from: '2026-11-01', to: '2026-11-30' } });
    const pool = resolveRecap(grid).inScope;
    expect(ruleReport(grid, pool, 1).draws).toBe('favs');
    expect(ruleReport(grid, pool, 9).draws).toBe('all');
  });

  it('reads as one line', () => {
    const c = defaultCarousel('dump');
    expect(ruleWords(c, true)).toBe('Your ♥, picks, then stars first — no screenshots, burst doubles or look-alikes');
    expect(ruleWords(c, false)).toBe('Your picks, stars, then edited first — no screenshots, burst doubles or look-alikes');
    expect(ruleWords({ ...c, picksOnly: 'favs' }, true)).toMatch(/^Only your ♥, picks, stars, then edited first/);
    expect(ruleWords({ picksOnly: null, rules: { leave: { screen: false, burst: false, alike: false }, prefer: [] } }, true)).toBe('Spread through the days');
    expect(ruleBand(c, true)).toBe('Auto · ♥, picks first');
  });
});

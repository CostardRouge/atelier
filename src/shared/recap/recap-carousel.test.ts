import { describe, expect, it } from 'vitest';
import { createRecapDoc, withPictures, withRecap, type RecapPicture } from './recap-doc';
import { burstsOf, carouselPool, readCarousel } from './recap-carousel';
import { carouselSlides, clipSlideNumbers, flowLayouts, layoutRecap, recapSlides } from './recap-layout';
import { holdingPick, resolveRecap } from './recap-slots';
import { readPictureRules } from '../sources/winnow/picture-rules';

const pic = (key: string, day: string, extra: Partial<RecapPicture> = {}): RecapPicture => ({ key, origin: 'local', name: key, kind: 'photo', day, device: 'ILCE-7M4', ...extra });

describe('a carousel’s pictures', () => {
  it('tells bursts by device and seconds, or by Winnow’s pile', () => {
    const list = [
      pic('a1', '2026-10-02', { second: 100 }),
      pic('a2', '2026-10-02', { second: 102 }),
      pic('a3', '2026-10-02', { second: 104 }),
      pic('lone', '2026-10-02', { second: 120 }),
      pic('other', '2026-10-02', { second: 101, device: 'iPhone 15 Pro' }),
      pic('w1', '2026-10-03', { burst: 9, instance: 'nas' }),
      pic('w2', '2026-10-03', { burst: 9, instance: 'nas' }),
      // A minute alone never makes a burst.
      pic('m1', '2026-10-04', { minute: 600 }),
      pic('m2', '2026-10-04', { minute: 600 }),
    ];
    const b = burstsOf(list);
    expect(new Set(['a1', 'a2', 'a3'].map((k) => b.get(k))).size).toBe(1);
    expect(b.has('lone')).toBe(false);
    expect(b.has('other')).toBe(false);
    expect(b.get('w1')).toBe(b.get('w2'));
    expect(b.has('m1')).toBe(false);
  });

  it('keeps one frame per burst, the best or the one picked, and nothing left out', () => {
    const list = [pic('a1', '2026-10-02', { second: 100 }), pic('a2', '2026-10-02', { second: 101, stars: 4 }), pic('b', '2026-10-05')];
    const base = { left: [], rules: readPictureRules(null), burstPick: {}, picksOnly: false };
    expect(carouselPool(list, base).map((p) => p.key)).toEqual(['a2', 'b']);
    const id = burstsOf(list).get('a1')!;
    expect(carouselPool(list, { ...base, burstPick: { [id]: 'a1' } }).map((p) => p.key)).toEqual(['a1', 'b']);
    expect(carouselPool(list, { ...base, left: ['b'] }).map((p) => p.key)).toEqual(['a2']);
    expect(carouselPool(list, { ...base, rules: { leave: { burst: false }, prefer: [] } })).toHaveLength(3);
  });

  it('reads untrusted settings; weeks only for a month', () => {
    expect(readCarousel(undefined, 'month').after).toBe('highlights');
    expect(readCarousel(undefined, 'grid').after).toBe('none');
    expect(readCarousel({ after: 'weeks' }, 'grid').after).toBe('none');
    const r = readCarousel({ highlights: 999, layouts: { 'p:0': 'six', 'p:1': 'nope' }, titles: 'head', left: ['a', 'a', 3] }, 'month');
    expect(r.highlights).toBe(60);
    expect(r.layouts).toEqual({ 'p:0': 'six' });
    expect(r.titles).toBe('head');
    expect(r.left).toEqual(['a']);
  });
});

describe('leaving a picture out', () => {
  it('changes its place only, the nearest in time coming in', () => {
    const list: RecapPicture[] = [];
    for (let d = 1; d <= 20; d++) list.push(pic(`d${d}`, `2026-10-${String(d).padStart(2, '0')}`, { minute: 600 }), pic(`e${d}`, `2026-10-${String(d).padStart(2, '0')}`, { minute: 900 }));
    const before = holdingPick(list, list, 8).map((p) => p.key);
    const gone = before[3];
    const after = holdingPick(list, list.filter((p) => p.key !== gone), 8).map((p) => p.key);
    expect(after).toHaveLength(8);
    expect(after.filter((k) => !before.includes(k))).toHaveLength(1);
    expect(after).not.toContain(gone);
  });
});

describe('a carousel’s slides', () => {
  const month = () => {
    let doc = createRecapDoc('month', 'local', { anchor: '2026-10-01', now: 1 });
    const pics: RecapPicture[] = [];
    for (let d = 1; d <= 20; d++) for (let i = 0; i < 3; i++) pics.push(pic(`p${d}-${i}`, `2026-10-${String(d).padStart(2, '0')}`, { minute: 600 + i * 60 }));
    pics.push(pic('clip', '2026-10-21', { kind: 'video' }));
    doc = withPictures(doc, pics);
    return doc;
  };

  it('lays highlights after a month’s calendar, the rhythm unless a slide is set', () => {
    const doc = month();
    const r = resolveRecap(doc);
    const layout = layoutRecap(doc, r);
    expect(layout.pages.map((p) => p.key)).toEqual(['first', 'p:0', 'p:1', 'p:2']);
    expect(flowLayouts(8).map((f) => f.layout)).toEqual(['oneTwo', 'full', 'four']);
    expect(flowLayouts(8, { 'p:0': 'six' }).map((f) => [f.layout, f.take])).toEqual([['six', 6], ['two', 2]]);
    // The clip's slide comes after the pages, and its ▶ says so.
    expect(carouselSlides(doc, r, layout).map((s) => s.key)).toEqual(['first', 'p:0', 'p:1', 'p:2', 'clip:2026-10-21']);
    expect(clipSlideNumbers(doc, r, layout).get('2026-10-21')).toBe(5);
  });

  it('shows every slide under the stage, and carries a carousel’s twenty', () => {
    // A Nest chosen by hand: a page per picture, twenty-six of them.
    let doc = createRecapDoc('nest', 'local', { anchor: '2026-10-01', now: 1 });
    const pics = Array.from({ length: 26 }, (_, i) => pic(`n${i}`, `2026-10-${String(1 + i).padStart(2, '0')}`));
    doc = withRecap(withPictures(doc, pics), { range: { from: '2026-10-01', to: '2026-10-31' }, count: 26, carousel: { ...doc.carousel, chosen: pics.map((p) => p.key) } });
    const r = resolveRecap(doc);
    const layout = layoutRecap(doc, r);
    expect(layout.pages).toHaveLength(26);
    const all = recapSlides(doc, r, layout);
    expect(all.map((s) => (s.kind === 'page' ? s.page : -1))).toEqual(Array.from({ length: 26 }, (_, i) => i));
    expect(carouselSlides(doc, r, layout)).toEqual(all.slice(0, 20));
    // The opener's slide counts among a carousel's twenty, and stays first under the stage.
    expect(recapSlides(doc, r, layout, true)).toHaveLength(27);
    expect(carouselSlides(doc, r, layout, true).map((s) => s.key)).toEqual(['opener', ...all.slice(0, 19).map((s) => s.key)]);
  });

  it('follows the author’s order, and numbers the running heads in it', () => {
    let doc = month();
    doc = withRecap(doc, { carousel: { ...doc.carousel, order: ['first', 'clip:2026-10-21', 'p:2'], titles: 'head' } });
    const r = resolveRecap(doc);
    const layout = layoutRecap(doc, r);
    expect(layout.pages.map((p) => p.key)).toEqual(['first', 'p:2', 'p:0', 'p:1']);
    expect(clipSlideNumbers(doc, r, layout).get('2026-10-21')).toBe(2);
    const run = layout.pages[1].parts.find((p) => p.kind === 'text' && p.role === 'running');
    expect(run && run.kind === 'text' ? run.text : '').toMatch(/· 3\/5$/);
    expect(layout.pages[0].parts.some((p) => p.kind === 'text' && p.role === 'running')).toBe(false);
  });

  it('gives a month a slide per week when asked', () => {
    let doc = month();
    doc = withRecap(doc, { carousel: { ...doc.carousel, after: 'weeks' } });
    const layout = layoutRecap(doc, resolveRecap(doc));
    // Oct 2026 starts on a Thursday: weeks of 1–4, 5–11, 12–18, 19–25 hold pictures (21 has the clip).
    expect(layout.pages.map((p) => p.key)).toEqual(['first', 'w:0', 'w:1', 'w:2', 'w:3']);
  });
});

describe('a dump never lays what it cannot show', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => pic(`d${i}`, `2026-10-${String(1 + (i % 28)).padStart(2, '0')}`, { minute: 600 + i }));
  const dumpOf = (count: number, have: number) => {
    const d = createRecapDoc('dump', 'local', { anchor: '2026-10-01', now: 1 });
    return withRecap(withPictures(d, many(have)), { range: { from: '2026-10-01', to: '2026-10-31' }, count }, 2);
  };
  const laid = (count: number, have: number) => {
    const doc = dumpOf(count, have);
    const r = resolveRecap(doc);
    const layout = layoutRecap(doc, r);
    const cells = layout.pages.flatMap((p) => p.parts.flatMap((q) => (q.kind === 'cell' ? [q.id] : [])));
    return { pages: layout.pages.length, cells, empty: cells.filter((id) => !r.slots.find((s) => s.id === id)?.picture).length };
  };

  it('forty asked, ten in the pool: ten pictures on their slides, no empty place', () => {
    const { pages, cells, empty } = laid(40, 10);
    expect(new Set(cells).size).toBe(10);
    expect(empty).toBe(0);
    expect(pages).toBe(5);
  });

  it('sixty fit their twenty slides: the rhythm gives way rather than drop one', () => {
    expect(new Set(laid(60, 60).cells).size).toBe(60);
    const fl = flowLayouts(59);
    expect(fl.length).toBeLessThanOrEqual(19);
    expect(fl.reduce((n, f) => n + f.take, 0)).toBe(59);
    // Room to spare: the rhythm as it was.
    expect(flowLayouts(39).map((f) => f.layout).slice(0, 5)).toEqual(flowLayouts(15).map((f) => f.layout).slice(0, 5));
  });
});

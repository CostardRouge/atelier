import { describe, expect, it } from 'vitest';
import { createRecapDoc, readRecapDoc, withPictures, withRecap, type RecapPicture } from './recap-doc';
import { carouselReport } from './recap-carousel';
import { carouselCount, countMax, deleteTarget, flowKeys, heldAssets, oneFolder, otherShownPhotos, shownPhotoAround, withDevelopOn, withHandPicked, replaceCandidates, shownCount, withAdded, withCount, withJoined, withPlaced, withFlowOrder, withMovedFlow, withRemoved, withReplaced, withRestored, withRuleAgain, withSwappedFlow } from './recap-selection';
import { resolveRecap } from './recap-slots';
import { DEFAULT_DEVELOP } from '../develop/develop';

const pic = (i: number, extra: Partial<RecapPicture> = {}): RecapPicture => ({
  key: `p${i}`,
  origin: 'winnow',
  instance: 'nas',
  asset: i,
  name: `IMG_${i}.jpg`,
  kind: 'photo',
  day: `2026-10-${String(1 + (i % 28)).padStart(2, '0')}`,
  minute: 600 + i,
  device: 'ILCE-7M4',
  ...extra,
});

const dump = (pics: RecapPicture[], count = 6) => {
  let doc = createRecapDoc('dump', 'local', { anchor: '2026-10-01', now: 1 });
  doc = withRecap(withPictures(doc, pics), { range: { from: '2026-10-01', to: '2026-10-31' }, count });
  return doc;
};

describe('removing a picture from a carousel', () => {
  it('shrinks it by one and freezes the selection; nothing comes in', () => {
    const doc = dump(Array.from({ length: 20 }, (_, i) => pic(i)));
    const r = resolveRecap(doc);
    const before = flowKeys(r);
    expect(before).toHaveLength(6);
    const after = withRemoved(doc, r, before[2], 2);
    const r2 = resolveRecap(after);
    expect(flowKeys(r2)).toEqual(before.filter((k) => k !== before[2]));
    expect(after.carousel.left).toEqual([before[2]]);
    // Frozen: a rule changed afterwards reshuffles nothing.
    const ruled = withRecap(after, { carousel: { ...after.carousel, rules: { leave: {}, prefer: ['stars'] } } }, 3);
    expect(flowKeys(resolveRecap(ruled))).toEqual(flowKeys(r2));
    // ↺ brings it back at its moment; «the rule again» unfreezes.
    expect(flowKeys(resolveRecap(withRestored(after, r2, before[2], 4)))).toEqual(before);
    expect(withRuleAgain(after, 5).carousel).toMatchObject({ chosen: null, left: [] });
  });

  it('replaces with one of the next best, nearest in time, never a look-alike of what stays', () => {
    const pics = Array.from({ length: 20 }, (_, i) => pic(i));
    // p30 looks like p0 (same folder, a minute apart, a bit apart): never offered while p0 stays.
    pics.push(pic(30, { day: pics[0].day, minute: 601, folder: 7, phash: '1023' }));
    pics[0] = { ...pics[0], folder: 7, phash: '1022' };
    const doc = dump(pics);
    const r = resolveRecap(doc);
    const keys = flowKeys(r);
    const aim = keys.find((k) => k !== 'p0')!;
    const offered = replaceCandidates(doc, r, aim).map((p) => p.key);
    expect(offered.length).toBeGreaterThan(0);
    expect(offered.some((k) => keys.includes(k))).toBe(false);
    if (keys.includes('p0')) expect(offered).not.toContain('p30');
    const next = withReplaced(doc, r, aim, offered[0], 2);
    const now = flowKeys(resolveRecap(next));
    expect(now).toHaveLength(6);
    expect(now).toContain(offered[0]);
    expect(now).not.toContain(aim);
  });

  it('draws from the picks only when they fill the places', () => {
    const pics = Array.from({ length: 30 }, (_, i) => pic(i, { picked: i < 8 }));
    expect(carouselReport(pics, dump(pics).carousel, 6).picksOnly).toBe(true);
    expect(carouselReport(pics, dump(pics).carousel, 12).picksOnly).toBe(false);
    expect(flowKeys(resolveRecap(dump(pics, 6))).every((k) => Number(k.slice(1)) < 8)).toBe(true);
  });

  it('leaves out look-alikes and screenshots by the shared conditions', () => {
    const pics = [pic(1, { folder: 3, phash: '255', stars: 4 }), pic(2, { folder: 3, phash: '254', minute: 602, day: pic(1).day }), pic(3, { name: 'IMG_3.png' }), pic(4, { device: undefined }), pic(5)];
    const r = carouselReport(pics, dump(pics).carousel);
    expect(r.pool.map((p) => p.key)).toEqual(['p1', 'p5']);
    expect(r.left).toEqual({ screen: 2, burst: 0, alike: 1 });
  });

  it('keeps the order he sets: a swap, then a replacement and a return in place', () => {
    const doc = dump(Array.from({ length: 20 }, (_, i) => pic(i)));
    const r = resolveRecap(doc);
    const k = flowKeys(r);
    const swapped = withSwappedFlow(doc, r, k[0], k[3], 2);
    const r2 = resolveRecap(swapped);
    expect(flowKeys(r2)).toEqual([k[3], k[1], k[2], k[0], k[4], k[5]]);
    // The slots follow: the first place shows what was the fourth.
    expect(r2.slots[0].picture?.key).toBe(k[3]);
    const by = replaceCandidates(swapped, r2, k[1])[0].key;
    const r3 = resolveRecap(withReplaced(swapped, r2, k[1], by, 3));
    expect(flowKeys(r3)).toEqual([k[3], by, k[2], k[0], k[4], k[5]]);
    const removed = withRemoved(swapped, r2, k[4], 4);
    expect(flowKeys(resolveRecap(withRestored(removed, resolveRecap(removed), k[4], 5)))).toEqual([k[3], k[1], k[2], k[0], k[4], k[5]]);
  });

  it('moves a picture between two others, the rest keeping their order', () => {
    const doc = dump(Array.from({ length: 20 }, (_, i) => pic(i)));
    const r = resolveRecap(doc);
    const k = flowKeys(r);
    expect(flowKeys(resolveRecap(withMovedFlow(doc, r, k[0], k[3], 2)))).toEqual([k[1], k[2], k[0], k[3], k[4], k[5]]);
    expect(flowKeys(resolveRecap(withMovedFlow(doc, r, k[4], k[1], 2)))).toEqual([k[0], k[4], k[1], k[2], k[3], k[5]]);
    expect(flowKeys(resolveRecap(withMovedFlow(doc, r, k[1], null, 2)))).toEqual([k[0], k[2], k[3], k[4], k[5], k[1]]);
    // Dropped where it already is: nothing changes, nothing freezes.
    expect(withMovedFlow(doc, r, k[1], k[2], 2)).toBe(doc);
  });

  it('takes a whole new order at once, and only one of the same pictures', () => {
    const doc = dump(Array.from({ length: 20 }, (_, i) => pic(i)));
    const r = resolveRecap(doc);
    const k = flowKeys(r);
    const turned = [...k].reverse();
    const out = withFlowOrder(doc, r, turned, 2);
    expect(flowKeys(resolveRecap(out))).toEqual(turned);
    expect(out.carousel.chosen).toEqual(turned);
    // The same order, a picture missing, one twice, a stranger: refused, the document as it was.
    expect(withFlowOrder(doc, r, k, 2)).toBe(doc);
    expect(withFlowOrder(doc, r, turned.slice(1), 2)).toBe(doc);
    expect(withFlowOrder(doc, r, [turned[0], ...turned.slice(0, -1)], 2)).toBe(doc);
    expect(withFlowOrder(doc, r, ['nope', ...turned.slice(1)], 2)).toBe(doc);
  });
});


describe('the number of pictures (his ask, 2026-11-06)', () => {
  const pics = Array.from({ length: 20 }, (_, i) => pic(i, i % 3 === 0 ? { picked: true } : {}));

  it('chosen by the rule: the count changes and the rule spreads again', () => {
    const doc = withCount(dump(pics), 9, 2);
    expect(doc.count).toBe(9);
    expect(doc.carousel.chosen).toBeNull();
    expect(flowKeys(resolveRecap(doc))).toHaveLength(9);
  });

  it('frozen: more adds the next best at their moment, his order kept; fewer benches the least liked', () => {
    let doc = dump(pics);
    const r = resolveRecap(doc);
    const first = flowKeys(r);
    doc = withSwappedFlow(doc, r, first[0], first[1], 2);
    const his = doc.carousel.chosen!;
    const more = withCount(doc, 9, 3);
    expect(carouselCount(more)).toBe(9);
    const kept = more.carousel.chosen!.filter((k) => his.includes(k));
    expect(kept).toEqual(his);
    expect(flowKeys(resolveRecap(more))).toHaveLength(9);
    const fewer = withCount(more, 4, 4);
    expect(fewer.carousel.chosen).toHaveLength(4);
    expect(fewer.carousel.left).toHaveLength(5);
    // Back up: the free pictures first, the bench only when nothing else is free.
    const again = withCount(fewer, 5, 5);
    expect(again.carousel.chosen!.some((k) => fewer.carousel.left.includes(k))).toBe(false);
  });

  it('pictures added by hand join the carousel at their moment, the count with them', () => {
    const doc = dump(pics.slice(0, 10), 4);
    const added = pic(30, { day: '2026-10-15', minute: 700 });
    const joined = withJoined(withPictures(doc, [added]), [added.key], 2);
    expect(joined.carousel.chosen).toContain('p30');
    expect(joined.count).toBe(5);
    const keys = joined.carousel.chosen!;
    const days = keys.map((k) => joined.pictures.find((p) => p.key === k)!.day!);
    expect([...days].sort()).toEqual(days);
    // Outside the days: it joins too, and the dump's period stretches to it (his report: «Add» did nothing).
    const far = pic(31, { day: '2025-01-01' });
    const farJoined = withJoined(withPictures(doc, [far]), [far.key], 3);
    expect(farJoined.carousel.chosen).toContain('p31');
    expect(farJoined.range).toEqual({ from: '2025-01-01', to: '2026-10-31' });
    expect(flowKeys(resolveRecap(farJoined))).toContain('p31');
  });

  it('an empty recap chosen by hand takes what «Add» brings, whatever its days', () => {
    let doc = dump([], 6);
    doc = withRecap(doc, { carousel: { ...doc.carousel, chosen: [], byHand: true } }, 2);
    const added = [pic(40, { day: '2026-12-02' }), pic(41, { day: '2026-12-03' })];
    const after = withAdded(withPictures(doc, added), added.map((p) => p.key), 3);
    expect(flowKeys(resolveRecap(after))).toEqual(['p40', 'p41']);
    expect(shownCount(after, ['p40', 'p41'])).toBe(2);
  });
});

describe('adding to a recap with no carousel', () => {
  it('lands each picture on an empty place — its own day first — and keeps the rest in the pool', () => {
    let doc = createRecapDoc('month', 'local', { anchor: '2026-10-01', now: 1 });
    doc = withRecap(doc, { carousel: { ...doc.carousel, after: 'none' } }, 2);
    const own = pic(50, { day: '2026-10-07' });
    const other = pic(51, { day: '2025-03-03' });
    const pooled = withPictures(doc, [own, other], 3);
    const { doc: after, placed } = withPlaced(pooled, [own.key, other.key], 3);
    // The October day already shows its own picture by the rule; the other lands on the first empty place.
    expect(placed).toBe(1);
    const r = resolveRecap(after);
    expect(r.slots.find((s) => s.day === '2026-10-07')?.picture?.key).toBe('p50');
    expect(r.slots.find((s) => s.picture?.key === 'p51')?.pinned).toBe(true);
    expect(shownCount(after, ['p50', 'p51'])).toBe(2);
    expect(withAdded(pooled, [own.key, other.key], 3)).toEqual(after);
  });
});

describe('what the picker draws as held', () => {
  it('is what the recap shows, never the whole pool', () => {
    const doc = dump(Array.from({ length: 20 }, (_, i) => pic(i)), 5);
    const r = resolveRecap(doc);
    const held = heldAssets(doc.pictures, r, 'nas');
    expect(held.size).toBe(5);
    expect([...held].sort((a, b) => a - b)).toEqual(flowKeys(r).map((k) => doc.pictures.find((p) => p.key === k)!.asset!).sort((a, b) => a - b));
    // Another instance holds nothing here.
    expect(heldAssets(doc.pictures, r, 'other').size).toBe(0);
    // A pooled picture is not held, so the picker lets it be ticked — and ticking it joins.
    const pooled = doc.pictures.find((p) => !held.has(p.asset!))!;
    expect(withJoined(doc, [pooled.key], 2).carousel.chosen).toContain(pooled.key);
  });
});

describe('the ticks become the carousel («Use these N»)', () => {
  const twenty = Array.from({ length: 20 }, (_, i) => pic(i));

  it('holds exactly his ticks, in the order he ticked them, the count with them', () => {
    const doc = dump(twenty, 6);
    const ticks = ['p12', 'p3', 'p17', 'p3', 'p8'];
    const next = withHandPicked(doc, ticks, 2);
    expect(next.carousel.chosen).toEqual(['p12', 'p3', 'p17', 'p8']);
    expect(next.count).toBe(4);
    expect(flowKeys(resolveRecap(next))).toEqual(['p12', 'p3', 'p17', 'p8']);
    expect(carouselCount(next)).toBe(4);
  });

  it('stretches the period to the ticks, skips what the pool does not know, keeps the bench clear', () => {
    const before = pic(40, { day: '2026-09-29' });
    let doc = dump([...twenty, before], 6);
    doc = withRecap(doc, { carousel: { ...doc.carousel, left: ['p40', 'p2'] } });
    const next = withHandPicked(doc, ['p40', 'nope', 'p5'], 2);
    expect(next.carousel.chosen).toEqual(['p40', 'p5']);
    expect(next.range).toEqual({ from: '2026-09-29', to: '2026-10-31' });
    expect(next.carousel.left).toEqual(['p2']);
  });

  it('changes nothing when the recap draws no carousel or nothing is known', () => {
    const doc = dump(twenty, 6);
    expect(withHandPicked(doc, ['nope'], 2)).toBe(doc);
    const week = withPictures(createRecapDoc('week', 'local', { anchor: '2026-10-05', now: 1 }), twenty);
    expect(withHandPicked(week, ['p1'], 2)).toBe(week);
  });

  it('a month\'s highlights become his ticks, none the first page shows', () => {
    // A second picture on two days, which the day cells cannot both show.
    const extra = [pic(50, { day: '2026-10-02', minute: 300 }), pic(51, { day: '2026-10-10', minute: 300 })];
    const month = withPictures(createRecapDoc('month', 'local', { anchor: '2026-10-01', now: 1 }), [...twenty, ...extra]);
    const r = resolveRecap(month);
    const onPage = new Set(r.slots.flatMap((s) => (!s.flow && s.picture ? [s.picture.key] : [])));
    const offPage = ['p51', 'p50', 'p1', 'p9'].filter((k) => !onPage.has(k));
    expect(offPage).toHaveLength(2);
    const next = withHandPicked(month, ['p1', 'p51', 'p9', 'p50'], 2);
    expect(next.carousel.chosen).toEqual(['p1', 'p51', 'p9', 'p50'].filter((k) => !onPage.has(k)));
    expect(next.carousel.highlights).toBe(next.carousel.chosen!.length);
  });
});

describe('a carousel chosen by hand', () => {
  const twenty = Array.from({ length: 20 }, (_, i) => pic(i));

  it('starts empty, the rule choosing nothing, and keeps that through a save', () => {
    let doc = createRecapDoc('dump', 'local', { anchor: '2026-10-01', now: 1, byHand: true });
    doc = withRecap(withPictures(doc, twenty), { range: { from: '2026-10-01', to: '2026-10-31' } });
    expect(doc.carousel.byHand).toBe(true);
    expect(flowKeys(resolveRecap(doc))).toEqual([]);
    const back = readRecapDoc(JSON.parse(JSON.stringify(doc)), 'local')!;
    expect(back.carousel.byHand).toBe(true);
    expect(back.carousel.chosen).toEqual([]);
    // A template with no carousel of pictures is never by hand.
    expect(createRecapDoc('week', 'local', { now: 1, byHand: true }).carousel.byHand).toBe(false);
  });

  it('his ticks fill it and remember their folder; the rule again turns it off', () => {
    const doc = dump(twenty, 6);
    const picked = withHandPicked(doc, ['p4', 'p2'], 2, { instance: 'nas', session: 7 });
    expect(picked.carousel.byHand).toBe(true);
    expect(picked.carousel.pickedFrom).toEqual({ instance: 'nas', session: 7 });
    const back = readRecapDoc(JSON.parse(JSON.stringify(picked)), 'local')!;
    expect(back.carousel.pickedFrom).toEqual({ instance: 'nas', session: 7 });
    // Ticks from several folders keep the folder he had.
    expect(withHandPicked(picked, ['p5'], 3, null).carousel.pickedFrom).toEqual({ instance: 'nas', session: 7 });
    const ruled = withRuleAgain(picked, 4);
    expect(ruled.carousel.byHand).toBe(false);
    // The rule picks again, as many as he had.
    expect(flowKeys(resolveRecap(ruled))).toHaveLength(ruled.count);
  });

  it('names one folder only when every tick came from it', () => {
    expect(oneFolder([7, 7, 7])).toBe(7);
    expect(oneFolder([7, 8])).toBeNull();
    expect(oneFolder([7, null])).toBeNull();
    expect(oneFolder([])).toBeNull();
  });
});

describe('what Delete removes', () => {
  const slot = (id: string, key: string | null) => ({ id, day: null, label: id, picture: key ? pic(Number(key.slice(1)), { key }) : null, pinned: false, cleared: false, candidates: [] });
  const page = (...ids: string[]) => ({ key: 'p', width: 1080, height: 1920, bleed: true, parts: ids.map((id, i) => ({ kind: 'cell' as const, id, box: { x: 0, y: 0, w: 1, h: 1 }, col: i, row: 0, index: i, number: String(i + 1), words: 'inside' as const })) });
  const slots = [slot('n:0', 'p0'), slot('n:1', 'p1'), slot('n:2', 'p2'), slot('n:3', null)];

  it('is the cell in hand when the page shown holds it', () => {
    expect(deleteTarget(page('n:1', 'n:2'), slots, 'n:2')?.id).toBe('n:2');
  });
  it('is the page’s only picture when the hold is elsewhere or none', () => {
    expect(deleteTarget(page('n:1'), slots, 'n:0')?.id).toBe('n:1');
    expect(deleteTarget(page('n:1', 'n:3'), slots, null)?.id).toBe('n:1');
  });
  it('is nothing when several pictures are shown and none is in hand, or the cell in hand is empty', () => {
    expect(deleteTarget(page('n:1', 'n:2'), slots, 'n:0')).toBeNull();
    expect(deleteTarget(page('n:3'), slots, 'n:3')).toBeNull();
    expect(deleteTarget(undefined, slots, 'n:1')).toBeNull();
  });
});

describe('the number follows the pictures chosen', () => {
  it('rises and falls with each one added or taken out, never past the most a recap holds', () => {
    const all = Array.from({ length: 70 }, (_, i) => pic(i));
    let doc = dump(all, 12);
    doc = withHandPicked(doc, all.slice(0, 10).map((p) => p.key), 2);
    expect(doc.count).toBe(10);
    const r = resolveRecap(doc);
    const fewer = withRemoved(doc, r, 'p3', 3);
    expect(fewer.count).toBe(9);
    const more = withJoined(fewer, ['p40', 'p41'], 4);
    expect(more.count).toBe(11);
    // Full: what does not fit stays in the pool.
    const full = withJoined(more, all.map((p) => p.key), 5);
    expect(full.carousel.chosen).toHaveLength(countMax(full));
    expect(full.count).toBe(countMax(full));
    const outside = all.find((p) => !full.carousel.chosen!.includes(p.key))!.key;
    expect(withRestored(full, resolveRecap(full), outside, 6)).toBe(full);
    // «Let the rule choose again» starts from his number.
    expect(withRuleAgain(full, 7).count).toBe(countMax(full));
  });
});

describe('a develop spread from the sheet', () => {
  it('reaches the other photographs the recap shows — never a clip, the pool nor the open one', () => {
    const pics = [...Array.from({ length: 12 }, (_, i) => pic(i)), pic(12, { kind: 'video' })];
    const doc = withRecap(dump(pics, 5), { carousel: { ...dump(pics, 5).carousel, chosen: ['p0', 'p1', 'p12', 'p2', 'p3'] } });
    const r = resolveRecap(doc);
    expect(flowKeys(r)).toEqual(['p0', 'p1', 'p12', 'p2', 'p3']);
    expect(otherShownPhotos(r, 'p1')).toEqual(['p0', 'p2', 'p3']);
    expect(otherShownPhotos(r)).toEqual(['p0', 'p1', 'p2', 'p3']);
  });

  it('names the photographs either side of the open one, in the places’ order, with no wrap', () => {
    const pics = Array.from({ length: 14 }, (_, i) => pic(i, i === 12 ? { kind: 'video' } : {}));
    const doc = withRecap(dump(pics, 5), { carousel: { ...dump(pics, 5).carousel, chosen: ['p0', 'p1', 'p12', 'p2', 'p3'] } });
    const r = resolveRecap(doc);
    expect(shownPhotoAround(r, 'p0')).toEqual({ index: 0, count: 4, previous: null, next: 'p1' });
    // The clip between them is stepped over: the sheet pages photographs.
    expect(shownPhotoAround(r, 'p1')).toEqual({ index: 1, count: 4, previous: 'p0', next: 'p2' });
    expect(shownPhotoAround(r, 'p3')).toEqual({ index: 3, count: 4, previous: 'p2', next: null });
    // A clip, and a picture of the pool the recap does not show, stand nowhere.
    expect(shownPhotoAround(r, 'p12')).toBeNull();
    expect(shownPhotoAround(r, 'p9')).toBeNull();
  });

  it('writes each its own copy in one step, blank numbers as «as shot», and leaves the rest of the picture alone', () => {
    const doc = dump([pic(0, { material: 'sensor' }), pic(1), pic(2, { kind: 'video' }), pic(3)]);
    const numbers = { ...DEFAULT_DEVELOP, exposure: 0.4, contrast: 12 };
    const out = withDevelopOn(doc, ['p0', 'p1', 'p2', 'nope'], numbers);
    const by = new Map(out.pictures.map((p) => [p.key, p]));
    expect(by.get('p0')?.develop).toEqual(numbers);
    expect(by.get('p0')?.develop).not.toBe(numbers);
    expect(by.get('p0')?.develop).not.toBe(by.get('p1')?.develop);
    expect(by.get('p0')?.material).toBe('sensor');
    // A clip is drawn ungraded; a picture not named keeps what it had.
    expect(by.get('p2')?.develop ?? null).toBeNull();
    expect(by.get('p3')?.develop ?? null).toBeNull();
    expect(out.updatedAt).toBeGreaterThan(doc.updatedAt);
    // Back to as shot.
    expect(withDevelopOn(out, ['p0'], { ...DEFAULT_DEVELOP }).pictures[0].develop).toBeNull();
    expect(withDevelopOn(out, ['p0'], null).pictures[0].develop).toBeNull();
    // Nothing named, nothing written: the same document.
    expect(withDevelopOn(doc, [], numbers)).toBe(doc);
    expect(withDevelopOn(doc, ['nope'], numbers)).toBe(doc);
  });

  it('carries a chosen base curve onto the RAWs among them, and leaves each its own when none was chosen', () => {
    const doc = dump([pic(0, { name: 'a.DNG', curve: 'shadows' }), pic(1, { name: 'b.ARW' }), pic(2, { name: 'c.jpg' }), pic(3, { name: 'd.DNG' })]);
    const numbers = { ...DEFAULT_DEVELOP, exposure: 0.4 };
    const carried = new Map(withDevelopOn(doc, ['p0', 'p1', 'p2', 'p3'], numbers, 'linear').pictures.map((p) => [p.key, p]));
    expect(carried.get('p0')?.curve).toBe('linear');
    expect(carried.get('p1')?.curve).toBe('linear');
    expect(carried.get('p2')?.curve).toBeUndefined();
    expect(carried.get('p3')?.curve).toBe('linear');
    // Standard is an ARW's opening: stored as nothing there, as a choice on a DNG.
    const standard = new Map(withDevelopOn(doc, ['p1', 'p3'], numbers, 'standard').pictures.map((p) => [p.key, p]));
    expect(standard.get('p1')?.curve).toBeUndefined();
    expect(standard.get('p3')?.curve).toBe('standard');
    // None chosen at the source: each keeps its own.
    expect(withDevelopOn(doc, ['p0'], numbers).pictures[0].curve).toBe('shadows');
  });
});

/**
 * The carousel's corrections (removal lab, his yes of 2026-11-05): two
 * gestures where there was one. ✕ REMOVES — the carousel holds one fewer,
 * nothing comes in; ⇄ REPLACES — he chooses among the next best for that
 * place. The first correction FREEZES the selection (`carousel.chosen`): the
 * rule no longer reshuffles it until «Let the rule choose again».
 *
 * Pure.
 */

import { MAX_SLIDES, isListTemplate, withPick, withRecap, type RecapDoc, type RecapPicture } from './recap-doc';
import { MAX_HIGHLIGHTS, carouselPool, carouselReport, factsOf, rankByRules, type PickedFrom } from './recap-carousel';
import { looksAlike } from '../sources/winnow/picture-rules';
import { byTime, resolveRecap, type RecapSlot, type ResolvedRecap } from './recap-slots';
import type { RecapPage } from './recap-layout';
import { isBlankDevelop, type DevelopSettings } from '../develop/develop';
import { storedSensorCurve, type SensorCurve } from '../develop/sensor-curve';
import { isRawImage } from '../library/assets';

/** The carousel's pictures as the person sees them: its flow places' pictures, by key, in their places' order. */
export function flowKeys(resolved: ResolvedRecap): string[] {
  return resolved.slots.flatMap((s) => (s.flow && s.picture ? [s.picture.key] : []));
}

/** True once a correction froze the selection. */
export const isFrozen = (doc: RecapDoc) => doc.carousel.chosen !== null;

/**
 * The number a frozen selection writes back: a dump's, a sheet's or a Nest's `count`, else the highlights — so the
 * number the recap says is always the pictures it shows (his ask of 2026-12-12: «ça devrait changer ce paramètre
 * automatiquement … si j'en supprime, si j'en rajoute»), and «Let the rule choose again» starts from it.
 */
function numberOf(doc: RecapDoc, chosen: readonly string[]): { count?: number } {
  const n = Math.max(1, Math.min(countMax(doc), chosen.length));
  return isListTemplate(doc.template) ? { count: n } : {};
}
const highlightsOf = (doc: RecapDoc, chosen: readonly string[]) => (isListTemplate(doc.template) ? {} : { highlights: Math.max(1, Math.min(countMax(doc), chosen.length)) });

/**
 * `keys` with `key` put back at its moment: before the first picture taken
 * after it — the order he set by hand elsewhere untouched.
 */
const atItsMoment = (doc: RecapDoc, keys: readonly string[], key: string): string[] => {
  const byKey = new Map(doc.pictures.map((p) => [p.key, p]));
  const order = new Map(byTime(doc.pictures).map((p, i) => [p.key, i]));
  const rest = keys.filter((k) => k !== key && byKey.has(k));
  const at = rest.findIndex((k) => (order.get(k) ?? 0) > (order.get(key) ?? 0));
  return at < 0 ? [...rest, key] : [...rest.slice(0, at), key, ...rest.slice(at)];
};

/** ✕: the picture leaves the carousel, which holds one fewer; it waits on the bench. */
export function withRemoved(doc: RecapDoc, resolved: ResolvedRecap, key: string, now: number = Date.now()): RecapDoc {
  const chosen = (doc.carousel.chosen ?? flowKeys(resolved)).filter((k) => k !== key);
  return withRecap(doc, { ...numberOf(doc, chosen), carousel: { ...doc.carousel, ...highlightsOf(doc, chosen), chosen, left: [...doc.carousel.left.filter((k) => k !== key), key] } }, now);
}

/** ⇄: `by` takes `key`'s place; `key` waits on the bench. */
export function withReplaced(doc: RecapDoc, resolved: ResolvedRecap, key: string, by: string, now: number = Date.now()): RecapDoc {
  const was = doc.carousel.chosen ?? flowKeys(resolved);
  // In `key`'s place: the order he set stays.
  const chosen = [...new Set(was.map((k) => (k === key ? by : k)))];
  return withRecap(doc, { carousel: { ...doc.carousel, chosen, left: [...doc.carousel.left.filter((k) => k !== key && k !== by), key] } }, now);
}

/** ↺: a removed picture back in the carousel, at its moment. */
export function withRestored(doc: RecapDoc, resolved: ResolvedRecap, key: string, now: number = Date.now()): RecapDoc {
  const was = doc.carousel.chosen ?? flowKeys(resolved);
  // Full (`countMax`): nothing comes back until one goes.
  if (was.length >= countMax(doc) && !was.includes(key)) return doc;
  const chosen = atItsMoment(doc, was, key);
  return withRecap(doc, { ...numberOf(doc, chosen), carousel: { ...doc.carousel, ...highlightsOf(doc, chosen), chosen, left: doc.carousel.left.filter((k) => k !== key) } }, now);
}

/** Two pictures of the carousel trade places (a drag in the tray, or on the stage): the order is his from then on. */
export function withSwappedFlow(doc: RecapDoc, resolved: ResolvedRecap, a: string, b: string, now: number = Date.now()): RecapDoc {
  const was = doc.carousel.chosen ?? flowKeys(resolved);
  const i = was.indexOf(a);
  const j = was.indexOf(b);
  if (i < 0 || j < 0 || i === j) return doc;
  const chosen = was.slice();
  [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  return withRecap(doc, { carousel: { ...doc.carousel, chosen } }, now);
}

/**
 * A picture of the carousel MOVED between two others (a drag dropped on a
 * tile's edge): it leaves its place and lands before `before` — or last when
 * `before` is null; the others keep their order. The selection freezes.
 */
export function withMovedFlow(doc: RecapDoc, resolved: ResolvedRecap, key: string, before: string | null, now: number = Date.now()): RecapDoc {
  const was = doc.carousel.chosen ?? flowKeys(resolved);
  if (!was.includes(key) || key === before) return doc;
  const rest = was.filter((k) => k !== key);
  const at = before === null ? -1 : rest.indexOf(before);
  const chosen = at < 0 ? [...rest, key] : [...rest.slice(0, at), key, ...rest.slice(at)];
  if (chosen.every((k, i) => k === was[i])) return doc;
  return withRecap(doc, { carousel: { ...doc.carousel, chosen } }, now);
}

/**
 * The carousel's pictures put in ANOTHER order, all at once — an order
 * proposed by colour, applied (`recap-colour-order.ts`). `keys` must be the
 * same pictures: anything else is refused, the document returned as it was.
 * The selection freezes, as after any move. One step for the editor's undo.
 */
export function withFlowOrder(doc: RecapDoc, resolved: ResolvedRecap, keys: readonly string[], now: number = Date.now()): RecapDoc {
  const was = doc.carousel.chosen ?? flowKeys(resolved);
  if (keys.length !== was.length || keys.every((k, i) => k === was[i])) return doc;
  const had = new Set(was);
  if (new Set(keys).size !== keys.length || !keys.every((k) => had.has(k))) return doc;
  return withRecap(doc, { carousel: { ...doc.carousel, chosen: [...keys] } }, now);
}

/** «Let the rule choose again»: the selection unfrozen, the bench emptied. */
export function withRuleAgain(doc: RecapDoc, now: number = Date.now()): RecapDoc {
  return withRecap(doc, { carousel: { ...doc.carousel, chosen: null, left: [], byHand: false } }, now);
}

/**
 * What ⇄ offers for `key`'s place: the pool under the carousel's conditions
 * (the bench and the carousel itself out), nothing that looks like a picture
 * staying, nearest in time first, then the best.
 */
export function replaceCandidates(doc: RecapDoc, resolved: ResolvedRecap, key: string, n = 8): RecapPicture[] {
  const byKey = new Map(doc.pictures.map((p) => [p.key, p]));
  const aim = byKey.get(key);
  if (!aim) return [];
  const inCarousel = new Set(doc.carousel.chosen ?? flowKeys(resolved));
  // The first page's own pictures (a month's days) are no highlight's candidates.
  const shown = new Set(resolved.slots.flatMap((s) => (!s.flow && s.picture ? [s.picture.key] : [])));
  const staying = [...inCarousel].filter((k) => k !== key).flatMap((k) => (byKey.has(k) ? [factsOf(byKey.get(k)!)] : []));
  // Picks only when the carousel draws from them (set, or by itself over the whole period).
  const picksOnly = carouselReport(
    resolved.inScope.filter((p) => !shown.has(p.key)),
    { ...doc.carousel, left: [] },
    inCarousel.size,
  ).drawFrom;
  const pool = carouselPool(
    resolved.inScope.filter((p) => !inCarousel.has(p.key) && !shown.has(p.key)),
    { ...doc.carousel, picksOnly },
  ).filter((p) => !staying.some((k) => looksAlike(factsOf(p), k)));
  const at = factsOf(aim).at;
  const rank = rankByRules(doc.carousel.rules.prefer);
  const order = new Map(rank(pool).map((p, i) => [p.key, i]));
  return [...pool].sort((a, b) => Math.abs(factsOf(a).at - at) - Math.abs(factsOf(b).at - at) || order.get(a.key)! - order.get(b.key)!).slice(0, n);
}

/** The most pictures the carousel's count may ask: a dump's or sheet's places, else the highlights. */
export const countMax = (doc: RecapDoc) => (isListTemplate(doc.template) ? Math.min(60, MAX_SLIDES * 4) : MAX_HIGHLIGHTS);

/** How many pictures the carousel holds now: his selection's when frozen, else the count asked. */
export function carouselCount(doc: RecapDoc): number {
  if (doc.carousel.chosen) return doc.carousel.chosen.length;
  return isListTemplate(doc.template) ? doc.count : doc.carousel.highlights;
}

/**
 * The carousel's NUMBER of pictures set to `n` (his ask, 2026-11-06: «on ne
 * peut plus changer le nombre d'images»). Chosen by the rule, the count
 * changes and the rule spreads again. FROZEN, his selection stays as he made
 * it: more adds the next best of the pool — under the conditions, picks only
 * as asked, never a look-alike of what stays, never one he took out while
 * another is free; then, when the picks run out under «Auto», the other kept
 * pictures — each at its moment; fewer sends the rule's least favourites to
 * the bench, where ↺ brings them back.
 */
export function withCount(doc: RecapDoc, n: number, now: number = Date.now()): RecapDoc {
  const want = Math.max(1, Math.min(countMax(doc), Math.round(n)));
  const places = isListTemplate(doc.template) ? { count: want } : {};
  const carousel = { ...doc.carousel, ...(isListTemplate(doc.template) ? {} : { highlights: want }) };
  const chosen = doc.carousel.chosen;
  if (!chosen) return withRecap(doc, { ...places, carousel }, now);
  const rank = rankByRules(doc.carousel.rules.prefer);
  if (want < chosen.length) {
    const byKey = new Map(doc.pictures.map((p) => [p.key, p]));
    const ranked = rank(chosen.flatMap((k) => (byKey.has(k) ? [byKey.get(k)!] : []))).map((p) => p.key);
    const out = new Set(ranked.slice(want));
    return withRecap(doc, { ...places, carousel: { ...carousel, chosen: chosen.filter((k) => !out.has(k)), left: [...carousel.left.filter((k) => !out.has(k)), ...chosen.filter((k) => out.has(k))] } }, now);
  }
  const resolved = resolveRecap(doc);
  let keys = [...chosen];
  for (const key of nextBest(doc, resolved, chosen, want - chosen.length, rank)) keys = atItsMoment(doc, keys, key);
  return withRecap(doc, { ...places, carousel: { ...carousel, chosen: keys, left: carousel.left.filter((k) => !keys.includes(k)) } }, now);
}

/** The `k` best pictures not in the carousel yet: the bench last, a look-alike of one staying never, the other kept pictures after the picks under «Auto». */
function nextBest(doc: RecapDoc, resolved: ResolvedRecap, chosen: readonly string[], k: number, rank: (l: readonly RecapPicture[]) => RecapPicture[]): string[] {
  if (k <= 0) return [];
  const byKey = new Map(doc.pictures.map((p) => [p.key, p]));
  const inCarousel = new Set(chosen);
  const shown = new Set(resolved.slots.flatMap((s) => (!s.flow && s.picture ? [s.picture.key] : [])));
  const free = resolved.inScope.filter((p) => !inCarousel.has(p.key) && !shown.has(p.key));
  const bench = new Set(doc.carousel.left);
  const tiers: RecapPicture[][] = [];
  const kept = carouselPool(free, { ...doc.carousel, left: [], picksOnly: false });
  const from = doc.carousel.picksOnly;
  // The ♥ first unless he draws from everything or the picks; the picks next; then the rest unless he asked for marks only.
  if (from === null || from === 'favs') tiers.push(kept.filter((p) => p.fav));
  if (from === null || from === true) tiers.push(kept.filter((p) => p.picked));
  if (from === null || from === false) tiers.push(kept);
  const staying = chosen.flatMap((c) => (byKey.has(c) ? [factsOf(byKey.get(c)!)] : []));
  const out: string[] = [];
  const take = (list: readonly RecapPicture[]) => {
    for (const p of rank(list)) {
      if (out.length >= k) return;
      if (out.includes(p.key)) continue;
      const f = factsOf(p);
      if (staying.some((s) => looksAlike(f, s))) continue;
      out.push(p.key);
      staying.push(f);
    }
  };
  // What he took out comes back only when nothing else is free.
  for (const tier of tiers) take(tier.filter((p) => !bench.has(p.key)));
  for (const tier of tiers) take(tier.filter((p) => bench.has(p.key)));
  return out;
}

/** True when the recap draws a carousel of pictures: a dump, a sheet, or highlights after the first slide. */
export const hasCarouselPictures = (doc: RecapDoc) => isListTemplate(doc.template) || (doc.carousel.after === 'highlights' && doc.template !== 'wrapped');

/**
 * Pictures he ADDED by hand (the picker's «Add to the recap», his files) JOIN
 * the carousel, each at its moment, the count growing with them — a choice of
 * his, so the selection freezes like any correction. A picture of another day
 * joins too (his report of 2026-12-11: «Add» did nothing on a new recap, its
 * ticks all outside its month): a dump's, a sheet's or a Nest's period
 * stretches to it, as «Use these N» does. One the first page shows stays put.
 */
export function withJoined(doc: RecapDoc, keys: readonly string[], now: number = Date.now()): RecapDoc {
  if (!hasCarouselPictures(doc) || !keys.length) return doc;
  const byKey = new Map(doc.pictures.map((p) => [p.key, p]));
  const resolved = resolveRecap(doc);
  const shown = new Set(resolved.slots.flatMap((s) => (!s.flow && s.picture ? [s.picture.key] : [])));
  const was = doc.carousel.chosen ?? flowKeys(resolved);
  let chosen = [...was];
  // Never past `countMax`: what does not fit stays in the pool, and the host says so (`shownCount`).
  for (const k of keys) if (chosen.length < countMax(doc) && byKey.has(k) && !shown.has(k) && !chosen.includes(k)) chosen = atItsMoment(doc, chosen, k);
  // Nothing joined: nothing changes — the selection does not freeze for nothing.
  if (chosen.length === was.length) return doc;
  const sheetOrDump = isListTemplate(doc.template);
  const range = sheetOrDump ? stretched(doc.range, chosen.flatMap((k) => (byKey.get(k)?.day ? [byKey.get(k)!.day!] : []))) : doc.range;
  return withRecap(
    doc,
    {
      ...numberOf(doc, chosen),
      ...(range !== doc.range ? { range } : {}),
      carousel: { ...doc.carousel, ...highlightsOf(doc, chosen), chosen, left: doc.carousel.left.filter((k) => !chosen.includes(k)) },
    },
    now,
  );
}

/** A period stretched to hold `days` — the same object when it already does (or there is none). */
function stretched(range: RecapDoc['range'], days: readonly string[]): RecapDoc['range'] {
  if (!range || !days.length) return range;
  const sorted = [...days].sort();
  const from = sorted[0] < range.from ? sorted[0] : range.from;
  const to = sorted[sorted.length - 1] > range.to ? sorted[sorted.length - 1] : range.to;
  return from === range.from && to === range.to ? range : { from, to };
}

/**
 * Pictures added by hand to a recap WITHOUT a carousel (a month, a week, a
 * single picture…) with no place in hand: each one the rule does not already
 * show lands on an EMPTY place — its own day's first, else the first empty in
 * order (a day pinned from another, as «Choose for» does). What finds no empty
 * place stays in the pool. Returns the doc and how many landed.
 */
export function withPlaced(doc: RecapDoc, keys: readonly string[], now: number = Date.now()): { doc: RecapDoc; placed: number } {
  const byKey = new Map(doc.pictures.map((p) => [p.key, p]));
  const resolved = resolveRecap(doc);
  const shown = new Set(resolved.slots.flatMap((s) => (s.picture ? [s.picture.key] : [])));
  const empty = resolved.slots.filter((s) => !s.flow && !s.picture);
  let next = doc;
  let placed = 0;
  for (const k of keys) {
    const p = byKey.get(k);
    if (!p || shown.has(k)) continue;
    if (!empty.length) break;
    const at = Math.max(0, empty.findIndex((s) => s.day !== null && s.day === p.day));
    const [slot] = empty.splice(at, 1);
    next = withPick(next, slot.id, k, now);
    shown.add(k);
    placed++;
  }
  return { doc: next, placed };
}

/**
 * What the Winnow picker draws as HELD («in this recap») for one instance:
 * the assets the recap SHOWS — a place's picture, the carousel's — never the
 * whole pool. The pool is every reference the rule may read (a month auto-
 * filled is the whole month); drawing it held left nothing of the recap's own
 * days to tick (study 2026-12-10, `docs/recap-picking-study.md` §2).
 */
export function heldAssets(pictures: readonly RecapPicture[], resolved: ResolvedRecap, instance: string): Set<number> {
  const shown = new Set(resolved.slots.flatMap((s) => (s.picture ? [s.picture.key] : [])));
  const held = new Set<number>();
  for (const p of pictures) if (p.instance === instance && p.asset != null && shown.has(p.key)) held.add(p.asset);
  return held;
}

/**
 * «Use these N» (the picking study's commit 2, `docs/recap-picking-study.md`
 * §3 A.2): the pictures he ticked BECOME the carousel — exactly these, in the
 * order he ticked them (his call: the nest is a sequence he composes), the
 * count set to their number. A frozen selection like any correction, so ✕ ⇄ ↺
 * and a drag work on it after. A period (a dump's, a sheet's) stretches to the
 * ticks' days, so a folder straddling the month's edge keeps its pictures in
 * scope. A key unknown to the pool, twice, or one the first page already shows
 * is skipped; past `countMax` the last ticked stay out. No carousel, or nothing
 * left: the doc unchanged. The carousel is chosen by hand from then on
 * (`byHand`), and `from` — the one Winnow folder every tick came from — is
 * remembered for the picker's next opening.
 */
export function withHandPicked(doc: RecapDoc, keys: readonly string[], now: number = Date.now(), from: PickedFrom | null = null): RecapDoc {
  if (!hasCarouselPictures(doc)) return doc;
  const byKey = new Map(doc.pictures.map((p) => [p.key, p]));
  const shown = new Set(resolveRecap(doc).slots.flatMap((s) => (!s.flow && s.picture ? [s.picture.key] : [])));
  const chosen = [...new Set(keys)].filter((k) => byKey.has(k) && !shown.has(k)).slice(0, countMax(doc));
  if (!chosen.length) return doc;
  const sheetOrDump = isListTemplate(doc.template);
  const days = chosen.flatMap((k) => (byKey.get(k)!.day ? [byKey.get(k)!.day!] : [])).sort();
  const range =
    sheetOrDump && doc.range && days.length
      ? { from: days[0] < doc.range.from ? days[0] : doc.range.from, to: days[days.length - 1] > doc.range.to ? days[days.length - 1] : doc.range.to }
      : doc.range;
  return withRecap(
    doc,
    {
      ...(sheetOrDump ? { count: chosen.length } : {}),
      ...(range !== doc.range ? { range } : {}),
      carousel: { ...doc.carousel, ...(sheetOrDump ? {} : { highlights: chosen.length }), chosen, left: doc.carousel.left.filter((k) => !chosen.includes(k)), byHand: true, pickedFrom: from ?? doc.carousel.pickedFrom },
    },
    now,
  );
}

/** The one Winnow folder every ticked row came from, or null when they came from several (or none says). */
export function oneFolder(sessions: readonly (number | null | undefined)[]): number | null {
  const first = sessions[0];
  return typeof first === 'number' && first > 0 && sessions.every((s) => s === first) ? first : null;
}

/**
 * What Delete removes: a picture SEEN on the page the stage shows — the cell in
 * hand when it is there, else the page's only picture (a Nest's page, a dump's
 * full slide: the slide IS the picture in hand), else nothing. Never a cell held
 * on another page (his report of 2026-12-10: Delete removed pictures «at
 * random» once the film had played on), and never nothing on a one-picture
 * slide whose hold was lost (his report of 2026-12-11: «parfois ça fonctionne pas»).
 */
export function deleteTarget(page: RecapPage | undefined, slots: readonly RecapSlot[], selected: string | null): RecapSlot | null {
  if (!page) return null;
  const onPage = new Set(page.parts.flatMap((p) => (p.kind === 'cell' ? [p.id] : [])));
  const filled = slots.filter((s) => onPage.has(s.id) && s.picture);
  return filled.find((s) => s.id === selected) ?? (filled.length === 1 ? filled[0] : null);
}

/**
 * Pictures added by hand with no place in hand — the picker's «Add», his files:
 * they join the carousel where the recap draws one (`withJoined`), else land on
 * its empty places (`withPlaced`).
 */
export function withAdded(doc: RecapDoc, keys: readonly string[], now: number = Date.now()): RecapDoc {
  return hasCarouselPictures(doc) ? withJoined(doc, keys, now) : withPlaced(doc, keys, now).doc;
}

/** How many of `keys` the recap SHOWS — what an «Add» can say it did. */
export function shownCount(doc: RecapDoc, keys: readonly string[]): number {
  const shown = new Set(resolveRecap(doc).slots.flatMap((s) => (s.picture ? [s.picture.key] : [])));
  return new Set(keys.filter((k) => shown.has(k))).size;
}

// ---- a develop spread from the sheet --------------------------------------------------

/**
 * The photographs a recap SHOWS other than `except` — what Develop's sheet
 * spreads its numbers to («Apply to N other pictures», his ask on a Nest,
 * 2026-12-14): each once, in the places' order. Never a clip (drawn ungraded)
 * and never the pool: a month's pool is the whole month, and a develop
 * written on two thousand pictures nobody sees is not what the verb says.
 */
export function otherShownPhotos(resolved: ResolvedRecap, except: string | null = null): string[] {
  const seen = new Set<string>();
  for (const s of resolved.slots) {
    const p = s.picture;
    if (p && p.kind === 'photo' && p.key !== except) seen.add(p.key);
  }
  return [...seen];
}

/** Where a photograph stands among the ones a recap shows, and the two beside it. */
export interface ShownAround {
  /** Its rank among the shown photographs, from 0. */
  index: number;
  count: number;
  previous: string | null;
  next: string | null;
}

/**
 * The photographs either side of `key` among the ones the recap SHOWS — what
 * Develop's sheet pages to (its arrows, ←/→ and a swipe; his ask, 2026-12-14).
 * `otherShownPhotos`'s list and order: each photograph once, in the places'
 * order, never a clip nor the pool — so «3 / 16» counts what the batch verb's
 * «all 16» writes to. No wrap: the first has no previous, as the slide strip
 * has no slide before its first. Null for a picture the recap does not show.
 */
export function shownPhotoAround(resolved: ResolvedRecap, key: string): ShownAround | null {
  const keys = otherShownPhotos(resolved);
  const index = keys.indexOf(key);
  if (index < 0) return null;
  return { index, count: keys.length, previous: keys[index - 1] ?? null, next: keys[index + 1] ?? null };
}

/**
 * `develop` written onto each picture of `keys`, each as its own copy — the
 * recap's look stays the recap's. Blank numbers store «as shot» (null), as
 * the sheet's Done does. A picture's material (render · sensor), frame and
 * place are its own and stay. With `curve` — the base curve the source's
 * sensor was CHOSEN to be drawn with — the RAWs among them take it too, as a
 * paste carries a base curve in the Develop tool; without, each keeps its own.
 * One step for the editor's undo.
 */
export function withDevelopOn(doc: RecapDoc, keys: readonly string[], develop: DevelopSettings | null, curve?: SensorCurve | null, now: number = Date.now()): RecapDoc {
  const on = new Set(keys);
  if (!on.size) return doc;
  const blank = !develop || isBlankDevelop(develop);
  let hit = false;
  const pictures = doc.pictures.map((p) => {
    if (!on.has(p.key) || p.kind !== 'photo') return p;
    hit = true;
    // A chosen base curve lands with the numbers on a RAW (`sensor-curve.ts`); none chosen leaves each its own.
    const lands = curve && isRawImage(p.name);
    return { ...p, develop: blank ? null : { ...develop }, ...(lands ? { curve: storedSensorCurve(curve, p.name) } : {}) };
  });
  return hit ? withRecap(doc, { pictures }, now) : doc;
}

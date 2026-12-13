/**
 * THE RULE: how a recap chooses its pictures, one for every template
 * (2026-12-13, his «Yes, build it»). Where it draws from, what it leaves out
 * and what it prefers are the carousel's (`recap-carousel.ts`); here, how it
 * fills a place that belongs to ONE day, what it did (for the inspector), and
 * what it says in a line (for the new-recap window).
 *
 * Pure.
 */

import { carouselReport, rankByRules, type PoolReport, type RecapCarousel } from './recap-carousel';
import type { RecapDoc, RecapPicture, RecapTemplate } from './recap-doc';
import { leaves, type LeaveKey, type PreferKey } from '../sources/winnow/picture-rules';

/** The templates whose own places are days: one picture each, chosen among that day's. */
export const isDayTemplate = (t: RecapTemplate) => t === 'month' || t === 'week' || t === 'onThisDay' || t === 'second';

/** The leave-outs a recap offers: its pool never holds a picture rejected in Winnow. */
export const RECAP_LEAVES: readonly LeaveKey[] = ['screen', 'burst', 'alike'];

const toMidday = (p: RecapPicture) => (p.minute === undefined ? 720 : Math.abs(p.minute - 780));
/** What settles a day's equals: a photograph before a clip, then the one nearest 13:00. */
const dayTie = (a: RecapPicture, b: RecapPicture) => Number(a.kind === 'video') - Number(b.kind === 'video') || toMidday(a) - toMidday(b);

/**
 * A place's pictures best first: by the rule's preferences, or — on a recap
 * made before the rule filled them — the fixed order it was made with: ♥,
 * pick, stars, a photograph (a clip when clips are asked), nearest 13:00.
 */
export function rankOwn(doc: Pick<RecapDoc, 'carousel' | 'filter' | 'template'>): (list: readonly RecapPicture[]) => RecapPicture[] {
  if (doc.carousel.ownPlaces) return rankByRules(doc.carousel.rules.prefer, dayTie);
  const clips = doc.filter.kinds === 'video' || doc.template === 'second';
  return (list) => rankPictures(list, clips);
}

/**
 * Best first with no rule to read: Winnow's ♥, its pick, its stars, then a
 * photograph over a clip (unless clips are what is asked), then the one
 * nearest the middle of the day.
 */
export function rankPictures(list: readonly RecapPicture[], preferClips = false): RecapPicture[] {
  return list
    .map((p, i) => ({ p, i }))
    .sort((a, b) => {
      // The ♥ first (Winnow's «show this»), then the pick.
      const fv = Number(Boolean(b.p.fav)) - Number(Boolean(a.p.fav));
      if (fv) return fv;
      const pk = Number(Boolean(b.p.picked)) - Number(Boolean(a.p.picked));
      if (pk) return pk;
      const st = (b.p.stars ?? 0) - (a.p.stars ?? 0);
      if (st) return st;
      const kind = preferClips ? Number(b.p.kind === 'video') - Number(a.p.kind === 'video') : Number(a.p.kind === 'video') - Number(b.p.kind === 'video');
      if (kind) return kind;
      return toMidday(a.p) - toMidday(b.p) || a.i - b.i;
    })
    .map((x) => x.p);
}

/**
 * One day's pictures under the rule. A day is ONE place: «Auto» keeps them
 * all, the ♥ and the picks leading by rank — drawing the whole recap from the
 * ♥ would empty every day without one. The carousel's bench says nothing of a
 * day.
 */
export function dayReport(list: readonly RecapPicture[], c: Pick<RecapCarousel, 'rules' | 'burstPick' | 'picksOnly'>): PoolReport {
  return carouselReport(list, { left: [], rules: c.rules, burstPick: c.burstPick, picksOnly: c.picksOnly ?? false, ownPlaces: true });
}

export interface RuleReport {
  /** How many each leave-out took out. */
  left: PoolReport['left'];
  /** What the rule chooses among. */
  kept: number;
  favs: number;
  picks: number;
  /** What it draws from, resolved. */
  draws: 'all' | 'favs' | 'picks';
}

/**
 * What the rule did with the recap's pictures: day by day on a template of
 * days, else over its whole period for `places` places — what «Auto» counts
 * the ♥ and the picks against — without the ones already `shown` elsewhere.
 */
export function ruleReport(doc: RecapDoc, inScope: readonly RecapPicture[], places: number, shown: ReadonlySet<string> = new Set()): RuleReport {
  const c = doc.carousel;
  const of = (r: PoolReport): RuleReport => ({ left: r.left, kept: r.pool.length, favs: r.favs, picks: r.picks, draws: r.favsOnly ? 'favs' : r.picksOnly ? 'picks' : 'all' });
  if (!isDayTemplate(doc.template) || !c.ownPlaces) {
    return of(carouselReport(inScope.filter((p) => !shown.has(p.key)), { ...c, left: [] }, places));
  }
  const byDay = new Map<string, RecapPicture[]>();
  for (const p of inScope) {
    const list = byDay.get(p.day ?? '');
    if (list) list.push(p);
    else byDay.set(p.day ?? '', [p]);
  }
  const out: RuleReport = { left: { screen: 0, burst: 0, alike: 0 }, kept: 0, favs: 0, picks: 0, draws: c.picksOnly === 'favs' ? 'favs' : c.picksOnly ? 'picks' : 'all' };
  for (const list of byDay.values()) {
    const r = of(dayReport(list, c));
    for (const k of ['screen', 'burst', 'alike'] as const) out.left[k] += r.left[k];
    out.kept += r.kept;
    out.favs += r.favs;
    out.picks += r.picks;
  }
  return out;
}

const PREFER_WORD: Record<PreferKey, string> = { fav: '♥', pick: 'picks', stars: 'stars', edited: 'edited', faces: 'people', sharp: 'sharp ones' };
const LEAVE_WORD: Partial<Record<LeaveKey, string>> = { screen: 'screenshots', burst: 'burst doubles', alike: 'look-alikes' };

/** The rule in one line: «Your ♥, picks, then stars first — no screenshots, burst doubles or look-alikes». */
export function ruleWords(c: Pick<RecapCarousel, 'rules' | 'picksOnly'>, favourites: boolean): string {
  const only = c.picksOnly === 'favs' ? 'fav' : c.picksOnly === true ? 'pick' : null;
  const first = c.rules.prefer.filter((k) => k !== only && (k !== 'fav' || favourites)).slice(0, 3).map((k) => PREFER_WORD[k]);
  const order = first.length > 1 ? `${first.slice(0, -1).join(', ')}, then ${first[first.length - 1]} first` : first.length ? `${first[0]} first` : '';
  const out = RECAP_LEAVES.filter((k) => leaves(c.rules, k)).map((k) => LEAVE_WORD[k]!);
  const without = out.length > 1 ? `no ${out.slice(0, -1).join(', ')} or ${out[out.length - 1]}` : out.length ? `no ${out[0]}` : '';
  const lead = only ? `Only your ${PREFER_WORD[only]}${order ? `, ${order}` : ''}` : order ? `Your ${order}` : 'Spread through the days';
  return without ? `${lead} — ${without}` : lead;
}

/** The same in a few words, for the folded section's band. */
export function ruleBand(c: Pick<RecapCarousel, 'rules' | 'picksOnly'>, favourites: boolean): string {
  const draws = c.picksOnly === 'favs' ? 'Only ♥' : c.picksOnly === true ? 'Only picks' : c.picksOnly === false ? 'Everything' : 'Auto';
  const lead = c.rules.prefer.filter((k) => k !== 'fav' || favourites).slice(0, 2).map((k) => PREFER_WORD[k]);
  return [draws, ...(lead.length ? [`${lead.join(', ')} first`] : [])].join(' · ');
}

/**
 * A template's STYLE kept on the device — «Keep as my style» (from the list
 * he validated, 2026-11-05): how a recap LOOKS, so the next recap of the same
 * template starts from it instead of the recipe. A style is everything but
 * the content: its format and grid, its words and their styles, the
 * background's kind and treatment, the cells, the motion, the look, the
 * length and the delivery. Never a picture, a pick, a caption, a day, a clip
 * nor a sound — those belong to one recap.
 *
 * Pure.
 */

import { lookOptions, withLookOptions } from './recap-trip-opener';
import { readRecapDoc, withRecap, type RecapDoc, type RecapTemplate } from './recap-doc';

/** The fields a style carries, as written on the device. */
export interface RecapStyle {
  template: RecapTemplate;
  format: RecapDoc['format'];
  grid: RecapDoc['grid'];
  count: RecapDoc['count'];
  rungs: RecapDoc['rungs'];
  heading: RecapDoc['heading'];
  subheading: RecapDoc['subheading'];
  cta: RecapDoc['cta'];
  font: RecapDoc['font'];
  texts: RecapDoc['texts'];
  headingOffset: RecapDoc['headingOffset'];
  /** The ground's kind and treatment — never its clip, loop nor framing (those are a picture's). */
  background: Pick<RecapDoc['background'], 'kind' | 'colour' | 'veil' | 'blur' | 'speed'>;
  cells: RecapDoc['cells'];
  /** Without its seed: each recap draws its own random order. */
  motion: Omit<RecapDoc['motion'], 'seed'>;
  look: RecapDoc['look'];
  clipSlides: RecapDoc['clipSlides'];
  length: RecapDoc['length'];
  delivery: RecapDoc['delivery'];
  /** The opener's kind and dress, a Trips variant's LOOK included — never its picture, its words, its stops nor its trip (those are this recap's). */
  opener?: Omit<RecapDoc['opener'], 'picture' | 'title' | 'trip' | 'tripCopy' | 'tripAuto'>;
  places?: RecapDoc['places'];
  /** A Nest's camera, insets and placement rule — never its spots placed by hand (those are this recap's pictures'). */
  nest?: Omit<RecapDoc['nest'], 'hand'>;
  /** A Pile's path and rhythm — never its shuffle: each recap's pictures fall their own way. */
  pile?: Omit<RecapDoc['pile'], 'seed'>;
  /** A Relay's grid and passages, those set by hand too: they belong to their place in the film, not to its pictures. */
  relay?: RecapDoc['relay'];
  /** A Peek's tiles and grid — never its draw. */
  peek?: Omit<RecapDoc['peek'], 'seed'>;
}

export const styleKey = (template: RecapTemplate) => `style:${template}`;

/** The style of `doc`, ready to keep. */
export function styleOf(doc: RecapDoc): RecapStyle {
  const { kind, colour, veil, blur, speed } = doc.background;
  const { seed: _seed, ...motion } = doc.motion;
  void _seed;
  return {
    template: doc.template,
    format: doc.format,
    grid: doc.grid,
    count: doc.count,
    rungs: [...doc.rungs],
    heading: doc.heading,
    subheading: doc.subheading,
    cta: doc.cta,
    font: doc.font,
    texts: doc.texts,
    headingOffset: doc.headingOffset,
    // A video ground with no clip of the next recap's would read as ink: kept as its kind all the same, the drawer then offers the clips.
    background: { kind, colour, veil, blur, speed },
    cells: doc.cells,
    motion,
    look: doc.look,
    clipSlides: doc.clipSlides,
    length: doc.length,
    delivery: doc.delivery,
    opener: openerStyle(doc.opener),
    places: doc.places,
    nest: nestStyle(doc.nest),
    pile: seedless(doc.pile),
    relay: doc.relay,
    peek: seedless(doc.peek),
  };
}

function seedless<T extends { seed: number }>(p: T): Omit<T, 'seed'> {
  const { seed: _s, ...rest } = p;
  void _s;
  return rest;
}

function nestStyle(n: RecapDoc['nest']): RecapStyle['nest'] {
  const { hand: _h, ...rest } = n;
  void _h;
  return rest;
}

function openerStyle(o: RecapDoc['opener']): RecapStyle['opener'] {
  const { picture: _p, title: _t, trip: _r, tripCopy: _c, tripAuto: _a, ...rest } = o;
  void _p;
  void _t;
  void _r;
  void _c;
  void _a;
  return { ...rest, options: lookOptions(o.options) };
}

/**
 * `doc` dressed in `style`, read back through the document's own reader (an
 * old or tampered style clamps like any recap). A style of another template
 * changes nothing.
 */
export function withStyle(doc: RecapDoc, style: unknown, now: number = Date.now()): RecapDoc {
  if (!style || typeof style !== 'object') return doc;
  const s = style as Partial<RecapStyle>;
  if (s.template !== doc.template) return doc;
  const merged = {
    ...doc,
    ...(s.format !== undefined ? { format: s.format } : {}),
    ...(s.grid !== undefined ? { grid: s.grid } : {}),
    ...(s.count !== undefined ? { count: s.count } : {}),
    ...(s.rungs !== undefined ? { rungs: s.rungs } : {}),
    ...(s.heading !== undefined ? { heading: s.heading } : {}),
    ...(s.subheading !== undefined ? { subheading: s.subheading } : {}),
    ...(s.cta !== undefined ? { cta: s.cta } : {}),
    ...(s.font !== undefined ? { font: s.font } : {}),
    ...(s.texts !== undefined ? { texts: s.texts } : {}),
    ...(s.headingOffset !== undefined ? { headingOffset: s.headingOffset } : {}),
    background: { ...doc.background, ...(s.background ?? {}) },
    ...(s.cells !== undefined ? { cells: s.cells } : {}),
    motion: { ...doc.motion, ...(s.motion ?? {}), seed: doc.motion.seed },
    ...(s.look !== undefined ? { look: s.look } : {}),
    ...(s.clipSlides !== undefined ? { clipSlides: s.clipSlides } : {}),
    ...(s.length !== undefined ? { length: s.length } : {}),
    ...(s.delivery !== undefined ? { delivery: s.delivery } : {}),
    opener: { ...doc.opener, ...(s.opener ?? {}), options: withLookOptions(doc.opener.options, s.opener?.options), picture: doc.opener.picture, title: doc.opener.title, trip: doc.opener.trip },
    ...(s.places !== undefined ? { places: s.places } : {}),
    ...(s.nest !== undefined ? { nest: { ...s.nest, hand: doc.nest.hand } } : {}),
    ...(s.pile !== undefined ? { pile: { ...s.pile, seed: doc.pile.seed } } : {}),
    ...(s.relay !== undefined ? { relay: s.relay } : {}),
    ...(s.peek !== undefined ? { peek: { ...s.peek, seed: doc.peek.seed } } : {}),
  };
  const read = readRecapDoc(merged, doc.sourceId, now);
  if (!read) return doc;
  const { id: _id, createdAt: _c, ...rest } = read;
  void _id;
  void _c;
  return withRecap(doc, rest, now);
}

/** True when `doc` looks exactly as `style` — what the button says («Kept as your style»). */
export function hasStyle(doc: RecapDoc, style: unknown): boolean {
  if (!style || typeof style !== 'object') return false;
  return JSON.stringify(styleOf(doc)) === JSON.stringify(styleOf(withStyle(doc, style, doc.updatedAt)));
}

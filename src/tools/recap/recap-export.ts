/**
 * What a recap WRITES — the film (an MP4 with its sound), its pages (PNG),
 * and on a carousel one MP4 slide per clip, numbered as the cells' `▶ n`
 * say. Every file is painted by the stage's own painter (`recap-paint.ts`)
 * over its own clip elements (the stage is left alone, Mosaic's rule), each
 * clip SEEKED to the exact frame before a frame is drawn: a film never shows a
 * clip a frame late.
 */

import { BED_SAMPLE_RATE, renderBed } from '../../shared/audio/render-bed';
import { decodeSoundFile, type SoundClip } from '../../shared/audio/sound-clip';
import { aacPrimingSeconds } from '../../shared/media/audio-encode';
import { encodeFrames } from '../../shared/media/render-video';
import { FORMATS, type RecapDoc } from '../../shared/recap/recap-doc';
import type { CarouselSlide, RecapLayout } from '../../shared/recap/recap-layout';
import { slideIsVideo } from '../../shared/recap/recap-peek';
import { clipsRateOf, fileFps, filmMoment, tick } from '../../shared/recap/recap-rate';
import { clipTime, loopTime, pageAt, restAt, type FilmPlan } from '../../shared/recap/recap-motion';
import { drawCover, paintSlideTitle, paintRecap, type Drawable, type PaintSources } from '../../shared/recap/recap-paint';
import { paintFilm, paintOpener } from '../../shared/recap/recap-opener-paint';
import { RECAP_SIGNS_AS, recapMark, recapSignedSlides } from '../../shared/recap/recap-signature';
import { END_CARD_SECONDS } from '../../shared/signature/signature';
import { signatureFonts } from '../../shared/signature/signature-fonts';
import { frameIsDark, paintEndCard, paintSignature } from '../../shared/signature/signature-paint';
import { SIGNATURE_STYLE_PREF } from '../../shared/signature/signature-pref';
import { filmClicks, openerRest } from '../../shared/recap/recap-opener-plan';
import type { SoundEvent } from '../../shared/audio/sound-event';
import type { DeviceAliases, ResolvedRecap } from '../../shared/recap/recap-slots';
import { getClip, getSound, putClip } from './recap-store';
import { transcodeWith } from '../../shared/media/transcode';
import { cellWindow, coverScale, loopWindow, shiftedLoop, transcodeArgs, transcodeKey, type TranscodeWindow } from '../../shared/recap/recap-transcode';
import { beatsPrint, deliveryBitrate, needsOriginal, publishDelivery, stillsGamut } from '../../shared/recap/recap-delivery';
import { context2dIn } from '../../shared/colour/canvas-gamut';
import type { GamutChoice } from '../../shared/colour/gamut';

export interface ExportInput {
  doc: RecapDoc;
  resolved: ResolvedRecap;
  layout: RecapLayout;
  film: FilmPlan;
  /** The plan whose pages are the carousel's slides, where it is not the film's own: a Peek's loops (`recap-peek.ts`). */
  slides?: FilmPlan;
  /** The stage's stills (prints, developed and graded) — reused as they are. */
  stills: PaintSources['still'];
  aliases: DeviceAliases;
  clipSlides: ReadonlyMap<string, number>;
  /**
   * A Winnow clip's ORIGINAL, fetched for this export only (never kept: a
   * rush can weigh gigabytes) — when the delivery asks for originals. Null
   * when the clip is not a Winnow one or cannot be had: its proxy then.
   */
  original?: (key: string, signal: AbortSignal) => Promise<Blob | null>;
  /**
   * A picture's ORIGINAL as a still, decoded and wearing its develop and the
   * look like the stage's print — for a picture the print would blow up.
   */
  stillOriginal?: (key: string, signal: AbortSignal, gamut?: GamutChoice) => Promise<Drawable | null>;
  /**
   * The stage's stills in ANOTHER gamut (`docs/display-p3.md`): on a P3 screen
   * the stage paints each sensor from its Display P3 print, and an export in
   * sRGB — every film, a still not asked wide — is painted from the sRGB
   * prints instead, so a file is the same file whatever screen made it. Absent:
   * `stills` serve every gamut.
   */
  stillsIn?: (gamut: GamutChoice, signal: AbortSignal) => Promise<PaintSources['still']>;
}

/** The photos a print would blow up on a page, by key — what «Originals» fetches in full (`needsOriginal`). */
export function blownUp(input: ExportInput): string[] {
  const out = new Set<string>();
  for (const page of input.layout.pages) {
    for (const part of page.parts) {
      if (part.kind !== 'cell') continue;
      const pic = input.resolved.slots.find((s) => s.id === part.id)?.picture;
      if (!pic || pic.kind !== 'photo' || out.has(pic.key)) continue;
      const still = input.stills(pic.key);
      if (still && needsOriginal(still.width, still.height, part.box, pic.frame)) out.add(pic.key);
    }
  }
  return [...out];
}

/**
 * The stills an export paints when it asks for originals: each blown-up
 * picture's original where it can be had, the print otherwise. Says how
 * many stayed on their print.
 */
async function originalStills(input: ExportInput, signal: AbortSignal, gamut: GamutChoice, onEach?: (done: number, of: number) => void): Promise<{ still: PaintSources['still']; kept: number }> {
  // The prints in the export's own gamut first: what a print stands for is the same whatever screen the stage is on.
  const prints = input.stillsIn ? await input.stillsIn(gamut, signal) : input.stills;
  if (input.doc.delivery.media !== 'original' || !input.stillOriginal) return { still: prints, kept: 0 };
  const keys = blownUp(input);
  const got = new Map<string, Drawable>();
  let kept = 0;
  for (const [i, k] of keys.entries()) {
    onEach?.(i, keys.length);
    const d = await input.stillOriginal(k, signal, gamut).catch((err) => {
      if (signal.aborted) throw err;
      return null;
    });
    // An original that gives the page no more than its print stays the print (a DNG's tiny render).
    const print = prints(k);
    if (d && beatsPrint(d.width, d.height, print)) got.set(k, d);
    else kept += 1;
  }
  return { still: (key) => got.get(key) ?? prints(key), kept };
}

/** What opening a clip for an export came to. */
interface Opened {
  clip: ExportClip | null;
  /** On its light copy where the original was asked. */
  proxy: boolean;
  /** Converted by ffmpeg (now or kept from before): its window of the original, which its times start at. */
  converted: TranscodeWindow | null;
  /** The original could not be played and converting is off: what to say. */
  unplayable: boolean;
}

/**
 * A clip opened for an export: its original when asked and readable; else,
 * when converting is on, the original converted — the background's loop
 * window, a cell's first seconds, at the size the page shows it — kept on the
 * device for the next export; else the copy kept here.
 */
async function openForExport(input: ExportInput, key: string, signal: AbortSignal, onConvert?: (ratio: number | null) => void): Promise<Opened> {
  const d = input.doc.delivery;
  if (d.media !== 'original' || !input.original) return { clip: await openClip(key), proxy: false, converted: null, unplayable: false };
  const original = await input.original(key, signal).catch((err) => {
    if (signal.aborted) throw err;
    return null;
  });
  const c = original ? await openClip(key, original) : null;
  if (c) return { clip: c, proxy: false, converted: null, unplayable: false };
  if (original && d.convert) {
    const bg = input.doc.background;
    const isBg = bg.kind === 'video' && bg.video === key;
    const win = isBg ? loopWindow(bg) : cellWindow();
    const { width: W, height: H } = FORMATS[input.doc.format];
    const zoom = isBg ? (bg.frame?.zoom ?? 1) : (input.doc.pictures.find((p) => p.key === key)?.frame?.zoom ?? 1);
    const tkey = transcodeKey(key, win, W, H, zoom);
    let blob = await getClip(tkey);
    if (!blob) {
      const pic = input.doc.pictures.find((p) => p.key === key);
      const file = original instanceof File ? original : new File([original], pic?.name ?? 'clip.mov');
      onConvert?.(0);
      blob = await transcodeWith(file, (i, o) => transcodeArgs(i, o, win, coverScale(W, H, zoom)), onConvert, signal);
      await putClip(tkey, blob);
    }
    const converted = await openClip(tkey, blob);
    if (converted) return { clip: converted, proxy: false, converted: win, unplayable: false };
  }
  // An original out of reach, or one this browser cannot read and not converted: its proxy, rather than a still.
  return { clip: await openClip(key), proxy: true, converted: null, unplayable: Boolean(original) && !d.convert };
}

/** Where an export is, said to the person: what it is doing, how far, and the frame it is on. */
export interface FilmProgress {
  stage: 'clips' | 'converting' | 'pictures' | 'sound' | 'encoding' | 'finishing' | 'sending';
  /** 0..1 of the whole run where it can be told; null when not. */
  ratio: number | null;
  /** Clips or pictures fetched or opened, of how many (stages `clips`, `pictures`). */
  done?: number;
  of?: number;
  frame?: number;
  frames?: number;
  pass?: number;
  passes?: number;
}

/** A clip of the export's own: an element seeked to each frame. */
interface ExportClip {
  video: HTMLVideoElement;
  url: string;
  length: number;
}

async function openClip(key: string, from?: Blob | null): Promise<ExportClip | null> {
  const blob = from ?? (await getClip(key));
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error('unreadable'));
      video.src = url;
    });
    return { video, url, length: Number.isFinite(video.duration) ? video.duration : 0 };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}

function closeClip(c: ExportClip): void {
  c.video.removeAttribute('src');
  c.video.load();
  URL.revokeObjectURL(c.url);
}

/** Seek and wait for the frame; a seek to where it already is resolves at once. */
function seek(c: ExportClip, seconds: number): Promise<void> {
  const v = c.video;
  const to = Math.max(0, Math.min(seconds, Math.max(0, c.length - 0.04)));
  if (Math.abs(v.currentTime - to) < 0.001 && v.readyState >= 2) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      v.removeEventListener('seeked', done);
      resolve();
    };
    v.addEventListener('seeked', done);
    v.currentTime = to;
    // A seek that never answers must not hang the export.
    window.setTimeout(done, 2000);
  });
}

const frame = (c: ExportClip): Drawable => ({ image: c.video, width: c.video.videoWidth, height: c.video.videoHeight });

/** The keys of the clips a film plays: the cells' clips and the looping background. */
function filmClipKeys(input: ExportInput): string[] {
  // A Nest, a Relay and a Peek play their clips by their own settings (`recap-clip-play.ts`), whatever the other templates' `videos` says.
  const plays = ['nest', 'relay', 'peek'].includes(input.doc.template) || input.doc.motion.videos !== 'poster';
  const keys = input.resolved.slots.flatMap((s) => (s.picture?.kind === 'video' && plays ? [s.picture.key] : []));
  if (input.doc.background.kind === 'video' && input.doc.background.video) keys.push(input.doc.background.video);
  return [...new Set(keys)];
}

/** The recap's sound as a bed: the file looped over the film, its fades and gain baked in. */
async function soundBed(doc: RecapDoc, seconds: number, ticks: readonly SoundEvent[] = []): Promise<AudioBuffer | null> {
  const music = await musicBed(doc, seconds);
  if (!ticks.length) return music;
  // The film's clicks over the music, never under its fades: rendered apart, then added.
  const lead = aacPrimingSeconds(BED_SAMPLE_RATE);
  const heard = await renderBed(ticks, seconds, { leadSeconds: lead });
  if (!heard) return music;
  if (!music) return heard;
  for (let c = 0; c < music.numberOfChannels; c++) {
    const d = music.getChannelData(c);
    const t = heard.getChannelData(Math.min(c, heard.numberOfChannels - 1));
    for (let i = 0; i < d.length && i < t.length; i++) d[i] += t[i];
  }
  return music;
}

/** The recap's song, looped over the film, the film's fades on it. */
async function musicBed(doc: RecapDoc, seconds: number): Promise<AudioBuffer | null> {
  if (!doc.sound) return null;
  const kept = await getSound(doc.id);
  if (!kept) return null;
  const buffer = await decodeSoundFile(kept.blob);
  if (!buffer || buffer.duration <= 0) return null;
  const clips: SoundClip[] = [];
  for (let at = 0; at < seconds; at += buffer.duration) clips.push({ buffer, at, gain: doc.sound.gain });
  const bed = await renderBed([], seconds, { leadSeconds: aacPrimingSeconds(BED_SAMPLE_RATE), clips });
  if (!bed) return null;
  // The fades are the FILM's, not each loop's: in at its start, out at its end.
  const fade = Math.min(doc.sound.fade, seconds / 2);
  if (fade > 0) {
    const n = Math.round(fade * bed.sampleRate);
    const lead = Math.round(aacPrimingSeconds(BED_SAMPLE_RATE) * bed.sampleRate);
    const end = Math.min(bed.length, Math.round(seconds * bed.sampleRate));
    for (let c = 0; c < bed.numberOfChannels; c++) {
      const d = bed.getChannelData(c);
      for (let i = 0; i < n && i < d.length; i++) d[i] *= i / n;
      for (let i = 0; i < n; i++) {
        const at = end - lead - n + i;
        if (at >= 0 && at < d.length) d[at] *= 1 - i / n;
      }
      for (let i = Math.max(0, end - lead); i < d.length; i++) d[i] = 0;
    }
  }
  return bed;
}

export interface FilmResult {
  blob: Blob;
  /** Encoded in one pass where two were asked: why. */
  onePass: string | null;
  /** Clips painted from their proxy where the original was asked. */
  proxies: number;
  /** Pictures that stayed on their print where the original was asked and needed. */
  prints: number;
  /** Originals converted by ffmpeg (or reused from a conversion kept here). */
  converted: number;
  /** Originals this browser cannot play, left on their light copy because converting is off. */
  unplayable: number;
  /** Why the file is silent when a sound was set; null when it carries it, or none was asked. */
  silent: string | null;
  missingClips: number;
}

/** The recap as a film: every page in turn, the clips playing, the sound under it. */
export async function exportFilm(input: ExportInput, onProgress: (p: FilmProgress) => void, signal: AbortSignal): Promise<FilmResult> {
  const { doc, film } = input;
  const { width: W, height: H } = FORMATS[doc.format];
  const d = doc.delivery;
  const keys = filmClipKeys(input);
  const clips = new Map<string, ExportClip>();
  let missingClips = 0;
  let proxies = 0;
  // The background first: it fills the page, so it is the one that shows its source the most.
  const bgFirst = [...keys].sort((a, b) => Number(b === doc.background.video) - Number(a === doc.background.video));
  let converted = 0;
  let unplayable = 0;
  // The background's loop as it reads on its clip — moved back by a converted clip's window.
  let bgLoop = doc.background;
  for (const [i, k] of bgFirst.entries()) {
    onProgress({ stage: 'clips', ratio: null, done: i, of: keys.length });
    const o = await openForExport(input, k, signal, (ratio) => onProgress({ stage: 'converting', ratio, done: i, of: keys.length }));
    if (o.proxy) proxies += 1;
    if (o.unplayable) unplayable += 1;
    if (o.converted) {
      converted += 1;
      if (k === doc.background.video) bgLoop = shiftedLoop(doc.background, o.converted);
    }
    if (o.clip) clips.set(k, o.clip);
    else missingClips += 1;
  }
  if (signal.aborted) throw new DOMException('Export cancelled', 'AbortError');
  // A film is Rec.709: painted from the sRGB prints whatever the stage's screen.
  const stills = await originalStills(input, signal, null, (done, of) => onProgress({ stage: 'pictures', ratio: null, done, of }));
  const slotKey = new Map(input.resolved.slots.flatMap((s) => (s.picture ? [[s.id, s.picture.key] as [string, string]] : [])));
  const bgKey = doc.background.kind === 'video' ? doc.background.video : undefined;
  const bg = bgKey ? clips.get(bgKey) : undefined;
  const sources: PaintSources = {
    still: stills.still,
    clip: (key) => {
      const c = clips.get(key);
      return c ? frame(c) : null;
    },
    background: bg ? () => frame(bg) : undefined,
    backgroundLength: bg?.length ?? 0,
  };
  let silent: string | null = null;
  let onePass: string | null = null;
  try {
    onProgress({ stage: 'sound', ratio: null });
    const ticks = filmClicks(doc, film);
    // A trip opener's fonts and ground, before its first frame.
    if (film.opener && 'ready' in film.opener && film.opener.ready) await film.opener.ready().catch(() => undefined);
    // A signed film wears nothing over its pictures: it closes on the end card, silent, after its own ending.
    const style = SIGNATURE_STYLE_PREF.get();
    const card = doc.signature.on ? END_CARD_SECONDS : 0;
    let cardDark: boolean | null = null;
    if (card) await signatureFonts();
    const audio = await soundBed(doc, film.total, ticks);
    if (doc.sound && !audio) silent = 'its sound is not on this device, or this browser cannot read it';
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d')!;
    const fps = fileFps(d.fps, doc.motion);
    // The image on the canvas (`recap-rate.ts`): held, it is encoded again without being painted again.
    let drawn = '';
    const blob = await encodeFrames({
      width: W,
      height: H,
      seconds: film.total + card,
      fps,
      bitrate: deliveryBitrate({ quality: d.quality, fps }, W, H),
      passes: d.passes,
      onPasses: (_used, reason) => {
        onePass = reason;
      },
      audio,
      onAudioSkipped: (reason) => {
        silent = reason;
      },
      draw: async (t) => {
        if (card && t >= film.total) {
          drawn = '';
          // Its ground follows the film: the canvas still holds the last frame when the card begins.
          cardDark ??= frameIsDark(g, W, H);
          g.setTransform(1, 0, 0, 1, 0, 0);
          paintEndCard(g, W, H, t - film.total, { words: style.words, tool: RECAP_SIGNS_AS, dark: cardDark });
          return canvas;
        }
        const at = filmMoment(film, doc.motion, t);
        const image = `${at.t}|${at.clip}`;
        if (image === drawn) return canvas;
        drawn = image;
        const page = pageAt(film, t);
        const plan = film.pages[page];
        const waits: Promise<void>[] = [];
        for (const [slot, windows] of plan?.clips ?? []) {
          const key = slotKey.get(slot);
          const c = key ? clips.get(key) : undefined;
          if (!c) continue;
          const own = clipTime(windows, c.length, at.clip);
          if (own !== null) waits.push(seek(c, own));
        }
        if (bg) waits.push(seek(bg, loopTime(bgLoop, bg.length, at.clip)));
        await Promise.all(waits);
        g.setTransform(1, 0, 0, 1, 0, 0);
        paintFilm(g, W, doc, input.resolved, input.layout, film, sources, { t, page, aliases: input.aliases, clipSlides: input.clipSlides, pan: true });
        return canvas;
      },
      onProgress: (p) =>
        onProgress(p.phase === 'finalizing' ? { stage: 'finishing', ratio: null } : { stage: 'encoding', ratio: p.ratio, frame: p.frame, frames: p.frames, pass: p.pass, passes: p.passes }),
      signal,
    });
    return { blob, silent, missingClips, onePass, proxies, prints: stills.kept, converted, unplayable };
  } finally {
    for (const c of clips.values()) closeClip(c);
  }
}

/** Where a carousel's signature falls, slide by slide in its order: the pages that wear it, and whether slide `i` does. */
function carouselMarks(doc: RecapDoc, order: readonly ({ kind: 'page'; page: number } | { kind: 'opener' } | { kind: 'clip'; slot: string; key?: string })[],
): { pages: Set<number>; at: (i: number) => boolean } {
  const signed = recapSignedSlides(doc, order.length);
  const pages = new Set<number>();
  order.forEach((s, i) => {
    if (s.kind === 'page' && signed.has(i)) pages.add(s.page);
  });
  return { pages, at: (i) => signed.has(i) };
}

/**
 * Each page, everything on, as a PNG — the post's stills or a carousel's slides. The pages in `marked` wear the
 * recap's signature; left out, the recap's own rule over its pages decides (the stills' delivery).
 * `only` leaves the other pages out: their place in the answer stays empty.
 */
export async function exportPages(input: ExportInput, signal: AbortSignal = new AbortController().signal, marked?: ReadonlySet<number>, only?: ReadonlySet<number>): Promise<(Blob | null)[]> {
  const { doc, layout } = input;
  const film = input.slides ?? input.film;
  if (only && !only.size) return [];
  const style = SIGNATURE_STYLE_PREF.get();
  const wear = marked ?? recapSignedSlides(doc, layout.pages.length);
  if (doc.signature.on) await signatureFonts();
  // In the stills' own space (`RecapDelivery.space`): a Display P3 page is painted on a P3 canvas, whose PNG says so.
  const gamut = stillsGamut(doc.delivery);
  const stills = await originalStills(input, signal, gamut);
  const { width: W, height: H } = FORMATS[doc.format];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = context2dIn(canvas, gamut)!;
  const out: (Blob | null)[] = [];
  for (let i = 0; i < layout.pages.length; i++) {
    if (only && !only.has(i)) {
      out.push(null);
      continue;
    }
    const plan = film.pages[i];
    g.setTransform(1, 0, 0, 1, 0, 0);
    // Past every entrance and before any clip's turn: the page as it rests.
    paintRecap(g, W, doc, input.resolved, layout, film, { still: stills.still }, { t: restAt(plan, 0.01), page: i, aliases: input.aliases, clipSlides: input.clipSlides });
    // Each page where the mark was put on it: its own place when dragged there, the recap's corner otherwise.
    const mark = wear.has(i) ? recapMark(doc, style, layout.pages[i].key) : null;
    if (mark) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      paintSignature(g, W, H, mark);
    }
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    out.push(blob);
  }
  return out;
}

/** The opener's last frame as a PNG — the carousel's first slide when it is one. */
async function exportOpenerSlide(input: ExportInput, signal: AbortSignal = new AbortController().signal, signed = false): Promise<Blob | null> {
  const plan = input.film.opener;
  if (!plan) return null;
  const gamut = stillsGamut(input.doc.delivery);
  const stills = await originalStills(input, signal, gamut);
  if ('ready' in plan && plan.ready) await plan.ready().catch(() => undefined);
  const { width: W, height: H } = FORMATS[input.doc.format];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = context2dIn(canvas, gamut)!;
  paintOpener(g, W, input.doc, input.layout, plan, { still: stills.still }, openerRest(plan));
  const mark = signed ? recapMark(input.doc, SIGNATURE_STYLE_PREF.get(), 'opener') : null;
  if (mark) {
    await signatureFonts();
    g.setTransform(1, 0, 0, 1, 0, 0);
    paintSignature(g, W, H, mark);
  }
  return new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
}

/** How long a clip slide runs at most: a carousel's video is a glance, not the whole take. */
export const CLIP_SLIDE_MAX = 30;

/** One clip as a slide of its own, covering the format — the slide a cell's `▶ n` points at. */
async function exportClipSlide(input: ExportInput, key: string, onProgress: (ratio: number | null) => void, signal: AbortSignal, place?: { n: number; of: number }, signed = false, slideKey?: string): Promise<Blob | null> {
  const { clip: c } = await openForExport(input, key, signal, onProgress);
  if (!c) return null;
  // A clip that is the carousel's signed slide wears the mark over its frames: a slide is a slide.
  const mark = signed ? recapMark(input.doc, SIGNATURE_STYLE_PREF.get(), slideKey) : null;
  if (mark) await signatureFonts();
  const { width: W, height: H } = FORMATS[input.doc.format];
  try {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d')!;
    const seconds = Math.max(0.5, Math.min(CLIP_SLIDE_MAX, c.length));
    const d = input.doc.delivery;
    // A clip on its own slide changes at the clips' rate, as it does in the film.
    const rate = clipsRateOf(input.doc.motion);
    const fps = fileFps(d.fps, { fps: rate });
    return await encodeFrames({
      width: W,
      height: H,
      seconds,
      fps,
      bitrate: deliveryBitrate({ quality: d.quality, fps }, W, H),
      passes: d.passes,
      draw: async (t) => {
        await seek(c, tick(t, rate));
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.fillStyle = '#141210';
        g.fillRect(0, 0, W, H);
        drawCover(g, frame(c), { x: 0, y: 0, w: W, h: H });
        // The first slide's title, when the carousel repeats it (its number is the slide's place).
        if (place) paintSlideTitle(g, input.doc, input.resolved, W, H, place.n, place.of);
        if (mark) paintSignature(g, W, H, mark);
        return canvas;
      },
      onProgress: (p) => onProgress(p.ratio),
      signal,
    });
  } finally {
    closeClip(c);
  }
}

/** One page of the carousel as a silent loop — a Peek's slide, its tiles and the clips they show (`recap-peek.ts`): its last frame meets its first. */
async function exportPageSlide(input: ExportInput, page: number, stills: PaintSources['still'], onProgress: (ratio: number | null) => void, signal: AbortSignal, signed: boolean): Promise<Blob> {
  const { doc, layout, resolved } = input;
  const film = input.slides ?? input.film;
  const plan = film.pages[page];
  const { width: W, height: H } = FORMATS[doc.format];
  const mark = signed ? recapMark(doc, SIGNATURE_STYLE_PREF.get(), layout.pages[page].key) : null;
  if (mark) await signatureFonts();
  const clips = new Map<string, ExportClip>();
  const windows = new Map([...plan.clips].flatMap(([slot, w]) => {
    const key = resolved.slots.find((s) => s.id === slot)?.picture?.key;
    return key ? [[key, w] as const] : [];
  }));
  try {
    for (const key of windows.keys()) {
      const { clip } = await openForExport(input, key, signal, onProgress);
      if (clip) clips.set(key, clip);
    }
    const sources: PaintSources = {
      still: stills,
      clip: (key) => {
        const c = clips.get(key);
        return c ? frame(c) : null;
      },
    };
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d')!;
    const d = doc.delivery;
    const fps = fileFps(d.fps, doc.motion);
    let drawn = '';
    return await encodeFrames({
      width: W,
      height: H,
      seconds: plan.length,
      fps,
      bitrate: deliveryBitrate({ quality: d.quality, fps }, W, H),
      passes: d.passes,
      draw: async (own) => {
        const t = plan.start + own;
        const at = filmMoment(film, doc.motion, t);
        const image = `${at.t}|${at.clip}`;
        if (image === drawn) return canvas;
        drawn = image;
        await Promise.all(
          [...clips].map(([key, c]) => {
            const to = clipTime(windows.get(key), c.length, at.clip);
            return to === null ? null : seek(c, to);
          }),
        );
        g.setTransform(1, 0, 0, 1, 0, 0);
        paintFilm(g, W, doc, resolved, layout, film, sources, { t, page, aliases: input.aliases, clipSlides: input.clipSlides, pan: true });
        if (mark) {
          g.setTransform(1, 0, 0, 1, 0, 0);
          paintSignature(g, W, H, mark);
        }
        return canvas;
      },
      onProgress: (p) => onProgress(p.ratio),
      signal,
    });
  } finally {
    for (const c of clips.values()) closeClip(c);
  }
}

/** A slide as it was written: a PNG, or an MP4 for one that moves. */
export interface CarouselFile {
  /** Its place in the carousel, from 0. */
  at: number;
  blob: Blob;
  ext: 'png' | 'mp4';
}

/**
 * The carousel slide by slide, in its order: a page as a PNG — as a looping
 * MP4 when it moves (`slideIsVideo`) —, the opener's still, a clip as its own
 * MP4. The ONE writer behind the Export tab, a post and an agent.
 */
export async function exportCarouselSlides(
  input: ExportInput,
  order: readonly CarouselSlide[],
  onSlide: (file: CarouselFile) => void | Promise<void>,
  onProgress: (at: number, ratio: number | null, encoding: boolean) => void,
  signal: AbortSignal,
): Promise<void> {
  const marks = carouselMarks(input.doc, order);
  const moves = (s: CarouselSlide) => slideIsVideo(s, input.layout, input.resolved, input.slides ?? input.film);
  const still = new Set(order.flatMap((s) => (s.kind === 'page' && !moves(s) ? [s.page] : [])));
  const pages = await exportPages(input, signal, marks.pages, still);
  // A film is Rec.709, a slide that moves with it: its pictures from the sRGB prints, read once for them all.
  const prints = order.some((s) => s.kind === 'page' && moves(s)) ? (await originalStills(input, signal, null)).still : input.stills;
  for (const [i, s] of order.entries()) {
    if (signal.aborted) throw new DOMException('Export cancelled', 'AbortError');
    onProgress(i, null, false);
    const encoding = (ratio: number | null) => onProgress(i, ratio, true);
    let blob: Blob | null;
    if (s.kind === 'opener') blob = await exportOpenerSlide(input, signal, marks.at(i));
    else if (s.kind === 'page') blob = moves(s) ? await exportPageSlide(input, s.page, prints, encoding, signal, marks.at(i)) : (pages[s.page] ?? null);
    else {
      const key = input.resolved.slots.find((x) => x.id === s.slot)?.picture?.key;
      blob = key ? await exportClipSlide(input, key, encoding, signal, { n: i + 1, of: order.length }, marks.at(i), s.key) : null;
    }
    if (blob) await onSlide({ at: i, blob, ext: moves(s) ? 'mp4' : 'png' });
  }
}

/** A PNG page as the JPEG Instagram's API takes for a picture. */
async function asJpeg(png: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(png);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
    return await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('This browser could not write a JPEG.'))), 'image/jpeg', 0.93));
  } finally {
    bitmap.close();
  }
}

/** The slides a carousel post sends, in its order: a still as a JPEG, one that moves as its MP4. */
async function renderCarouselFiles(input: ExportInput, order: readonly CarouselSlide[], base: string, onProgress: (p: FilmProgress) => void, signal: AbortSignal): Promise<File[]> {
  const out: File[] = [];
  await exportCarouselSlides(
    input,
    order,
    async ({ at, blob, ext }) => {
      const name = `${base}-${String(at + 1).padStart(2, '0')}`;
      out.push(ext === 'mp4' ? new File([blob], `${name}.mp4`, { type: 'video/mp4' }) : new File([await asJpeg(blob)], `${name}.jpg`, { type: 'image/jpeg' }));
    },
    (at, ratio, encoding) => onProgress(encoding ? { stage: 'encoding', ratio: ratio === null ? null : (at + ratio) / order.length } : { stage: 'pictures', ratio: at / Math.max(1, order.length), done: at, of: order.length }),
    signal,
  );
  return out;
}

/** The files a post sends: the film for a Reel or a story, the slides in order for a carousel. */
export async function renderPostFiles(
  input: ExportInput,
  kind: 'reel' | 'carousel' | 'story',
  order: readonly CarouselSlide[],
  base: string,
  onProgress: (p: FilmProgress) => void,
  signal: AbortSignal,
): Promise<File[]> {
  // What is PUBLISHED is capped at what every network takes (`publishDelivery`): 30 fps (24 for a film at 24), High at most.
  const safe: ExportInput = { ...input, doc: { ...input.doc, delivery: publishDelivery(input.doc.delivery) } };
  if (kind === 'carousel') return renderCarouselFiles(safe, order, base, onProgress, signal);
  const r = await exportFilm(safe, onProgress, signal);
  return [new File([r.blob], `${base}.mp4`, { type: 'video/mp4' })];
}

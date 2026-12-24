/**
 * How ONE clip spends its time on screen (Nest lab 2, part 1, 2026-12-15, his
 * ask: a video slide with settings of its own — is it played or paused, at
 * what speed «relative au temps de passage», which passage plays, or the
 * time stretched).
 *
 * One choice of three replaces a play/pause switch, a speed and a length set
 * apart:
 *
 * - `whole` — the whole clip in its time on screen, stretched or squeezed; the
 *   speed that makes is SAID, never set (ten seconds in three is 3.3×);
 * - `excerpt` — a part of it at a speed of its own (0.5× · 1× · 2×), from
 *   `start`: what plays is `on screen × speed` long, and loops when the clip is
 *   shorter. Where a clip opens (his call 2): 1×, from its start;
 * - `still` — paused on the frame at `frame`.
 *
 * `onScreen` is the clip's own passage: a Nest gives every picture one length
 * (hold + move, 1.1 s by default), where a ten-second clip is gone before it
 * is seen. Null keeps the Nest's.
 *
 * WHEN it moves is a second choice (lab 4, 2026-12-24): always while it is
 * held on its page, and by hand while it is `revealed` by the move before,
 * while the camera leaves it (`shrinking`) and while it is `nested` in the
 * next picture, one level deep. Around that a clip holds a frame: the one it
 * will start on before, the one it stopped on after. A clip stored without
 * these three plays as it always did: held and shrinking.
 *
 * Pure and DOM-free.
 */

import type { ClipWindow } from './recap-motion';

export type ClipPlayMode = 'whole' | 'excerpt' | 'still';

export interface ClipPlay {
  mode: ClipPlayMode;
  /** An excerpt's speed. */
  speed: number;
  /** Where an excerpt starts in the clip, seconds. */
  start: number;
  /** The frame a still is paused on, seconds. */
  frame: number;
  /** Its own time on screen, seconds; null for the template's. */
  onScreen: number | null;
  /** It already moves while the move before its page uncovers it. */
  revealed: boolean;
  /** It goes on while the camera leaves it. */
  shrinking: boolean;
  /** It loops while it is the inset of its neighbour. */
  nested: boolean;
}

/** The moments of a clip's passage, in a pull-back's order. */
export type ClipMoment = 'revealed' | 'held' | 'shrinking' | 'nested';

export const CLIP_PLAY_MODES: readonly ClipPlayMode[] = ['whole', 'excerpt', 'still'];
export const CLIP_SPEEDS: readonly number[] = [0.5, 1, 2];
/** A clip's own time on screen, seconds. */
export const ON_SCREEN_RANGE = [0.5, 15] as const;

export const DEFAULT_CLIP_PLAY: Readonly<ClipPlay> = Object.freeze({ mode: 'excerpt', speed: 1, start: 0, frame: 0, onScreen: null, revealed: false, shrinking: true, nested: false });
/** What a clip ADDED to a Nest starts with (lab 4, call 3). */
export const ADDED_CLIP_PLAY: Readonly<ClipPlay> = Object.freeze({ ...DEFAULT_CLIP_PLAY, revealed: true });

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/** The settings in force: the picture's own over the opening ones. */
export function clipPlayOf(own: Partial<ClipPlay> | null | undefined): ClipPlay {
  return { ...DEFAULT_CLIP_PLAY, ...(own ?? {}) };
}

export function isDefaultClipPlay(p: ClipPlay): boolean {
  const d = DEFAULT_CLIP_PLAY;
  return (Object.keys(d) as (keyof ClipPlay)[]).every((k) => p[k] === d[k]);
}

/** A stored value read back; undefined for nothing usable, or for the opening settings (stored as nothing). */
export function readClipPlay(raw: unknown): ClipPlay | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const play: ClipPlay = {
    mode: (CLIP_PLAY_MODES as readonly unknown[]).includes(r.mode) ? (r.mode as ClipPlayMode) : DEFAULT_CLIP_PLAY.mode,
    speed: finite(r.speed) && CLIP_SPEEDS.includes(r.speed) ? r.speed : DEFAULT_CLIP_PLAY.speed,
    start: finite(r.start) ? clamp(r.start, 0, 36000) : 0,
    frame: finite(r.frame) ? clamp(r.frame, 0, 36000) : 0,
    onScreen: finite(r.onScreen) ? clamp(r.onScreen, ON_SCREEN_RANGE[0], ON_SCREEN_RANGE[1]) : null,
    revealed: typeof r.revealed === 'boolean' ? r.revealed : DEFAULT_CLIP_PLAY.revealed,
    shrinking: typeof r.shrinking === 'boolean' ? r.shrinking : DEFAULT_CLIP_PLAY.shrinking,
    nested: typeof r.nested === 'boolean' ? r.nested : DEFAULT_CLIP_PLAY.nested,
  };
  return isDefaultClipPlay(play) ? undefined : play;
}

/** What a picture stores for `play`: nothing for the opening settings. */
export function storedClipPlay(play: ClipPlay): ClipPlay | undefined {
  return isDefaultClipPlay(play) ? undefined : { ...play };
}

/**
 * The moments a clip moves in. Nested touches one other moment, and a clip
 * never stops between the two: the camera leaving it when pulling back, the
 * reveal when diving in (there a picture is the inset BEFORE its page).
 */
export function clipMoments(play: Pick<ClipPlay, 'revealed' | 'shrinking' | 'nested'>, dive = false): Record<ClipMoment, boolean> {
  return { revealed: play.revealed || (dive && play.nested), held: true, shrinking: play.shrinking || (!dive && play.nested), nested: play.nested };
}

/** One moment turned on or off, the one it leans on with it. */
export function toggledMoment(play: ClipPlay, moment: ClipMoment, dive = false): ClipPlay {
  if (moment === 'held') return play;
  const now = clipMoments(play, dive);
  const on = !now[moment];
  const next = { ...play, revealed: now.revealed, shrinking: now.shrinking, nested: now.nested, [moment]: on };
  const lean = dive ? 'revealed' : 'shrinking';
  if (moment === 'nested' && on) next[lean] = true;
  if (moment === lean && !on) next.nested = false;
  return next;
}

/** The part of the clip an excerpt plays: its start kept inside the clip, its length, and whether it comes round. */
export function excerptSpan(play: Pick<ClipPlay, 'speed' | 'start'>, onScreen: number, length: number): { from: number; to: number; loops: boolean } {
  const span = Math.max(0, onScreen) * play.speed;
  if (!(length > 0)) return { from: 0, to: span, loops: false };
  const from = clamp(play.start, 0, Math.max(0, length - Math.min(span, length)));
  return { from, to: Math.min(length, from + span), loops: span > length + 1e-6 };
}

/**
 * The window a clip plays in, `from` → `to` of the film, as `clipTime` reads
 * it: stretched over it, run from its start at its speed, or held on a frame —
 * and holding its end frames outside, either side.
 */
export function clipWindow(play: ClipPlay, from: number, to: number, length: number): ClipWindow {
  if (play.mode === 'whole') return { from, to, fit: true, hold: true };
  if (play.mode === 'still') return { from, to, offset: clamp(play.frame, 0, Math.max(0, length - 0.04)), rate: 0, hold: true };
  return { from, to, offset: excerptSpan(play, to - from, length).from, rate: play.speed, hold: true };
}

/**
 * The window of a clip that goes on into its neighbour's inset: `core` (its
 * passage without the inset) sets the pace of a whole clip, and what is before
 * or after it loops at that same pace, never a jump between the two.
 */
export function loopingWindow(play: ClipPlay, from: number, to: number, core: { from: number; to: number }, length: number): ClipWindow {
  if (play.mode !== 'whole' || !(length > 0)) return clipWindow(play, from, to, length);
  const rate = length / Math.max(0.05, core.to - core.from);
  const back = ((core.from - from) * rate) % length;
  return { from, to, offset: back > 1e-9 ? length - back : 0, rate, hold: true };
}

/**
 * The windows of a clip seen at both ends of a film that loops: from `back` to
 * the film's end, then from its first second to `gone` — one run across the
 * seam, so the loop never jumps.
 */
export function seamWindows(play: ClipPlay, length: number, film: { from: number; gone: number; back: number; to: number }): ClipWindow[] {
  const { from, gone, back, to } = film;
  const late = to - back;
  const w = clipWindow(play, back, back + late + (gone - from), length);
  const rate = w.fit ? length / (late + gone - from) : (w.rate ?? 1);
  const offset = w.fit ? 0 : (w.offset ?? 0);
  return [
    { from, to: gone, offset: (offset + late * rate) % length, rate, hold: true },
    { from: back, to, offset, rate, hold: true },
  ];
}

const seconds = (s: number) => `${s.toFixed(1)} s`;
const times = (x: number) => `${x >= 10 ? Math.round(x) : Math.round(x * 10) / 10}×`;

/**
 * What the choice comes to: «10.0 s in 3.0 s · 3.3×», «2.0 → 5.0 s · 1×»,
 * «paused at 4.0 s». `onScreen` is how long it moves, `nested` the part of it
 * spent as an inset — a whole clip is stretched over the rest and comes round there.
 */
export function describeClipPlay(play: ClipPlay, onScreen: number, length: number, nested = 0): string {
  if (!(length > 0)) return 'its length is not known yet';
  if (play.mode === 'whole') return `${seconds(length)} in ${seconds(onScreen - nested)} · ${times(length / Math.max(0.05, onScreen - nested))}${nested > 0 ? ' · loops' : ''}`;
  if (play.mode === 'still') return `paused at ${seconds(clamp(play.frame, 0, length))}`;
  const span = excerptSpan(play, onScreen, length);
  return `${span.from.toFixed(1)} → ${seconds(span.to)} · ${times(play.speed)}${span.loops ? ' · loops' : ''}`;
}

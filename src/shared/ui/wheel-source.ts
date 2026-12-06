/**
 * Which HAND turned a wheel event — a trackpad's two fingers or a mouse's
 * notched wheel — for a surface where the two mean different things: two
 * fingers sliding PAN a zoomed picture (as in every photo editor on a Mac),
 * a wheel's notches ZOOM it. A pinch arrives as a ctrl-wheel and is read
 * before this is asked what to do with it.
 *
 * The browser does not say which device it was, so this reads the shape of
 * the events, and it decides ONCE PER BURST (pass B2 of
 * `docs/develop-pass-2026-12.md`). A burst is the events with no gap over
 * `BURST_GAP_MS` between them — a glide and its momentum, or a spin of the
 * wheel. Inside a burst the decision, once made, is HELD both ways: a fast
 * flick's one event that looks like a notch never turns a pan into a zoom,
 * and a fast spin's small accelerated step never turns a zoom into a pan.
 *
 * What decides, as soon as the burst shows it:
 *  - a delta in LINES or pages (`deltaMode` ≠ 0) is a notched wheel (Firefox);
 *  - a sideways component ANYWHERE in the burst is a trackpad — a mouse
 *    wheel turns one axis (a shift-wheel is read before this and never fed);
 *  - a legacy `wheelDeltaY` in whole multiples of 120 that is not the
 *    trackpad's own −3 × `deltaY` is a notch (Chrome and Safari report a
 *    notch as ±120; a glide's legacy delta is three times its own);
 *  - a FIRST event already large (`NOTCH_PX`) is a notch: a glide starts small;
 *  - the RATE: a glide streams at 60–120 Hz (`STREAM_INTERVAL_MS`), notches
 *    are sparse (`SPARSE_INTERVAL_MS`), and two equal steps far apart are a
 *    quantised wheel.
 * Until the burst has said, it is read as the hand the SESSION last decided
 * (a trackpad at first): once a notch has been seen, a macOS mouse's lone
 * small accelerated step zooms like the one before it — when its size is
 * like that notch's (half to three times it), so a glide's first pixel after
 * a mouse's four still pans. A burst of ONE event
 * that nothing decided is a notch — no glide is a single event — and it is
 * remembered as such when the next burst begins.
 *
 * What no guess can tell: a smooth-scroll mouse (free-spinning, or a Magic
 * Mouse) streams exactly like a trackpad. That is what a device preference
 * is for (Develop's settings, «Wheel»). The thresholds are modelled on the known
 * families (`wheel-source.fixtures.ts`) until his own traces (B0) join them.
 *
 * DOM-free and tested (`wheel-source.test.ts`).
 */

export type WheelHand = 'trackpad' | 'mouse';

/**
 * What a bare wheel means where a tool owns the primary press: the hand
 * guessed (`auto`), always a zoom, or always a pan (`wheel-preference.ts`).
 */
export type WheelPreference = 'auto' | 'zoom' | 'scroll';

/** The bits of a wheel event the reading needs. */
export interface WheelShape {
  deltaX: number;
  deltaY: number;
  /** 0 pixels, 1 lines, 2 pages; absent reads as pixels. */
  deltaMode?: number;
  /** The legacy, non-standard `wheelDeltaY` where the browser still sends it. */
  wheelDeltaY?: number | null;
  /** Event time, ms. */
  t: number;
}

/** A quiet longer than this ends a burst: the next event starts a new decision. */
export const BURST_GAP_MS = 150;
/** A burst whose events come this close (median) is a stream — a glide. */
export const STREAM_INTERVAL_MS = 25;
/** A burst whose events all come at least this far apart is a wheel's notches. */
export const SPARSE_INTERVAL_MS = 35;
/** A first event this large (px) is a notch: a glide starts small. */
export const NOTCH_PX = 50;
/** How much larger than the session's last notch an undecided step may be and still read as one (acceleration). */
export const NOTCH_STEP_SPREAD = 3;
/** One line of a `deltaMode` 1 event, in pixels (what browsers scroll a line by). */
export const LINE_PX = 16;
/** A page of a `deltaMode` 2 event when the surface gives no height. */
export const PAGE_PX = 800;
/**
 * The least a NOTCH zooms by: macOS accelerates a slow notch into a delta of
 * a few pixels, which the suite's curve (`wheelZoomFactor`) turns into ~1 %
 * — a wheel that seems dead. A classic ±100 notch already zooms ×1.28.
 */
export const NOTCH_ZOOM_FLOOR = 1.15;

/** A wheel delta in PIXELS whatever unit it came in: lines ×16, pages × the surface's height. */
export function normalizeWheel(
  e: { deltaX: number; deltaY: number; deltaMode?: number },
  pagePx: number = PAGE_PX,
): { dx: number; dy: number } {
  const unit = e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? (pagePx > 0 ? pagePx : PAGE_PX) : 1;
  const dx = Number.isFinite(e.deltaX) ? e.deltaX * unit : 0;
  const dy = Number.isFinite(e.deltaY) ? e.deltaY * unit : 0;
  return { dx, dy };
}

/** A notch's zoom factor held at least `NOTCH_ZOOM_FLOOR` away from 1, in its own direction. */
export function notchFactor(factor: number): number {
  if (!Number.isFinite(factor) || factor === 1) return 1;
  return factor > 1 ? Math.max(factor, NOTCH_ZOOM_FLOOR) : Math.min(factor, 1 / NOTCH_ZOOM_FLOOR);
}

/** The legacy delta says notch: a whole multiple of 120 that is not a glide's −3 × deltaY. */
function legacyNotch(e: WheelShape): boolean {
  const w = e.wheelDeltaY;
  if (w === undefined || w === null || w === 0) return false;
  return Math.abs(w) % 120 === 0 && Math.abs(w + 3 * e.deltaY) > 0.5;
}

/** What ONE event says on its own, when it says anything decisive; `first` is the burst's first. */
export function wheelCue(e: WheelShape, first: boolean): WheelHand | null {
  if (e.deltaMode !== undefined && e.deltaMode !== 0) return 'mouse';
  if (e.deltaX !== 0) return 'trackpad';
  if (legacyNotch(e)) return 'mouse';
  if (first && Math.abs(e.deltaY) >= NOTCH_PX) return 'mouse';
  return null;
}

/** One event read on its own, with no memory: the cue, else the step's size. */
export function wheelHandOf(e: WheelShape): WheelHand {
  return wheelCue(e, true) ?? (Math.abs(e.deltaY) >= NOTCH_PX ? 'mouse' : 'trackpad');
}

/** What the rate and the steps of a burst say, once it holds two events or more. */
function burstVerdict(events: readonly WheelShape[]): WheelHand | null {
  const n = events.length;
  if (n < 2) return null;
  const gaps: number[] = [];
  for (let i = 1; i < n; i++) gaps.push(events[i].t - events[i - 1].t);
  if (n >= 3) {
    const sorted = [...gaps].sort((a, b) => a - b);
    if (sorted[Math.floor(sorted.length / 2)] < STREAM_INTERVAL_MS) return 'trackpad';
  } else if (gaps[0] < STREAM_INTERVAL_MS && events[0].deltaY !== events[1].deltaY) {
    // Two unequal steps streamed: a glide says so by its second event, so a
    // session that last saw a mouse zooms on one event of it at most.
    return 'trackpad';
  }
  if (gaps.every((g) => g >= SPARSE_INTERVAL_MS)) return 'mouse';
  // Two equal steps, not streamed: a quantised wheel, however fast it spins.
  const a = events[n - 2];
  const b = events[n - 1];
  if (Math.abs(a.deltaY) >= 1 && a.deltaY === b.deltaY && gaps[n - 2] >= STREAM_INTERVAL_MS) return 'mouse';
  return null;
}

interface Burst {
  last: number;
  events: WheelShape[];
  /** Decided, and held to the end of the burst; null while it has not said. */
  hand: WheelHand | null;
}

/** The reading with its memory: one per surface, fed every bare and pinch event in order. */
export class WheelSource {
  private burst: Burst | null = null;
  /** The hand the session last DECIDED — what an undecided event is read as. */
  private session: WheelHand = 'trackpad';
  /** The size of the session's last notch, px: an undecided step far from it is no notch. */
  private notchStep = 0;

  /** Whether a notch has been seen this session (the last decided hand is the mouse). */
  get notchSeen(): boolean {
    return this.session === 'mouse';
  }

  read(e: WheelShape): WheelHand {
    let b = this.burst;
    if (!b || e.t - b.last > BURST_GAP_MS || e.t < b.last) {
      if (b) this.close(b);
      b = this.burst = { last: e.t, events: [], hand: null };
    }
    b.events.push(e);
    b.last = e.t;
    if (b.hand === null) {
      const decided = wheelCue(e, b.events.length === 1) ?? burstVerdict(b.events);
      if (decided) {
        b.hand = decided;
        this.session = decided;
        if (decided === 'mouse') this.notchStep = Math.abs(b.events[0].deltaY);
      }
    }
    if (b.hand) return b.hand;
    // Undecided: the session's hand — but a step nothing like the last notch
    // (a glide's first pixel after a mouse's four) is not taken for one.
    if (this.session === 'mouse' && this.notchStep > 0 && !this.likeNotch(Math.abs(e.deltaY))) return 'trackpad';
    return this.session;
  }

  /** A burst that ends without having said: a lone event was a notch; anything longer keeps the session's reading. */
  private close(b: Burst): void {
    if (b.hand !== null) return;
    if (b.events.length !== 1 || b.events[0].deltaY === 0) return;
    const step = Math.abs(b.events[0].deltaY);
    // Already a mouse's session: a lone step unlike its notch (read as a
    // trackpad's above) teaches nothing.
    if (this.session === 'mouse' && this.notchStep > 0 && !this.likeNotch(step)) return;
    this.session = 'mouse';
    this.notchStep = step;
  }

  private likeNotch(step: number): boolean {
    const r = step / this.notchStep;
    return r >= 0.5 && r <= NOTCH_STEP_SPREAD;
  }
}

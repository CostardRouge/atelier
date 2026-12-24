import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { PlayClock } from '../../shared/media/play-clock';
import { useClockSelect } from '../../shared/media/use-play-clock';
import { FORMATS, withRecap, type RecapDoc, type RecapPicture } from '../../shared/recap/recap-doc';
import type { FilmPlan } from '../../shared/recap/recap-motion';
import { coverPage, type Drawable } from '../../shared/recap/recap-paint';
import {
  DEFAULT_RELAY,
  RELAY_KINDS,
  RELAY_RANGES,
  relayAims,
  relayGrid,
  relayNow,
  relayPassages,
  relayRanks,
  relaySeed,
  relayTurns,
  surprisePassage,
  withKind,
  withPassage,
  type RecapRelay,
  type RelayGrid,
  type RelayKind,
  type RelayLine,
  type RelayPassage,
  type RelaySequence,
  type RelayTile,
  type RelayTurn,
} from '../../shared/recap/recap-relay';
import { RelayPages, paintRelayTiles, type RelayPicture } from '../../shared/recap/recap-relay-paint';
import Button from '../../shared/ui/Button';
import { InspectorSection, SliderRow } from '../../shared/ui/Inspector';
import { PRESS_LOOK } from '../../shared/ui/press';
import { prefersReducedMotion } from '../../shared/ui/reduced-motion';
import { revealInScroller } from '../../shared/ui/reveal';
import Segmented from '../../shared/ui/Segmented';
import { OnBeatField, type Change } from './RecapPanels';

/**
 * A Relay's settings (`recap-relay.ts`), the lab's own three groups: the TRACK
 * of the pictures with a button between each two drawn as its pattern, the
 * TRANSITION in hand — its patterns tried on the two real pictures — and the
 * GRID (in Layout). The one in hand is looped alone on the stage.
 */

const legend = 'font-mono text-2xs tracking-[0.14em] uppercase text-muted';
const R = RELAY_RANGES;

const KIND_LABEL: Record<RelayKind, string> = { wipe: 'Wipe', chevron: 'Chevron', spiral: 'Spiral', circle: 'Circle', diamond: 'Diamond', snake: 'Snake', blinds: 'Blinds', checker: 'Checker', noise: 'Noise' };

/** The page's three thirds each way: where a pattern may start. */
const STARTS = [
  ['↖', 'Top left'],
  ['↑', 'Top'],
  ['↗', 'Top right'],
  ['←', 'Left'],
  ['•', 'Centre'],
  ['→', 'Right'],
  ['↙', 'Bottom left'],
  ['↓', 'Bottom'],
  ['↘', 'Bottom right'],
] as const;

/** The passage in hand and whether it loops alone, as the editor holds them. */
export interface RelayHand {
  at: number;
  solo: boolean;
}

export interface RelayPanelProps {
  doc: RecapDoc;
  change: Change;
  /** The film's pictures, in their order. */
  pictures: readonly RecapPicture[];
  hand: RelayHand;
  /** Take a passage: it plays alone, from its start. */
  onShow: (at: number) => void;
}

const gridOf = (doc: RecapDoc): RelayGrid => relayGrid(doc.relay.cols, FORMATS[doc.format].width, FORMATS[doc.format].height);

// ---- a pattern, drawn small -------------------------------------------------------------

/** The order of the tiles as a picture: the first ones dark. */
function PatternIcon({ passage, grid, seed, light }: { passage: RelayPassage; grid: RelayGrid; seed: number; light: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { kind, back, turn } = passage;
  const [x, y] = passage.from;
  const { C, R: rows } = grid;
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const { q, max } = relayRanks({ kind, back, turn, from: [x, y] }, { C, R: rows }, seed);
    c.width = C * 8;
    c.height = rows * 8;
    g.fillStyle = getComputedStyle(c).color;
    q.forEach((v, i) => {
      g.globalAlpha = 1 - (0.93 * v) / Math.max(1, max);
      g.fillRect((i % C) * 8, Math.floor(i / C) * 8, 8, 8);
    });
  }, [kind, back, turn, x, y, C, rows, seed, light]);
  return <canvas ref={ref} aria-hidden="true" className="block max-w-[26px] max-h-[26px]" />;
}

// ---- the track ---------------------------------------------------------------------------

const Joint = memo(function Joint({ at, to, passage, grid, held, now, onShow }: { at: number; to: number; passage: RelayPassage; grid: RelayGrid; held: boolean; now: boolean; onShow: (at: number) => void }) {
  return (
    <button
      type="button"
      data-joint={at}
      aria-pressed={held}
      aria-label={`Transition ${at + 1} to ${to + 1}: ${KIND_LABEL[passage.kind]}`}
      title={KIND_LABEL[passage.kind]}
      onClick={() => onShow(at)}
      className={`flex-none grid place-items-center w-11 h-11 p-0 rounded-control border cursor-pointer ${PRESS_LOOK} ${now ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-paper-2'} ${held ? 'border-accent outline outline-1 outline-accent' : 'border-line'}`}
    >
      <PatternIcon passage={passage} grid={grid} seed={relaySeed(at)} light={now} />
    </button>
  );
});

/** The pictures in a row, a passage between each two, the last back to the first; the one playing is dark. */
function Strip({ passages, grid, turns, clock, playing, hand, onShow, thumbs, ratio }: { passages: readonly RelayPassage[]; grid: RelayGrid; turns: readonly RelayTurn[] | undefined; clock: PlayClock; playing: boolean; hand: RelayHand; onShow: (at: number) => void; thumbs: readonly ReactNode[]; ratio: number }) {
  // Re-rendered as a passage begins or ends, never per frame.
  const running = useClockSelect(clock, (c) => (playing ? relayNow(turns, c.t) : -1));
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current?.querySelector<HTMLElement>(`[data-joint="${hand.at}"]`) ?? null;
    revealInScroller(el, { block: null, inline: 'nearest', margin: 48, scroller: list.current });
  }, [hand.at]);
  const n = passages.length;
  return (
    <div ref={list} role="group" aria-label="The pictures, and the transition between each two" className="flex items-center gap-1 overflow-x-auto px-0.5 py-1 [scrollbar-width:thin]">
      {passages.map((p, i) => (
        <span key={i} className="flex-none inline-flex items-center gap-1">
          <span className="relative block h-11 overflow-hidden rounded-[4px] bg-paper-2" style={{ width: Math.round(44 * ratio) }}>
            {thumbs[i]}
          </span>
          <Joint at={i} to={(i + 1) % n} passage={p} grid={grid} held={hand.at === i} now={running === i} onShow={onShow} />
        </span>
      ))}
      <span className="flex-none px-1 font-mono text-2xs text-muted" title="Back to the first picture: the film loops">
        ↺ 1
      </span>
    </div>
  );
}

export function RelayTrackSection({
  doc,
  change,
  pictures,
  hand,
  onShow,
  film,
  clock,
  playing,
  onSolo,
  thumb,
}: RelayPanelProps & {
  film: FilmPlan;
  clock: PlayClock;
  playing: boolean;
  /** The passage in hand alone, or the whole film. */
  onSolo: (solo: boolean) => void;
  thumb: (pic: RecapPicture) => ReactNode;
}) {
  const n = pictures.length;
  const passages = useMemo(() => relayPassages(doc.relay, n), [doc.relay, n]);
  const { width, height } = FORMATS[doc.format];
  const grid = useMemo(() => gridOf(doc), [doc.relay.cols, doc.format]);
  const untouched = !Object.keys(doc.relay.own).length;
  return (
    <InspectorSection id="recap-relay-track" title="Track">
      {n < 2 ? (
        <p className="m-0 text-xs text-muted">Choose two pictures or more: a transition stands between each two.</p>
      ) : (
        <div className="flex flex-col gap-2">
          <Strip passages={passages} grid={grid} turns={film.relay} clock={clock} playing={playing} hand={hand} onShow={onShow} thumbs={pictures.map(thumb)} ratio={width / height} />
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" aria-pressed={hand.solo} onClick={() => onSolo(!hand.solo)} title="Play the transition in hand alone, over and over" className="aria-pressed:text-accent-ink aria-pressed:bg-accent-wash">
              Loop this one
            </Button>
            <span className="font-mono text-2xs tabular-nums text-muted">
              {n} pictures · {film.total.toFixed(1)} s{doc.length !== null ? ' set in Export' : ''}
            </span>
          </div>
          <span className={legend}>Sequence</span>
          <Segmented<RelaySequence | ''>
            size="sm"
            fill
            label="Sequence"
            value={untouched ? doc.relay.sequence : ''}
            onChange={(sequence) => {
              if (!sequence) return;
              change((d) => withRecap(d, { relay: { ...d.relay, sequence, own: {} } }));
              onSolo(false);
            }}
            options={[
              { id: 'varied', label: 'Varied', title: 'A snake, a double wipe, a spiral, a chevron, a diamond' },
              { id: 'calm', label: 'Calm', title: 'Slow fades, each picture held a moment' },
              { id: 'restless', label: 'Restless', title: 'Short, scattered, one after the other' },
            ]}
          />
          <OnBeatField doc={doc} change={change} says="each transition starts on a beat, the film ends on a bar." />
        </div>
      )}
    </InspectorSection>
  );
}

// ---- the transition in hand ----------------------------------------------------------------

const TILE_W = 150;

/** The nine patterns over the passage's own two pictures: the one chosen moves, and the one pointed at. */
function Gallery({ passage, grid, at, pictures, still, version, onPick, ratio }: { passage: RelayPassage; grid: RelayGrid; at: number; pictures: readonly RecapPicture[]; still: (key: string) => Drawable | null; version: number; onPick: (kind: RelayKind) => void; ratio: number }) {
  const canvases = useRef(new Map<RelayKind, HTMLCanvasElement>());
  const [hover, setHover] = useState<RelayKind | null>(null);
  const live = useRef<RelayKind[]>([]);
  live.current = [...new Set([passage.kind, ...(hover ? [hover] : [])])];
  const draw = useRef<(kind: RelayKind, t: number | null) => void>(() => undefined);
  const len = Math.min(1.6, passage.len);
  const height = Math.round(TILE_W / ratio);
  const scene = useMemo(() => {
    const held = new RelayPages();
    const of = (i: number): RelayPicture => {
      const pic = pictures[(at + i) % pictures.length];
      return { key: `${i}`, drawable: still(pic.key), frame: pic.frame, live: false };
    };
    const two = [of(0), of(1)];
    const turns = new Map(
      RELAY_KINDS.map((kind): [RelayKind, RelayTurn[]] => {
        const { q, max } = relayRanks({ ...passage, kind }, grid, relaySeed(at));
        const step = len / (max + 1);
        return [kind, [{ q, step, at: 0.25, end: 0.25 + max * step, tile: passage.tile }]];
      }),
    );
    return { held, two, turns };
    // `version` moves when a picture lands.
  }, [passage, grid, at, pictures, still, version, len]);
  draw.current = (kind, t) => {
    const c = canvases.current.get(kind);
    if (!c) return;
    if (c.width !== TILE_W) c.width = TILE_W;
    if (c.height !== height) c.height = height;
    const g = c.getContext('2d');
    // At rest, a pattern is seen half way through.
    if (g) paintRelayTiles(g, { turns: scene.turns.get(kind)!, grid, picture: (i) => scene.two[i] }, t ?? 0.25 + len * 0.45, 1, coverPage, scene.held);
  };
  useEffect(() => {
    // Those at rest are drawn two a frame, after the click that changed them has shown on the stage.
    const still = RELAY_KINDS.filter((kind) => !live.current.includes(kind) || prefersReducedMotion());
    let raf = 0;
    const next = () => {
      for (const kind of still.splice(0, 2)) draw.current(kind, null);
      if (still.length) raf = requestAnimationFrame(next);
    };
    raf = requestAnimationFrame(next);
    return () => cancelAnimationFrame(raf);
  }, [scene, height, hover]);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0;
    let odd = false;
    const tick = (now: number) => {
      // Every other frame: a preview the size of a stamp leaves the stage its time.
      if ((odd = !odd)) for (const kind of live.current) draw.current(kind, (now / 1000) % (len + 0.9));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [len]);
  return (
    <div role="group" aria-label="Pattern" className="grid grid-cols-3 gap-1.5" onPointerLeave={() => setHover(null)}>
      {RELAY_KINDS.map((kind) => {
        const on = kind === passage.kind;
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(kind)}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(kind)}
            onFocus={() => setHover(kind)}
            onBlur={() => setHover(null)}
            className={`flex flex-col items-stretch gap-1 p-0 pb-1 overflow-hidden rounded-control border cursor-pointer text-xs ${PRESS_LOOK} ${on ? 'border-accent outline outline-1 outline-accent bg-accent-wash text-accent-ink' : 'border-line bg-paper text-ink hover:bg-paper-2'}`}
          >
            <canvas
              ref={(el) => {
                if (el) canvases.current.set(kind, el);
                else canvases.current.delete(kind);
              }}
              aria-hidden="true"
              className="block w-full h-[4.6rem] object-cover"
            />
            {KIND_LABEL[kind]}
          </button>
        );
      })}
    </div>
  );
}

function StartPad({ from, onChange }: { from: readonly [number, number]; onChange: (from: [number, number]) => void }) {
  return (
    <div role="group" aria-label="Starts from" className="grid grid-cols-3 gap-1 w-fit">
      {STARTS.map(([glyph, name], i) => {
        const at: [number, number] = [(i % 3) / 2, Math.floor(i / 3) / 2];
        const on = from[0] === at[0] && from[1] === at[1];
        return (
          <button
            key={name}
            type="button"
            aria-pressed={on}
            aria-label={name}
            title={name}
            onClick={() => onChange(at)}
            className={`grid place-items-center w-9 h-8 pointer-coarse:w-11 pointer-coarse:h-11 p-0 rounded-control border cursor-pointer text-base leading-none ${PRESS_LOOK} ${on ? 'bg-accent border-accent text-paper' : 'bg-paper border-line text-muted hover:bg-paper-2'}`}
          >
            {glyph}
          </button>
        );
      })}
    </div>
  );
}

const seconds = (v: number) => `${v.toFixed(1)} s`;

export function RelayPassageSection({ doc, change, pictures, hand, onShow, still, version }: RelayPanelProps & { still: (key: string) => Drawable | null; version: number }) {
  const n = pictures.length;
  const passages = useMemo(() => relayPassages(doc.relay, n), [doc.relay, n]);
  const grid = useMemo(() => gridOf(doc), [doc.relay.cols, doc.format]);
  const at = Math.min(hand.at, n - 1);
  const p = passages[at];
  if (!p) return null;
  const last = at === n - 1;
  const { width, height } = FORMATS[doc.format];
  const write = (patch: Partial<RelayPassage>, show = true) => {
    change((d) => withRecap(d, { relay: withPassage(d.relay, at, relayPassages(d.relay, n)[at] ?? p, patch) }));
    if (show) onShow(at);
  };
  const bar = (patch: Partial<RelayPassage>) => write(patch, false);
  return (
    <InspectorSection id="recap-relay-passage" title={`Transition ${at + 1} → ${last ? 1 : at + 2}`}>
      <div className="flex flex-col gap-2">
        <Gallery passage={p} grid={grid} at={at} pictures={pictures} still={still} version={version} onPick={(kind) => write(withKind(p, kind))} ratio={width / height} />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => change((d) => withRecap(d, { relay: { ...d.relay, sequence: 'one', one: p, own: {} } }))} title="This transition between every two pictures">
            Apply to all
          </Button>
          <Button size="sm" variant="ghost" onClick={() => write(surprisePassage(p, Math.random))} title="A pattern, a start and a length at random">
            Surprise me
          </Button>
        </div>
        {p.kind !== 'noise' && (
          <>
            <span className={legend}>Starts from</span>
            <div className="flex items-center gap-3">
              <StartPad from={p.from} onChange={(from) => write({ from })} />
              {relayAims(p.kind) && <span className="text-2xs text-muted">Or click a tile on the picture.</span>}
            </div>
          </>
        )}
        <span className={legend}>Order</span>
        <Segmented<'on' | 'back'>
          size="sm"
          fill
          label="Order"
          value={p.back ? 'back' : 'on'}
          onChange={(v) => write({ back: v === 'back' })}
          options={[
            { id: 'on', label: 'Forward' },
            { id: 'back', label: 'Backward' },
          ]}
        />
        {relayTurns(p.kind) && (
          <>
            <span className={legend}>Turns</span>
            <Segmented<RelayPassage['turn']>
              size="sm"
              fill
              label="Turns"
              value={p.turn}
              onChange={(turn) => write({ turn })}
              options={[
                { id: 'left', label: 'One way' },
                { id: 'right', label: 'The other' },
              ]}
            />
          </>
        )}
        <SliderRow label="Lasts" value={p.len} min={R.len[0]} max={R.len[1]} step={0.1} format={seconds} onChange={(len) => bar({ len })} />
        {!last && (
          <>
            <span className={legend}>Next one starts</span>
            <Segmented<RelayPassage['next']>
              size="sm"
              fill
              label="Next one starts"
              value={p.next}
              onChange={(next) => write({ next })}
              options={[
                { id: 'after', label: 'After it' },
                { id: 'chase', label: 'Chasing it', title: 'A few steps behind: three pictures on the page at once' },
              ]}
            />
          </>
        )}
        {p.next === 'chase' ? (
          <SliderRow label="Steps behind" value={p.band} min={R.band[0]} max={R.band[1]} step={1} reset={DEFAULT_RELAY.one.band} onChange={(band) => bar({ band })} />
        ) : (
          <SliderRow label="Picture stays" value={p.stay} min={R.stay[0]} max={R.stay[1]} step={0.1} reset={last ? 1 : 0} format={seconds} onChange={(stay) => bar({ stay })} />
        )}
        <span className={legend}>A tile arrives</span>
        <Segmented<RelayTile>
          size="sm"
          fill
          label="A tile arrives"
          value={p.tile}
          onChange={(tile) => write({ tile })}
          options={[
            { id: 'cut', label: 'Cut' },
            { id: 'fade', label: 'Fade' },
            { id: 'grow', label: 'Grow' },
          ]}
        />
      </div>
    </InspectorSection>
  );
}

// ---- the grid ---------------------------------------------------------------------------------

export function RelayLayoutSection({ doc, change }: { doc: RecapDoc; change: Change }) {
  const r = doc.relay;
  const set = (patch: Partial<RecapRelay>) => change((d) => withRecap(d, { relay: { ...d.relay, ...patch } }));
  const { C, R: rows } = gridOf(doc);
  return (
    <InspectorSection id="recap-relay-grid" title="Grid">
      <div className="flex flex-col gap-2">
        <SliderRow label="Columns" value={r.cols} min={R.cols[0]} max={R.cols[1]} step={1} reset={DEFAULT_RELAY.cols} printed={`${C} × ${rows}`} onChange={(cols) => set({ cols })} />
        <span className={legend}>Lines</span>
        <Segmented<RelayLine>
          size="sm"
          fill
          label="Lines"
          value={r.line}
          onChange={(line) => set({ line })}
          options={[
            { id: 'during', label: 'While it passes' },
            { id: 'always', label: 'Always' },
            { id: 'never', label: 'Never' },
          ]}
        />
        {r.line !== 'never' && <SliderRow label="Darkness" value={r.dark} min={R.dark[0]} max={R.dark[1]} step={5} reset={DEFAULT_RELAY.dark} format={(v) => `${v} %`} onChange={(dark) => set({ dark })} />}
      </div>
    </InspectorSection>
  );
}

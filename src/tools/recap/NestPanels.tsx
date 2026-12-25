import { useMemo, useState, type ReactNode } from 'react';
import { withPicture, withRecap, type RecapDoc, type RecapPicture } from '../../shared/recap/recap-doc';
import { CLIP_SPEEDS, ON_SCREEN_RANGE, clipMoments, clipPlayOf, describeClipPlay, excerptSpan, storedClipPlay, toggledMoment, type ClipMoment, type ClipPlay, type ClipPlayMode } from '../../shared/recap/recap-clip-play';
import LoopTrimmer from './LoopTrimmer';
import { DEFAULT_COLOUR_ORDER, colourOrder, describeColourOrder, labCss, meanGap } from '../../shared/recap/recap-colour-order';
import { withFlowOrder } from '../../shared/recap/recap-selection';
import type { ResolvedRecap } from '../../shared/recap/recap-slots';
import type { Lab } from '../../shared/recap/recap-nest';
import type { NestFalloff, NestShape } from '../../shared/recap/recap-nest-edge';
import type { NestHandle } from '../../shared/recap/recap-nest-paint';
import { DEFAULT_NEST, NEST_RANGES, clampSpot, turnFits, wrapTurn, type NestSpot, type NestBorder, type NestDirection, type NestEase, type NestLevels, type NestPlace, type RecapNest } from '../../shared/recap/recap-nest';
import { InspectorSection, SliderRow, ToggleField } from '../../shared/ui/Inspector';
import Segmented from '../../shared/ui/Segmented';
import Button from '../../shared/ui/Button';
import { PRESS_LOOK } from '../../shared/ui/press';
import { holdsSharp } from '../../shared/recap/recap-rate';
import type { Change } from './RecapPanels';

/**
 * A Nest's settings (lab 1, `recap-nest.ts`): where a picture lands, the
 * inset and its edge in Layout; the camera and its softness in Motion — the
 * lab's five groups, its words and ranges.
 */

const legend = 'font-mono text-2xs tracking-[0.14em] uppercase text-muted';
/** Why the fade's own dials are at rest. */
const NO_FADE = 'With a fade reach above 0';
const R = NEST_RANGES;

function useSet(change: Change) {
  return (patch: Partial<RecapNest>) => change((d) => withRecap(d, { nest: { ...d.nest, ...patch } }));
}

const PLACES: { id: NestPlace; label: string; title: string }[] = [
  { id: 'colour', label: 'Colour', title: 'Where the host’s colour is closest to the picture’s' },
  { id: 'hand', label: 'By hand', title: 'Pause on a picture and move, size or turn the outline of the one inside it' },
  { id: 'chance', label: 'Chance', title: 'Anywhere inside the margins' },
];

/**
 * The pair in hand on a paused stage (`nestHandle`) and how its spot is
 * written — the inspector's Rotation turns the same pair the stage's knob does.
 */
export interface NestPairInHand {
  pair: NestHandle;
  onPlace: (key: string, spot: NestSpot) => void;
}

export function NestLayoutSection({ doc, change, hand }: { doc: RecapDoc; change: Change; hand?: NestPairInHand | null }) {
  const n = doc.nest;
  const set = useSet(change);
  const placed = Object.keys(n.hand).length;
  const turned = Object.values(n.hand).some((s) => s.r !== undefined && s.r !== 0);
  const pair = n.place === 'hand' && hand ? hand.pair : null;
  const angle = pair ? (pair.spot.r ?? wrapTurn((pair.tilt * 180) / Math.PI)) : 0;
  /**
   * The pair in hand at another angle — a turn it cannot take even centred is
   * refused, as on the stage. Whole degrees, no magnet: the bar's own arrows
   * step by one and must leave 0 (the ↺ and a double-click give 0 back).
   */
  const turnPair = (v: number) => {
    if (!pair || !hand) return;
    const r = wrapTurn(Math.round(v));
    if (!turnFits(pair.spot.s, r, pair.aspect)) return;
    hand.onPlace(pair.key, clampSpot(pair.spot.x, pair.spot.y, pair.spot.s, r, pair.aspect));
  };
  const fades = n.fade > 0;
  return (
    <>
      <InspectorSection id="recap-nest-place" title="Placement">
        <div className="flex flex-col gap-2">
          <span className={legend}>Where the picture lands</span>
          <Segmented<NestPlace> size="sm" fill label="Where the picture lands" value={n.place} onChange={(place) => set({ place })} options={PLACES} />
          {n.place === 'colour' && (
            <>
              <span className={legend}>Match the picture’s</span>
              <Segmented<RecapNest['colourBy']>
                size="sm"
                fill
                label="Match the picture’s"
                value={n.colourBy}
                onChange={(colourBy) => set({ colourBy })}
                options={[
                  { id: 'dominant', label: 'Dominant colour' },
                  { id: 'mean', label: 'Average colour' },
                ]}
              />
              <SliderRow label="Prefer calm areas" value={n.calm} min={R.calm[0]} max={R.calm[1]} step={1} reset={DEFAULT_NEST.calm} format={(v) => (v ? `${v} %` : 'colour only')} onChange={(calm) => set({ calm })} />
            </>
          )}
          {n.place === 'hand' && <p className="m-0 text-2xs text-muted">Pause on a picture: drag the outline of the one inside it, size it from its corner, turn it from its knob.</p>}
          {n.place === 'hand' && (
            <>
              <span className={legend}>This pair</span>
              {/* Kept in place while the film plays (no pair is in hand then), so the inspector never jumps. */}
              <SliderRow label="Rotation" value={angle} min={-180} max={180} step={1} reset={0} format={(v) => `${v}°`} printed={pair ? undefined : '—'} disabled={!pair} onChange={turnPair} />
            </>
          )}
          <SliderRow label="Margin from the edges" value={n.margin} min={R.margin[0]} max={R.margin[1]} step={1} reset={DEFAULT_NEST.margin} format={(v) => `${v} %`} onChange={(margin) => set({ margin })} />
          {doc.format === 'story' && (
            <ToggleField checked={n.safe} onChange={(safe) => set({ safe })} label="Clear of a Reel’s buttons">
              Clear of a Reel’s buttons
            </ToggleField>
          )}
          {(n.place === 'chance' || (n.place === 'hand' && placed > 0)) && (
            <div className="flex flex-wrap gap-2">
              {n.place === 'chance' && (
                <Button size="sm" onClick={() => set({ seed: (n.seed + 1) % (R.seed[1] + 1) })}>
                  Reshuffle
                </Button>
              )}
              {n.place === 'hand' && placed > 0 && (
                <Button size="sm" onClick={() => set({ hand: {} })} title="Every pair back on its colour spot, at Tilt’s angle">
                  Forget {placed === 1 ? 'the placement' : `the ${placed} placements`}
                  {turned ? (placed === 1 ? ' and rotation' : ' and rotations') : ''}
                </Button>
              )}
            </div>
          )}
          {n.place === 'hand' && (
            <dl className="m-0 mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-2xs text-muted" aria-label="Keys on the outline">
              <dt className="font-mono">← ↑ → ↓</dt>
              <dd className="m-0">move · Shift: further</dd>
              <dt className="font-mono">⌥ ← →</dt>
              <dd className="m-0">turn 1° · ⌥ Shift: 15°</dd>
            </dl>
          )}
        </div>
      </InspectorSection>
      <InspectorSection id="recap-nest-inset" title="Inset">
        <div className="flex flex-col gap-1">
          <SliderRow label="Final size" value={n.size} min={R.size[0]} max={R.size[1]} step={1} reset={DEFAULT_NEST.size} format={(v) => `${v} % of the width`} onChange={(size) => set({ size })} />
          <SliderRow label="Opacity at the end" value={n.opacity} min={R.opacity[0]} max={R.opacity[1]} step={1} reset={DEFAULT_NEST.opacity} format={(v) => `${v} %`} onChange={(opacity) => set({ opacity })} />
          <SliderRow label="Fade starts at" value={n.fadeFrom} min={R.fadeFrom[0]} max={R.fadeFrom[1]} step={1} reset={DEFAULT_NEST.fadeFrom} format={(v) => `${v} % of the move`} onChange={(fadeFrom) => set({ fadeFrom })} disabled={n.opacity === 100} />
          <span className={`${legend} mt-1`}>Insets inside insets</span>
          <Segmented<NestLevels>
            size="sm"
            fill
            label="Insets inside insets"
            value={n.levels}
            onChange={(levels) => set({ levels })}
            options={[
              { id: 'all', label: 'Every level' },
              { id: 'last', label: 'Last only' },
            ]}
          />
          <SliderRow label="Tilt" value={n.tilt} min={R.tilt[0]} max={R.tilt[1]} step={0.5} reset={DEFAULT_NEST.tilt} format={(v) => `${v}°`} onChange={(tilt) => set({ tilt })} />
          {n.place === 'hand' && (
            <p className="m-0 text-2xs text-muted">
              Tilt turns every inset by itself, left then right. A pair turned by hand keeps <b className="font-semibold text-ink-soft">its own angle</b> instead.
            </p>
          )}
        </div>
      </InspectorSection>
      <InspectorSection id="recap-nest-edge" title="Edge">
        <div className="flex flex-col gap-1">
          <span className={legend}>Shape</span>
          <Segmented<NestShape>
            size="sm"
            fill
            label="The inset’s shape"
            value={n.shape}
            onChange={(shape) => set({ shape })}
            options={[
              { id: 'rect', label: 'Rectangle' },
              { id: 'circle', label: 'Circle', title: 'A true circle on the width — it crops the top and the bottom' },
              { id: 'diamond', label: 'Diamond', title: 'A diamond on the width' },
            ]}
          />
          <SliderRow label="Fade reach" value={n.fade} min={R.fade[0]} max={R.fade[1]} step={1} reset={DEFAULT_NEST.fade} format={(v) => (v ? `${v} %` : 'hard edge')} onChange={(fade) => set({ fade })} />
          <span className={`${legend} mt-1`}>Falloff</span>
          <Segmented<NestFalloff>
            size="sm"
            fill
            label="How the fade falls off"
            value={n.falloff}
            onChange={(falloff) => set({ falloff })}
            options={[
              { id: 'linear', label: 'Linear', disabled: fades ? false : NO_FADE },
              { id: 'smooth', label: 'Smooth', disabled: fades ? false : NO_FADE },
              { id: 'steep', label: 'Steep', disabled: fades ? false : NO_FADE },
            ]}
          />
          <SliderRow label="Opacity at the edge" value={n.edgeOpacity} min={R.edgeOpacity[0]} max={R.edgeOpacity[1]} step={1} reset={DEFAULT_NEST.edgeOpacity} format={(v) => `${v} %`} onChange={(edgeOpacity) => set({ edgeOpacity })} disabled={!fades} />
          {/* A fading edge wears no border and no shadow: said on the rows, which stay where they are. */}
          <SliderRow label="Border" value={n.border} min={R.border[0]} max={R.border[1]} step={1} reset={DEFAULT_NEST.border} format={(v) => (fades ? 'off while it fades' : v ? `${v} px` : 'none')} onChange={(border) => set({ border })} disabled={fades} />
          {n.border > 0 && !fades && (
            <Segmented<NestBorder>
              size="sm"
              fill
              label="Border colour"
              value={n.borderColour}
              onChange={(borderColour) => set({ borderColour })}
              options={[
                { id: 'white', label: 'White' },
                { id: 'paper', label: 'Paper' },
                { id: 'black', label: 'Black' },
              ]}
            />
          )}
          <SliderRow label="Corners" value={n.radius} min={R.radius[0]} max={R.radius[1]} step={1} reset={DEFAULT_NEST.radius} format={(v) => (v ? `${v} %` : 'square')} onChange={(radius) => set({ radius })} disabled={n.shape !== 'rect'} />
          <SliderRow label="Shadow" value={n.shadow} min={R.shadow[0]} max={R.shadow[1]} step={1} reset={DEFAULT_NEST.shadow} format={(v) => (fades ? 'off while it fades' : v ? `${v} %` : 'none')} onChange={(shadow) => set({ shadow })} disabled={fades} />
        </div>
      </InspectorSection>
    </>
  );
}

export function NestMotionSection({ doc, change }: { doc: RecapDoc; change: Change }) {
  const n = doc.nest;
  const sharp = holdsSharp(doc.motion.fps);
  const set = useSet(change);
  return (
    <>
      <InspectorSection id="recap-nest-camera" title="Camera">
        <div className="flex flex-col gap-1">
          <Segmented<NestDirection>
            size="sm"
            fill
            label="Direction"
            value={n.direction}
            onChange={(direction) => set({ direction })}
            options={[
              { id: 'pull', label: 'Pull back' },
              { id: 'dive', label: 'Dive in' },
            ]}
          />
          <SliderRow label="Move" value={n.move} min={R.move[0]} max={R.move[1]} step={0.05} reset={DEFAULT_NEST.move} format={(v) => `${v.toFixed(2)} s`} onChange={(move) => set({ move })} />
          <SliderRow label="Hold on each picture" value={n.hold} min={R.hold[0]} max={R.hold[1]} step={0.05} reset={DEFAULT_NEST.hold} format={(v) => `${v.toFixed(2)} s`} onChange={(hold) => set({ hold })} />
          <span className={`${legend} mt-1`}>Easing</span>
          <Segmented<NestEase>
            size="sm"
            fill
            label="Easing"
            value={n.ease}
            onChange={(ease) => set({ ease })}
            options={[
              { id: 'expo', label: 'Snap' },
              { id: 'smooth', label: 'Smooth' },
              { id: 'linear', label: 'Constant' },
            ]}
          />
          <ToggleField checked={n.loop} onChange={(loop) => set({ loop })} label="Loop: the first picture holds the last">
            Loop: the first picture holds the last
          </ToggleField>
        </div>
      </InspectorSection>
      <InspectorSection id="recap-nest-look" title="Softness">
        <div className="flex flex-col gap-1">
          <SliderRow label="Soften the magnified picture" value={n.defocus} min={R.defocus[0]} max={R.defocus[1]} step={0.5} reset={DEFAULT_NEST.defocus} format={(v) => (v ? `${v} px` : 'off')} onChange={(defocus) => set({ defocus })} />
          <SliderRow label="Motion blur" value={n.blur} min={R.blur[0]} max={R.blur[1]} step={1} reset={DEFAULT_NEST.blur} format={(v) => (v && !sharp ? `${v} %` : 'off')} disabled={sharp} hint={sharp ? `Held images stay sharp at ${doc.motion.fps} a second.` : undefined} onChange={(blur) => set({ blur })} />
        </div>
      </InspectorSection>
    </>
  );
}

/** A ribbon of the order's dominant colours: the more continuous, the less the pull-back jumps. */
function Ribbon({ colours }: { colours: readonly string[] }) {
  return (
    <span className="flex h-2.5 w-full overflow-hidden rounded-full" aria-hidden="true">
      {colours.map((c, i) => (
        <span key={i} className="flex-1" style={{ background: c }} />
      ))}
    </span>
  );
}

/**
 * *Sort by colour* (lab 2, part 3): an ORDER proposed so each picture is close in colour to its neighbour
 * (`recap-colour-order.ts`) — his order beside the proposal, nothing moved until *Apply*, which is one undo step.
 * Placement › Colour chooses WHERE a picture lands in its host; this chooses the order they follow each other in.
 */
export function NestSortSection({
  resolved,
  change,
  flow,
  dominant,
  thumb,
}: {
  resolved: ResolvedRecap;
  change: Change;
  /** The Nest's pictures in his order. */
  flow: readonly RecapPicture[];
  /** A picture's dominant colour as the Nest measures it; null while its picture is not in hand. */
  dominant: (pic: RecapPicture) => Lab | null;
  thumb: (pic: RecapPicture) => ReactNode;
}) {
  const [strength, setStrength] = useState(DEFAULT_COLOUR_ORDER.strength);
  const [keepFirst, setKeepFirst] = useState(DEFAULT_COLOUR_ORDER.keepFirst);
  const [told, setTold] = useState<string | null>(null);
  const labs = useMemo(() => flow.map(dominant), [flow, dominant]);
  const missing = labs.filter((l) => l === null).length;
  const ready = missing === 0 && flow.length >= 3;
  const known = labs as Lab[];
  const order = useMemo(() => (ready ? colourOrder(known, { strength, keepFirst }) : flow.map((_, i) => i)), [ready, known, strength, keepFirst, flow]);
  const own = flow.map((_, i) => i);
  const moves = order.some((p, i) => p !== i);
  if (flow.length < 3) return null;
  const css = labs.map((l) => (l ? labCss(l) : 'var(--color-line)'));
  return (
    <InspectorSection id="recap-nest-sort" title="Sort by colour" defaultOpen={false}>
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-1">
          <span className={`${legend} flex justify-between`}>
            <span>Your order</span>
            {ready && <span className="normal-case tracking-normal">mean gap {meanGap(known, own).toFixed(3)}</span>}
          </span>
          <Ribbon colours={css} />
        </div>
        <div className="flex flex-col gap-1">
          <span className={`${legend} flex justify-between text-accent-ink`}>
            <span>Proposed</span>
            {ready && <span className="normal-case tracking-normal">mean gap {meanGap(known, order).toFixed(3)}</span>}
          </span>
          <div className="flex flex-wrap gap-1" aria-label="The proposed order">
            {order.map((p, i) => (
              <span key={flow[p].key} className="relative block w-7 aspect-[9/16] overflow-hidden rounded-[3px] bg-frame" title={`${i + 1} — ${flow[p].name}${p !== i ? ` (was ${p + 1})` : ''}`}>
                {thumb(flow[p])}
                {p !== i && <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />}
              </span>
            ))}
          </div>
          <Ribbon colours={order.map((p) => css[p])} />
        </div>
        <SliderRow
          label="Strength"
          value={strength}
          min={0}
          max={100}
          step={1}
          reset={DEFAULT_COLOUR_ORDER.strength}
          format={(v) => (v === 0 ? 'your order' : v === 100 ? 'colour only' : `${v} %`)}
          onChange={(v) => {
            setStrength(v);
            setTold(null);
          }}
        />
        <ToggleField
          checked={keepFirst}
          onChange={(v) => {
            setKeepFirst(v);
            setTold(null);
          }}
          label="Keep the first picture"
        >
          Keep the first picture
        </ToggleField>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            disabled={!ready || !moves}
            onClick={() => {
              const keys = order.map((p) => flow[p].key);
              change((d) => withFlowOrder(d, resolved, keys));
              setTold('Sorted by colour · one step to undo');
            }}
          >
            Apply
          </Button>
          <span className="font-mono text-2xs text-muted" role="status">
            {told ?? (missing ? `${missing} picture${missing === 1 ? '' : 's'} still on the way` : describeColourOrder(known, order))}
          </span>
        </div>
      </div>
    </InspectorSection>
  );
}

/** What each moment shows, the clip in vermilion: 27 × 48, a frame inside a frame. */
const FULL = [1, 1, 25, 46] as const;
const MOMENT_ART: Record<ClipMoment, { label: string; dive: string; back: readonly number[] | null; clip: readonly number[]; over?: readonly number[] }> = {
  revealed: { label: 'Revealed', dive: 'Growing', back: null, clip: FULL, over: [5, 8, 17, 31] },
  held: { label: 'Held', dive: 'Held', back: null, clip: FULL },
  shrinking: { label: 'Shrinking', dive: 'Leaving', back: FULL, clip: [7, 7, 16, 29] },
  nested: { label: 'Nested', dive: 'Nested', back: FULL, clip: [13, 10, 8, 14] },
};
const PULL_ORDER: readonly ClipMoment[] = ['revealed', 'held', 'shrinking', 'nested'];
/** Diving in, a picture is the inset first, then grows to the frame, then leaves around the next. */
const DIVE_ORDER: readonly ClipMoment[] = ['nested', 'revealed', 'held', 'shrinking'];

function MomentGlyph({ moment, dive }: { moment: ClipMoment; dive: boolean }) {
  // Growing into the frame is drawn as shrinking is, and leaving around the next as being uncovered is.
  const art = MOMENT_ART[dive && moment === 'revealed' ? 'shrinking' : dive && moment === 'shrinking' ? 'revealed' : moment];
  const box = ([x, y, w, h]: readonly number[], cls: string) => <rect x={x} y={y} width={w} height={h} rx="1.5" strokeWidth="1.5" className={cls} />;
  const paper = 'fill-paper-2 stroke-muted';
  return (
    <svg viewBox="0 0 27 48" className="w-[1.35rem] h-[2.4rem]" aria-hidden="true">
      {art.back && box(art.back, paper)}
      {box(art.clip, 'fill-line-strong stroke-muted group-aria-pressed:fill-accent group-aria-pressed:stroke-accent-ink')}
      {art.over && box(art.over, paper)}
    </svg>
  );
}

/** What the last moment lit comes to, in a line. */
function momentsSaid(now: Record<ClipMoment, boolean>, dive: boolean): string {
  if (dive) return now.nested ? 'It loops while it is the inset, one level deep.' : now.revealed ? 'It waits on its first image until it grows.' : 'It waits on its first image until its page.';
  if (now.nested) return 'It loops inside the next picture, one level deep.';
  return now.shrinking ? 'It stops on its last image once it has landed.' : 'It stops as it starts to shrink.';
}

/** *Plays while* (lab 4): the moments of its passage a clip moves in. *Held* is always one. */
function PlaysWhile({ play, dive, onPlay }: { play: ClipPlay; dive: boolean; onPlay: (next: ClipPlay) => void }) {
  const now = clipMoments(play, dive);
  return (
    <div className="flex flex-col gap-1.5 mt-1">
      <span className={legend}>Plays while</span>
      <div role="group" aria-label="The clip plays while it is" className="grid grid-cols-4 gap-1.5">
        {(dive ? DIVE_ORDER : PULL_ORDER).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={now[m]}
            disabled={m === 'held'}
            title={m === 'held' ? 'A clip always plays on its own page' : undefined}
            onClick={() => onPlay(toggledMoment(play, m, dive))}
            className={`group flex flex-col items-center gap-1.5 pt-2 pb-1.5 px-0.5 rounded-control border text-2xs leading-tight text-muted border-line-strong bg-paper cursor-pointer disabled:cursor-default transition-[background-color,border-color,color,translate] duration-150 ease-paper ${PRESS_LOOK} hover:border-ink-soft aria-pressed:bg-accent-wash aria-pressed:border-accent aria-pressed:text-ink aria-pressed:font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent`}
          >
            <MomentGlyph moment={m} dive={dive} />
            {dive ? MOMENT_ART[m].dive : MOMENT_ART[m].label}
          </button>
        ))}
      </div>
      <p className="m-0 text-xs text-muted">{momentsSaid(now, dive)}</p>
    </div>
  );
}

/**
 * *This clip* (lab 2, part 1): how the clip of the slide in hand spends its time on screen
 * (`recap-clip-play.ts`). ONE choice of three replaces a play/pause switch, a speed and a length set apart; the
 * line under it says what the choice comes to. *Plays while* (lab 4) is when it moves on its way through the Nest. *On screen* is the clip's own passage — the Nest's until touched.
 */
export function NestClipSection({ pic, length, base, passage, dive, change, timed = true }: { pic: RecapPicture; length: number; /** The template's own time on screen for this picture: in a Nest, its hold and its move. */ base: number; /** How long it moves in all, and the part of it spent as an inset. */ passage: { moves: number; nested: number }; dive: boolean; change: Change; /** Its time on screen, and when it moves in it, may be its own; in a Relay the transitions on either side make them. */ timed?: boolean }) {
  const play = clipPlayOf(pic.play);
  const onScreen = (timed ? play.onScreen : null) ?? base;
  const set = (patch: Partial<ClipPlay>) => change((d) => withPicture(d, pic.key, { play: storedClipPlay({ ...play, ...patch }) }));
  const span = excerptSpan(play, passage.moves, length);
  /** What its neighbours' pages add to its own. */
  const around = passage.moves - onScreen;
  const known = length > 0;
  const seconds = (v: number) => `${v.toFixed(1)} s`;
  return (
    <InspectorSection id="recap-nest-clip" title="This clip">
      <div className="flex flex-col gap-1.5">
        <span className={legend}>Plays</span>
        <Segmented<ClipPlayMode>
          size="sm"
          fill
          label="What plays while the clip is on screen"
          value={play.mode}
          onChange={(mode) => set({ mode })}
          options={[
            { id: 'whole', label: 'Whole clip', title: 'The whole clip in its time on screen, faster or slower' },
            { id: 'excerpt', label: 'Excerpt', title: 'A part of it, at a speed of its own' },
            { id: 'still', label: 'Still', title: 'Paused on one frame' },
          ]}
        />
        {play.mode === 'excerpt' && (
          <>
            <span className={`${legend} mt-1`}>Speed</span>
            <Segmented<string> size="sm" fill label="The excerpt’s speed" value={String(play.speed)} onChange={(v) => set({ speed: Number(v) })} options={CLIP_SPEEDS.map((v) => ({ id: String(v), label: `${v}×` }))} />
            {known && (
              <LoopTrimmer
                clipKey={pic.key}
                length={length}
                bg={{ loopIn: span.from, loopOut: span.to }}
                noun="plays"
                onLoop={(loop) => {
                  // The band's place is where the excerpt starts; its length, all the time it moves at this speed.
                  const out = loop.loopOut ?? length;
                  const on = Math.min(ON_SCREEN_RANGE[1], Math.max(ON_SCREEN_RANGE[0], (out - loop.loopIn) / play.speed - around));
                  set({ start: Math.round(loop.loopIn * 10) / 10, ...(timed && Math.abs(on - onScreen) > 0.05 ? { onScreen: Math.round(on * 10) / 10 } : {}) });
                }}
              />
            )}
            <SliderRow label="Starts at" value={span.from} min={0} max={Math.max(0, Math.round((length - (span.to - span.from)) * 10) / 10)} step={0.1} reset={0} format={seconds} onChange={(start) => set({ start })} disabled={!known || span.loops} />
          </>
        )}
        {play.mode === 'still' && <SliderRow label="Frame at" value={Math.min(play.frame, Math.max(0, length))} min={0} max={Math.max(0, Math.round(length * 10) / 10)} step={0.1} reset={0} format={seconds} onChange={(frame) => set({ frame })} disabled={!known} />}
        {timed && play.mode !== 'still' && <PlaysWhile play={play} dive={dive} onPlay={(next) => change((d) => withPicture(d, pic.key, { play: storedClipPlay(next) }))} />}
        <p className="m-0 rounded-control bg-accent-wash px-2.5 py-1.5 font-mono text-2xs tabular-nums text-ink" role="status">
          {describeClipPlay(play, passage.moves, length, passage.nested)}
        </p>
        {timed && <SliderRow
          label="On screen"
          value={onScreen}
          min={ON_SCREEN_RANGE[0]}
          max={ON_SCREEN_RANGE[1]}
          step={0.1}
          reset={base}
          format={(v) => (play.onScreen === null ? `${v.toFixed(1)} s · the Nest’s` : seconds(v))}
          onChange={(v) => set({ onScreen: Math.abs(v - base) < 0.05 ? null : v })}
        />}
      </div>
    </InspectorSection>
  );
}


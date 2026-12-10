import { withRecap, type RecapDoc } from '../../shared/recap/recap-doc';
import { DEFAULT_NEST, NEST_RANGES, type NestBorder, type NestDirection, type NestEase, type NestLevels, type NestPlace, type RecapNest } from '../../shared/recap/recap-nest';
import { InspectorSection, SliderRow, ToggleField } from '../../shared/ui/Inspector';
import Segmented from '../../shared/ui/Segmented';
import Button from '../../shared/ui/Button';
import type { Change } from './RecapPanels';

/**
 * A Nest's settings (lab 1, `recap-nest.ts`): where a picture lands, the
 * inset and its edge in Layout; the camera and its softness in Motion — the
 * lab's five groups, its words and ranges.
 */

const legend = 'font-mono text-2xs tracking-[0.14em] uppercase text-muted';
const R = NEST_RANGES;

function useSet(change: Change) {
  return (patch: Partial<RecapNest>) => change((d) => withRecap(d, { nest: { ...d.nest, ...patch } }));
}

const PLACES: { id: NestPlace; label: string; title: string }[] = [
  { id: 'colour', label: 'Colour', title: 'Where the host’s colour is closest to the picture’s' },
  { id: 'hand', label: 'By hand', title: 'Pause on a picture and move the outline of the one inside it' },
  { id: 'chance', label: 'Chance', title: 'Anywhere inside the margins' },
];

export function NestLayoutSection({ doc, change }: { doc: RecapDoc; change: Change }) {
  const n = doc.nest;
  const set = useSet(change);
  const placed = Object.keys(n.hand).length;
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
          {n.place === 'hand' && (
            <p className="m-0 text-2xs text-muted">
              Pause on a picture: drag the outline of the one inside it, resize it from its corner. A pair not placed yet starts on its colour spot.
            </p>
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
                <Button size="sm" onClick={() => set({ hand: {} })} title="Every pair back on its colour spot">
                  Forget {placed === 1 ? 'the placement' : `the ${placed} placements`}
                </Button>
              )}
            </div>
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
        </div>
      </InspectorSection>
      <InspectorSection id="recap-nest-edge" title="Edge">
        <div className="flex flex-col gap-1">
          <SliderRow label="Border" value={n.border} min={R.border[0]} max={R.border[1]} step={1} reset={DEFAULT_NEST.border} format={(v) => (v ? `${v} px` : 'none')} onChange={(border) => set({ border })} />
          {n.border > 0 && (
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
          <SliderRow label="Corners" value={n.radius} min={R.radius[0]} max={R.radius[1]} step={1} reset={DEFAULT_NEST.radius} format={(v) => (v ? `${v} %` : 'square')} onChange={(radius) => set({ radius })} />
          <SliderRow label="Shadow" value={n.shadow} min={R.shadow[0]} max={R.shadow[1]} step={1} reset={DEFAULT_NEST.shadow} format={(v) => (v ? `${v} %` : 'none')} onChange={(shadow) => set({ shadow })} />
        </div>
      </InspectorSection>
    </>
  );
}

export function NestMotionSection({ doc, change }: { doc: RecapDoc; change: Change }) {
  const n = doc.nest;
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
          <SliderRow label="Motion blur" value={n.blur} min={R.blur[0]} max={R.blur[1]} step={1} reset={DEFAULT_NEST.blur} format={(v) => (v ? `${v} %` : 'off')} onChange={(blur) => set({ blur })} />
        </div>
      </InspectorSection>
    </>
  );
}

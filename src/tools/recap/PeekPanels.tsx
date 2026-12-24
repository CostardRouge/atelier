import { withPeekMade, withRecap, type RecapDoc } from '../../shared/recap/recap-doc';
import { DEFAULT_PEEK, PEEK_LOOP, PEEK_RANGES, type PeekMade, type PeekSides, type RecapPeek } from '../../shared/recap/recap-peek';
import Button from '../../shared/ui/Button';
import { Icons } from '../../shared/ui/icons';
import { InspectorSection, SliderRow, ToggleField } from '../../shared/ui/Inspector';
import Segmented from '../../shared/ui/Segmented';
import type { Change } from './RecapPanels';

/**
 * A Peek's settings (`recap-peek.ts`), the lab's own groups: what it is made
 * for and its GRID in Layout; the tiles that let the NEXT PICTURE through in
 * Motion.
 */
const legend = 'font-mono text-2xs tracking-[0.14em] uppercase text-muted';
const R = PEEK_RANGES;
const D = DEFAULT_PEEK;
const percent = (v: number) => `${v} %`;
const seconds = (v: number) => `${v.toFixed(1)} s`;

const setter = (change: Change) => (patch: Partial<RecapPeek>) => change((d) => withRecap(d, { peek: { ...d.peek, ...patch } }));

export function PeekLayoutSection({ doc, change }: { doc: RecapDoc; change: Change }) {
  const p = doc.peek;
  const set = setter(change);
  return (
    <>
      <InspectorSection id="recap-peek-made" title="Made for" info="Either way, the Export tab writes both: the carousel, and the video.">
        <Segmented<PeekMade>
          size="sm"
          fill
          label="Made for"
          value={p.made}
          onChange={(made) => change((d) => withPeekMade(d, made))}
          options={[
            { id: 'carousel', label: 'Carousel', title: `Each slide a silent loop of ${PEEK_LOOP} seconds; the last one shows nothing behind it` },
            { id: 'reel', label: 'Reel', title: 'The tiles end up taking the whole page, and the last picture hands back to the first' },
          ]}
        />
      </InspectorSection>
      <InspectorSection id="recap-peek-grid" title="Grid">
        <div className="flex flex-col gap-1">
          <SliderRow label="Columns" value={p.cols} min={R.cols[0]} max={R.cols[1]} step={1} reset={D.cols} onChange={(cols) => set({ cols })} />
          <SliderRow label="Line" value={p.line} min={R.line[0]} max={R.line[1]} step={1} reset={D.line} format={(v) => (v ? `${v} px` : 'none')} onChange={(line) => set({ line })} />
          <SliderRow label="Darkness" value={p.dark} min={R.dark[0]} max={R.dark[1]} step={5} reset={D.dark} format={percent} onChange={(dark) => set({ dark })} disabled={!p.line} />
          {p.line > 0 && (
            <div className="mt-1">
              <ToggleField checked={p.glass} onChange={(glass) => set({ glass })} label="Glass edge">
                Glass edge
              </ToggleField>
            </div>
          )}
        </div>
      </InspectorSection>
    </>
  );
}

export function PeekMotionSection({ doc, change }: { doc: RecapDoc; change: Change }) {
  const p = doc.peek;
  const set = setter(change);
  const reel = p.made === 'reel';
  return (
    <InspectorSection id="recap-peek-next" title="Next picture">
      <div className="flex flex-col gap-1">
        {reel && <SliderRow label="Each one stays" value={p.hold} min={R.hold[0]} max={R.hold[1]} step={0.1} reset={D.hold} format={seconds} onChange={(hold) => set({ hold })} />}
        <SliderRow label="Reaches over" value={p.reach} min={R.reach[0]} max={R.reach[1]} step={1} reset={D.reach} format={percent} onChange={(reach) => set({ reach })} />
        <SliderRow label="At the edge" value={p.edge} min={R.edge[0]} max={R.edge[1]} step={1} reset={D.edge} format={percent} onChange={(edge) => set({ edge })} />
        <SliderRow label="A tile stays" value={p.life} min={R.life[0]} max={R.life[1]} step={0.1} reset={D.life} format={seconds} onChange={(life) => set({ life })} />
        {!reel && (
          <>
            <span className={`${legend} mt-1`}>Shows</span>
            <Segmented<PeekSides>
              size="sm"
              fill
              label="Shows"
              value={p.sides}
              onChange={(sides) => set({ sides })}
              options={[
                { id: 'next', label: 'The next one' },
                { id: 'both', label: 'The one before too' },
              ]}
            />
          </>
        )}
        <div className="mt-1">
          <Button size="sm" variant="ghost" icon={Icons.refresh} onClick={() => set({ seed: (p.seed % R.seed[1]) + 1 })} title="Other tiles, the same way">
            Shuffle
          </Button>
        </div>
      </div>
    </InspectorSection>
  );
}

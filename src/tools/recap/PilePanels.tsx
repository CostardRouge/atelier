import { withRecap, type RecapDoc } from '../../shared/recap/recap-doc';
import { DEFAULT_PILE, PILE_RANGES, type PileEntrance, type PileLeave, type PilePath, type RecapPile } from '../../shared/recap/recap-pile';
import Button from '../../shared/ui/Button';
import { InspectorSection, SliderRow, ToggleField } from '../../shared/ui/Inspector';
import { Icons } from '../../shared/ui/icons';
import Segmented from '../../shared/ui/Segmented';
import type { Change } from './RecapPanels';

/**
 * A Pile's settings (`recap-pile.ts`), the lab's own groups: Pictures, Path
 * and Title in Layout, Rhythm in Motion. Its words and their style are the
 * Text tab's, its ground and veil the Background's, as in every recap.
 */

const legend = 'font-mono text-2xs tracking-[0.14em] uppercase text-muted';
const R = PILE_RANGES;

function useSet(change: Change) {
  return (patch: Partial<RecapPile>) => change((d) => withRecap(d, { pile: { ...d.pile, ...patch } }));
}

export function PileLayoutSection({ doc, change }: { doc: RecapDoc; change: Change }) {
  const p = doc.pile;
  const set = useSet(change);
  return (
    <>
      <InspectorSection id="recap-pile-pictures" title="Pictures">
        <div className="flex flex-col gap-1">
          <SliderRow label="Size" value={p.size} min={R.size[0]} max={R.size[1]} step={5} reset={DEFAULT_PILE.size} format={(v) => `${v} %`} onChange={(size) => set({ size })} />
          <SliderRow label="Large at the end" value={p.large} min={R.large[0]} max={R.large[1]} step={1} reset={DEFAULT_PILE.large} format={(v) => (v ? String(v) : 'none')} onChange={(large) => set({ large })} />
          <div className="mt-1">
            <Button size="sm" variant="ghost" icon={Icons.refresh} onClick={() => set({ seed: (p.seed % R.seed[1]) + 1 })} title="The same path, the pictures fallen another way">
              Shuffle
            </Button>
          </div>
        </div>
      </InspectorSection>
      <InspectorSection id="recap-pile-path" title="Path">
        <div className="flex flex-col gap-2">
          <Segmented<PilePath>
            size="sm"
            fill
            label="Shape"
            value={p.path}
            onChange={(path) => set({ path })}
            options={[
              { id: 'snake', label: 'Snake', title: 'Side to side, down the page' },
              { id: 'rows', label: 'Rows', title: 'Four at a time, row after row' },
              { id: 'spiral', label: 'Spiral', title: 'Round the page, closing on its middle' },
              { id: 'chance', label: 'Chance', title: 'Anywhere on the page' },
            ]}
          />
          <span className={legend}>Starts from</span>
          <Segmented<RecapPile['from']>
            size="sm"
            fill
            label="Starts from"
            value={p.from}
            onChange={(from) => set({ from })}
            options={[
              { id: 'left', label: 'Left' },
              { id: 'right', label: 'Right' },
            ]}
          />
        </div>
      </InspectorSection>
      <InspectorSection id="recap-pile-title" title="Title">
        <div className="flex flex-col gap-2">
          <span className={legend}>Pictures pass</span>
          <Segmented<RecapPile['words']>
            size="sm"
            fill
            label="Pictures pass"
            value={p.words}
            onChange={(words) => set({ words })}
            options={[
              { id: 'over', label: 'Over it' },
              { id: 'under', label: 'Under it' },
            ]}
          />
        </div>
      </InspectorSection>
    </>
  );
}

/** The lengths the lab offered; any other is set in Export. */
const LENGTHS = [7, 12, 15, 20];

/** `pictures` in the pile, and the film's length as it stands (`seconds`, its opener included). */
export function PileMotionSection({ doc, change, pictures, seconds }: { doc: RecapDoc; change: Change; pictures: number; seconds: number }) {
  const p = doc.pile;
  const set = useSet(change);
  const all = p.most >= R.most[1] || (pictures > 0 && p.most >= pictures);
  return (
    <InspectorSection id="recap-pile-rhythm" title="Rhythm">
      <div className="flex flex-col gap-2">
        <span className={legend}>Length</span>
        <Segmented<string>
          size="sm"
          fill
          label="Length"
          value={String(Math.round(seconds * 10) / 10)}
          onChange={(v) => change((d) => withRecap(d, { length: Number(v) }))}
          options={LENGTHS.map((s) => ({ id: String(s), label: `${s} s` }))}
        />
        <SliderRow label="Slows down" value={p.slow} min={R.slow[0]} max={R.slow[1]} step={1} reset={DEFAULT_PILE.slow} format={(v) => (v ? `${v} %` : 'steady')} onChange={(slow) => set({ slow })} />
        <SliderRow label="Most on screen" value={p.most} min={R.most[0]} max={R.most[1]} step={1} reset={DEFAULT_PILE.most} printed={all ? 'all' : undefined} onChange={(most) => set({ most })} />
        <span className={legend}>Leaving</span>
        <Segmented<PileLeave>
          size="sm"
          fill
          label="Leaving"
          value={p.leave}
          onChange={(leave) => set({ leave })}
          options={[
            { id: 'first', label: 'First in, first out' },
            { id: 'last', label: 'Last in, first out' },
            { id: 'once', label: 'All at once' },
          ]}
        />
        <span className={legend}>Entrance</span>
        <Segmented<PileEntrance>
          size="sm"
          fill
          label="Entrance"
          value={p.entrance}
          onChange={(entrance) => set({ entrance })}
          options={[
            { id: 'cut', label: 'Cut' },
            { id: 'pop', label: 'Pop' },
            { id: 'fade', label: 'Fade' },
          ]}
        />
        <ToggleField checked={p.clicks} onChange={(clicks) => set({ clicks })} label="A click as each picture lands and leaves">
          Clicks
        </ToggleField>
      </div>
    </InspectorSection>
  );
}

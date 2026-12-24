import { CLIPS_RATES, FILM_RATES, describeRates, type ClipsRate, type FilmRate } from '../../shared/recap/recap-rate';
import { withRecap, type RecapDoc } from '../../shared/recap/recap-doc';
import { InspectorSection } from '../../shared/ui/Inspector';
import Segmented from '../../shared/ui/Segmented';
import type { Change } from './RecapPanels';

const legend = 'font-mono text-2xs tracking-[0.14em] uppercase text-muted';

const title = (r: FilmRate, what: string) => (r ? `${what} ${r} times a second, each image held` : `${what} on every frame of the file`);

/**
 * *Motion › Frame rate* (Nest lab 4): the film's images a second and its clips', two clocks — a smooth camera over
 * jerky clips, or the reverse. Every template has it; the opener and the end card stay smooth.
 */
export default function FrameRateSection({ doc, change }: { doc: RecapDoc; change: Change }) {
  const m = doc.motion;
  const set = (patch: Partial<Pick<RecapDoc['motion'], 'fps' | 'clipFps'>>) => change((d) => withRecap(d, { motion: { ...d.motion, ...patch } }));
  return (
    <InspectorSection id="recap-rate" title="Frame rate">
      <div className="flex flex-col gap-1.5">
        <span className={legend}>Film</span>
        <Segmented<string>
          size="sm"
          fill
          label="Images a second, the film"
          value={String(m.fps)}
          onChange={(v) => set({ fps: Number(v) as FilmRate })}
          options={FILM_RATES.map((r) => ({ id: String(r), label: r ? String(r) : 'Full', title: `${title(r, 'The film moves')}${r === 24 ? '; its file is written at 24' : ''}` }))}
        />
        <span className={legend}>Clips</span>
        <Segmented<string>
          size="sm"
          fill
          label="Images a second, the clips"
          value={String(m.clipFps)}
          onChange={(v) => set({ clipFps: (v === 'same' ? 'same' : Number(v)) as ClipsRate })}
          options={CLIPS_RATES.map((r) => ({ id: String(r), label: r === 'same' ? 'Same' : r ? String(r) : 'Full', title: r === 'same' ? 'The clips move with the film' : title(r, 'The clips move') }))}
        />
        <p className="m-0 rounded-control bg-accent-wash px-2.5 py-1.5 font-mono text-2xs tabular-nums text-ink" role="status">
          {describeRates(m, doc.template === 'nest' ? doc.nest.move : null)}
        </p>
      </div>
    </InspectorSection>
  );
}

import type { RecapPage } from '../../shared/recap/recap-layout';
import { withMovedFlow } from '../../shared/recap/recap-selection';
import type { ResolvedRecap } from '../../shared/recap/recap-slots';
import type { WinnowClient } from '../../shared/sources/winnow/client';
import { InspectorSection } from '../../shared/ui/Inspector';
import { useListReorder } from '../../shared/ui/use-list-reorder';
import { movedTo } from '../../shared/ui/list-reorder';
import PictureThumb from './PictureThumb';
import type { Change } from './RecapPanels';

/**
 * The pictures of the carousel slide on the stage (lab 17, part II): where
 * the calendar's tray stands when the stage shows a highlight, so the tab
 * says what the slide holds. A click holds a picture — the card and the day
 * chooser under it work for that one; a drag puts one before another — a
 * mouse past a few pixels, a finger after a still hold (`use-list-reorder.ts`).
 */
export default function SlideTray({
  page,
  index,
  resolved,
  held,
  onHold,
  change,
  thumbs,
}: {
  page: RecapPage;
  /** Its place in the layout, 0-based. */
  index: number;
  resolved: ResolvedRecap;
  held: string | null;
  onHold: (slot: string) => void;
  change: Change;
  thumbs: { client: WinnowClient | null; instance: string | null; files: ReadonlyMap<string, File> };
}) {
  const byId = new Map(resolved.slots.map((s) => [s.id, s]));
  const cells = page.parts.flatMap((p) => (p.kind === 'cell' && byId.get(p.id)?.picture ? [byId.get(p.id)!] : []));
  const keys = cells.map((s) => s.picture!.key);
  const reorder = useListReorder<HTMLDivElement>(
    (key, to) => {
      const rest = keys.filter((k) => k !== key);
      if (to < rest.length) {
        change((d) => withMovedFlow(d, resolved, key, rest[to]));
        return;
      }
      // After the slide's last picture: before it, then it before the one moved.
      const last = rest[rest.length - 1];
      if (last) change((d) => withMovedFlow(withMovedFlow(d, resolved, key, last), resolved, last, key));
    },
    { axis: 'grid', lift: 'press' },
  );
  const lifted = reorder.held;
  const drawn = lifted ? movedTo(cells, (s) => s.picture!.key, lifted.key, lifted.to) : cells;
  return (
    <InspectorSection id="recap-slide-tray" title={`Slide ${index + 1}`} summary={`${cells.length} picture${cells.length === 1 ? '' : 's'}`}>
      <div className="flex flex-col gap-1.5">
        <span className="font-mono text-2xs text-muted">Click one to choose for it · drag one before another</span>
        <div ref={reorder.listRef} role="list" aria-label={`The pictures of slide ${index + 1}`} className="grid grid-cols-6 gap-1.5">
          {drawn.map((s) => {
            const pic = s.picture!;
            return (
              <button
                key={s.id}
                type="button"
                role="listitem"
                data-reorder-row={pic.key}
                {...reorder.grip(pic.key, keys.indexOf(pic.key))}
                aria-pressed={held === s.id}
                aria-label={`Hold ${pic.name}`}
                title={`${pic.name} — click to choose for it, drag it before another`}
                onClick={() => onHold(s.id)}
                className={`relative aspect-square rounded-[5px] overflow-hidden bg-frame p-0 border-0 cursor-pointer ${held === s.id ? 'outline outline-2 outline-accent outline-offset-1' : 'hover:opacity-85'} ${lifted?.key === pic.key ? 'z-10 scale-105 shadow-[0_6px_18px_rgb(0_0_0/0.25)]' : ''}`}
              >
                <PictureThumb pic={pic} client={thumbs.client} instance={thumbs.instance} file={thumbs.files.get(pic.key) ?? null} className="w-full h-full" />
                {pic.day && <span className="absolute left-0.5 top-0.5 px-1 rounded-[3px] bg-[rgba(16,15,13,0.6)] text-on-media font-mono text-3xs tabular-nums pointer-events-none">{Number(pic.day.slice(8))}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </InspectorSection>
  );
}

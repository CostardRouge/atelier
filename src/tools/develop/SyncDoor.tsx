import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_COPY_SECTIONS, PICTURE_SECTIONS, sectionsWithEdits, type PictureSection } from '../../shared/develop/picture-sections';
import { pictureLabel, type RollPicture } from '../../shared/develop/roll-types';
import {
  defaultSyncTarget,
  goingSections,
  sectionWords,
  syncButton,
  syncSummary,
  type SyncTarget,
  type SyncTargetId,
} from '../../shared/develop/sync-door';
import Button from '../../shared/ui/Button';
import IconButton from '../../shared/ui/IconButton';
import { Icons } from '../../shared/ui/icons';
import type { AnchorRect } from '../../shared/ui/menu-anchor';
import { AnchoredPopover } from '../../shared/ui/OverflowMenu';
import useDialogKeys from '../../shared/ui/use-dialog-keys';
import { useIsCompact } from '../../shared/ui/use-layout-mode';
import { setCarriedSections, useCarriedSections } from './carried-sections';

/** How long the door stays after its ✓, so the answer is seen before it goes. */
const CLOSE_AFTER_MS = 450;

const ALL = PICTURE_SECTIONS.map((s) => s.id);

/**
 * **Sync…** — the ONE door a develop leaves a picture by (lab L3,
 * https://claude.ai/artifact/MN42BfAjdo51SdRwYo2XFh, his yes of 2026-12-06).
 * It replaces the ▾ beside paste, the «Settings of…» sheet and the four
 * per-tab *Apply … to…* sections: nine places said the same thing in nine
 * ways. One sentence in three beats — WHAT (the ten sections, ticked), TO
 * (one of four targets, each counted), the button, whose line says exactly
 * what goes and to how many.
 *
 * ⌘C / ⌘V are untouched and still ask nothing; the ticks here are the very
 * set ⌘V carries (`carried-sections.ts`), kept in this browser. The door
 * never RESETS: a ticked section with nothing set here is greyed and skipped
 * (`sync-door.ts`). Opened for one section (`only`, a section's ⋯ › *Sync
 * crop…*), it ticks that one alone and leaves the kept ticks as they are.
 *
 * A panel anchored under its button, as wide as the inspector, on a
 * computer; the whole screen under 820 px. While it is open the host rings
 * the pictures the chosen target reaches (`onTargetIds`).
 */
export default function SyncDoor({
  picture,
  targets,
  clipIds,
  only = null,
  anchorRect,
  onTargetIds,
  onSync,
  onClose,
}: {
  picture: RollPicture;
  targets: readonly SyncTarget[];
  /** The clips of the roll: they take Develop, Look and Crop only. */
  clipIds: ReadonlySet<string>;
  only?: PictureSection | null;
  anchorRect: () => AnchorRect | null;
  onTargetIds: (ids: readonly string[]) => void;
  onSync: (ids: readonly string[], sections: PictureSection[]) => void;
  onClose: () => void;
}) {
  const compact = useIsCompact();
  const carried = useCarriedSections();
  const [own, setOwn] = useState<PictureSection[] | null>(only ? [only] : null);
  const ticked = own ?? carried;
  const setTicked = (next: PictureSection[]) => (own ? setOwn(next) : setCarriedSections(next));
  const edited = useMemo(() => sectionsWithEdits(picture), [picture]);
  const going = goingSections(ticked, edited);

  const [chosen, setChosen] = useState<SyncTargetId>(() => defaultSyncTarget(targets));
  // A target that emptied under the door (the selection cleared) falls back to the one the door would open on.
  const target = targets.find((t) => t.id === chosen && t.ids.length > 0) ?? targets.find((t) => t.id === defaultSyncTarget(targets)) ?? targets[0];
  const ids = target.ids;
  const clips = ids.filter((id) => clipIds.has(id)).length;
  const [done, setDone] = useState(false);

  // The band rings who will change, before the click (lab L3 q8).
  const key = ids.join('|');
  useEffect(() => {
    onTargetIds(going.length ? ids : []);
    // `key` stands for `ids`: the list's identity changes on every render of the host.
  }, [key, going.length, onTargetIds]);
  useEffect(() => () => onTargetIds([]), [onTargetIds]);

  const can = going.length > 0 && ids.length > 0 && !done;
  const sync = () => {
    if (!can) return;
    onSync(ids, going);
    setDone(true);
    window.setTimeout(onClose, CLOSE_AFTER_MS);
  };

  const body = (
    <>
      <div className="flex items-center gap-2 min-w-0">
        <h2 className="m-0 flex-1 min-w-0 truncate font-serif text-lg leading-tight">Sync from {pictureLabel(picture)}</h2>
        <IconButton label="Close" size="sm" variant="ghost" onClick={onClose}>
          {Icons.close}
        </IconButton>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1">
          <span className="font-mono text-3xs tracking-[0.1em] uppercase text-muted">What</span>
          <span className="flex-1" />
          {[
            { label: 'Edited here', value: ALL.filter((id) => edited.has(id)) },
            { label: 'Shared', value: [...DEFAULT_COPY_SECTIONS] },
            { label: 'All', value: [...ALL] },
          ].map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => setTicked(q.value)}
              className="touch-halo relative px-2 py-0.5 rounded-full border border-line-strong bg-transparent font-mono text-3xs text-ink-soft whitespace-nowrap cursor-pointer hover:text-ink hover:border-ink-soft"
            >
              {q.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {PICTURE_SECTIONS.map((s) => {
            const on = ticked.includes(s.id);
            const set = edited.has(s.id);
            return (
              <button
                key={s.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                title={set ? s.hint : `${s.hint} — nothing of it on this picture: it will not go`}
                onClick={() => setTicked(on ? ticked.filter((x) => x !== s.id) : [...ticked, s.id])}
                className={`min-w-0 flex items-center gap-2 h-9 pointer-coarse:h-11 px-2.5 rounded-control border text-left text-sm cursor-pointer select-none ${
                  on ? 'bg-paper border-line-strong' : 'bg-surface border-line hover:border-line-strong'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex-none grid place-items-center w-4 h-4 rounded-[5px] border-[1.5px] text-white [&>svg]:w-[11px] [&>svg]:h-[11px] ${
                    on ? (set ? 'bg-accent border-accent' : 'bg-faint border-faint') : 'border-line-strong'
                  }`}
                >
                  {on && Icons.check}
                </span>
                <span className={`flex-1 min-w-0 truncate ${on && set ? 'font-medium text-ink' : 'text-muted'}`}>{s.label}</span>
                {set && <span aria-label="set on this picture" role="img" className="flex-none w-1.5 h-1.5 rounded-full bg-accent" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Sync to">
        <span className="font-mono text-3xs tracking-[0.1em] uppercase text-muted">To</span>
        {targets.map((t) => {
          const on = t.id === target.id;
          const none = t.ids.length === 0;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={on}
              aria-disabled={none || undefined}
              onClick={() => !none && setChosen(t.id)}
              className={`min-w-0 flex items-center gap-2.5 min-h-9 pointer-coarse:min-h-11 px-1.5 rounded-[8px] border-0 text-left text-sm ${
                none ? 'bg-transparent text-faint cursor-default' : on ? 'bg-accent-wash font-medium text-ink cursor-pointer' : 'bg-transparent text-ink cursor-pointer hover:bg-paper-2'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex-none w-4 h-4 rounded-full border-[1.5px] ${on && !none ? 'border-accent bg-accent shadow-[inset_0_0_0_3px_var(--color-surface)]' : 'border-line-strong'}`}
              />
              <span className="flex-none whitespace-nowrap">{t.label}</span>
              {t.tag && <span className="min-w-0 truncate font-mono text-3xs font-normal text-muted">{t.tag}</span>}
              <span className={`ml-auto flex-none font-mono text-xs font-normal tabular-nums ${none ? 'text-faint' : 'text-ink-soft'}`}>{none ? 'none' : t.ids.length}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-mono text-2xs text-ink-soft" role="status">
          {going.length > 0 ? (
            <>
              <span className="font-medium text-ink">{sectionWords(going)}</span>
              {syncSummary(going, ids.length, clips).slice(sectionWords(going).length)}
            </>
          ) : (
            syncSummary(going, ids.length, clips)
          )}
        </span>
        <Button variant="primary" className="w-full" aria-disabled={!can || undefined} onClick={sync} icon={done ? Icons.check : undefined}>
          {done ? `${ids.length} synced` : syncButton(going, ids.length)}
        </Button>
      </div>
    </>
  );

  if (compact) return <SyncSheet onClose={onClose}>{body}</SyncSheet>;
  return (
    <AnchoredPopover anchorRect={anchorRect} onClose={onClose} role="dialog" label="Sync" align="end" className="w-[22rem] max-w-[calc(100vw-1rem)] p-3 flex flex-col gap-3">
      {body}
    </AnchoredPopover>
  );
}

/** The door as the whole screen, under 820 px. */
function SyncSheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useDialogKeys({ onCancel: onClose });
  return (
    <div className="fixed inset-0 z-50 bg-surface overflow-y-auto overscroll-contain" role="dialog" aria-modal="true" aria-label="Sync">
      <div className="flex flex-col gap-3 px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
    </div>
  );
}

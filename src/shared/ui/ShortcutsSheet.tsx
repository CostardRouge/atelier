import { useEffect, useState, type ReactNode } from 'react';
import { describeKeyTarget, targetTakesText } from '../media/transport-keys';
import Segmented from './Segmented';
import { gestureGroups, hasGestures, isApplePlatform, keyParts, keysSpoken, platformKeys, type Shortcut, type ShortcutGroup } from './shortcut-rows';
import { useCoarsePointer } from './use-coarse-pointer';
import useDialogKeys from './use-dialog-keys';
import { useIsCompact } from './use-layout-mode';

export type { Shortcut, ShortcutGroup } from './shortcut-rows';

type Face = 'gestures' | 'keys';

const FACES: readonly { id: Face; label: string }[] = [
  { id: 'gestures', label: 'Gestures' },
  { id: 'keys', label: 'Keys' },
];

/** Read once: a board does not change under a tab. */
const APPLE = typeof navigator === 'undefined' || isApplePlatform(navigator.platform || navigator.userAgent);

/** A row's keys: each `[x]` a drawn cap, the gesture between them written in the mono. */
function Keys({ keys: written }: { keys: string }) {
  const keys = platformKeys(written, APPLE);
  return (
    <span className="flex flex-wrap items-center gap-[3px] font-mono text-2xs text-ink-soft whitespace-nowrap" aria-label={keysSpoken(keys)}>
      {keyParts(keys).map((part, i) =>
        'cap' in part ? (
          <kbd
            key={i}
            className="inline-flex items-center justify-center h-5 min-w-5 px-[5px] font-mono text-2xs leading-none text-ink bg-surface border border-b-2 border-line-strong rounded-md"
            aria-hidden="true"
          >
            {part.cap}
          </kbd>
        ) : (
          <span key={i} aria-hidden="true">
            {part.text}
          </span>
        ),
      )}
    </span>
  );
}

function Row({ row }: { row: Shortcut }) {
  return (
    <div className="grid grid-cols-[8.75rem_minmax(0,1fr)] gap-x-3 items-center min-h-[1.625rem] max-[820px]:grid-cols-[8.5rem_minmax(0,1fr)] max-[820px]:min-h-9">
      <dt className="m-0 min-w-0">
        <Keys keys={row.keys} />
      </dt>
      <dd className="m-0 min-w-0 text-xs leading-tight text-ink max-[820px]:text-sm">{row.what}</dd>
    </div>
  );
}

/**
 * Every key and gesture an editor answers, as a sheet over it — Develop's
 * (`DevelopShortcuts.tsx`), shared so another editor says its own in the same
 * form (lab L4, 2026-12-06): groups side by side, each a ruled title and its
 * count over rows of DRAWN keys and a few words in ink, the whole read without
 * scrolling. Three columns from three groups on (two under 1 100 px, one under
 * 820, where it is the whole screen). Under a finger, or in a narrow window, a
 * sheet whose rows have a touch form gets two faces — Gestures, the one a
 * finger opens on, and Keys. Closed by Escape, Enter, its button, a press on
 * the backdrop, or the same key that opened it (the host's handler).
 */
export default function ShortcutsSheet({ groups, foot, onClose }: { groups: readonly ShortcutGroup[]; foot?: ReactNode; onClose: () => void }) {
  useDialogKeys({ onCancel: onClose, onConfirm: onClose });
  // The key that opened it closes it, heard HERE: a host on `use-editor-keys` stands down while a sheet is up, and a
  // host that toggles on the same press (Develop, Storytelling) arrives at the same closed state.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || targetTakesText(describeKeyTarget(e.target))) return;
      if (e.key === '?' || e.key === 'h' || e.key === 'H') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Without a keyboard a key is no use: a finger opens the sheet on what it can do. The two faces exist only where
  // the keys alone would be the wrong first read — a finger, or a window too narrow for the columns.
  const coarse = useCoarsePointer();
  const compact = useIsCompact();
  const twoFaces = hasGestures(groups) && (coarse || compact);
  const [picked, setPicked] = useState<Face | null>(null);
  const face: Face = twoFaces ? (picked ?? (coarse ? 'gestures' : 'keys')) : 'keys';
  const shown = face === 'gestures' ? gestureGroups(groups) : groups;
  const columns = groups.length >= 3;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(20,18,15,0.55)] backdrop-blur-[2px] max-[820px]:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Keys and gestures"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${
          columns ? 'max-w-[68rem]' : 'max-w-[34rem]'
        } max-h-[calc(var(--app-h)-2rem)] overflow-y-auto overscroll-contain flex flex-col gap-[1.125rem] bg-surface border border-line rounded-paper-lg shadow-paper px-5 pt-4 pb-[1.125rem] max-[820px]:max-w-none max-[820px]:h-[var(--app-h)] max-[820px]:max-h-none max-[820px]:rounded-none max-[820px]:border-0 max-[820px]:px-4 max-[820px]:pb-[max(0.75rem,env(safe-area-inset-bottom))]`}
      >
        <div className="flex-none flex items-center gap-2.5 min-w-0">
          <h2 className="m-0 font-serif text-lg min-w-0 truncate">Keys and gestures</h2>
          <span className="flex-1" />
          <button
            type="button"
            onClick={onClose}
            className="flex-none inline-flex items-center h-[2.125rem] font-mono text-3xs tracking-[0.12em] uppercase text-muted border border-line rounded-full px-3.5 hover:text-accent hover:border-line-strong transition-colors cursor-pointer"
            aria-label="Close"
          >
            close ✕
          </button>
        </div>
        {twoFaces ? <Segmented options={FACES} value={face} onChange={setPicked} fill label="What the sheet lists" className="flex-none" /> : null}
        <div
          className={`grid gap-x-8 gap-y-6 max-[820px]:grid-cols-1 max-[820px]:gap-y-3.5 ${
            columns ? 'grid-cols-3 max-[1100px]:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {shown.map((group) => (
            <section key={group.title} className="min-w-0">
              <h3 className="m-0 mb-1 pb-[5px] flex border-b border-line font-mono font-medium text-2xs leading-normal tracking-[0.14em] uppercase text-ink-soft">
                {group.title}
                <span className="ml-auto font-normal tracking-normal text-muted" aria-hidden="true">
                  {group.rows.length}
                </span>
              </h3>
              <dl className="m-0">
                {group.rows.map((row) => (
                  <Row key={row.keys + row.what} row={row} />
                ))}
              </dl>
            </section>
          ))}
        </div>
        {foot && face === 'keys' ? <p className="m-0 font-mono text-2xs text-muted">{foot}</p> : null}
      </div>
    </div>
  );
}

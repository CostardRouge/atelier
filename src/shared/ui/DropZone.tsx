import type { ReactNode } from 'react';
import { useFileDrop, type FileDropOptions } from './use-file-drop';

/** The line a zone says after a drop that left files — and the shell after a drop nothing took. */
export function DropNote({ children, fixed = false }: { children: ReactNode; fixed?: boolean }) {
  return (
    <p
      role="status"
      className={`${fixed ? 'fixed top-[max(1rem,env(safe-area-inset-top))]' : 'absolute bottom-3'} left-1/2 -translate-x-1/2 z-[80] m-0 max-w-[min(28rem,calc(100%-2rem))] px-3 py-1.5 rounded-full bg-frame/90 text-on-media text-xs shadow-lg pointer-events-none text-center`}
    >
      {children}
    </p>
  );
}

/**
 * ONE drop zone for files from the computer (`docs/develop-pass-2026-12.md`
 * C5): the zone, the dashed overlay saying what a drop does while files are
 * over it, and «n skipped» after a drop that left some. Folders are walked
 * when asked (`folders`). A host that is itself the target — a gallery's
 * tile, a button — spreads `useFileDrop`'s handlers instead and draws its own
 * highlight, with a `DropNote`.
 */
export default function DropZone({
  overlay,
  className = '',
  children,
  ...options
}: FileDropOptions & {
  /** What a drop here does, said over the zone while files are dragged over it. */
  overlay: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const drop = useFileDrop(options);
  return (
    <div className={`relative ${className}`} {...drop.handlers}>
      {children}
      {drop.over && (
        <div
          className="absolute inset-0 z-30 grid place-items-center rounded-paper-lg border-2 border-dashed border-accent bg-[rgba(20,18,15,0.55)] pointer-events-none"
          aria-hidden="true"
        >
          <p className="m-0 max-w-[28rem] px-6 text-center text-sm text-on-media">{overlay}</p>
        </div>
      )}
      {drop.note && <DropNote>{drop.note}</DropNote>}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { NOT_HERE, guardVerdict } from './file-drop';
import { DropNote } from './DropZone';

/** How long «not here» stays once the file has left the place that takes nothing. */
const LINGER_MS = 900;

/**
 * The shell's guard against a file let go where nothing takes it
 * (`docs/develop-pass-2026-12.md` C5): the browser's default is to OPEN the
 * file, which leaves the app and the work on screen.
 *
 * Heard on the window in the BUBBLE phase, so a drop zone below has already
 * accepted (by `preventDefault` on `dragover`) the drags it takes. What
 * reaches here still undecided and carrying files is refused: `dropEffect`
 * `none` gives the browser's own «no drop» cursor, a release there drops
 * nothing and opens nothing, and «not here» is said while the file hovers.
 * Mounted once, by the shell.
 */
export function useDropGuard(): JSX.Element | null {
  const [told, setTold] = useState(false);
  const hide = useRef<number | null>(null);
  useEffect(() => {
    const later = (ms: number) => {
      if (hide.current !== null) window.clearTimeout(hide.current);
      hide.current = window.setTimeout(() => {
        hide.current = null;
        setTold(false);
      }, ms);
    };
    const onOver = (e: DragEvent) => {
      if (guardVerdict({ types: e.dataTransfer?.types, defaultPrevented: e.defaultPrevented }) !== 'guard') return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'none';
      setTold(true);
      later(LINGER_MS);
    };
    // A browser that still fires a drop there (dropEffect is advice) opens nothing.
    const onDrop = (e: DragEvent) => {
      if (guardVerdict({ types: e.dataTransfer?.types, defaultPrevented: e.defaultPrevented }) !== 'guard') return;
      e.preventDefault();
      setTold(true);
      later(LINGER_MS * 2);
    };
    window.addEventListener('dragover', onOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('drop', onDrop);
      if (hide.current !== null) window.clearTimeout(hide.current);
    };
  }, []);
  return told ? <DropNote fixed>{NOT_HERE}</DropNote> : null;
}

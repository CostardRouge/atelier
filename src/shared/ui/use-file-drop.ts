import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { dropDirectoryHandles, filesFromDataTransfer, type PersistedDirectoryHandle } from '../sources/file-sources';
import { carriesFiles, dragDepth, skippedNote, splitDrop } from './file-drop';

/** How long «2 skipped» stays. */
export const DROP_NOTE_MS = 2600;

export interface FileDropOptions {
  /** Which files the zone takes; the rest are counted and said («n skipped»). All, when absent. */
  accept?: (file: File) => boolean;
  /** Walk dropped FOLDERS into their files, and hand their handles (a roll keeps them). */
  folders?: boolean;
  /** What a refused file is not, for the note: «a .roll.json». */
  what?: string;
  onFiles: (files: File[], drop: { handles: PersistedDirectoryHandle[]; skipped: number }) => void;
  disabled?: boolean;
}

export interface FileDrop {
  /** Files are being dragged over the zone. */
  over: boolean;
  /** «2 skipped — not a .roll.json», for a moment after a drop. */
  note: string | null;
  /** Say something in the zone's note — a host that counts what it refused itself. */
  tell: (message: string | null) => void;
  handlers: {
    onDragEnter: (e: DragEvent) => void;
    onDragOver: (e: DragEvent) => void;
    onDragLeave: (e: DragEvent) => void;
    onDrop: (e: DragEvent) => void;
  };
}

/**
 * A place that takes files from the computer — the DOM half of `file-drop.ts`,
 * drawn by `DropZone.tsx` or spread on a host's own element (a gallery's tile).
 *
 * It accepts a drag that carries files (`preventDefault` on `dragover`, which
 * is also what tells the shell's guard the drop is taken), stays OVER while the
 * pointer crosses its children (enter and leave counted), walks folders when
 * asked — started INSIDE the event, since a `DataTransfer` is emptied once it
 * returns — and says how many files it left.
 */
export function useFileDrop(options: FileDropOptions): FileDrop {
  const latest = useRef(options);
  latest.current = options;
  const depth = useRef(0);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), DROP_NOTE_MS);
    return () => window.clearTimeout(t);
  }, [note]);

  const takes = (e: DragEvent) => !latest.current.disabled && carriesFiles(e.dataTransfer?.types);

  const onDragEnter = useCallback((e: DragEvent) => {
    if (!takes(e)) return;
    e.preventDefault();
    depth.current = dragDepth(depth.current, 'enter');
    setOver(true);
  }, []);
  const onDragOver = useCallback((e: DragEvent) => {
    if (!takes(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setOver(true);
  }, []);
  const onDragLeave = useCallback((e: DragEvent) => {
    if (!takes(e)) return;
    depth.current = dragDepth(depth.current, 'leave');
    if (depth.current === 0) setOver(false);
  }, []);
  const onDrop = useCallback((e: DragEvent) => {
    if (!takes(e)) return;
    e.preventDefault();
    depth.current = dragDepth(depth.current, 'drop');
    setOver(false);
    const { accept, folders, what } = latest.current;
    const finish = (files: File[], handles: PersistedDirectoryHandle[]) => {
      const { taken, skipped } = splitDrop(files, accept);
      setNote(skippedNote(skipped, what));
      latest.current.onFiles(taken, { handles, skipped });
    };
    if (!folders) {
      finish(Array.from(e.dataTransfer.files ?? []), []);
      return;
    }
    // Both started inside the event: a DataTransfer is emptied once it returns.
    const handles = dropDirectoryHandles(e.dataTransfer);
    const listed = filesFromDataTransfer(e.dataTransfer);
    void Promise.all([listed, handles]).then(([files, folderHandles]) => finish(files, folderHandles));
  }, []);

  return { over, note, tell: setNote, handlers: { onDragEnter, onDragOver, onDragLeave, onDrop } };
}

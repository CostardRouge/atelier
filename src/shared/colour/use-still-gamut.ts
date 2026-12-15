import { useEffect, useState } from 'react';
import { stillGamutOf } from './still-gamut';
import type { Gamut } from './gamut';

/**
 * The gamut a still's file declares (`still-gamut.ts`), read once per file —
 * `undefined` while its head is read, null for sRGB or anything unknown.
 */
export function useStillGamut(file: File | null): Gamut | null | undefined {
  const [read, setRead] = useState<{ file: File; gamut: Gamut | null } | null>(null);
  useEffect(() => {
    if (!file) return;
    let alive = true;
    void stillGamutOf(file)
      .catch(() => null)
      .then((gamut) => {
        if (alive) setRead({ file, gamut });
      });
    return () => {
      alive = false;
    };
  }, [file]);
  if (!file) return null;
  return read && read.file === file ? read.gamut : undefined;
}

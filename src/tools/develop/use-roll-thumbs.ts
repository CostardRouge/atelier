import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';
import { getRollThumbEntries, putRollThumb } from '../../shared/develop/roll-store';
import { landThumbs, landingBatch, type LandingBatch, type ThumbLanding } from './thumb-landings';

export interface RollThumbs {
  thumbs: ReadonlyMap<string, Blob>;
  /** The latest thumbnails, for a loop that must not re-run on each landing. */
  thumbsRef: { readonly current: ReadonlyMap<string, Blob> };
  /** A write of its own (a variant wears its source's): what waits lands first, so the write reads it. */
  setThumbs: (next: SetStateAction<ReadonlyMap<string, Blob>>) => void;
  /** The aspects kept beside the stored thumbnails (`use-thumb-aspects.ts`). */
  storedAspects: ReadonlyMap<string, number>;
  /** The ids key the stored thumbnails were read for — the bake waits for it. */
  loadedFor: string | null;
  /** A thumbnail just baked: kept at once, shown with the others of its window (`thumb-landings.ts`). */
  keepThumb: (id: string, blob: Blob, aspect: number) => void;
}

/**
 * A roll's thumbnails: those kept on the device, read once per set of
 * pictures, and those baked since, landing in BATCHES — one render of the
 * editor per window rather than one per thumbnail (pass D, D6).
 */
export function useRollThumbs(pictureIds: readonly string[]): RollThumbs {
  const [thumbs, setThumbsNow] = useState<ReadonlyMap<string, Blob>>(new Map());
  const thumbsRef = useRef(thumbs);
  thumbsRef.current = thumbs;
  const [storedAspects, setStoredAspects] = useState<ReadonlyMap<string, number>>(new Map());
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const idsRef = useRef(pictureIds);
  idsRef.current = pictureIds;
  const idsKey = pictureIds.join('|');
  useEffect(() => {
    let alive = true;
    void getRollThumbEntries(idsRef.current).then((stored) => {
      if (!alive) return;
      const items = [...stored].map(([id, e]) => ({ id, blob: e.blob, aspect: e.aspect ?? 0 }));
      setThumbsNow((cur) => landThumbs(cur, new Map(), items).thumbs);
      setStoredAspects((cur) => landThumbs(new Map(), cur, items).aspects);
      setLoadedFor(idsKey);
    });
    return () => {
      alive = false;
    };
  }, [idsKey]);

  const batch = useRef<LandingBatch<ThumbLanding> | null>(null);
  batch.current ??= landingBatch<ThumbLanding>((items) => {
    setThumbsNow((cur) => landThumbs(cur, new Map(), items).thumbs);
    setStoredAspects((cur) => landThumbs(new Map(), cur, items).aspects);
  });
  useEffect(() => () => batch.current?.cancel(), []);

  const keepThumb = useCallback((id: string, blob: Blob, aspect: number) => {
    void putRollThumb(id, blob, Date.now(), aspect);
    batch.current?.push({ id, blob, aspect });
  }, []);
  const setThumbs = useCallback((next: SetStateAction<ReadonlyMap<string, Blob>>) => {
    batch.current?.flush();
    setThumbsNow(next);
  }, []);

  return { thumbs, thumbsRef, setThumbs, storedAspects, loadedFor, keepThumb };
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { makeFrameGrader } from '../../shared/lut/frame-grader';
import type { LutStack } from '../../shared/lut/use-lut-stack';
import { gradeKey } from '../../shared/lut/saved-grade';
import type { RecapDoc, RecapPicture } from '../../shared/recap/recap-doc';
import type { Drawable } from '../../shared/recap/recap-paint';
import { printAs, type PrintContext } from './recap-media';
import { context2dIn } from '../../shared/colour/canvas-gamut';
import type { GamutChoice } from '../../shared/colour/gamut';
import { getPrint, putPrint } from './recap-store';
import { picturePrintKey, pictureMaterial, printGamutOf } from '../../shared/recap/recap-raw';
import { SMALL_EDGE, smallKey, smallSize } from '../../shared/recap/recap-small';

export interface PicturesState {
  /** The still a picture draws now — its PRINT, developed and wearing the look — or null while it is not in hand. */
  still: (key: string) => Drawable | null;
  /**
   * What a STAGE shows: the print, else its small copy while the print is on its way — soft, but the picture, at
   * once. Never what an export, a poster or a frame reads: those take `still`, the print or nothing.
   */
  shown: (key: string) => Drawable | null;
  /**
   * The same picture SMALL (`recap-small.ts`), for everything drawn small — the strip of slides: a page painted 46 px
   * wide from sixty 2048 px prints, on every edit, is what made the editor heavy. Falls back to `still`.
   */
  small: (key: string) => Drawable | null;
  /** The picture's print is being fetched or made — a RAW's sensor can take a while (a download, then a decode). */
  pending: (key: string) => boolean;
  /** Prints being fetched or made. */
  loading: number;
  /** Pictures nothing can give in this visit (a local file not handed over again, another instance). */
  missing: string[];
  /** Moves whenever a picture lands — what a stage repaints on. */
  version: number;
}

/**
 * A graded copy: the grader's canvas is its own and reused, so the picture is copied out of it.
 *
 * `gamut` is the one `bmp`'s pixels are in (a sensor printed in Display P3, `PrintContext.gamut`): graded there, the
 * develop and the look keep what the print holds past sRGB. A wide print nothing grades is drawn as it is — the
 * bitmap is already right.
 */
export function gradedCopy(stack: LutStack, pic: RecapPicture, bmp: ImageBitmap, gamut: GamutChoice = null): Drawable | null {
  const develop = pic.develop ?? null;
  // Nothing to do in sRGB is nothing to do in P3 either: the identity cube a wide still would be drawn through is skipped.
  if (!stack.composeWith(develop)) return null;
  const lut = gamut === 'p3' ? stack.composeWith(develop, 'p3') : stack.composeWith(develop);
  if (!lut) return null;
  try {
    const grader = makeFrameGrader(lut, bmp.width, bmp.height, 1, [], [], stack.film);
    try {
      const out = grader.render(bmp);
      const copy = new OffscreenCanvas(bmp.width, bmp.height);
      context2dIn(copy, lut.gamut ?? null)!.drawImage(out, 0, 0);
      return { image: copy, width: bmp.width, height: bmp.height };
    } finally {
      grader.dispose();
    }
  } catch {
    // No WebGL2 here: the picture draws as shot rather than not at all.
    return null;
  }
}

/**
 * The pictures a recap SHOWS, ready to paint: each print read from the
 * device or made once (`recap-media.ts`), decoded, then graded through the
 * picture's own develop under the recap's look — the Trips and Studio rule:
 * what the author did to a photograph is part of the photograph.
 */
export function useRecapPictures(doc: RecapDoc, keys: readonly string[], ctx: PrintContext, stack: LutStack): PicturesState {
  const bitmaps = useRef(new Map<string, ImageBitmap>());
  const graded = useRef(new Map<string, { key: string; drawable: Drawable | null }>());
  // The SMALL tier: each picture a couple of hundred pixels wide, read from the device before its print (a few
  // kilobytes, decoded in a millisecond) and kept there once made — what the strip paints, and what stands in on the
  // stage while a print is on its way. `as` is the print it was cut from: a RAW moved to its sensor keeps its render's
  // small on screen until the sensor's lands.
  const smalls = useRef(new Map<string, { as: string; bmp: ImageBitmap }>());
  const gradedSmall = useRef(new Map<string, { key: string; drawable: Drawable | null }>());
  const asked = useRef(new Set<string>());
  // What is on its way, by picture — read by the strip's thumbnails; moves with `version`.
  const going = useRef(new Set<string>());
  const [missing, setMissing] = useState<string[]>([]);
  const [loading, setLoading] = useState(0);
  const [version, setVersion] = useState(0);
  const byKey = useMemo(() => new Map(doc.pictures.map((p) => [p.key, p])), [doc.pictures]);
  const byKeyRef = useRef(byKey);
  byKeyRef.current = byKey;
  const docRef = useRef(doc);
  docRef.current = doc;
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const stackRef = useRef(stack);
  stackRef.current = stack;
  // A RAW is loaded from its material and, on its sensor, its base curve (`recap-raw.ts`): a change of either is a different print.
  // On a P3 screen a sensor is printed wide (`PrintContext.gamut`): another print, under another key.
  const printGamut = ctx.gamut === 'p3' ? ('p3' as const) : null;
  const wantKeys = keys.map((k) => {
    const pic = byKey.get(k);
    return pic ? picturePrintKey(pic, doc, printGamut) : k;
  });
  // The gamut each print in hand is in — the sensor's when it was reached, the render's (sRGB) otherwise.
  const gamuts = useRef(new Map<string, GamutChoice>());
  const loadedAs = useRef(new Map<string, string>());
  const keysKey = keys.join('|');
  const wantKey = wantKeys.join('|');
  useEffect(() => {
    let changed = false;
    keys.forEach((k, i) => {
      const was = loadedAs.current.get(k);
      if (was !== undefined && was !== wantKeys[i]) {
        bitmaps.current.get(k)?.close();
        bitmaps.current.delete(k);
        gamuts.current.delete(k);
        graded.current.delete(k);
        asked.current.delete(k);
        loadedAs.current.delete(k);
        // Its small copy stays, as the other material's: a stand-in until this one's own lands.
        changed = true;
      }
    });
    if (changed) setVersion((v) => v + 1);
  }, [wantKey]);
  // A picture that was missing is asked again when a way to it arrives (a file handed over, a Winnow connected).
  const ctxKey = `${ctx.instance ?? ''}|${ctx.files.size}`;

  useEffect(() => {
    let alive = true;
    const want = keysKey ? keysKey.split('|') : [];
    const todo = want.filter((k) => !bitmaps.current.has(k) && !asked.current.has(k));
    if (!todo.length) return;
    todo.forEach((k) => {
      asked.current.add(k);
      going.current.add(k);
    });
    setLoading((n) => n + todo.length);
    // What this run counted «on the way» and has not reported yet.
    let pending = todo.length;
    let next = 0;
    // The small copies first, all of them, before any print: the strip and the stage show every picture within a
    // frame or two of opening a recap seen before, and the prints then land over them one by one.
    const smallOf = async (key: string) => {
      const pic = byKeyRef.current.get(key);
      if (!pic) return;
      const own = picturePrintKey(pic, docRef.current, ctxRef.current.gamut);
      if (smalls.current.get(key)?.as === own) return;
      // Its own, else its render's — a sensor still to be read shows the camera's render meanwhile.
      for (const as of own === key ? [own] : [own, key]) {
        const kept = await getPrint(smallKey(as)).catch(() => null);
        if (!kept) continue;
        const bmp = await createImageBitmap(kept).catch(() => null);
        if (!bmp) continue;
        // The print itself landed meanwhile, or the run was cut: it is not needed.
        if (!alive || smalls.current.get(key)?.as === own) return bmp.close();
        smalls.current.get(key)?.bmp.close();
        smalls.current.set(key, { as, bmp });
        gradedSmall.current.delete(key);
        setVersion((v) => v + 1);
        return;
      }
    };
    // A print just decoded, cut small and kept — once per print.
    const keepSmall = async (key: string, as: string, bmp: ImageBitmap, gamut: GamutChoice) => {
      const { width, height } = smallSize(bmp.width, bmp.height);
      const small = await createImageBitmap(bmp, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' });
      smalls.current.get(key)?.bmp.close();
      smalls.current.set(key, { as, bmp: small });
      gradedSmall.current.delete(key);
      if (await getPrint(smallKey(as)).catch(() => null)) return;
      const canvas = new OffscreenCanvas(width, height);
      // In its print's gamut: a wide print's small copy is a wide JPEG too, tagged by the browser.
      context2dIn(canvas, gamut)!.drawImage(small, 0, 0);
      await putPrint(smallKey(as), await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 }));
    };
    const one = async (key: string) => {
      const pic = byKeyRef.current.get(key);
      let ok = false;
      try {
        const material = pic ? pictureMaterial(pic, docRef.current) : 'render';
        // Named as the document read it when the print was ASKED: a curve picked meanwhile is another print, asked next.
        const as = pic ? picturePrintKey(pic, docRef.current, ctxRef.current.gamut) : key;
        const print = pic ? await printAs(pic, ctxRef.current, material) : null;
        const blob = print?.blob ?? null;
        if (blob) {
          const gamut = print?.material === 'sensor' && ctxRef.current.gamut === 'p3' ? ('p3' as const) : null;
          const bmp = await createImageBitmap(blob);
          if (!alive) {
            // Cut while it decoded: the next run asks again, and nothing is left open.
            bmp.close();
            return;
          }
          bitmaps.current.get(key)?.close();
          bitmaps.current.set(key, bmp);
          gamuts.current.set(key, gamut);
          loadedAs.current.set(key, as);
          ok = true;
          // Cut and kept BESIDE the landing, never before it: awaited here, eight prints reported one store write
          // late each and their renders fell into the film's first second (`check-perf recap-film`). A small that
          // cannot be made or kept changes nothing — the strip paints from the print.
          if (Math.max(bmp.width, bmp.height) > SMALL_EDGE) void keepSmall(key, as, bmp, gamut).catch(() => undefined);
        }
      } catch {
        ok = false;
      }
      if (!alive) return;
      pending -= 1;
      going.current.delete(key);
      if (!ok) asked.current.delete(key);
      setMissing((m) => (ok ? m.filter((x) => x !== key) : m.includes(key) ? m : [...m, key]));
      setLoading((n) => Math.max(0, n - 1));
      setVersion((v) => v + 1);
    };
    const worker = async () => {
      while (alive && next < todo.length) await one(todo[next++]);
    };
    void Promise.all(todo.map(smallOf)).then(() => {
      if (alive) void Promise.all(Array.from({ length: Math.min(4, todo.length) }, worker));
    });
    return () => {
      alive = false;
      for (const k of todo) going.current.delete(k);
      // A run cut mid-flight (a Winnow arriving, a material changed, a dev double mount) reports nothing more:
      // its share of the count is taken back here, else «N pictures on the way» stayed under the stage for good.
      const cut = pending;
      if (cut > 0) setLoading((n) => Math.max(0, n - cut));
      // What was asked and not landed is asked again by the next run.
      for (const k of todo) if (!bitmaps.current.has(k)) asked.current.delete(k);
    };
  }, [keysKey, ctxKey, wantKey]);

  // A different look, or a picture's develop changed: its graded copy is made again at its next draw.
  const look = `${gradeKey(doc.look ?? null)}|${stack.composed ? 'c' : '-'}|${stack.layers.length}`;
  useEffect(() => {
    setVersion((v) => v + 1);
  }, [look]);

  useEffect(
    () => () => {
      for (const b of bitmaps.current.values()) b.close();
      bitmaps.current.clear();
      gamuts.current.clear();
      for (const s of smalls.current.values()) s.bmp.close();
      smalls.current.clear();
      loadedAs.current.clear();
      // Emptied, so all of it is asked again if the editor comes back (a remount keeps the refs).
      asked.current.clear();
      going.current.clear();
      graded.current.clear();
      gradedSmall.current.clear();
    },
    [],
  );

  // ONE function while the look holds: the editor memoises its paint sources on it, and a new one per render
  // repainted every slide of the strip and re-armed the poster's encode on every render (`performance.md`).
  const drawn = useCallback(
    (key: string, bmp: ImageBitmap, cache: Map<string, { key: string; drawable: Drawable | null }>, gamut: GamutChoice): Drawable => {
      const pic = byKeyRef.current.get(key);
      const plain = { image: bmp, width: bmp.width, height: bmp.height };
      if (!pic) return plain;
      const wants = `${look}|${pic.develop ? JSON.stringify(pic.develop) : '-'}|${gamut ?? '-'}`;
      const held = cache.get(key);
      if (held && held.key === wants) return held.drawable ?? plain;
      const drawable = gradedCopy(stackRef.current, pic, bmp, gamut);
      cache.set(key, { key: wants, drawable });
      return drawable ?? plain;
    },
    // `look` keys the stack's composition; the stack itself is a fresh object per render, read through its ref.
    [look],
  );
  const small = useCallback(
    (key: string): Drawable | null => {
      const s = smalls.current.get(key);
      if (s) return drawn(key, s.bmp, gradedSmall.current, printGamutOf(s.as));
      const bmp = bitmaps.current.get(key);
      return bmp ? drawn(key, bmp, graded.current, gamuts.current.get(key) ?? null) : null;
    },
    [drawn],
  );
  const still = useCallback(
    (key: string): Drawable | null => {
      const bmp = bitmaps.current.get(key);
      return bmp ? drawn(key, bmp, graded.current, gamuts.current.get(key) ?? null) : null;
    },
    [drawn],
  );
  const shown = useCallback((key: string): Drawable | null => still(key) ?? small(key), [still, small]);
  const pending = useCallback((key: string) => going.current.has(key), []);

  return { still, shown, small, pending, loading, missing, version };
}

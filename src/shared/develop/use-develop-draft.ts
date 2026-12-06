import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LutStack } from '../lut/use-lut-stack';
import { landBaseCurve } from './base-curve';
import { DEFAULT_DEVELOP, isBlankDevelop, withoutBase, type DevelopKey, type DevelopSettings } from './develop';
import { forgetParked } from './parked';

export interface DevelopDraft {
  draft: DevelopSettings;
  /**
   * Replace every NUMBER at once — a paste, a preset, "As shot". The material
   * (`base`, `rawGain`) is kept: it is a fact about this picture's bytes, not
   * a setting a preset carries (`withoutBase`); so is the base curve, unless
   * `next` carries one of its own (`landBaseCurve`).
   */
  setDraft: (next: DevelopSettings) => void;
  /** Replace the WHOLE record, material included — what the document hands back on an undo. */
  replace: (next: DevelopSettings) => void;
  /** One slider. A slider moved while switched off comes back on at its new value. */
  set: (key: DevelopKey, value: number) => void;
  /**
   * Any other field at once — a curve, the levels. The record stopped being
   * flat numbers, and `set` is for the sliders it names.
   */
  patch: (partial: Partial<DevelopSettings>) => void;
  /** Nothing moved: what Done hands back as null. */
  asShot: boolean;
  /** The draft as the host stores it: null when it is as shot. */
  result: () => DevelopSettings | null;
}

/**
 * The numbers being dialled, before a host keeps them.
 *
 * Given a stack, the draft RIDES it (`stack.setDevelop`) while the sheet is
 * mounted, so the preview bakes through the deferred path the strength slider
 * already uses, and the host's own renderers keep reading the STORED value
 * through `composeWith` until it is written. Unmounting puts the stack back.
 * That is the shared `DevelopSheet`'s path (Trips, the Studio). Given null, the
 * draft stays HERE: the Develop tool's workbench bakes its cube itself
 * (`draft-cube.ts`), so a slider step renders the workbench and nothing above
 * it — routed through the host's stack, each step rendered the editor twice
 * and the workbench three times (pass D, D2, of `docs/develop-pass-2026-12.md`).
 *
 * `value` is read once: a host that shows another picture under a mounted
 * workbench (the Develop tool's filmstrip) remounts it with a `key` per
 * picture, so a draft never leaks from one photograph onto the next — the
 * never-inherit rule.
 */
export function useDevelopDraft(value: DevelopSettings | null, stack: LutStack | null): DevelopDraft {
  const [draft, setDraftState] = useState<DevelopSettings>(value ?? DEFAULT_DEVELOP);
  const setDevelop = stack?.setDevelop ?? null;
  useEffect(() => {
    setDevelop?.(draft);
  }, [draft, setDevelop]);
  useEffect(() => () => setDevelop?.(null), [setDevelop]);

  const setDraft = useCallback(
    (next: DevelopSettings) =>
      setDraftState((d) => ({
        ...DEFAULT_DEVELOP,
        ...next,
        base: d.base ?? null,
        rawGain: d.rawGain ?? null,
        // The camera profile is calibration, like the gain: the picture's own.
        rawProfile: d.rawProfile ?? null,
        // The base curve is kept unless the incoming numbers chose one.
        baseCurve: landBaseCurve(next.baseCurve, d.baseCurve),
        // The Auto row's memos are this picture's clicks (`auto-slots.ts`):
        // over new numbers they read edited or off, as they always have.
        auto: d.auto ?? null,
      })),
    [],
  );
  const replace = useCallback((next: DevelopSettings) => setDraftState({ ...DEFAULT_DEVELOP, ...next }), []);
  // A field WRITTEN forgets the value that waited for it (`parked.ts`): two
  // values for one field would leave its switch lying.
  const set = useCallback((key: DevelopKey, v: number) => setDraftState((d) => forgetParked({ ...d, [key]: v }, [key])), []);
  const patch = useCallback(
    (partial: Partial<DevelopSettings>) => setDraftState((d) => forgetParked({ ...d, ...partial }, Object.keys(partial))),
    [],
  );
  // "As shot" is about the NUMBERS: a RAW base with every slider at 0 is as
  // shot on its material, and the verb that zeroes the sliders has nothing to do.
  // A setting switched off is still a number kept: there is something to throw away.
  const asShot = isBlankDevelop(withoutBase(draft));
  const result = useCallback(() => (isBlankDevelop(draft) ? null : draft), [draft]);
  return { draft, setDraft, replace, set, patch, asShot, result };
}

/** What `useTold` hands beside the line: whether it is an error, and the two verbs for one. */
export interface ToldError {
  /** The line on show is an error: it stays until dismissed. */
  error: boolean;
  /** Says an error — kept until `dismiss`, or until the next line replaces it. */
  fail: (message: string) => void;
  /** Takes the line away now. */
  dismiss: () => void;
}

/**
 * What a verb, a preset or a copy just did, told for a moment and then gone —
 * one line the footer (or the tool's status) reads. An ERROR (`fail`) is not
 * gone after the moment: a fetch that failed or a profile that cannot be
 * used stays said until it is dismissed (pass E, E2 — a 2.4 s line was read
 * by nobody who looked away).
 */
export function useTold(ms = 2400): [string | null, (message: string) => void, ToldError] {
  const [line, setLine] = useState<{ text: string; error: boolean } | null>(null);
  useEffect(() => {
    if (!line || line.error) return;
    const t = window.setTimeout(() => setLine(null), ms);
    return () => window.clearTimeout(t);
  }, [line, ms]);
  const tell = useCallback((text: string) => setLine({ text, error: false }), []);
  const fail = useCallback((text: string) => setLine({ text, error: true }), []);
  const dismiss = useCallback(() => setLine(null), []);
  const extra = useMemo(() => ({ error: Boolean(line?.error), fail, dismiss }), [line?.error, fail, dismiss]);
  return [line?.text ?? null, tell, extra];
}

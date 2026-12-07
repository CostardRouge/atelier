/**
 * Switching a setting OFF and back on (`docs/slider-peek.md` §7, his pick of
 * 2026-10-24): the dot of a set slider and the eye of a group are switches,
 * the export follows what is seen, and a switched-off value waits to come
 * back.
 *
 * Hiding MOVES the value into `DevelopSettings.parked` and leaves the field
 * at its default; showing moves it back. So the ~50 readers of a develop —
 * the stage, the export, the carried edit, the making-of — draw what is seen
 * without knowing parking exists, and a switch is an ordinary write: the
 * journal, ⌘Z and the clipboard take it like any other.
 *
 * Every function returns a NEW develop and never touches the one it reads.
 *
 * Pure and DOM-free.
 */

import {
  DEFAULT_DEVELOP,
  PARKABLE_KEYS,
  cloneDevelop,
  cloneParkable,
  isDefaultParkable,
  parkableLabel,
  type DevelopSettings,
  type ParkableKey,
  type ParkedDevelop,
} from './develop';
import { straightMono } from './mixer';

/** A group of the inspector that can be switched off at once — one fold. */
export type DevelopGroupId = 'whiteBalance' | 'light' | 'tone' | 'presence' | 'curve' | 'levels' | 'mixer' | 'mono' | 'grading';

/**
 * Which fields each fold holds, in the column's order (lab L2, 2026-12-07):
 * ONE white balance — a RAW's kelvin and the relative pair every picture has —
 * then the light, the tone, and Presence, which took Saturation and Vibrance
 * when the Colour section went. Presence's other three bars live in the
 * detail record and switch one by one (`render/detail.ts`).
 */
export const DEVELOP_GROUPS: ReadonlyArray<{ id: DevelopGroupId; keys: readonly ParkableKey[] }> = [
  { id: 'whiteBalance', keys: ['rawWb', 'temperature', 'tint'] },
  { id: 'light', keys: ['exposure', 'brightness', 'contrast'] },
  { id: 'tone', keys: ['highlights', 'shadows', 'whites', 'blacks'] },
  { id: 'presence', keys: ['saturation', 'vibrance'] },
  { id: 'mixer', keys: ['mixer'] },
  { id: 'mono', keys: ['mono'] },
  { id: 'curve', keys: ['curves'] },
  { id: 'levels', keys: ['levels'] },
  { id: 'grading', keys: ['grading'] },
];

/** The fields of one group. */
export function groupKeys(id: DevelopGroupId): readonly ParkableKey[] {
  return DEVELOP_GROUPS.find((g) => g.id === id)?.keys ?? [];
}

/** The live field departs from its default — it draws something. */
export function isLive(d: DevelopSettings | null | undefined, key: ParkableKey): boolean {
  return Boolean(d) && !isDefaultParkable(key, d![key]);
}

/** The field is switched off: a value waits to come back. */
export function isParked(d: DevelopSettings | null | undefined, key: ParkableKey): boolean {
  return Boolean(d?.parked) && !isDefaultParkable(key, d!.parked![key]);
}

/** The field holds work, drawn or switched off — what a switch is shown on. */
export function isSet(d: DevelopSettings | null | undefined, key: ParkableKey): boolean {
  return isLive(d, key) || isParked(d, key);
}

/** Every field switched off, in the panels' order. */
export function parkedKeys(d: DevelopSettings | null | undefined): ParkableKey[] {
  return PARKABLE_KEYS.filter((k) => isParked(d, k));
}

/**
 * A group's switch: `none` when nothing in it is set (no switch to draw),
 * `off` when everything set in it is switched off, `on` when everything set
 * is drawn, `mixed` otherwise.
 */
export function groupState(d: DevelopSettings | null | undefined, id: DevelopGroupId): 'none' | 'on' | 'off' | 'mixed' {
  const set = groupKeys(id).filter((k) => isSet(d, k));
  if (set.length === 0) return 'none';
  const off = set.filter((k) => isParked(d, k)).length;
  return off === 0 ? 'on' : off === set.length ? 'off' : 'mixed';
}

/** Writes `parked` back, dropping the field when nothing waits. */
function withParked(d: DevelopSettings, parked: Record<string, unknown>): DevelopSettings {
  if (Object.keys(parked).length > 0) d.parked = parked as ParkedDevelop;
  else delete d.parked;
  return d;
}

/** The fields' live values move aside; a field at its default has nothing to move. */
export function park(d: DevelopSettings | null | undefined, keys: readonly ParkableKey[]): DevelopSettings {
  const out = cloneDevelop(d);
  const parked: Record<string, unknown> = { ...(out.parked ?? {}) };
  const live = out as unknown as Record<string, unknown>;
  for (const k of keys) {
    if (!isLive(out, k)) continue;
    parked[k] = cloneParkable(k, out[k]);
    live[k] = DEFAULT_DEVELOP[k] ?? null;
  }
  return withParked(out, parked);
}

/**
 * The fields come back. Showing is asked for the value that waited, so it
 * wins over whatever the live field holds.
 */
export function unpark(d: DevelopSettings | null | undefined, keys: readonly ParkableKey[]): DevelopSettings {
  const out = cloneDevelop(d);
  const parked: Record<string, unknown> = { ...(out.parked ?? {}) };
  const live = out as unknown as Record<string, unknown>;
  for (const k of keys) {
    if (!isParked(out, k)) continue;
    live[k] = parked[k];
    delete parked[k];
  }
  return withParked(out, parked);
}

/** A slider's switch: off when it draws, on when it waits. */
export function toggleKey(d: DevelopSettings | null | undefined, key: ParkableKey): DevelopSettings {
  return isParked(d, key) ? unpark(d, [key]) : park(d, [key]);
}

/** A group's switch: everything set comes back when all of it is off, else all of it goes off. */
export function toggleGroup(d: DevelopSettings | null | undefined, id: DevelopGroupId): DevelopSettings {
  const keys = groupKeys(id);
  return groupState(d, id) === 'off' ? unpark(d, keys) : park(d, keys);
}

/**
 * A value WRITTEN to a field — a slider moved, Auto, a typed number. Moving
 * a switched-off slider brings it back at the new value, so what waited is
 * dropped: two values for one field would leave the switch lying.
 */
export function writeLive<K extends ParkableKey>(d: DevelopSettings | null | undefined, key: K, value: DevelopSettings[K]): DevelopSettings {
  const out = cloneDevelop(d);
  out[key] = value;
  if (!out.parked) return out;
  const parked: Record<string, unknown> = { ...out.parked };
  delete parked[key];
  return withParked(out, parked);
}

/** Show only these fields: every other one that is set goes off, these come back. */
export function showOnly(d: DevelopSettings | null | undefined, keys: readonly ParkableKey[]): DevelopSettings {
  const keep = new Set(keys);
  return unpark(
    park(
      d,
      PARKABLE_KEYS.filter((k) => !keep.has(k)),
    ),
    keys,
  );
}

/** Swap what is drawn and what waits, among the fields that hold work. */
export function invertParked(d: DevelopSettings | null | undefined): DevelopSettings {
  const off = parkedKeys(d);
  const on = PARKABLE_KEYS.filter((k) => isLive(d, k) && !off.includes(k));
  return park(unpark(d, off), on);
}

/**
 * Exactly these fields switched off, the rest drawn — how a "back" restores
 * the set a Show only or an Invert replaced.
 */
export function restoreParked(d: DevelopSettings | null | undefined, keys: readonly ParkableKey[]): DevelopSettings {
  const want = new Set(keys);
  return park(
    unpark(
      d,
      parkedKeys(d).filter((k) => !want.has(k)),
    ),
    keys,
  );
}

/** Every field drawn again. */
export function unparkAll(d: DevelopSettings | null | undefined): DevelopSettings {
  return unpark(d, parkedKeys(d));
}

/** What is SEEN, without what waits — what a preset keeps. */
export function withoutParked(d: DevelopSettings): DevelopSettings {
  const out = cloneDevelop(d);
  delete out.parked;
  return out;
}

/**
 * The value a field's control SHOWS: what waits when it is switched off — a
 * greyed bar keeps its number, a dimmed curve its points — else the live one.
 */
export function shownOf<K extends ParkableKey>(d: DevelopSettings | null | undefined, key: K): DevelopSettings[K] {
  if (!d) return DEFAULT_DEVELOP[key];
  return isParked(d, key) ? (d.parked![key] as DevelopSettings[K]) : d[key];
}

/**
 * The fields WRITTEN by an edit forget what waited for them — the cheap form
 * of `writeLive` for a draft's every drag step: the same object back when
 * nothing of them was parked, never a deep copy.
 */
export function forgetParked(d: DevelopSettings, keys: readonly string[]): DevelopSettings {
  const parked = d.parked;
  if (!parked || !keys.some((k) => k in parked)) return d;
  const rest: Record<string, unknown> = { ...parked };
  for (const k of keys) delete rest[k];
  const out = { ...d };
  return withParked(out, rest);
}

/** A fold's switch, as the inspector draws it: absent while nothing in the fold is set. */
export interface FoldSwitch {
  /** The group it switches — what its menu acts on. */
  id: DevelopGroupId;
  state: 'on' | 'off' | 'mixed';
  onSwitch: () => void;
}

/** The switch of fold `id` over `d`, writing through `write`; undefined when it has nothing to switch. */
export function foldSwitch(
  d: DevelopSettings | null | undefined,
  id: DevelopGroupId,
  write: ((next: DevelopSettings) => void) | undefined,
): FoldSwitch | undefined {
  if (!write) return undefined;
  const state = groupState(d, id);
  return state === 'none' ? undefined : { id, state, onSwitch: () => write(toggleGroup(d, id)) };
}

// --- the menu (P3): reset · hide · show only · invert ------------------------

/** What a menu acts on: one field (a slider) or one fold, with the name the screen gives it. */
export type ParkTarget = { kind: 'key'; key: ParkableKey; name: string } | { kind: 'group'; id: DevelopGroupId; name: string };

/** The fields a target holds. */
export function targetKeys(t: ParkTarget): readonly ParkableKey[] {
  return t.kind === 'key' ? [t.key] : groupKeys(t.id);
}

/** A target as one string — what a step remembers it by. */
export function targetId(t: ParkTarget): string {
  return t.kind === 'key' ? `k:${t.key}` : `g:${t.id}`;
}

/**
 * One way BACK, kept in memory while the picture is open: a Show only or an
 * Invert remembers the set it replaced (`prior`) and the one it made
 * (`made`), so "Show the others again" restores exactly what was there —
 * one step per press, a stack costing what the last one alone would.
 */
export interface ParkedStep {
  label: string;
  /** The target a Show only was asked for; null for an Invert. */
  target: string | null;
  prior: ParkableKey[];
  made: ParkableKey[];
}

export type ParkedVerb = 'reset' | 'toggle' | 'only' | 'back' | 'invert';

export interface ParkedMenuItem {
  verb: ParkedVerb;
  label: string;
  disabled: boolean;
}

const sameKeys = (a: readonly ParkableKey[], b: readonly ParkableKey[]) => a.length === b.length && a.every((k) => b.includes(k));

/** The last step still stands: nothing was switched since it was made. */
export function stepStands(d: DevelopSettings | null | undefined, step: ParkedStep | undefined): boolean {
  return Boolean(step) && sameKeys(parkedKeys(d), step!.made);
}

/** The target is shown ALONE by the last step, untouched since. */
export function isShownOnly(d: DevelopSettings | null | undefined, t: ParkTarget, top: ParkedStep | undefined): boolean {
  return stepStands(d, top) && top!.target === targetId(t);
}

/**
 * The menu of a slider or a fold, in his order (lab 2): Reset, Hide or Show,
 * Show only — which reads "Show the others again" while it stands —, then
 * Invert once something is off. No Reset all: the header's Reset to as shot
 * is that verb, and it belongs nowhere near a Hide.
 */
export function parkedMenu(d: DevelopSettings | null | undefined, t: ParkTarget, top: ParkedStep | undefined): ParkedMenuItem[] {
  const keys = targetKeys(t);
  const set = keys.some((k) => isSet(d, k));
  const off = t.kind === 'key' ? isParked(d, t.key) : groupState(d, t.id) === 'off';
  const items: ParkedMenuItem[] = [
    { verb: 'reset', label: `Reset ${t.name}`, disabled: !set },
    { verb: 'toggle', label: `${off ? 'Show' : 'Hide'} ${t.name}`, disabled: !set },
    isShownOnly(d, t, top)
      ? { verb: 'back', label: 'Show the others again', disabled: false }
      : { verb: 'only', label: `Show only ${t.name}`, disabled: !set },
  ];
  if (parkedKeys(d).length > 0) items.push({ verb: 'invert', label: 'Invert hidden', disabled: false });
  return items;
}

/** What a verb does: the develop to write, and the step to remember or to drop. */
export interface ParkedOutcome {
  next: DevelopSettings;
  push?: ParkedStep;
  pop?: true;
}

/** The develop with these fields back at their default — switched-off values thrown away too. */
export function resetKeys(d: DevelopSettings | null | undefined, keys: readonly ParkableKey[]): DevelopSettings {
  let out = cloneDevelop(d);
  for (const k of keys) {
    // Resetting the B&W MIX keeps the picture black and white: the mix goes
    // straight, the treatment stays (the inline « Reset mix » it replaces).
    const back = k === 'mono' && out.mono ? straightMono() : (DEFAULT_DEVELOP[k] ?? null);
    out = writeLive(out, k, back as never);
  }
  return out;
}

/** Carry out one verb of the menu. `back` needs the step it undoes. */
export function applyParkedVerb(
  d: DevelopSettings | null | undefined,
  t: ParkTarget,
  verb: ParkedVerb,
  top: ParkedStep | undefined,
): ParkedOutcome {
  const keys = targetKeys(t);
  const prior = parkedKeys(d);
  switch (verb) {
    case 'reset':
      return { next: resetKeys(d, keys) };
    case 'toggle':
      return { next: t.kind === 'key' ? toggleKey(d, t.key) : toggleGroup(d, t.id) };
    case 'only': {
      const next = showOnly(d, keys);
      return { next, push: { label: `Only ${t.name}`, target: targetId(t), prior, made: parkedKeys(next) } };
    }
    case 'back':
      return top ? { next: restoreParked(d, top.prior), pop: true } : { next: cloneDevelop(d) };
    case 'invert': {
      const next = invertParked(d);
      return { next, push: { label: 'Invert', target: null, prior, made: parkedKeys(next) } };
    }
  }
}

// --- the pill (P4): what is off, named, each a way back ---------------------

/** A fold's name on screen — the inspector's own titles. */
export const GROUP_TITLES: Readonly<Record<DevelopGroupId, string>> = {
  whiteBalance: 'White balance',
  light: 'Light',
  tone: 'Tone',
  presence: 'Presence',
  curve: 'Curve',
  levels: 'Levels',
  mixer: 'Colour mixer',
  mono: 'B&W mix',
  grading: 'Colour grading',
};

/** A field's name on screen, capitalised as a slider's label is. */
export function parkableTitle(key: ParkableKey): string {
  const words = parkableLabel(key);
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** One chip of the pill: a name, and the fields a tap on it brings back. */
export interface HiddenChip {
  id: string;
  label: string;
  group: boolean;
  keys: ParkableKey[];
}

/**
 * What is switched off, as the pill names it: a fold of several sliders whose
 * every set one is off reads as the FOLD ("Presence"), the rest one chip per
 * field, in the column's order.
 */
export function hiddenChips(d: DevelopSettings | null | undefined): HiddenChip[] {
  const out: HiddenChip[] = [];
  for (const g of DEVELOP_GROUPS) {
    const off = g.keys.filter((k) => isParked(d, k));
    if (off.length === 0) continue;
    if (g.keys.length > 1 && groupState(d, g.id) === 'off' && off.length > 1) {
      out.push({ id: `g:${g.id}`, label: GROUP_TITLES[g.id], group: true, keys: off });
      continue;
    }
    // A field that IS its fold (the curve, a RAW's kelvin balance) reads as the fold; a slider reads as itself.
    for (const k of off) out.push({ id: `k:${k}`, label: g.keys.length > 1 && k !== 'rawWb' ? parkableTitle(k) : GROUP_TITLES[g.id], group: false, keys: [k] });
  }
  return out;
}

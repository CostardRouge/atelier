/**
 * Auto's AMOUNT — one dose for every lit verb (lab L1, his yes 2026-12-07:
 * https://claude.ai/artifact/PP5oUnCrijAE1vtfqUmEfp, «je suis OK pour mettre
 * le amount dans le menu», so it lives in the Auto ▾ menu, face B's place,
 * with face A's rules).
 *
 * A verb's memo already knows its fields before the click (0 %) and Auto's
 * answer (100 %); the Amount writes every slider of a lit verb at its share
 * of the way, up to 150 %. Past 100 % the dosed answer is checked on the
 * picture again and held back to the strongest share that stays inside
 * Auto's clip budget, never under Auto's own answer. A verb a hand moved
 * since (`edited`) is no longer the Amount's to move; a verb at 60 % is still
 * ON — the dose rides its memo (`AutoMemo.dose`), so its switch reads lit.
 *
 * The last Amount chosen is this DEVICE's next one: the next click of Auto,
 * and *Auto on each*, start at it. Pure but for that preference.
 */
import { cloneLevels } from './curves';
import type { DevelopSettings } from './develop';
import {
  AUTO_SLOT,
  SLOT_FIELDS,
  heldValues,
  slotMemoState,
  type AutoDose,
  type AutoMemos,
  type AutoSlot,
  type SlotValues,
} from './auto-slots';
import { localPref } from '../ui/local-pref';

export const AUTO_AMOUNT_MIN = 0;
export const AUTO_AMOUNT_MAX = 1.5;
/** Auto's answer as it gave it: the new Auto is held back already (his pick, 100 % rather than the 65 % of before). */
export const AUTO_AMOUNT_DEFAULT = 1;
/** The slider's step, 5 %. */
const AMOUNT_STEP = 0.05;

/** An Amount brought to the slider's range and step. */
export function clampAmount(amount: number): number {
  if (!Number.isFinite(amount)) return AUTO_AMOUNT_DEFAULT;
  const stepped = Math.round(amount / AMOUNT_STEP) * AMOUNT_STEP;
  return Math.round(Math.max(AUTO_AMOUNT_MIN, Math.min(AUTO_AMOUNT_MAX, stepped)) * 100) / 100;
}

type SlotKey = keyof SlotValues;

function stepOf(key: SlotKey): number {
  return key === 'exposure' ? 0.05 : 1;
}

function reachOf(key: SlotKey): number {
  return key === 'exposure' ? 3 : 100;
}

/**
 * A slot's fields at `amount` of the way from `before` to `after`, each on its
 * slider's step and inside its range. Levels do not interpolate: anything
 * above 0 % carries the answer's (Auto tone clears them).
 */
export function dosedSlot(slot: AutoSlot, before: SlotValues, after: SlotValues, amount: number): SlotValues {
  const out: SlotValues = {};
  for (const k of SLOT_FIELDS[slot] as readonly SlotKey[]) {
    if (!(k in after)) continue;
    if (k === 'levels') {
      out.levels = cloneLevels(amount > 0 ? after.levels : before.levels);
      continue;
    }
    const from = before[k] ?? 0;
    const to = after[k] ?? 0;
    const step = stepOf(k);
    const reach = reachOf(k);
    const v = Math.round((from + (to - from) * amount) / step) * step;
    const r = Math.round(Math.max(-reach, Math.min(reach, v)) * 100) / 100;
    out[k] = r === 0 ? 0 : r;
  }
  return out;
}

/** Whether a slot's dosed values stay inside Auto's clip budget (`auto-develop.ts`'s check); absent, everything passes. */
export type DoseCheck = (slot: AutoSlot, values: SlotValues) => boolean;

/**
 * The dose a memo carries at `amount` — none at 100 %. Past 100 %, with a
 * check, the share is brought down in 5 % steps until it passes, never under
 * Auto's own answer, and the dose says it was held.
 */
export function doseAt(slot: AutoSlot, before: SlotValues, after: SlotValues, amount: number, check?: DoseCheck): AutoDose | undefined {
  const asked = clampAmount(amount);
  if (asked === 1) return undefined;
  let share = asked;
  let values = dosedSlot(slot, before, after, share);
  if (asked > 1 && check) {
    while (share > 1 && !check(slot, values)) {
      share = Math.round((share - AMOUNT_STEP) * 100) / 100;
      values = share > 1 ? dosedSlot(slot, before, after, share) : dosedSlot(slot, before, after, 1);
    }
    if (share < asked) return { amount: asked, values, held: true };
  }
  return { amount: asked, values };
}

const SLOTS: readonly AutoSlot[] = ['tone', 'balance', 'bands'];

/** The Amount the lit verbs are at, or null when none is lit (no Amount to show). The first lit slot's says it. */
export function amountOf(memos: AutoMemos | null | undefined, develop: DevelopSettings): number | null {
  if (!memos) return null;
  for (const slot of SLOTS) {
    const memo = memos[slot];
    if (memo && slotMemoState(memo, develop) === 'on') return memo.dose?.amount ?? 1;
  }
  return null;
}

/** Whether a lit slot's dose was held back past 100 %. */
export function doseHeld(memos: AutoMemos | null | undefined, slot: AutoSlot, develop: DevelopSettings): boolean {
  const memo = memos?.[slot];
  return Boolean(memo?.dose?.held && slotMemoState(memo, develop) === 'on');
}

/**
 * Every LIT verb at `amount`: the memos with their new doses, and the patch
 * of the fields that move — one write, so one step of the host's history.
 * A verb moved by hand since, turned off, or that changed nothing is left.
 */
export function setAmount(
  memos: AutoMemos,
  develop: DevelopSettings,
  amount: number,
  check?: DoseCheck,
): { memos: AutoMemos; patch: SlotValues } {
  const next: AutoMemos = { ...memos };
  let patch: SlotValues = {};
  for (const slot of SLOTS) {
    const memo = memos[slot];
    if (!memo || AUTO_SLOT[memo.verb] !== slot || slotMemoState(memo, develop) !== 'on') continue;
    const dose = doseAt(slot, memo.before, memo.after, amount, check);
    const lit = { ...memo };
    if (dose) lit.dose = dose;
    else delete lit.dose;
    next[slot] = lit;
    patch = { ...patch, ...heldValues(lit) };
  }
  return { memos: next, patch };
}

/** `60 %` — the Amount as the menu and the bar's summary say it. */
export function amountText(amount: number): string {
  return `${Math.round(amount * 100)} %`;
}

/** This device's Amount for the next click of Auto: the last one chosen (lab L1, question 5). */
export const autoAmountPref = localPref<number>(
  'atelier.develop.autoAmount',
  (raw) => (raw === null ? AUTO_AMOUNT_DEFAULT : clampAmount(Number(raw))),
  (amount) => (amount === AUTO_AMOUNT_DEFAULT ? null : String(amount)),
);

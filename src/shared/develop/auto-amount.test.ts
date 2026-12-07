import { describe, expect, it } from 'vitest';
import { amountOf, clampAmount, doseAt, doseHeld, dosedSlot, setAmount } from './auto-amount';
import { autoState, heldValues, normaliseAutoMemos, recordAuto, revertAuto, sameAutoMemos, type AutoMemos, type SlotValues } from './auto-slots';
import { DEFAULT_DEVELOP, type DevelopSettings } from './develop';
import { withinClipBudget } from './auto-develop';

const TONE: SlotValues = { levels: null, exposure: 0.6, contrast: 20, whites: 30, blacks: -10 };

/** A click of Auto tone at `amount`, as `useAutoMemory.apply` writes it. */
function pressTone(d: DevelopSettings, amount = 1, check?: Parameters<typeof doseAt>[4]) {
  const memos = recordAuto(d.auto ?? {}, 'tone', d, TONE, (before, after) => doseAt('tone', before, after, amount, check));
  return { ...d, ...heldValues(memos.tone!), auto: memos };
}

describe('auto amount', () => {
  it('doses each slider between before and the answer, on its step', () => {
    const before: SlotValues = { levels: null, exposure: 0, contrast: 0, whites: 0, blacks: 0 };
    expect(dosedSlot('tone', before, TONE, 0.5)).toEqual({ levels: null, exposure: 0.3, contrast: 10, whites: 15, blacks: -5 });
    expect(dosedSlot('tone', before, TONE, 0)).toEqual(before);
    expect(dosedSlot('tone', before, TONE, 1.5)).toEqual({ levels: null, exposure: 0.9, contrast: 30, whites: 45, blacks: -15 });
  });

  it('keeps the range and the step of the slider', () => {
    expect(clampAmount(2)).toBe(1.5);
    expect(clampAmount(-1)).toBe(0);
    expect(clampAmount(0.62)).toBe(0.6);
    expect(clampAmount(Number.NaN)).toBe(1);
  });

  it('carries no dose at 100 %', () => {
    const d = pressTone({ ...DEFAULT_DEVELOP });
    expect(d.auto?.tone?.dose).toBeUndefined();
    expect(d.exposure).toBe(0.6);
    expect(amountOf(d.auto, d)).toBe(1);
  });

  it('writes a click at the device Amount, and its switch reads ON', () => {
    const d = pressTone({ ...DEFAULT_DEVELOP }, 0.6);
    expect(d.contrast).toBe(12);
    expect(autoState(d.auto!, 'tone', d)).toBe('on');
    expect(amountOf(d.auto, d)).toBe(0.6);
  });

  it('moves every lit verb at once, in one patch', () => {
    let d = pressTone({ ...DEFAULT_DEVELOP });
    const bands = recordAuto(d.auto!, 'bands', d, { shadows: 20, highlights: -40 });
    d = { ...d, shadows: 20, highlights: -40, auto: bands };
    const { memos, patch } = setAmount(d.auto!, d, 0.5);
    expect(patch).toMatchObject({ exposure: 0.3, contrast: 10, shadows: 10, highlights: -20 });
    const next = { ...d, ...patch, auto: memos };
    expect(autoState(memos, 'tone', next)).toBe('on');
    expect(autoState(memos, 'bands', next)).toBe('on');
  });

  it('stays lit at 0 %, so the Amount does not vanish under the hand', () => {
    const d = pressTone({ ...DEFAULT_DEVELOP });
    const { memos, patch } = setAmount(d.auto!, d, 0);
    const next = { ...d, ...patch, auto: memos };
    expect(next.exposure).toBe(0);
    expect(autoState(memos, 'tone', next)).toBe('on');
    expect(amountOf(memos, next)).toBe(0);
  });

  it('leaves a verb a hand moved since', () => {
    const d = { ...pressTone({ ...DEFAULT_DEVELOP }), exposure: 1 };
    const { patch } = setAmount(d.auto!, d, 0.5);
    expect(patch).toEqual({});
    expect(amountOf(d.auto, d)).toBeNull();
  });

  it('turns a dosed verb off back to before', () => {
    const d = pressTone({ ...DEFAULT_DEVELOP, exposure: 0.2 }, 0.5);
    const { patch, state } = revertAuto(d.auto!, 'tone', d);
    expect(state).toBe('on');
    expect(patch?.exposure).toBe(0.2);
  });

  it('holds a dose past 100 % back to what passes the check, never under the answer', () => {
    // A check that refuses anything over contrast 24: 150 % asks 30, 120 % gives 24.
    const check = (_slot: unknown, v: SlotValues) => (v.contrast ?? 0) <= 24;
    const d = pressTone({ ...DEFAULT_DEVELOP }, 1.5, check);
    expect(d.contrast).toBe(24);
    expect(d.auto?.tone?.dose).toMatchObject({ amount: 1.5, held: true });
    expect(doseHeld(d.auto, 'tone', d)).toBe(true);
    // Refusing everything past the answer lands on the answer itself.
    const none = pressTone({ ...DEFAULT_DEVELOP }, 1.5, () => false);
    expect(none.contrast).toBe(20);
    expect(none.auto?.tone?.dose?.held).toBe(true);
  });

  it('does not check under 100 %', () => {
    const d = pressTone({ ...DEFAULT_DEVELOP }, 0.5, () => false);
    expect(d.contrast).toBe(10);
    expect(d.auto?.tone?.dose?.held).toBeUndefined();
  });

  it('keeps a dose through a stored develop', () => {
    const d = pressTone({ ...DEFAULT_DEVELOP }, 0.6);
    const back = normaliseAutoMemos(JSON.parse(JSON.stringify(d.auto))) as AutoMemos;
    expect(back.tone?.dose).toEqual(d.auto?.tone?.dose);
    expect(sameAutoMemos(back, d.auto)).toBe(true);
    const other = setAmount(d.auto!, d, 0.8).memos;
    expect(sameAutoMemos(other, d.auto)).toBe(false);
  });

  it('checks a dose on the picture: a bright sample burns at +3 EV, not at +0', () => {
    const sample = new Uint8Array(300).fill(200);
    expect(withinClipBudget(sample, { ...DEFAULT_DEVELOP }, { exposure: 0 })).toBe(true);
    expect(withinClipBudget(sample, { ...DEFAULT_DEVELOP }, { exposure: 3 })).toBe(false);
    // A field the patch leaves out keeps the picture's own.
    expect(withinClipBudget(sample, { ...DEFAULT_DEVELOP, exposure: 3 }, { contrast: undefined })).toBe(false);
  });
});

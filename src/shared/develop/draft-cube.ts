/**
 * Which develop the Develop tool's stage cube is baked with, on this render.
 *
 * The workbench composes its cube from its own draft (`stack.composeWith`)
 * rather than pushing the draft up into the host's stack: a slider step is
 * then ONE render of the workbench, where routing it through `RollEditor`'s
 * stack rendered the editor twice and the workbench three times (pass D, D2,
 * of `docs/develop-pass-2026-12.md`).
 *
 * Only a develop with a TAIL (the mixer, mono, colour grading) is baked into
 * the lattice, which re-walks it — tens of milliseconds — so only then is the
 * bake deferred, the urgent render keeping the cube it has. Without a tail the
 * develop rides as the cube's head over a lattice baked once
 * (`render-core.md`, «A lattice with no develop TAIL is baked once»): a
 * lookup, done in the same render, so the picture follows the bar.
 *
 * Pure.
 */

import type { DevelopSettings } from './develop';
import { isDefaultTail } from './develop-head';

/**
 * What the workbench hands `useDeferredValue`: the develop when its tail must
 * be baked, else null — so a head-only step schedules no deferred render.
 */
export function tailToDefer(now: DevelopSettings): DevelopSettings | null {
  return isDefaultTail(now) ? null : now;
}

/**
 * The develop to bake now: the draft itself when it has no tail; the deferred
 * one when it has (the draft until a first deferred value exists).
 */
export function cubeDevelop(now: DevelopSettings, deferredTail: DevelopSettings | null): DevelopSettings {
  return isDefaultTail(now) ? now : (deferredTail ?? now);
}

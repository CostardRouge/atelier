/**
 * SPACE HELD is the hand on a picture being looked at — Photoshop's and
 * Lightroom's grammar: hold Space, drag with the primary button to move a
 * zoomed picture, release to give the press back to whatever tool is armed
 * (pass B4 of `docs/develop-pass-2026-12.md`).
 *
 * Only on a STILL. On a clip Space is the transport (`frontend.md`, «Space
 * belongs to the transport»), and the middle button is the hand there. The
 * surface says which (`usePictureZoom`'s `spaceHand`), and this module only
 * reads the keys: whether a press takes the hand, whether a release gives it
 * back. A control the KEYBOARD is on keeps its Space (`targetOwnsSpace`), a
 * modified Space is somebody else's, and a held key's repeats are absorbed
 * so the page never scrolls under the hand. A window that loses the focus
 * mid-hold never hears the release: the caller lets go on `blur`.
 *
 * Pure and DOM-free: the hook feeds it plain records (`describeSpaceKey`).
 */

import { describeKeyTarget, targetOwnsSpace, type KeyTarget } from '../media/transport-keys';

export interface SpaceKeyPress {
  key: string;
  code: string;
  repeat: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  target: KeyTarget | null;
}

/** A DOM event as the record above — spelled out: a spread copies none of its getters. */
export function describeSpaceKey(e: KeyboardEvent): SpaceKeyPress {
  return {
    key: e.key,
    code: e.code,
    repeat: e.repeat,
    altKey: e.altKey,
    ctrlKey: e.ctrlKey,
    metaKey: e.metaKey,
    shiftKey: e.shiftKey,
    target: describeKeyTarget(e.target),
  };
}

export function isSpaceKey(press: Pick<SpaceKeyPress, 'key' | 'code'>): boolean {
  return press.code === 'Space' || press.key === ' ';
}

/**
 * The hand's state for one surface. `down` answers whether the press is the
 * hand's (the caller prevents its default — no scroll, no button pressed);
 * `up` whether a release let the hand go; `blur` lets it go whatever happened.
 */
export class SpaceHand {
  private on = false;

  get held(): boolean {
    return this.on;
  }

  /** A keydown. `still`: the surface shows a still and wants the hand. */
  down(press: SpaceKeyPress, still: boolean): boolean {
    if (!isSpaceKey(press)) return false;
    // Already held: every repeat is ours, or the page scrolls under the hand.
    if (this.on) return true;
    if (!still || press.repeat) return false;
    if (press.altKey || press.ctrlKey || press.metaKey || press.shiftKey) return false;
    if (targetOwnsSpace(press.target)) return false;
    this.on = true;
    return true;
  }

  /** A keyup: true when it let the hand go (the caller prevents its default: no button activates). */
  up(press: Pick<SpaceKeyPress, 'key' | 'code'>): boolean {
    if (!this.on || !isSpaceKey(press)) return false;
    this.on = false;
    return true;
  }

  /** The window lost the focus, or the surface stopped wanting the hand. */
  release(): boolean {
    const was = this.on;
    this.on = false;
    return was;
  }
}

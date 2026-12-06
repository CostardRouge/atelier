import { describe, expect, it } from 'vitest';
import { SpaceHand, type SpaceKeyPress } from './space-hand';

const space = (extra: Partial<SpaceKeyPress> = {}): SpaceKeyPress => ({
  key: ' ',
  code: 'Space',
  repeat: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  target: null,
  ...extra,
});

describe('SpaceHand', () => {
  it('takes the hand on a still and gives it back on the release', () => {
    const h = new SpaceHand();
    expect(h.down(space(), true)).toBe(true);
    expect(h.held).toBe(true);
    expect(h.down(space({ repeat: true }), true)).toBe(true);
    expect(h.up(space())).toBe(true);
    expect(h.held).toBe(false);
  });

  it('leaves Space to the transport on a clip', () => {
    const h = new SpaceHand();
    expect(h.down(space(), false)).toBe(false);
    expect(h.held).toBe(false);
  });

  it('leaves a modified Space, another key and a control the keyboard is on alone', () => {
    const h = new SpaceHand();
    expect(h.down(space({ shiftKey: true }), true)).toBe(false);
    expect(h.down(space({ metaKey: true }), true)).toBe(false);
    expect(h.down(space({ key: 'a', code: 'KeyA' }), true)).toBe(false);
    expect(h.down(space({ target: { tagName: 'INPUT', isContentEditable: false, role: null, inputType: 'text' } }), true)).toBe(false);
    expect(h.down(space({ target: { tagName: 'BUTTON', isContentEditable: false, role: null, focusedByKeyboard: true } }), true)).toBe(false);
  });

  it('takes Space over a button a click left focused', () => {
    const h = new SpaceHand();
    expect(h.down(space({ target: { tagName: 'BUTTON', isContentEditable: false, role: null, focusedByKeyboard: false } }), true)).toBe(true);
  });

  it('does not start on a repeat it never saw begin, and lets go on a blur', () => {
    const h = new SpaceHand();
    expect(h.down(space({ repeat: true }), true)).toBe(false);
    h.down(space(), true);
    expect(h.release()).toBe(true);
    expect(h.held).toBe(false);
    expect(h.up(space())).toBe(false);
  });
});

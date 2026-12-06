import { describe, expect, it } from 'vitest';
import { ARROW_PAN_PX, ARROW_PAN_STRIDE_PX, zoomChord, zoomKeyAction, type ZoomKeyPress } from './zoom-keys';

const press = (key: string, extra: Partial<ZoomKeyPress> = {}): ZoomKeyPress => ({
  key,
  defaultPrevented: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  target: null,
  ...extra,
});
const field = { tagName: 'INPUT', isContentEditable: false, role: null, inputType: 'text' };

describe('zoomKeyAction', () => {
  it('toggles on Z, fitted or zoomed, either case', () => {
    expect(zoomKeyAction(press('z'), false)).toEqual({ kind: 'toggle' });
    expect(zoomKeyAction(press('Z'), true)).toEqual({ kind: 'toggle' });
  });

  it('pans a zoomed view with the arrows, the picture following the key, Shift a stride', () => {
    expect(zoomKeyAction(press('ArrowLeft'), true)).toEqual({ kind: 'pan', dx: ARROW_PAN_PX, dy: 0 });
    expect(zoomKeyAction(press('ArrowDown', { shiftKey: true }), true)).toEqual({
      kind: 'pan',
      dx: 0,
      dy: -ARROW_PAN_STRIDE_PX,
    });
  });

  it('leaves the arrows alone at the fit — a surface with another use for them keeps it', () => {
    expect(zoomKeyAction(press('ArrowRight'), false)).toBeNull();
  });

  it('stands down in a text field and under a modifier', () => {
    expect(zoomKeyAction(press('z', { target: field }), true)).toBeNull();
    expect(zoomKeyAction(press('z', { metaKey: true }), true)).toBeNull();
    expect(zoomKeyAction(press('ArrowLeft', { altKey: true }), true)).toBeNull();
    expect(zoomKeyAction(press('ArrowLeft', { defaultPrevented: true }), true)).toBeNull();
  });
});

describe('zoomChord — ⌘/Ctrl = − 0 1', () => {
  const chord = (key: string, extra: Partial<ZoomKeyPress> = {}) => zoomChord({ ...press(key, { metaKey: true }), ...extra });

  it('reads the four chords, with ⌘ or Ctrl', () => {
    expect(chord('=')).toBe('in');
    expect(chord('+')).toBe('in');
    expect(chord('-')).toBe('out');
    expect(chord('0')).toBe('fit');
    expect(chord('1')).toBe('one');
    expect(zoomChord(press('=', { ctrlKey: true }))).toBe('in');
  });

  it('reads the physical key: an AZERTY’s shifted digits, the numeric pad', () => {
    expect(chord('à', { code: 'Digit0' })).toBe('fit');
    expect(chord('&', { code: 'Digit1' })).toBe('one');
    expect(chord('+', { code: 'NumpadAdd' })).toBe('in');
  });

  it('is never a bare key, an ⌥ chord or another digit', () => {
    expect(zoomChord(press('='))).toBe(null);
    expect(chord('=', { altKey: true })).toBe(null);
    expect(chord('2', { code: 'Digit2' })).toBe(null);
  });
});


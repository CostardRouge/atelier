import { describe, expect, it } from 'vitest';
import { DEFAULT_DEVELOP } from './develop';
import {
  CLIP_TABS,
  WORKBENCH_TABS,
  editorKeyAction,
  openAfterRemoval,
  openAfterRemovals,
  pictureAfterRestore,
  openPictureId,
  pictureRange,
  sameDevelop,
  selectionAfterClick,
  stepPicture,
  workbenchTabsFor,
  type EditorKeyPress,
  type SelectionModifiers,
} from './roll-editor';

const strip = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const wideStrip = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];

const mods = (over: Partial<SelectionModifiers>): SelectionModifiers => ({
  shiftKey: false,
  metaKey: false,
  ctrlKey: false,
  ...over,
});

const press = (over: Partial<EditorKeyPress>): EditorKeyPress => ({
  key: '',
  repeat: false,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  targetTypes: false,
  hasSelection: false,
  ...over,
});

describe('which picture is open', () => {
  it('takes the route when it names a picture on the roll, else the first', () => {
    expect(openPictureId(strip, 'b')).toBe('b');
    expect(openPictureId(strip, 'gone')).toBe('a');
    expect(openPictureId(strip, null)).toBe('a');
    expect(openPictureId([], 'a')).toBeNull();
  });

  it('steps along the strip and stops at its ends', () => {
    expect(stepPicture(strip, 'a', 1)).toBe('b');
    expect(stepPicture(strip, 'c', 1)).toBe('c');
    expect(stepPicture(strip, 'a', -1)).toBe('a');
    expect(stepPicture(strip, null, 1)).toBe('b');
    expect(stepPicture([], 'a', 1)).toBeNull();
  });

  it('steps over an ignored picture, and hands on from one opened by a click', () => {
    const roll = [{ id: 'a' }, { id: 'x', ignored: true }, { id: 'y', ignored: true }, { id: 'b' }, { id: 'z', ignored: true }];
    const skip = (p: { ignored?: boolean }) => Boolean(p.ignored);
    expect(stepPicture(roll, 'a', 1, skip)).toBe('b');
    expect(stepPicture(roll, 'b', -1, skip)).toBe('a');
    // Nothing further that way: it stays.
    expect(stepPicture(roll, 'b', 1, skip)).toBe('b');
    // Opened by hand, an ignored picture lets the arrows go on to the next live one.
    expect(stepPicture(roll, 'x', 1, skip)).toBe('b');
    expect(stepPicture(roll, 'y', -1, skip)).toBe('a');
  });

  it('opens the picture that takes the removed one’s place', () => {
    expect(openAfterRemoval(strip, 'a', 'b')).toBe('b');
    expect(openAfterRemoval(strip, 'b', 'b')).toBe('c');
    expect(openAfterRemoval(strip, 'c', 'c')).toBe('b');
    expect(openAfterRemoval([{ id: 'a' }], 'a', 'a')).toBeNull();
  });
});

describe('sameDevelop', () => {
  it('reads null and an untouched set as the same', () => {
    expect(sameDevelop(null, { ...DEFAULT_DEVELOP })).toBe(true);
    expect(sameDevelop({ ...DEFAULT_DEVELOP, exposure: 0.5 }, { ...DEFAULT_DEVELOP, exposure: 0.5 })).toBe(true);
    expect(sameDevelop({ ...DEFAULT_DEVELOP, exposure: 0.5 }, null)).toBe(false);
  });
});

describe('openAfterRemovals', () => {
  it('keeps the open picture unless it leaves, then takes the next survivor, else the last', () => {
    expect(openAfterRemovals(wideStrip, ['a', 'c'], 'b')).toBe('b');
    expect(openAfterRemovals(wideStrip, ['b', 'c'], 'b')).toBe('d');
    expect(openAfterRemovals(wideStrip, ['c', 'd'], 'd')).toBe('b');
    expect(openAfterRemovals(wideStrip, ['a', 'b', 'c', 'd'], 'a')).toBeNull();
    expect(openAfterRemovals(wideStrip, ['a'], null)).toBeNull();
  });
});

describe('editorKeyAction', () => {
  it('reads ↑ / ↓ as a step across the rows, held too, and leaves them to a field', () => {
    expect(editorKeyAction(press({ key: 'ArrowUp' }))).toBe('row-up');
    expect(editorKeyAction(press({ key: 'ArrowDown', repeat: true }))).toBe('row-down');
    expect(editorKeyAction(press({ key: 'ArrowDown', targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'ArrowUp', shiftKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'ArrowUp', altKey: true }))).toBeNull();
  });

  it('carries the open picture along the band on ⌥← / ⌥→, and leaves every other ⌥ chord alone', () => {
    expect(editorKeyAction(press({ key: 'ArrowLeft', altKey: true }))).toBe('move-earlier');
    expect(editorKeyAction(press({ key: 'ArrowRight', altKey: true, repeat: true }))).toBe('move-later');
    expect(editorKeyAction(press({ key: 'ArrowRight', altKey: true, shiftKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'ArrowRight', altKey: true, metaKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'ArrowLeft', altKey: true, targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'c', altKey: true }))).toBeNull();
  });

  it('maps the editor keys', () => {
    expect(editorKeyAction(press({ key: 'ArrowLeft' }))).toBe('previous');
    expect(editorKeyAction(press({ key: 'ArrowRight', repeat: true }))).toBe('next');
    expect(editorKeyAction(press({ key: '\\' }))).toBe('hold');
    expect(editorKeyAction(press({ key: 'z' }))).toBe('zoom');
    expect(editorKeyAction(press({ key: 'c', metaKey: true }))).toBe('copy');
    expect(editorKeyAction(press({ key: 'V', ctrlKey: true }))).toBe('paste');
  });

  it('maps the delivery keys off the Layers tab: P sends ↔ holds, U back to the rule, M ignores', () => {
    expect(editorKeyAction(press({ key: 'p' }))).toBe('deliver');
    expect(editorKeyAction(press({ key: 'U' }))).toBe('deliver-auto');
    expect(editorKeyAction(press({ key: 'm' }))).toBe('ignore');
    expect(editorKeyAction(press({ key: 'p', repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'm', targetTypes: true }))).toBeNull();
  });

  it("makes a variant on ⌘' — Lightroom's virtual copy — once per press, never while typing", () => {
    expect(editorKeyAction(press({ key: "'", metaKey: true }))).toBe('variant');
    expect(editorKeyAction(press({ key: "'", ctrlKey: true }))).toBe('variant');
    expect(editorKeyAction(press({ key: "'", metaKey: true, repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: "'", metaKey: true, targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: "'" }))).toBeNull();
  });

  it('copies and pastes on ⌘C / ⌘V alone — ⌘⇧C is a browser\'s (Arc copies the URL), ⇧⌘V opens the Sync door', () => {
    expect(editorKeyAction(press({ key: 'C', metaKey: true, shiftKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'v', ctrlKey: true, shiftKey: true }))).toBe('sync');
    expect(editorKeyAction(press({ key: 'V', metaKey: true, shiftKey: true }))).toBe('sync');
    expect(editorKeyAction(press({ key: 'V', metaKey: true, shiftKey: true, repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'V', metaKey: true, shiftKey: true, targetTakesText: true, targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'c', metaKey: true, hasSelection: true }))).toBeNull();
  });

  it('keeps ⌘C / ⌘V on a slider a click left focused, and yields them to a text field', () => {
    // The slider is what every adjustment leaves focused: it moves a value
    // (`targetTypes`) but holds no text, so the chord is still the editor's.
    const onSlider = { targetTypes: true, targetTakesText: false };
    expect(editorKeyAction(press({ key: 'c', metaKey: true, ...onSlider }))).toBe('copy');
    expect(editorKeyAction(press({ key: 'v', metaKey: true, ...onSlider }))).toBe('paste');
    // ...while its letters and arrows stay the slider's.
    expect(editorKeyAction(press({ key: 'ArrowLeft', ...onSlider }))).toBeNull();
    expect(editorKeyAction(press({ key: 'a', ...onSlider }))).toBeNull();
    expect(editorKeyAction(press({ key: 'c', metaKey: true, targetTypes: true, targetTakesText: true }))).toBeNull();
    // A caller that does not say keeps the old, wider rule.
    expect(editorKeyAction(press({ key: 'c', metaKey: true, targetTypes: true }))).toBeNull();
  });

  it('yields to a field, a selection, a held key and other chords', () => {
    expect(editorKeyAction(press({ key: 'ArrowLeft', targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'c', metaKey: true, hasSelection: true }))).toBeNull();
    expect(editorKeyAction(press({ key: '\\', repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'z', metaKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'ArrowRight', shiftKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'x', metaKey: true, shiftKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'q' }))).toBeNull();
  });

  it('on the Layers tab, steps the mask view on O and turns Pick on K — P, M and U stay the delivery’s', () => {
    const layers = { layersTab: true };
    expect(editorKeyAction(press({ key: 'o', ...layers }))).toBe('mask');
    expect(editorKeyAction(press({ key: 'O', ...layers }))).toBe('mask');
    expect(editorKeyAction(press({ key: 'k', ...layers }))).toBe('pick');
    expect(editorKeyAction(press({ key: 'p', ...layers }))).toBe('deliver');
    expect(editorKeyAction(press({ key: 'm', ...layers }))).toBe('ignore');
    expect(editorKeyAction(press({ key: 'u', ...layers }))).toBe('deliver-auto');
    // Off the Layers tab there is no mask: O and K say nothing.
    expect(editorKeyAction(press({ key: 'o' }))).toBeNull();
    expect(editorKeyAction(press({ key: 'k' }))).toBeNull();
    // A slider or a field keeps its letters.
    expect(editorKeyAction(press({ key: 'o', targetTypes: true, ...layers }))).toBeNull();
    expect(editorKeyAction(press({ key: 'k', repeat: true, ...layers }))).toBeNull();
  });

  it('runs Auto on ⇧A, once per press, and leaves a bare A to the Adjust tab', () => {
    expect(editorKeyAction(press({ key: 'A', shiftKey: true }))).toBe('auto');
    expect(editorKeyAction(press({ key: 'A', shiftKey: true, repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'a' }))).toEqual({ tab: 'adjust' });
    expect(editorKeyAction(press({ key: 'A', shiftKey: true, targetTypes: true }))).toBeNull();
  });

  it('removes the selection on Delete or Backspace and lets go on Escape, never from a field', () => {
    expect(editorKeyAction(press({ key: 'Delete' }))).toBe('remove');
    expect(editorKeyAction(press({ key: 'Backspace' }))).toBe('remove');
    expect(editorKeyAction(press({ key: 'Backspace', targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'Backspace', repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'Escape' }))).toBe('escape');
    expect(editorKeyAction(press({ key: 'Escape', metaKey: true }))).toBeNull();
  });

  it('turns the band’s selection on S, and ⌘A takes every shown picture only while it is on', () => {
    expect(editorKeyAction(press({ key: 's' }))).toBe('select');
    expect(editorKeyAction(press({ key: 'S' }))).toBe('select');
    expect(editorKeyAction(press({ key: 's', repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 's', targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'a', metaKey: true, selecting: true }))).toBe('select-all');
    expect(editorKeyAction(press({ key: 'A', ctrlKey: true, selecting: true }))).toBe('select-all');
    expect(editorKeyAction(press({ key: 'a', metaKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'a', metaKey: true, selecting: true, repeat: true }))).toBeNull();
    // A bare A is still the Adjust tab's.
    expect(editorKeyAction(press({ key: 'a', selecting: true }))).toEqual({ tab: 'adjust' });
  });

  it('folds the band on B, opens the sheet on G and steps the thumbnails on - and =, never from a field', () => {
    expect(editorKeyAction(press({ key: 'b' }))).toBe('band');
    expect(editorKeyAction(press({ key: 'B' }))).toBe('band');
    expect(editorKeyAction(press({ key: 'g' }))).toBe('sheet');
    expect(editorKeyAction(press({ key: 'G', repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'f' }))).toBe('focus');
    expect(editorKeyAction(press({ key: 'F', targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: '-' }))).toBe('thumbs-smaller');
    expect(editorKeyAction(press({ key: '=' }))).toBe('thumbs-larger');
    expect(editorKeyAction(press({ key: '+' }))).toBe('thumbs-larger');
    expect(editorKeyAction(press({ key: '-', repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: '=', targetTypes: true }))).toBeNull();
    // ⌘− is the stage's zoom out (`zoomChord`), never the thumbnails'.
    expect(editorKeyAction(press({ key: '-', metaKey: true }))).toEqual({ zoom: 'out' });
  });

  it('zooms the stage on ⌘/Ctrl = − 0 1 — the page never — and yields them to a text field', () => {
    expect(editorKeyAction(press({ key: '=', metaKey: true }))).toEqual({ zoom: 'in' });
    expect(editorKeyAction(press({ key: '+', ctrlKey: true, shiftKey: true }))).toEqual({ zoom: 'in' });
    expect(editorKeyAction(press({ key: '0', metaKey: true }))).toEqual({ zoom: 'fit' });
    expect(editorKeyAction(press({ key: '1', metaKey: true }))).toEqual({ zoom: 'one' });
    // An AZERTY digit row: the key is `à`, the physical key Digit0.
    expect(editorKeyAction(press({ key: 'à', code: 'Digit0', metaKey: true }))).toEqual({ zoom: 'fit' });
    // A slider a click left focused does not keep them; a text field does.
    expect(editorKeyAction(press({ key: '=', metaKey: true, targetTypes: true, targetTakesText: false }))).toEqual({ zoom: 'in' });
    expect(editorKeyAction(press({ key: '=', metaKey: true, targetTypes: true, targetTakesText: true }))).toBeNull();
    expect(editorKeyAction(press({ key: '=', metaKey: true, altKey: true }))).toBeNull();
  });

  it('opens the shortcuts on H and the facts on I', () => {
    expect(editorKeyAction(press({ key: 'h' }))).toBe('help');
    expect(editorKeyAction(press({ key: 'H' }))).toBe('help');
    expect(editorKeyAction(press({ key: 'i' }))).toBe('facts');
    expect(editorKeyAction(press({ key: 'I' }))).toBe('facts');
  });

  it('paints the clipping on J, the letter Lightroom uses, and not while a field types', () => {
    expect(editorKeyAction(press({ key: 'j' }))).toBe('clipping');
    expect(editorKeyAction(press({ key: 'J' }))).toBe('clipping');
    expect(editorKeyAction(press({ key: 'j', repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'j', targetTypes: true }))).toBeNull();
  });

  it('flips black and white on V, and leaves ⌘V to the paste', () => {
    expect(editorKeyAction(press({ key: 'v' }))).toBe('mono');
    expect(editorKeyAction(press({ key: 'V' }))).toBe('mono');
    expect(editorKeyAction(press({ key: 'v', metaKey: true }))).toBe('paste');
    expect(editorKeyAction(press({ key: 'v', repeat: true }))).toBeNull();
  });

  it('answers `?` although it is a shifted key — every other shift chord is not ours', () => {
    // On most layouts `?` cannot be pressed WITHOUT shift, so the blanket
    // refusal would have made the help key unreachable.
    expect(editorKeyAction(press({ key: '?', shiftKey: true }))).toBe('help');
    expect(editorKeyAction(press({ key: '?' }))).toBe('help');
    expect(editorKeyAction(press({ key: '?', repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: '?', targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: '?', metaKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'h', shiftKey: true }))).toBeNull();
  });

  it('turns the A/B divider on and off on `/`, shifted or not (⇧: on a Mac AZERTY)', () => {
    expect(editorKeyAction(press({ key: '/' }))).toBe('compare');
    expect(editorKeyAction(press({ key: '/', shiftKey: true }))).toBe('compare');
    expect(editorKeyAction(press({ key: '/', repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: '/', targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: '/', metaKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: '/', altKey: true }))).toBeNull();
    // `?` is ⇧/ on QWERTY: the key's MEANING decides, so it stays the help.
    expect(editorKeyAction(press({ key: '?', shiftKey: true }))).toBe('help');
  });

  it('crops to the view on ⇧C, and a bare C still opens the crop', () => {
    expect(editorKeyAction(press({ key: 'C', shiftKey: true }))).toBe('crop-view');
    expect(editorKeyAction(press({ key: 'c', shiftKey: true }))).toBe('crop-view');
    expect(editorKeyAction(press({ key: 'C', shiftKey: true, repeat: true }))).toBeNull();
    // With ⌘ it is nobody's — never the crop.
    expect(editorKeyAction(press({ key: 'C', shiftKey: true, metaKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'C', shiftKey: true, targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'c' }))).toEqual({ tab: 'crop' });
  });

  it('levels on ⇧L, and a bare L still opens the layers', () => {
    expect(editorKeyAction(press({ key: 'L', shiftKey: true }))).toBe('level');
    expect(editorKeyAction(press({ key: 'l', shiftKey: true }))).toBe('level');
    expect(editorKeyAction(press({ key: 'L', shiftKey: true, repeat: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'L', shiftKey: true, metaKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'l' }))).toEqual({ tab: 'layers' });
  });

  it('opens each tab on its own initial', () => {
    expect(editorKeyAction(press({ key: 'a' }))).toEqual({ tab: 'adjust' });
    expect(editorKeyAction(press({ key: 'A' }))).toEqual({ tab: 'adjust' });
    expect(editorKeyAction(press({ key: 'd' }))).toEqual({ tab: 'detail' });
    expect(editorKeyAction(press({ key: 'l' }))).toEqual({ tab: 'layers' });
    expect(editorKeyAction(press({ key: 'c' }))).toEqual({ tab: 'crop' });
    expect(editorKeyAction(press({ key: 'e' }))).toEqual({ tab: 'export' });
    expect(editorKeyAction(press({ key: 'x' }))).toBe('swap');
    expect(editorKeyAction(press({ key: 'X' }))).toBe('swap');
    expect(editorKeyAction(press({ key: 'r' }))).toBeNull();
    expect(editorKeyAction(press({ key: 'a', targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'd', repeat: true }))).toBeNull();
  });

  it('keeps ⌘C for the copy, so a bare C can open the crop', () => {
    expect(editorKeyAction(press({ key: 'c', metaKey: true }))).toBe('copy');
    expect(editorKeyAction(press({ key: 'c' }))).toEqual({ tab: 'crop' });
  });
});

describe('pictureRange', () => {
  it('spans the strip between two ids, whichever comes first', () => {
    expect(pictureRange(wideStrip, 'a', 'c')).toEqual(['a', 'b', 'c']);
    expect(pictureRange(wideStrip, 'c', 'a')).toEqual(['a', 'b', 'c']);
    expect(pictureRange(wideStrip, 'b', 'b')).toEqual(['b']);
  });

  it('reads an id off the roll as just the other end', () => {
    expect(pictureRange(wideStrip, 'gone', 'b')).toEqual(['b']);
  });
});

describe('selectionAfterClick', () => {
  it('replaces the selection with the range from the anchor on Shift, without moving the anchor', () => {
    const first = selectionAfterClick(wideStrip, new Set(), 'a', 'c', mods({ shiftKey: true }));
    expect(first).toEqual(new Set(['a', 'b', 'c']));
    // A second Shift-click from the SAME anchor replaces, it does not accumulate.
    const second = selectionAfterClick(wideStrip, first, 'a', 'b', mods({ shiftKey: true }));
    expect(second).toEqual(new Set(['a', 'b']));
  });

  it('toggles one picture in place on ⌘/Ctrl-click, keeping the rest', () => {
    const withB = selectionAfterClick(wideStrip, new Set(['a']), 'a', 'b', mods({ metaKey: true }));
    expect(withB).toEqual(new Set(['a', 'b']));
    const withoutA = selectionAfterClick(wideStrip, withB, 'b', 'a', mods({ ctrlKey: true }));
    expect(withoutA).toEqual(new Set(['b']));
  });

  it('leaves the selection alone on a plain click — that is the caller’s open, not a selection click', () => {
    const selected = new Set(['a', 'b']);
    expect(selectionAfterClick(wideStrip, selected, 'a', 'c', mods({}))).toBe(selected);
  });
});

describe('pictureAfterRestore', () => {
  const a = { id: 'a' };
  const b = { id: 'b' };
  const c = { id: 'c' };
  it('opens the picture an undo changed when it is not the one on screen', () => {
    const b2 = { id: 'b' };
    expect(pictureAfterRestore([a, b, c], [a, b2, c], 'c')).toBe('b');
  });
  it('stays when the open picture is among the changed, or when no picture changed', () => {
    const a2 = { id: 'a' };
    const b2 = { id: 'b' };
    expect(pictureAfterRestore([a, b, c], [a2, b2, c], 'a')).toBeNull();
    expect(pictureAfterRestore([a, b, c], [a, b, c], 'c')).toBeNull();
  });
  it('opens a picture an undo brought back, and the first changed of an Apply-to', () => {
    expect(pictureAfterRestore([a, c], [a, b, c], 'c')).toBe('b');
    const b2 = { id: 'b' };
    const c2 = { id: 'c' };
    expect(pictureAfterRestore([a, b, c], [a, b2, c2], 'a')).toBe('b');
  });
});

describe('workbenchTabsFor', () => {
  it('gives a photograph every tab and a clip its three — Adjust, Crop and Export', () => {
    expect(workbenchTabsFor(false)).toBe(WORKBENCH_TABS);
    expect(workbenchTabsFor(true).map((t) => t.id)).toEqual(['adjust', 'crop', 'export']);
    expect(workbenchTabsFor(true).map((t) => t.id)).toEqual(CLIP_TABS);
  });
});

describe('W — the grey picker of White balance', () => {
  it('arms it from any tab, never while typing, never with a chord', () => {
    expect(editorKeyAction(press({ key: 'w' }))).toBe('grey');
    expect(editorKeyAction(press({ key: 'W' }))).toBe('grey');
    expect(editorKeyAction(press({ key: 'w', layersTab: true }))).toBe('grey');
    expect(editorKeyAction(press({ key: 'w', targetTypes: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'w', metaKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'W', shiftKey: true }))).toBeNull();
    expect(editorKeyAction(press({ key: 'w', repeat: true }))).toBeNull();
  });
});

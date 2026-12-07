import type { ShortcutGroup } from '../ui/shortcut-rows';

/**
 * Every key and gesture the Develop editor answers that one cannot SEE — the
 * sheet behind `H` (`DevelopShortcuts.tsx`), as six groups in the order of a
 * pass over a roll: move, zoom, compare, edit, select and send, mask and
 * repair (lab L4, his yes of 2026-12-06).
 *
 * The rules a new row obeys, held by the spec beside this file: a group of at
 * most nine rows, an effect of at most eight words, one key one meaning. A
 * control that is on screen is NOT listed (the zoom pill, the divider's
 * handle, the band's handle, its menu and filter, a repair ring's click): its
 * tooltip, its cursor or its menu says it. A row a finger can do carries its
 * `touch` form — the Gestures face of the sheet is made of those alone, so a
 * touch form is written only for what a finger REALLY does (a double tap does
 * not zoom: `stage-double-click.ts`).
 */
export const DEVELOP_SHORTCUTS: readonly ShortcutGroup[] = [
  {
    title: 'Move',
    rows: [
      { keys: '[←] [→]', what: 'previous · next picture' },
      { keys: '[↑] [↓]', what: 'row above · below, on a grid' },
      { keys: '[A] [D] [L] [C] [E]', what: 'the five tabs, by initial' },
      { keys: '[G]', what: 'contact sheet' },
      { keys: '[F]', what: 'focus: the picture alone' },
      { keys: '[B]', what: 'fold the band' },
      { keys: '[−] [=]', what: 'thumbnails smaller · larger' },
      { keys: '[H] [?]', what: 'this sheet' },
    ],
  },
  {
    title: 'Zoom',
    rows: [
      { keys: 'wheel · pinch', what: 'zoom at the pointer', touch: { keys: 'pinch', what: 'zoom at the fingers' } },
      { keys: 'double-click', what: 'fit ↔ 100 %' },
      { keys: '[⌘] [0] · [⌘] [1]', what: 'fit · 100 %' },
      { keys: '[⌘] [=] · [⌘] [−]', what: 'closer · further' },
      { keys: '[Z]', what: 'fit ↔ 100 %' },
      { keys: '[Space] drag', what: 'the hand, on a still' },
      { keys: 'drag', what: 'pan, when zoomed', touch: { keys: 'drag', what: 'pan, when zoomed' } },
      { keys: '[⇧] wheel', what: 'pan sideways' },
      { keys: '[⇧] [C]', what: 'crop to what you see' },
    ],
  },
  {
    title: 'Compare',
    rows: [
      { keys: '[\\]', what: 'hold: as shot' },
      { keys: 'press and hold', what: 'as shot, under a finger', touch: { keys: 'press and hold', what: 'as shot' } },
      { keys: '[/]', what: 'divider on · off' },
      { keys: 'drag', what: 'wipe, at the fit', touch: { keys: 'drag', what: 'wipe, at the fit' } },
      { keys: 'double-click divider', what: 'divider back to the middle', touch: { keys: 'double-tap divider', what: 'back to the middle' } },
      { keys: 'swipe', what: 'previous · next, divider off', touch: { keys: 'swipe', what: 'previous · next, divider off' } },
      { keys: '[I]', what: 'facts over the picture' },
      { keys: '[J]', what: 'paint what is clipped' },
      { keys: '[Space]', what: 'play · pause, on a clip' },
    ],
  },
  {
    title: 'Edit',
    rows: [
      { keys: '[⇧] [A]', what: 'Auto' },
      { keys: '[W]', what: 'pick grey' },
      { keys: '[V]', what: 'black and white ↔ colour' },
      { keys: '[⇧] [L]', what: 'level the picture' },
      { keys: '[X]', what: 'crop portrait ↔ landscape' },
      { keys: '[⌘] [C] · [⌘] [V]', what: 'copy · paste the edits' },
      { keys: '[⇧] [⌘] [V]', what: 'Sync…' },
      { keys: "[⌘] [']", what: 'a variant of this picture' },
      { keys: '[⌘] [Z] · [⇧] [⌘] [Z]', what: 'undo · redo' },
    ],
  },
  {
    title: 'Select and send',
    rows: [
      { keys: '[S]', what: 'selection on · off' },
      { keys: '[⇧] / [⌘] click', what: 'a range · one more' },
      { keys: 'hold a cell', what: 'select, under a finger', touch: { keys: 'hold a cell', what: 'select it' } },
      { keys: '[⌘] [A]', what: 'every picture shown' },
      { keys: '[P]', what: 'send ↔ hold back' },
      { keys: '[U]', what: 'back to the roll’s rule' },
      { keys: '[M]', what: 'ignore ↔ bring back' },
      { keys: 'right-click a cell', what: 'the picture’s menu', touch: { keys: '⋯ on a cell', what: 'the picture’s menu' } },
      { keys: '[Esc]', what: 'leave the mode you are in' },
    ],
  },
  {
    title: 'Masks and repair',
    rows: [
      { keys: '[K]', what: 'pick · paint · place' },
      { keys: '[O]', what: 'mask: hidden · outline · fill' },
      { keys: 'click', what: 'add a point · place a patch', touch: { keys: 'tap', what: 'add a point · place a patch' } },
      { keys: '[⌥] click', what: 'take a part out' },
      { keys: 'click a pin', what: 'remove that point', touch: { keys: 'tap a pin', what: 'remove that point' } },
      { keys: '[⌥] [↑] · [⌥] [↓]', what: 'layer up · down' },
      { keys: 'drag a solid ring', what: 'move the patch', touch: { keys: 'drag a solid ring', what: 'move the patch' } },
      { keys: 'drag a dashed ring', what: 'move its source', touch: { keys: 'drag a dashed ring', what: 'move its source' } },
      { keys: '[⌫]', what: 'remove the edited patch' },
    ],
  },
];

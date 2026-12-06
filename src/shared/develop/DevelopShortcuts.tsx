import ShortcutsSheet, { type ShortcutGroup } from '../ui/ShortcutsSheet';

/**
 * Every key and gesture the develop editor answers.
 *
 * It USED to be a legend along the bottom of the roll editor, under the
 * photograph — six shortcuts as one grey sentence that wrapped to three lines
 * on a narrow screen and was read exactly once. A legend nobody reads still
 * costs the picture its room, so it moved behind `H` (or `?`, or the `?` verb
 * in the stage bar), where it can say MORE than it ever did as a sentence: the
 * gestures belong here too.
 */
const GROUPS: readonly ShortcutGroup[] = [
  {
    title: 'Moving about',
    rows: [
      { keys: '← / →', what: 'the picture before or after this one' },
      { keys: '↑ / ↓', what: 'on a grid, the picture above or below' },
      { keys: 'Z', what: 'closer, or back to the fit' },
      { keys: '⌘ = · ⌘ − · ⌘ 0 · ⌘ 1', what: 'zoom in, out, to the fit, to 100 % (Ctrl off a Mac)' },
      { keys: 'wheel · pinch', what: 'zoom about the pointer, to 4000 %; two fingers or the middle button pan' },
      { keys: 'drag', what: 'pan, once the picture is zoomed' },
      { keys: 'Space held', what: 'on a photograph, the hand: drag pans over any tool' },
      { keys: 'swipe', what: 'at the fit, A/B off: the next or previous picture' },
      { keys: 'double-click', what: 'fit ↔ 100 % about the pointer, no tool armed' },
      { keys: 'the % pill', what: 'fit, 1:1, and how magnified pixels are drawn' },
    ],
  },
  {
    title: 'Judging it',
    rows: [
      { keys: '\\', what: 'hold to see the picture as shot' },
      { keys: 'hold still', what: 'press the picture still: as shot until you lift' },
      { keys: 'Space', what: 'on a clip, play and pause' },
      { keys: 'drag', what: 'at the fit, wipe before ↔ after; ⌥ passes the stops' },
      { keys: 'double-click', what: 'the divider back in the middle' },
      { keys: 'the divider’s handle', what: 'wipe at any zoom' },
      { keys: '/ · the A/B pill', what: 'the before/after divider on or off' },
      { keys: 'I', what: 'the facts over the picture' },
      { keys: 'V', what: 'black and white ↔ colour' },
      { keys: 'J · ◤ ◥', what: 'paint what is clipped on the picture' },
    ],
  },
  {
    title: 'Working',
    rows: [
      { keys: 'A · D · L · C · E', what: 'the tabs — Adjust, Detail, Layers, Crop, Export' },
      { keys: 'X', what: 'on the Crop tab, the zone’s portrait ↔ landscape' },
      { keys: '⇧A', what: 'Auto on; pressed again, off' },
      { keys: '⇧L', what: 'level the picture from any tab; again, undone' },
      { keys: '⇧C · the crop pill', what: 'zoomed in, crop to what the screen shows' },
      { keys: '⌘/Ctrl C · V', what: 'copy this picture’s edits; paste here or on the selection' },
      { keys: '⌘/Ctrl \'', what: 'a variant: the same file, its own edits' },
      { keys: '⌘/Ctrl Z', what: 'undo — and ⇧ to put it back' },
      { keys: 'K', what: 'Layers tab: Pick, Paint or Place on and off' },
      { keys: 'O · the ◌ in the bar', what: 'Layers tab: the mask hidden, outlined or filled' },
      { keys: 'tap', what: 'with Pick on, add a point to the subject' },
      { keys: '⌥-tap · − Remove', what: 'with Pick on, take a part out' },
      { keys: 'tap a pin', what: 'take that point off again — it shows ×' },
      { keys: '⌥↑ / ⌥↓', what: 'move a layer up or down the stack' },
      { keys: 'S · Select', what: 'select several pictures; S, Done or Esc leaves' },
      { keys: '⇧ / ⌘-click', what: 'add a range or one more picture to the selection' },
      { keys: 'hold a finger on a cell', what: 'on a phone, the selection on with that picture' },
      { keys: '⌘/Ctrl A', what: 'with the selection on, every picture the band shows' },
      { keys: 'P', what: 'send this picture ↔ hold it back' },
      { keys: 'U', what: 'back to the roll’s rule' },
      { keys: 'M', what: 'ignore this picture ↔ bring it back' },
      { keys: '⋯ on a cell · right-click', what: 'the picture’s verbs' },
      { keys: 'drag the band’s handle', what: 'the band taller, shorter or folded' },
      { keys: 'B', what: 'fold the band ↔ unfold it' },
      { keys: '⋯ on the band', what: 'where the band sits on this screen' },
      { keys: 'G · ▦', what: 'the contact sheet: the whole roll, large' },
      { keys: 'F · ⤢', what: 'focus: the picture alone; F or Esc back' },
      { keys: '− · =', what: 'the band’s thumbnails smaller or larger' },
      { keys: 'the band’s filter', what: 'which pictures the band shows' },
    ],
  },
  {
    title: 'Repairing',
    rows: [
      { keys: 'tap', what: 'with Repair on, place a patch' },
      { keys: 'drag from the spot', what: 'aim where the patch borrows from' },
      { keys: 'drag a solid ring', what: 'move that patch, its source going with it' },
      { keys: 'click a solid ring', what: 'take that patch off — the cursor shows −' },
      { keys: 'drag a dashed ring', what: 'move where that patch borrows from' },
      { keys: 'click a dashed ring', what: 'edit that patch' },
      { keys: '⌫ · Esc', what: 'take the edited patch off · let go of it' },
      { keys: 'tap a dotted ring', what: 'heal a spot Find spots proposed' },
    ],
  },
];

/**
 * The shortcuts, as a sheet over the editor (`ShortcutsSheet`, the suite's
 * form). Closed by Escape, by its button, or by the same `H` that opened it
 * (the host's key handler).
 */
export default function DevelopShortcuts({ onClose }: { onClose: () => void }) {
  return (
    <ShortcutsSheet
      groups={GROUPS}
      onClose={onClose}
      foot="A field or a slider keeps its own keys."
    />
  );
}

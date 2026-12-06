import { describe, expect, it } from 'vitest';
import { gestureGroups, hasGestures, isApplePlatform, keyParts, keysSpoken, platformKeys, wordCount, type ShortcutGroup } from './shortcut-rows';

describe('keyParts', () => {
  it('draws each bracket as a cap and writes what is between', () => {
    expect(keyParts('[⌘] [0] · [⌘] [1]')).toEqual([{ cap: '⌘' }, { cap: '0' }, { text: '·' }, { cap: '⌘' }, { cap: '1' }]);
    expect(keyParts('[Space] drag')).toEqual([{ cap: 'Space' }, { text: 'drag' }]);
  });

  it('writes a gesture with no cap as it is', () => {
    expect(keyParts('double-click')).toEqual([{ text: 'double-click' }]);
    expect(keyParts('← / →')).toEqual([{ text: '← / →' }]);
  });

  it('takes a backslash and an apostrophe as caps', () => {
    expect(keyParts('[\\]')).toEqual([{ cap: '\\' }]);
    expect(keyParts("[⌘] [']")).toEqual([{ cap: '⌘' }, { cap: "'" }]);
  });

  it('draws the bracket keys themselves', () => {
    expect(keyParts('[⇧] wheel · [[] []]')).toEqual([{ cap: '⇧' }, { text: 'wheel ·' }, { cap: '[' }, { cap: ']' }]);
  });

  it('writes an unclosed bracket as words', () => {
    expect(keyParts('⇧ wheel · [')).toEqual([{ text: '⇧ wheel · [' }]);
  });
});

describe('keysSpoken', () => {
  it('reads the caps without their brackets', () => {
    expect(keysSpoken('[⇧] [⌘] [Z]')).toBe('⇧ ⌘ Z');
    expect(keysSpoken('[⇧] / [⌘] click')).toBe('⇧ / ⌘ click');
  });
});

describe('platformKeys', () => {
  it('keeps ⌘ on an Apple board and says Ctrl off one', () => {
    expect(platformKeys('[⌘] [C] · [⌘] [V]', true)).toBe('[⌘] [C] · [⌘] [V]');
    expect(platformKeys('[⌘] [C] · [⌘] [V]', false)).toBe('[Ctrl] [C] · [Ctrl] [V]');
  });

  it('names the Apple platforms', () => {
    expect(isApplePlatform('MacIntel')).toBe(true);
    expect(isApplePlatform('iPhone')).toBe(true);
    expect(isApplePlatform('Win32')).toBe(false);
    expect(isApplePlatform('Linux x86_64')).toBe(false);
  });
});

const GROUPS: readonly ShortcutGroup[] = [
  { title: 'Move', rows: [{ keys: '[←] [→]', what: 'previous · next picture' }] },
  {
    title: 'Zoom',
    rows: [
      { keys: 'wheel · pinch', what: 'zoom at the pointer', touch: { keys: 'pinch', what: 'zoom at the fingers' } },
      { keys: '[Z]', what: 'fit ↔ 100 %' },
    ],
  },
];

describe('gestureGroups', () => {
  it('keeps the rows a finger can do, in their touch form, and drops a group with none', () => {
    expect(gestureGroups(GROUPS)).toEqual([{ title: 'Zoom', rows: [{ keys: 'pinch', what: 'zoom at the fingers' }] }]);
  });

  it('says whether a sheet has a second face at all', () => {
    expect(hasGestures(GROUPS)).toBe(true);
    expect(hasGestures(GROUPS.slice(0, 1))).toBe(false);
  });
});

describe('wordCount', () => {
  it('counts the tokens that hold a letter or a digit', () => {
    expect(wordCount('previous · next picture')).toBe(3);
    expect(wordCount('fit ↔ 100 %')).toBe(2);
  });
});

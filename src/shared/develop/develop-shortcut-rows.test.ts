import { describe, expect, it } from 'vitest';
import { MAX_GROUP_ROWS, MAX_ROW_WORDS, gestureGroups, keyParts, wordCount } from '../ui/shortcut-rows';
import { DEVELOP_SHORTCUTS } from './develop-shortcut-rows';

const rows = DEVELOP_SHORTCUTS.flatMap((g) => g.rows);

describe('Develop’s shortcut sheet', () => {
  it('is six groups, in the order of a pass over a roll', () => {
    expect(DEVELOP_SHORTCUTS.map((g) => g.title)).toEqual(['Move', 'Zoom', 'Compare', 'Edit', 'Select and send', 'Masks and repair']);
  });

  it('holds at most nine rows a group', () => {
    for (const g of DEVELOP_SHORTCUTS) expect(g.rows.length, g.title).toBeLessThanOrEqual(MAX_GROUP_ROWS);
  });

  it('says each effect in at most eight words, a finger’s too', () => {
    for (const r of rows) {
      expect(wordCount(r.what), r.what).toBeLessThanOrEqual(MAX_ROW_WORDS);
      if (r.touch) expect(wordCount(r.touch.what), r.touch.what).toBeLessThanOrEqual(MAX_ROW_WORDS);
    }
  });

  it('gives a bare key one meaning', () => {
    // A row of nothing but single caps is a bare key press; the same one twice would be two meanings.
    const bare = rows.flatMap((r) => {
      const parts = keyParts(r.keys);
      return parts.length === 1 && 'cap' in parts[0] ? [parts[0].cap] : [];
    });
    expect(new Set(bare).size).toBe(bare.length);
  });

  it('never tells a finger to press a key', () => {
    for (const g of gestureGroups(DEVELOP_SHORTCUTS)) for (const r of g.rows) expect(keyParts(r.keys).some((p) => 'cap' in p), r.keys).toBe(false);
  });

  it('does not promise a double tap that zooms', () => {
    const touch = gestureGroups(DEVELOP_SHORTCUTS).flatMap((g) => g.rows);
    expect(touch.some((r) => /double-tap/.test(r.keys) && /100/.test(r.what))).toBe(false);
  });
});

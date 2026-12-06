import { describe, expect, it } from 'vitest';
import { carriesFiles, dragDepth, guardVerdict, skippedNote, splitDrop } from './file-drop';

describe('carriesFiles', () => {
  it('reads a list of types and a DOMStringList-shaped one', () => {
    expect(carriesFiles(['text/plain', 'Files'])).toBe(true);
    expect(carriesFiles(['application/x-atelier-asset'])).toBe(false);
    const list = { length: 1, item: (i: number) => (i === 0 ? 'Files' : null), contains: () => true } as unknown as DOMStringList;
    expect(carriesFiles(list)).toBe(true);
    expect(carriesFiles(null)).toBe(false);
  });
});

describe('guardVerdict', () => {
  it('guards files nobody accepted', () => {
    expect(guardVerdict({ types: ['Files'], defaultPrevented: false })).toBe('guard');
  });
  it('leaves a zone’s drop, an in-app drag and a text alone', () => {
    expect(guardVerdict({ types: ['Files'], defaultPrevented: true })).toBe('leave');
    expect(guardVerdict({ types: ['application/x-atelier-asset'], defaultPrevented: false })).toBe('leave');
    expect(guardVerdict({ types: ['text/plain'], defaultPrevented: false })).toBe('leave');
  });
});

describe('splitDrop and skippedNote', () => {
  const files = [{ name: 'a.roll.json' }, { name: 'b.jpg' }, { name: 'c.png' }];
  it('keeps what the zone accepts and counts the rest', () => {
    const { taken, skipped } = splitDrop(files, (f) => f.name.endsWith('.json'));
    expect(taken.map((f) => f.name)).toEqual(['a.roll.json']);
    expect(skipped).toBe(2);
    expect(skippedNote(skipped, 'a .roll.json')).toBe('2 skipped — not a .roll.json');
  });
  it('keeps everything with no rule, and says nothing when nothing was left', () => {
    expect(splitDrop(files).skipped).toBe(0);
    expect(skippedNote(0, 'x')).toBeNull();
    expect(skippedNote(1)).toBe('1 skipped');
  });
});

describe('dragDepth', () => {
  it('stays over while the pointer crosses into a child and back', () => {
    let d = 0;
    d = dragDepth(d, 'enter'); // the zone
    d = dragDepth(d, 'enter'); // a child
    d = dragDepth(d, 'leave'); // left the zone for the child
    expect(d).toBe(1);
    d = dragDepth(d, 'leave');
    expect(d).toBe(0);
    expect(dragDepth(0, 'leave')).toBe(0);
    expect(dragDepth(3, 'drop')).toBe(0);
  });
});

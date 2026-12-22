import { describe, expect, it } from 'vitest';
import { TOOLS } from './tools';

describe('TOOLS', () => {
  it('puts every instrument on exactly one editor’s row, and nothing else there', () => {
    const editors = TOOLS.filter((t) => t.group === 'editor');
    const instruments = TOOLS.filter((t) => t.group === 'instrument');
    const listed = editors.flatMap((t) => t.instruments ?? []);
    expect([...listed].sort()).toEqual(instruments.map((t) => t.id).sort());
    expect(instruments.every((t) => !t.instruments && !t.last)).toBe(true);
  });
});

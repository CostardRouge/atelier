/**
 * What a shortcut sheet is MADE of (`ShortcutsSheet.tsx`), kept pure so its
 * rules are tested: how a row's keys are written, which rows a finger gets,
 * and how many a group and a row may hold.
 *
 * The form (lab L4, his yes of 2026-12-06): a sheet is read at a glance, so a
 * group holds at most nine rows and a row says its effect in about eight
 * words. A row describing a control one can SEE does not belong here — the
 * control says it, in its tooltip or its menu.
 */

export interface Shortcut {
  /**
   * What to press. `[x]` is a key cap, drawn as one; anything outside brackets
   * is a gesture or a separator, written as it is: `[⌘] [0] · [⌘] [1]`,
   * `[Space] drag`, `double-click`.
   */
  keys: string;
  /** What it does — an effect, in about eight words. */
  what: string;
  /** The same thing under a finger, when a finger can do it: the Gestures face lists these. */
  touch?: { keys: string; what: string };
}

export interface ShortcutGroup {
  title: string;
  rows: readonly Shortcut[];
}

/** One piece of a row's keys: a cap to draw, or words to write. */
export type KeyPart = { cap: string } | { text: string };

/**
 * A row's `keys` cut into caps and the words between them. The bracket keys
 * themselves are `[[]` and `[]]`; an unclosed bracket is written as it is.
 */
export function keyParts(keys: string): KeyPart[] {
  const parts: KeyPart[] = [];
  const re = /\[(\]|[^\]]+)\]/g;
  let from = 0;
  for (let m = re.exec(keys); m; m = re.exec(keys)) {
    const between = keys.slice(from, m.index).trim();
    if (between) parts.push({ text: between });
    parts.push({ cap: m[1] });
    from = m.index + m[0].length;
  }
  const rest = keys.slice(from).trim();
  if (rest) parts.push({ text: rest });
  return parts;
}

/**
 * The keys as THIS machine's board prints them: rows are written for a Mac
 * (`[⌘]`), and off one the same chord is Ctrl — said on the cap, not in a
 * parenthesis the reader has to carry from row to row.
 */
export function platformKeys(keys: string, apple: boolean): string {
  return apple ? keys : keys.split('[⌘]').join('[Ctrl]');
}

/** Whether a platform string (`navigator.platform`, or the user agent) names an Apple machine. */
export function isApplePlatform(platform: string): boolean {
  return /Mac|iPhone|iPad|iPod/i.test(platform);
}

/** The keys as one plain string, for a screen reader: the caps without their brackets. */
export function keysSpoken(keys: string): string {
  return keyParts(keys)
    .map((p) => ('cap' in p ? p.cap : p.text))
    .join(' ');
}

/** The groups a FINGER reads: each group's rows that have a touch form, as that form; a group with none is left out. */
export function gestureGroups(groups: readonly ShortcutGroup[]): ShortcutGroup[] {
  return groups
    .map((g) => ({ title: g.title, rows: g.rows.flatMap((r) => (r.touch ? [{ keys: r.touch.keys, what: r.touch.what }] : [])) }))
    .filter((g) => g.rows.length > 0);
}

/** Whether any row has something to say to a finger — without one, a sheet has a single face. */
export function hasGestures(groups: readonly ShortcutGroup[]): boolean {
  return groups.some((g) => g.rows.some((r) => r.touch));
}

/** Words in a row's effect, by the count the lab used: tokens holding a letter or a digit. */
export function wordCount(what: string): number {
  return what.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

/** The sheet's ceilings (lab L4): a group of at most nine rows, a row of at most eight words. */
export const MAX_GROUP_ROWS = 9;
export const MAX_ROW_WORDS = 8;

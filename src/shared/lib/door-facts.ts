/**
 * What a tool tells the home page of the documents this browser holds: one
 * line about the last one, and the pictures its row shows (`app/Home.tsx`).
 * Read by the tool's own `last` in the registry (`app/tools.tsx`), so the
 * page knows no tool by name. Types and one small helper, nothing else: a
 * type crosses to the shell without the document models behind it.
 */
export type DoorPicture =
  /** Edge to edge, cropped to the row; `lead` gives the first one more room. */
  | { kind: 'row'; images: Blob[]; lead?: boolean }
  /** Whole, side by side at their own shape: a post's cover, a recap's page. */
  | { kind: 'shelf'; images: Blob[] }
  /** A trip's days, 1 where one is told. */
  | { kind: 'days'; cells: number[] };

export interface DoorFacts {
  /** The last document, in one line: its name, then how far it got. */
  line: string;
  /** Null when nothing is drawn yet: the row keeps the tool's drawing. */
  picture: DoorPicture | null;
}

/** `images` as a picture, or null when none of them exists yet. */
export function doorPicture(kind: 'row' | 'shelf', images: readonly (Blob | null)[], lead = false): DoorPicture | null {
  const held = images.filter((b): b is Blob => b !== null);
  if (held.length === 0) return null;
  return kind === 'row' ? { kind, images: held, ...(lead ? { lead } : {}) } : { kind, images: held };
}

/** `1 picture`, `2,400 pictures`. */
export function counted(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

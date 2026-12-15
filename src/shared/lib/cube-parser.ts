/**
 * Pure, dependency-free, DOM-free parser for Adobe/IRIDAS `.cube` 3D LUT files.
 *
 * A `.cube` file describes a colour look-up table: a regular grid of
 * input RGB → output RGB mappings used to grade footage (the same files
 * DaVinci Resolve / Premiere consume). This module turns that text into a
 * flat {@link CubeLut} ready to upload as a WebGL 3D texture.
 *
 * Mirrors the design of {@link ./srt-parser}: no external dependencies, never
 * touches the DOM, returns `null` on anything it can't represent rather than
 * throwing, so callers stay simple.
 *
 * Scope: 3D LUTs only (`LUT_3D_SIZE`). 1D LUTs (`LUT_1D_SIZE`) are detected and
 * rejected with `null` — a future format can plug in here without rewriting the
 * entry point, exactly like the SRT parser's `unknown` branch.
 */

/**
 * A develop's HEAD, carried on a composed cube and applied PER PIXEL before
 * the lattice — by every CPU sampler (`interpolate.ts`) and the shared GLSL
 * lookup (`render/glsl.ts`) alike, so a reader of a `CubeLut` need not know
 * it is there. Built by `develop/develop-head.ts`, which says why: a lattice
 * cannot hold the tone stage's bend at black. Every stage runs in LINEAR
 * light on the cube's encoded input, in this order.
 */
export interface CubeHead {
  /** Entries in each table; a table is read at `x × (tableSize − 1)`, linearly between entries. */
  tableSize: number;
  /** A RAW's metered gain, 1 otherwise — first. */
  gain: number;
  /** A 3×3 row-major white balance, or null. */
  matrix: readonly number[] | null;
  /** One gain per channel: temperature, tint and exposure folded. */
  gains: readonly [number, number, number];
  /** The tone table's domain: the extended encoded luminance (`encodeTone`) its last entry stands at, ≥ 1. */
  toneTop: number;
  /** Output LINEAR luminance over extended encoded luminance in [0, toneTop], applied as a ratio — the tone sliders and the gains' rolloff; or null. */
  tone: Float32Array | null;
  /**
   * A RAW's base curve applied PER CHANNEL (`BaseCurve.per`): output LINEAR
   * over the extended encoded value of a channel in [0, baseTop], read for
   * the brightest and the darkest channel BEFORE the tone table; or null.
   */
  base: Float32Array | null;
  /** That table's domain, ≥ 1. */
  baseTop: number;
  /** The same for the luma curve; or null. */
  luma: Float32Array | null;
  /** Three tables, encoded out over encoded in, per channel — levels and curves; or null. */
  channels: Float32Array | null;
  /** −100..100, as `developLinear` takes them. */
  saturation: number;
  vibrance: number;
  /**
   * The luminance weights of the gamut the head's numbers are in
   * (`colour/gamut.ts`): Rec.709's, or Display P3's on a wide picture.
   */
  lum: readonly [number, number, number];
  /** The head as a stage, encoded in and out — what the CPU samplers call. */
  stage: (r: number, g: number, b: number) => [number, number, number];
}

export interface CubeLut {
  /** Grid size N along each axis (LUT_3D_SIZE), typically 17, 33 or 65. */
  size: number;
  /**
   * Flat RGB triplets, length `size**3 * 3`, in `.cube` table order: the red
   * index varies fastest, then green, then blue. This is also the memory order
   * a WebGL `TEXTURE_3D` expects (x fastest, then y, then z), so the array can
   * be uploaded as-is.
   */
  data: Float32Array;
  /** TITLE value if present, else undefined. */
  title?: string;
  /** Input domain lower bound (defaults to [0,0,0]). */
  domainMin: [number, number, number];
  /** Input domain upper bound (defaults to [1,1,1]). */
  domainMax: [number, number, number];
  /** A develop's head, applied per pixel before the lattice (`CubeHead`); a parsed file never has one. */
  head?: CubeHead | null;
  /**
   * The gamut the cube's INPUT and OUTPUT codes are in: `'p3'` for a cube
   * composed for a wide render (`composeLutStack` on a develop that says so),
   * absent for sRGB — every parsed file and every cube before it. What the
   * render graph reads to give its canvas a colour space, and a RAW's decode
   * its primaries: the cube says what its numbers mean.
   */
  gamut?: 'p3';
}

/** Matches `KEYWORD` at the start of a (trimmed) line. */
const TITLE_RE = /^TITLE\s+"?(.*?)"?\s*$/;
const SIZE_3D_RE = /^LUT_3D_SIZE\s+(\d+)/;
const SIZE_1D_RE = /^LUT_1D_SIZE\s+(\d+)/;
const DOMAIN_MIN_RE = /^DOMAIN_MIN\s+(\S+)\s+(\S+)\s+(\S+)/;
const DOMAIN_MAX_RE = /^DOMAIN_MAX\s+(\S+)\s+(\S+)\s+(\S+)/;
/** A data row: three floats (optionally signed / scientific). */
const TRIPLET_RE = /^(-?[\d.eE+-]+)\s+(-?[\d.eE+-]+)\s+(-?[\d.eE+-]+)\s*$/;

/**
 * The largest lattice the parser will allocate for. Real LUTs are 17, 33 or
 * 65 a side (a few tools write 129); the table is `size³ × 3` floats, so 129
 * is 26 MB and 256 would be 201 MB — and the size is read from the text
 * before a single row is, so a 30-byte file claiming 4096 used to ask for
 * 800 MB on the spot. The parser also runs on `customText` stored inside a
 * document, which is why the bound matters beyond a file the user picked.
 */
export const MAX_CUBE_SIZE = 129;

/**
 * Parse the contents of a `.cube` file into a {@link CubeLut}.
 *
 * @param text Raw file contents.
 * @returns The parsed LUT, or `null` if the file is not a usable 3D LUT
 *   (unsupported 1D LUT, missing/invalid size, or a row count that doesn't
 *   match `size**3`).
 */
export function parseCube(text: string): CubeLut | null {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  let size = 0;
  let title: string | undefined;
  let domainMin: [number, number, number] = [0, 0, 0];
  let domainMax: [number, number, number] = [1, 1, 1];
  let data: Float32Array | null = null;
  let writeIndex = 0;

  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at].trim();
    // Skip blanks and comments.
    if (line === '' || line.startsWith('#')) continue;

    // A leading digit / sign means a data row; everything else is a keyword.
    const firstChar = line[0];
    const looksNumeric =
      firstChar === '-' || firstChar === '+' || firstChar === '.' || (firstChar >= '0' && firstChar <= '9');

    if (!looksNumeric) {
      const titleMatch = line.match(TITLE_RE);
      if (titleMatch) {
        title = titleMatch[1];
        continue;
      }
      if (SIZE_1D_RE.test(line)) {
        // 1D LUTs are out of scope; bail rather than silently mis-parse.
        return null;
      }
      const sizeMatch = line.match(SIZE_3D_RE);
      if (sizeMatch) {
        size = Number(sizeMatch[1]);
        // Bounded before anything is allocated: a lattice needs two points a
        // side to interpolate at all, and `MAX_CUBE_SIZE` says the ceiling.
        if (!Number.isInteger(size) || size < 2 || size > MAX_CUBE_SIZE) return null;
        continue;
      }
      const minMatch = line.match(DOMAIN_MIN_RE);
      if (minMatch) {
        domainMin = [Number(minMatch[1]), Number(minMatch[2]), Number(minMatch[3])];
        continue;
      }
      const maxMatch = line.match(DOMAIN_MAX_RE);
      if (maxMatch) {
        domainMax = [Number(maxMatch[1]), Number(maxMatch[2]), Number(maxMatch[3])];
        continue;
      }
      // Unknown keyword — ignore, tolerant to vendor extensions.
      continue;
    }

    // Data row. We must have seen LUT_3D_SIZE first.
    if (size <= 0) return null;
    // One row per line: a text with fewer lines left than the table has rows
    // cannot be a whole lattice, so it is refused before the table exists
    // rather than after it was filled part way.
    if (!data && lines.length - at < size * size * size) return null;
    if (!data) data = new Float32Array(size * size * size * 3);

    const triplet = line.match(TRIPLET_RE);
    if (!triplet) continue;

    // Guard against files declaring more rows than size**3.
    if (writeIndex + 3 > data.length) return null;

    // The row pattern admits `1.2.3` or `1e`: a NaN node would draw black.
    const r = Number(triplet[1]);
    const g = Number(triplet[2]);
    const b = Number(triplet[3]);
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
    data[writeIndex++] = r;
    data[writeIndex++] = g;
    data[writeIndex++] = b;
  }

  if (!data || size <= 0) return null;
  // Reject truncated tables: the row count must match the declared size.
  if (writeIndex !== data.length) return null;

  return { size, data, title, domainMin, domainMax };
}

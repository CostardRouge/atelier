/**
 * LUT stacking — several looks applied in order, each with its own strength
 * and a bypass switch, resolved into ONE `CubeLut`.
 *
 * Composition rather than chaining: instead of running N GPU passes, we walk a
 * lattice and, for each point, push the colour through every enabled layer in
 * turn (sample + intensity mix), baking the result into a single
 * cube. The renderer, the preview, the frame grab and both export paths keep
 * receiving exactly one LUT and never learn that stacking exists.
 *
 * That's the same "bake" a colour-managed NLE performs when it flattens a
 * node graph: resampling on a finite lattice loses a little precision against
 * a true chain, so the composed cube adopts the LARGEST input size (capped) to
 * keep the error under the interpolation the GPU would do anyway.
 *
 * The optional OUTPUT TRANSFORM (see transfer.ts) rides along as a final,
 * non-reorderable stage baked into the same cube. Baking it — rather than
 * adding a shader stage — is deliberate: every consumer already takes exactly
 * one CubeLut, the maths stays unit-testable in a node environment, and, most
 * importantly, the shader's `mix(src, looked, intensity)` means a stage placed
 * after that mix would still transform UNGRADED log at intensity 0. Folded
 * into the LUT's output values instead, intensity 0 correctly yields the
 * untouched source.
 *
 * The optional DEVELOP (see develop/develop.ts) is the mirror image: a FIRST,
 * non-reorderable stage — a picture's own correction (exposure, tone, colour)
 * applied before any look, the way a grading suite orders its nodes. Baked
 * for the same three reasons, plus one: it is the only way all six renderers
 * get the correction at once, with no shader change for CI not to see.
 *
 * Pure and DOM-free.
 */

import type { CubeLut } from '../lib/cube-parser';
import { developStage, withGamut, type DevelopSettings } from '../develop/develop';
import { p3CodesToSrgb, srgbCodesToP3, type Gamut, type GamutChoice } from '../colour/gamut';
import { developHead, developTail, isDefaultTail } from '../develop/develop-head';
import { sampleTrilinear, sampleWith, type Interpolation } from './interpolate';
import { makeTransfer, transformLabel, type OutputTransform } from './transfer';

/**
 * Upper bound on the composed lattice: 65³ ≈ 3.3 MB of floats, plenty — and
 * 65 rather than 64 so a purchased 65³ look baked under a transform keeps its
 * own lattice instead of being resampled a point short of it.
 */
const MAX_COMPOSED_SIZE = 65;

/** Floor when an output transform is baked in; see `composeLutStack`. */
const TRANSFORM_MIN_SIZE = 33;

/** A layer's strength runs 0..3 — above 1 it extrapolates past the look. One number for every reader. */
export const MAX_LAYER_INTENSITY = 3;

/** One entry of the stack, with its parsed LUT resolved. */
export interface LutLayer {
  id: string;
  /** `builtin:<id>` or `custom` — how the layer is restored from a document. */
  source: string;
  /** Display name (the built-in's name, or the uploaded file's). */
  name: string;
  lut: CubeLut;
  /** Strength: 0 = original, 1 = the look as authored, up to 3 = 300%. */
  intensity: number;
  /** Off keeps the layer in the stack but skips it — the A/B of grading. */
  enabled: boolean;
  /**
   * Why this layer cannot grade on this device, when it cannot: a purchased
   * look whose lattice is not in this browser's vault (`pack-vault.ts`), a
   * built-in this build no longer ships, a stored text that does not read
   * (`restore-grade.ts`). The layer STAYS — switched on, in its place,
   * named — and is skipped by the bake, because a look that silently graded
   * as identity, or quietly vanished from the stack, would read as a working
   * grade that is wrong.
   * `lut` then holds an identity cube so every reader stays total.
   */
  missing?: string;
}

/** The smallest cube that changes nothing — what a layer that cannot grade holds. */
export function identityCube(): CubeLut {
  const data = new Float32Array(2 * 2 * 2 * 3);
  for (let b = 0; b < 2; b += 1)
    for (let g = 0; g < 2; g += 1)
      for (let r = 0; r < 2; r += 1) {
        const o = (r + g * 2 + b * 4) * 3;
        data[o] = r;
        data[o + 1] = g;
        data[o + 2] = b;
      }
  return { size: 2, data, domainMin: [0, 0, 0], domainMax: [1, 1, 1] };
}

/**
 * Trilinear sample of `lut` at a normalized colour — the module's historical
 * name, kept so callers and specs do not churn. The maths, and its tetrahedral
 * sibling, live in interpolate.ts.
 */
export const sampleLut = sampleTrilinear;

/**
 * Where a NEW layer goes: at the end of the stack, or in the place of the
 * layer it `replaces` — how *Start from › Look* swaps the picture's look for
 * another without moving it in the order (lab L2, 2026-12-07). A replaced id
 * that is no longer there appends, as if nothing was named.
 */
export function placeLayer(layers: readonly LutLayer[], layer: LutLayer, replaces?: string | null): LutLayer[] {
  const at = replaces ? layers.findIndex((l) => l.id === replaces) : -1;
  return at < 0 ? [...layers, layer] : layers.map((l, i) => (i === at ? layer : l));
}

/**
 * The look a picture STARTS from, as the Start from line names and doses it:
 * the first layer of the stack — with several, the rest are in *Look layers*.
 */
export function startLook(layers: readonly LutLayer[]): LutLayer | null {
  return layers[0] ?? null;
}

/** A stack in a few words, for a folded band: its looks in order, then the output transform when there is one. */
export function stackSummary(layers: readonly LutLayer[], output: string | null): string {
  return [...layers.map((l) => l.name), ...(output ? [output] : [])].join(' · ');
}

/** The layers that actually affect the image — a look this device cannot resolve is not one. */
export function activeLayers(layers: readonly LutLayer[]): LutLayer[] {
  return layers.filter((l) => l.enabled && l.intensity > 0 && !l.missing);
}

/**
 * Lattices baked with NO develop tail, kept by what they were made of: the
 * layers' cubes (by identity) and strengths, the output transform and the
 * interpolation. With the head per pixel, a develop step that leaves the tail
 * alone changes nothing a lattice holds — yet a look at 40 % (the default) or
 * two looks re-walked the whole lattice on every slider step. Reusing the
 * SAME `data` also lets the graders keep their uploaded texture.
 */
type Baked = { layers: Array<[CubeLut, number]>; output: OutputTransform; interpolation: Interpolation; gamut: Gamut | null; size: number; data: Float32Array };
const baked: Baked[] = [];
const BAKED_KEPT = 8;

function heldLattice(active: readonly LutLayer[], output: OutputTransform, interpolation: Interpolation, gamut: Gamut | null): Baked | null {
  for (const b of baked) {
    if (b.output !== output || b.interpolation !== interpolation || b.gamut !== gamut || b.layers.length !== active.length) continue;
    if (b.layers.every(([lut, t], i) => active[i].lut === lut && active[i].intensity === t)) return b;
  }
  return null;
}

/**
 * Bake the stack into one LUT, or null when nothing is active AND no output
 * transform is asked for AND no develop is set (the caller then grades through
 * no LUT at all — the cheapest path).
 *
 * With `output` left at 'none' and no develop this is byte-for-byte what it
 * has always done, including returning a single full-strength layer as-is so
 * the common case pays no resampling round-trip. An output transform or a
 * develop bypasses both shortcuts: it has to be applied to something, so a
 * stack of zero layers still produces an identity-plus-curve cube.
 *
 * Order is fixed and is the whole point: develop → each layer, in order →
 * output transform. A correction belongs before a look, a delivery curve
 * after it.
 *
 * **`gamut` is the RENDER's** (`docs/display-p3.md`), and it is asked, never
 * read off the develop: a stored develop may say its picture works in
 * Display P3, and a host that knows nothing of gamuts — a thumbnail, a
 * making-of, a stage on an sRGB screen — must still get the sRGB cube it
 * always got. So the develop is taken WITHOUT its gamut unless the caller
 * names one (`renderGamut` decides it), and only then is the cube wide.
 *
 * A wide cube's codes are Display P3, in and out, and it says so
 * (`CubeLut.gamut`): the head and the tail run on the picture's own
 * primaries, and each LOOK — authored for Rec.709, like every `.cube` — is
 * wrapped P3 → sRGB, clipped → the look → P3. A look therefore does to every
 * colour it was made for exactly what it always did, answers in sRGB, and at
 * a strength under 1 leaves the rest of the wide colour through. The lattice
 * is then always walked: a look's own lattice is on sRGB's axes.
 */
export function composeLutStack(
  layers: readonly LutLayer[],
  output: OutputTransform = 'none',
  interpolation: Interpolation = 'trilinear',
  stored: DevelopSettings | null = null,
  gamut: GamutChoice = null,
): CubeLut | null {
  // The develop as THIS render reads it: in the gamut asked, or sRGB.
  const develop = withGamut(stored, stored ? gamut : null);
  const active = activeLayers(layers);
  const transform = output !== 'none';
  // The develop in two parts (`develop-head.ts`): the HEAD — white balance,
  // gains, the tone, luma and channel curves, saturation — rides on the cube
  // and runs per pixel before the lattice, in every sampler and in the shader;
  // only the TAIL — mixer, mono, grading — is baked into the lattice. A
  // lattice cannot hold the head: measured at up to 42 codes off in a RAW's
  // shadows when it did.
  const head = developHead(develop);
  const tail = develop && !isDefaultTail(develop) ? developTail(develop) : null;
  // Wide even with no develop: an untouched P3 still is drawn through an identity cube that says so.
  const wide = gamut === 'p3' ? ({ gamut: 'p3' } as const) : {};
  const inP3 = 'gamut' in wide;
  // Resolved once: inside the lattice walk each runs 3× (or 1×) per point.
  const transfer = makeTransfer(output);
  const correct = tail ? developStage(tail) : null;
  const developed = Boolean(head || correct);
  if (active.length === 0 && !transform && !developed && !inP3) return null;
  // One look at full strength with nothing to bake into it keeps its OWN
  // lattice — exact, no resample — and a head rides on it as it is.
  if (!inP3 && !transform && !correct && active.length === 1 && active[0].intensity === 1) {
    return head ? { ...active[0].lut, head } : active[0].lut;
  }
  // A head alone: nothing a lattice needs to hold.
  if (!transform && !correct && active.length === 0) {
    return { ...identityCube(), head, title: 'Develop', ...wide };
  }

  const largest = active.reduce((max, l) => Math.max(max, l.lut.size), 2);
  // A transfer curve is steepest near black, where a coarse lattice bands, so
  // a transform imposes a FLOOR — without one a stack of zero layers would
  // bake the curve into a 2³ cube. It is only a floor: baking everything at
  // 64³ costs ~180 ms per bake, and the strength slider re-bakes on every drag
  // step, which froze the UI. At the shipped 33³ the error is 0.77 of an 8-bit
  // code against 0.35 at 64³ — both under the quantisation step, and not worth
  // eight times the lattice. The tail is smooth in three dimensions and takes
  // the same floor; the head, which is not, is never in the lattice.
  // A wrapped look is RESAMPLED on axes that are not its own (its lattice is
  // on sRGB's, this one on the gamut's), and bends at sRGB's edge inside it:
  // it takes twice its own density — measured on the shipped looks against the
  // look itself: a 33³ conversion 2.7 codes at worst on its own size, 0.9 at
  // 65³ (mean 0.04); a 17³ creative look 0.6 at 33³. ~250 ms a bake at 65³,
  // held like any lattice with no tail.
  const floor = inP3 && active.length ? Math.max(2 * largest - 1, TRANSFORM_MIN_SIZE) : TRANSFORM_MIN_SIZE;
  const size = Math.min(MAX_COMPOSED_SIZE, transform || correct || (inP3 && active.length) ? Math.max(largest, floor) : largest);
  const names = active.map((l) => l.name);
  if (developed) names.unshift('Develop');
  if (transform) names.push(transformLabel(output));
  const held = correct ? null : heldLattice(active, output, interpolation, inP3 ? 'p3' : null);
  if (held && held.size === size) {
    return { size, data: held.data, title: names.join(' → '), domainMin: [0, 0, 0], domainMax: [1, 1, 1], head, ...wide };
  }
  const last = size - 1;
  const data = new Float32Array(size * size * size * 3);

  for (let bi = 0; bi < size; bi += 1) {
    for (let gi = 0; gi < size; gi += 1) {
      for (let ri = 0; ri < size; ri += 1) {
        let r = ri / last;
        let g = gi / last;
        let b = bi / last;

        // The tail FIRST (the head already ran, per pixel): every look then
        // sees the developed picture.
        if (correct) [r, g, b] = correct(r, g, b);

        for (const layer of active) {
          let lr: number;
          let lg: number;
          let lb: number;
          if (inP3) {
            // The look sees the colour's sRGB codes (the sampler clips them to
            // its domain) and its answer comes back to the picture's gamut.
            const s = p3CodesToSrgb(r, g, b);
            const looked = sampleWith(layer.lut, s[0], s[1], s[2], interpolation);
            [lr, lg, lb] = srgbCodesToP3(looked[0], looked[1], looked[2]);
          } else {
            [lr, lg, lb] = sampleWith(layer.lut, r, g, b, interpolation);
          }
          // Intensity mixes toward the layer's output; above 1 it extrapolates
          // past the look, matching the shader's behaviour.
          const t = layer.intensity;
          r = r + (lr - r) * t;
          g = g + (lg - g) * t;
          b = b + (lb - b) * t;
        }

        // The output transform is a DELIVERY transform: always last, after
        // every layer and every intensity mix, never reorderable. It clamps to
        // [0,1], so an above-100% layer loses the headroom it was carrying —
        // harmless, since the 8-bit canvas clipped that overshoot anyway.
        if (transform) {
          r = transfer(r);
          g = transfer(g);
          b = transfer(b);
        }

        const o = (ri + gi * size + bi * size * size) * 3;
        data[o] = r;
        data[o + 1] = g;
        data[o + 2] = b;
      }
    }
  }

  if (!correct) {
    baked.unshift({ layers: active.map((l) => [l.lut, l.intensity]), output, interpolation, gamut: inP3 ? 'p3' : null, size, data });
    if (baked.length > BAKED_KEPT) baked.pop();
  }

  return {
    size,
    data,
    title: names.join(' → '),
    domainMin: [0, 0, 0],
    domainMax: [1, 1, 1],
    head,
    ...wide,
  };
}

/** Move the layer at `index` one slot up (-1) or down (+1); pure. */
export function reorderLayer<T>(layers: readonly T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (index < 0 || index >= layers.length || target < 0 || target >= layers.length) {
    return layers.slice();
  }
  const next = layers.slice();
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

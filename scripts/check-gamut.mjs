/**
 * Is a Display P3 render what its numbers say, and is an sRGB one still sRGB?
 *
 * The gate of `docs/display-p3.md`. `npm test` proves the arithmetic in node;
 * it cannot see a canvas, and every way of getting a colour space wrong is
 * SILENT — a P3 buffer read as sRGB is a duller picture, an sRGB source
 * uploaded into a P3 chain a more vivid one, and both pass every spec. So
 * this renders a synthetic wide source through the real graph in a real
 * browser and READS BACK, numerically, through 2D canvases of both spaces:
 *
 * - the GPU's head and lattice against the CPU twin, in P3;
 * - a colour past sRGB kept by the wide render and clipped by the sRGB one;
 * - an in-gamut colour the same light through both;
 * - a grader made for one gamut, its canvas tagged with it for its life;
 * - an 8-bit P3 source kept on upload, a 16-bit read-back in the cube's codes;
 * - a look wrapped: at full strength it answers in sRGB, under it the wide
 *   colour comes through.
 *
 * It measures numbers. It cannot say how a P3 screen LOOKS.
 *
 * Usage: `npm run dev` in one shell, then
 *   CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/check-gamut.mjs
 * with BASE set if the dev server is not on 5173. Edit nothing while it runs
 * (the dev server reloads the page on any save, `render-core.md`).
 */
import { chromium } from 'playwright';

const EXE = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const BASE = process.env.BASE ?? 'http://127.0.0.1:5173/atelier/';

const browser = await chromium.launch({
  executablePath: EXE,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text());
});
await page.goto(BASE, { waitUntil: 'networkidle' });

const rows = await page.evaluate(async () => {
  const at = (path) => import(`/atelier/src/shared/${path}`);
  const { makeGraphGrader, setDitherForTest } = await at('render/graph-grader.ts');
  const { composeLutStack, identityCube } = await at('lut/lut-stack.ts');
  const { sampleWith } = await at('lut/interpolate.ts');
  const { DEFAULT_DEVELOP, gamutOf, withGamut } = await at('develop/develop.ts');
  const { toHalf, fromHalf } = await at('render/half-image.ts');
  const { p3CodesToSrgb, srgbCodesToP3 } = await at('colour/gamut.ts');

  // A read-back is compared to a number: the canvas's dither would be the noise.
  setDitherForTest(false);
  const out = [];
  const row = (ok, text) => out.push({ ok: Boolean(ok), text });
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const code = (v) => Math.round(clamp(v) * 255);

  // The patches, as CODES of the picture's own gamut: the three P3 primaries
  // and secondaries at two levels, colours inside sRGB, greys, a headroom.
  const PATCHES = [];
  for (const level of [1, 0.6]) {
    for (const c of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1]]) PATCHES.push(c.map((v) => v * level));
  }
  for (const s of [[0.5, 0.3, 0.2], [0.2, 0.45, 0.3], [0.25, 0.3, 0.6], [0.7, 0.6, 0.35], [0.35, 0.35, 0.35]]) PATCHES.push(srgbCodesToP3(...s));
  for (const v of [0.05, 0.2, 0.5, 0.8, 1]) PATCHES.push([v, v, v]);
  const N = PATCHES.length;
  const CELL = 8;
  const W = N * CELL;
  const H = CELL;

  /** The patches as a half-float picture — what a decoded RAW is. */
  const halfOf = (patches) => {
    const data = new Uint16Array(W * H * 3);
    for (let y = 0; y < H; y += 1)
      for (let x = 0; x < W; x += 1) {
        const p = patches[Math.floor(x / CELL)];
        const o = (y * W + x) * 3;
        data[o] = toHalf(p[0]);
        data[o + 1] = toHalf(p[1]);
        data[o + 2] = toHalf(p[2]);
      }
    return { kind: 'half', width: W, height: H, data };
  };
  /** A canvas read through a 2D canvas of `space`, one code triplet per patch (its centre). */
  const read = (canvas, space) => {
    const c = new OffscreenCanvas(W, H);
    const ctx = c.getContext('2d', { colorSpace: space, willReadFrequently: true });
    ctx.drawImage(canvas, 0, 0);
    const d = ctx.getImageData(0, 0, W, H).data;
    return PATCHES.map((_, i) => {
      const o = ((H >> 1) * W + i * CELL + (CELL >> 1)) * 4;
      return [d[o], d[o + 1], d[o + 2]];
    });
  };
  const worstOf = (a, b) => {
    let worst = 0;
    a.forEach((p, i) => p.forEach((v, k) => (worst = Math.max(worst, Math.abs(v - b[i][k])))));
    return worst;
  };
  const cpu = (cube, patches) => patches.map((p) => sampleWith(cube, p[0], p[1], p[2], 'tetrahedral').map(code));
  const raw = (over = {}) => ({ ...DEFAULT_DEVELOP, base: 'gain', rawGain: 1, ...over });
  const wide = (over = {}) => raw({ gamut: 'p3', ...over });
  // The render's gamut is ASKED of the bake (`composeLutStack`'s last argument), never read off the develop.
  const cubeOf = (develop, layers = []) => composeLutStack(layers, 'none', 'tetrahedral', develop, gamutOf(develop));

  // --- 1. The GPU against the CPU twin, in P3 --------------------------------
  const DEVELOPS = {
    'as decoded (gain 1)': {},
    'exposure, contrast, bands, saturation': { exposure: 0.4, contrast: 25, highlights: -50, shadows: 30, saturation: 20 },
    'kelvin matrix, temperature, tint, vibrance': {
      rawWb: { kelvin: 4800, tint: 8, matrix: [1.08, -0.05, 0.01, 0.02, 0.97, -0.02, -0.01, 0.06, 0.88] },
      temperature: 20,
      tint: -10,
      vibrance: 30,
    },
    'a base curve per channel': { baseCurve: { kind: 'standard', per: 'channels' } },
    'curves, levels, the mixer and the wheels': {
      curves: { luma: [{ x: 0, y: 0 }, { x: 0.3, y: 0.2 }, { x: 0.75, y: 0.85 }, { x: 1, y: 1 }], rgb: null, red: [{ x: 0, y: 0 }, { x: 0.5, y: 0.58 }, { x: 1, y: 1 }], green: null, blue: null },
      mixer: { hue: [0, 0, 0, 20, 0, -15, 0, 0], saturation: [25, 0, 0, 30, 0, 20, 0, 0], luminance: [0, 0, 0, -20, 0, -30, 0, 0] },
      grading: {
        shadows: { hue: 220, saturation: 30, luminance: 0 },
        midtones: { hue: 0, saturation: 0, luminance: 0 },
        highlights: { hue: 45, saturation: 25, luminance: 0 },
        global: { hue: 0, saturation: 0, luminance: 0 },
        blending: 50,
        balance: 0,
      },
    },
  };
  const source = halfOf(PATCHES);
  // A grader is made for ONE gamut — its first cube's — and keeps it: one
  // wide, one sRGB, as a host builds them.
  const grader = makeGraphGrader(cubeOf(wide()), W, H, 1, 'tetrahedral');
  const narrowGrader = makeGraphGrader(cubeOf(raw()), W, H, 1, 'tetrahedral');
  out.push({ head: 'the GPU against the CPU twin, in Display P3 (a half-float source, read through a P3 canvas):' });
  for (const [name, over] of Object.entries(DEVELOPS)) {
    const cube = cubeOf(wide(over));
    grader.setLut(cube);
    const got = read(grader.render(source), 'display-p3');
    const want = cpu(cube, PATCHES);
    const worst = worstOf(got, want);
    row(cube.gamut === 'p3' && worst <= 1.5, `${name}: worst ${worst} code(s) (allowed 1.5)`);
  }

  // --- 2. Kept, and clipped -------------------------------------------------
  out.push({ head: 'a colour past sRGB — the P3 red, green and blue primaries:' });
  {
    const cube = cubeOf(wide());
    grader.setLut(cube);
    const canvas = grader.render(source);
    const inP3 = read(canvas, 'display-p3');
    const inSrgb = read(canvas, 'srgb');
    row(
      worstOf(inP3.slice(0, 3), [[255, 0, 0], [0, 255, 0], [0, 0, 255]]) <= 1,
      `the wide render keeps them: ${JSON.stringify(inP3.slice(0, 3))} read in P3`,
    );
    // What an sRGB canvas is handed: the browser's own conversion, clipped.
    const clipped = PATCHES.map((p) => p3CodesToSrgb(p[0], p[1], p[2]).map(code));
    const w = worstOf(inSrgb, clipped);
    row(w <= 1, `drawn into an sRGB canvas it is the same colours converted and clipped, worst ${w} code(s) (allowed 1) — a canvas left sRGB is narrow, never wrong`);

    // The sRGB PATH: the light the sensor saw, clipped at sRGB by the decoder, through the sRGB cube.
    const narrowPatches = PATCHES.map((p) => p3CodesToSrgb(p[0], p[1], p[2]).map(clamp));
    const narrowCube = cubeOf(raw());
    narrowGrader.setLut(narrowCube);
    const narrowCanvas = narrowGrader.render(halfOf(narrowPatches));
    const narrowInP3 = read(narrowCanvas, 'display-p3');
    const red = narrowInP3[0];
    row(
      !('gamut' in narrowCube) && Math.abs(red[0] - 234) <= 1 && Math.abs(red[1] - 51) <= 1 && Math.abs(red[2] - 35) <= 1,
      `the sRGB path clips the red to sRGB's own: ${JSON.stringify(red)} read in P3 (sRGB red is 234, 51, 35)`,
    );
    const far = Math.hypot(inP3[0][0] - red[0], inP3[0][1] - red[1], inP3[0][2] - red[2]);
    row(far > 50, `the two reds are ${far.toFixed(0)} codes apart in P3: that is what the wide render adds`);
    // The sRGB grader's canvas is sRGB's own: read as sRGB it is the CPU's render.
    const w2 = worstOf(read(narrowCanvas, 'srgb'), cpu(narrowCube, narrowPatches));
    row(
      grader.gamut === 'p3' && narrowGrader.gamut === null && w2 <= 1,
      `each grader keeps the gamut of its first cube (${grader.gamut}, ${narrowGrader.gamut ?? 'sRGB'}); the sRGB one read as sRGB is the CPU's render, worst ${w2} code(s) (allowed 1)`,
    );
  }

  // --- 3. In gamut, one light through both paths ----------------------------
  out.push({ head: 'colours inside sRGB (five patches and five greys), through both paths, compared in P3:' });
  {
    const over = { exposure: 0.4, contrast: 25, highlights: -50, shadows: 30, saturation: -20 };
    const inside = PATCHES.slice(12);
    const pad = (list) => PATCHES.map((_, i) => list[i % list.length]);
    const wideCube = cubeOf(wide(over));
    grader.setLut(wideCube);
    const a = read(grader.render(halfOf(pad(inside))), 'display-p3');
    const narrowCube = cubeOf(raw(over));
    narrowGrader.setLut(narrowCube);
    const b = read(narrowGrader.render(halfOf(pad(inside.map((p) => p3CodesToSrgb(p[0], p[1], p[2]))))), 'display-p3');
    const w = worstOf(a, b);
    row(w <= 2, `a develop of luminance stages gives the same colour, worst ${w} code(s) (allowed 2: two 8-bit roundings and the browser's conversion)`);
  }

  // --- 4. An 8-bit P3 source, and the 16-bit read-back ----------------------
  out.push({ head: 'sources and read-backs:' });
  {
    const p3 = new OffscreenCanvas(W, H);
    const ctx = p3.getContext('2d', { colorSpace: 'display-p3' });
    PATCHES.forEach((p, i) => {
      ctx.fillStyle = `color(display-p3 ${clamp(p[0])} ${clamp(p[1])} ${clamp(p[2])})`;
      ctx.fillRect(i * CELL, 0, CELL, H);
    });
    const bitmap = await createImageBitmap(p3);
    // A wide cube with no base: what an 8-bit wide still will be handed.
    const cube = cubeOf(withGamut({ ...DEFAULT_DEVELOP, exposure: 0.0001 }, 'p3'));
    const g = makeGraphGrader(cube, W, H, 1, 'tetrahedral');
    const kept = read(g.render(bitmap), 'display-p3');
    const w = worstOf(kept, PATCHES.map((p) => p.map(code)));
    row(cube.gamut === 'p3' && w <= 1, `an 8-bit P3 bitmap is uploaded into the P3 chain as it is: worst ${w} code(s) (allowed 1)`);
    const g2 = makeGraphGrader(cubeOf({ ...DEFAULT_DEVELOP, exposure: 0.0001 }), W, H, 1, 'tetrahedral');
    const clipped = read(g2.render(bitmap), 'display-p3')[0];
    row(Math.abs(clipped[0] - 234) <= 1 && Math.abs(clipped[1] - 51) <= 1, `the SAME bitmap through an sRGB grader is clipped on upload, as it always was: red ${JSON.stringify(clipped)} in P3`);
    g.dispose();
    g2.dispose();
    bitmap.close();

    const over = { exposure: 0.3, contrast: 15 };
    const wideCube = cubeOf(wide(over));
    grader.setLut(wideCube);
    const half = grader.renderHalf(source);
    if (!half) {
      row(true, 'no float16 chain here: the 16-bit read-back is not made (skipped)');
    } else {
      let worst = 0;
      PATCHES.forEach((p, i) => {
        const want = sampleWith(wideCube, p[0], p[1], p[2], 'tetrahedral');
        const o = ((H >> 1) * W + i * CELL + (CELL >> 1)) * 3;
        for (let k = 0; k < 3; k += 1) worst = Math.max(worst, Math.abs(fromHalf(half.data[o + k]) - want[k]) * 255);
      });
      row(worst <= 1, `the 16-bit read-back holds the cube's own P3 codes: worst ${worst.toFixed(2)} code(s) from the CPU (allowed 1)`);
    }
  }

  // --- 5. A look, wrapped ---------------------------------------------------
  out.push({ head: 'a look under a wide develop (the identity look, so only the wrapping shows):' });
  {
    const layer = (intensity) => [{ id: 'l', source: 'custom', name: 'Look', lut: identityCube(), intensity, enabled: true }];
    const full = cubeOf(wide(), layer(1));
    grader.setLut(full);
    const a = read(grader.render(source), 'display-p3');
    // At full strength every colour is its sRGB self: clipped, then stated in P3.
    const want = PATCHES.map((p) => srgbCodesToP3(...p3CodesToSrgb(p[0], p[1], p[2]).map(clamp)).map(code));
    const w = worstOf(a, want);
    row(w <= 2, `at full strength it answers in sRGB: worst ${w} code(s) from the clipped colour (allowed 2), the red ${JSON.stringify(a[0])}`);
    const inside = worstOf(a.slice(12), PATCHES.slice(12).map((p) => p.map(code)));
    row(inside <= 1, `and leaves every colour inside sRGB where it was: worst ${inside} code(s) (allowed 1)`);
    const soft = cubeOf(wide(), layer(0.4));
    grader.setLut(soft);
    const b = read(grader.render(source), 'display-p3')[0];
    row(b[0] > a[0][0] + 8 && b[1] < a[0][1] - 15, `at 40 % the wide red comes through: ${JSON.stringify(b)} against ${JSON.stringify(a[0])}`);
  }

  grader.dispose();
  narrowGrader.dispose();
  setDitherForTest(null);
  return out;
});

let failed = 0;
for (const r of rows) {
  if (r.head) {
    console.log(`\n  ${r.head}`);
    continue;
  }
  if (!r.ok) failed += 1;
  console.log(`  ${r.ok ? 'ok  ' : 'FAIL'}  ${r.text}`);
}
for (const e of errors) console.log(`  page error: ${e}`);
await browser.close();
if (failed || errors.length) {
  console.log(`\n  ${failed} row(s) failed, ${errors.length} page error(s).`);
  process.exit(1);
}
console.log('\n  A wide render is its numbers, and an sRGB one is still sRGB.');

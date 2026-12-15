# Display P3 — a picture's working space, a render's space

Read before touching `shared/colour/gamut.ts`, `DevelopSettings.gamut`, a luminance weight or a 3×3 that names
primaries, a canvas's `colorSpace`, the graph's `drawingBufferColorSpace` / `unpackColorSpace`, an ICC profile or
`scripts/check-gamut.mjs`. The audit, the design, the plan and the measurements are `docs/display-p3.md`.

## The shape of it (2026-12-15, his «go» on item 5 of `docs/dji-dng-rendering.md` §6)

**Decision**: ONE wide space, Display P3 (D65, the sRGB transfer — so no spatial pass moves). A picture has a
WORKING space (`DevelopSettings.gamut: 'p3'`, absent = sRGB on every stored picture; calibration like the base, never
pasted). A render has an EFFECTIVE space: P3 only when the picture's is P3 AND the destination takes it (a
`(color-gamut: p3)` stage, an export asked for P3); otherwise the develop is handed over without its gamut and the
render is the sRGB path to the bit. **Why**: his rule that a stored picture never moves, and that an sRGB screen
and export keep what they showed. **How to apply**: never read `develop.gamut` to decide a render — ask
`renderGamut`; a new destination (a stage, an export) states whether it takes P3.

**The browser colour-manages every canvas-to-canvas draw**: a canvas left `srgb` receives a wide render correctly
converted and clipped. So only the surfaces that must STAY wide are made `display-p3` (the list is the brief's §4);
a thumbnail, a dropper, a statistic, a video frame need nothing. **Trap**: an untagged `ImageData` is sRGB — one put
into a P3 canvas is converted. Tag it (`new ImageData(data, w, h, { colorSpace })`).

**Rejected**: extended sRGB through the chain (the lattice is [0, 1]³ and clips it anyway); a P3 buffer under
unmoved Rec.709 weights (measured: a grey drifts under saturation); every RAW wide on a P3 screen (moves stored
pictures); wide video (ruled out with HDR, `media-pipeline.md`).

## The arithmetic is ONE module, and the sRGB weights stay literals (2026-12-15)

`shared/colour/gamut.ts` (pure) derives both 3×3 from the primaries, keeps their rows summing to exactly 1 (a grey
is a grey to the bit), and holds the two luminance vectors: `LUM_SRGB` is the literal `0.2126, 0.7152, 0.0722` the
develop always used — NOT the primaries' sixth decimal, or the sRGB path would move — and `LUM_P3` is that vector
carried through P3 → sRGB, so one luminance is read off both spaces by construction. **Trap**: `lut/transfer.ts`'s
`toLinear` / `fromLinear` CLAMP to [0, 1]; a conversion between gamuts needs the unclamped, sign-mirrored curve
(`p3CodesToSrgb`, as `glsl.ts`'s `SRGB_TRANSFER`). **The P3 profile** (`exif/icc-p3.ts`) is `icc-srgb.ts`'s builder
with computed colorants; checked against LittleCMS (Pillow's ImageCms, our P3 profile → our sRGB profile): 0 codes
from `p3CodesToSrgb` on eight colours. The sRGB profile's bytes are pinned by hash in `icc-p3.test.ts`.

## The develop runs in the picture's own primaries (2026-12-15)

**Decision**: `DevelopSettings.gamut` rides the develop to every reader — `gamutOf(d)` is what the maths, the bake
and (next) the decoder ask; `withGamut(d, gamut)` is how a host hands a render its develop; `sameDevelop` compares
it. In P3: the luminance weights are `DevelopShapers.lum` / `CubeHead.lum` (`u_headLum` in the shader, where a
constant was), `rawMatrixOf` conjugates the stored kelvin matrix, `clipToDisplay` takes the weights, the mixer, the
B&W mix and the wheels take them as a last argument. **Measured in node**: exposure, brightness, contrast, the four
bands, the luma curve, saturation and the kelvin matrix each give an in-gamut colour the SAME colour through both
paths to 3e-16; the only departure of a «luminance» develop is where the sRGB path CLAMPS a channel at black and P3
keeps it (saturation +30 on a yellow) — the widening itself. What reads channels (per-channel base curve, levels and
channel curves, temperature / tint, vibrance, mixer bands, wheels) reads the working space's.

**A cube says its gamut** (`CubeLut.gamut`, set by `composeLutStack` from the develop): the graph and the decoder
read it there, so no grader's constructor changed. A look is wrapped inside the lattice (P3 → sRGB codes, the
sampler's clip → the look → P3), which costs the shortcut «one look at full strength keeps its own lattice» and a
denser lattice: twice the look's size up to 65³. Measured on the shipped cubes against the look itself: a 33³
conversion 2.7 codes at worst on a 33³ wide lattice, 0.9 at 65³; a 17³ creative look 0.6 at 33³. ~250 ms a bake at
65³, held (`heldLattice` keys on the gamut too).

**A layer's develop is told the gamut by its host** — `layersInGamut(layers, gamut)` (`layer.ts`), kept per layer
object so the pass caches still hit. A host that forgets it gets a local saturation on Rec.709 weights over P3
codes: greys stay grey, a saturated red's luminance is 7 % off.

**`DevelopKey` excludes `gamut`** — it is the type of the SLIDER fields, and a string there breaks every
`Record<DevelopKey, …>`.

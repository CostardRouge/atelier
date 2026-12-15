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

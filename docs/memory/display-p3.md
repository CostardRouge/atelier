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

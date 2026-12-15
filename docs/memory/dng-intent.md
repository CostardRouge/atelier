# A DNG opened as its file asks — the intent, the per-channel curve, the radial vignette

Read before touching `develop/dng-intent.ts`, `BaseCurve.per`, the head's `base` table, `FixVignetteRadial`
(`exif/dng-opcodes.ts`, `render/gain-map.ts`) or what `sensor-still.ts` opens a RAW on. The research, the eight files
and every figure are `docs/dji-dng-rendering.md`.

## A DNG's sensor still opens on the file's own intent (2026-12-14)

**Decision**: outside the Develop tool (`sensorStill`: Recap, Trips, the Studio) a DNG taken «as shot» is rendered
at a gain of exactly 1 under ONE base curve composed by `dngIntent` — `BaselineExposure` + `BaselineExposureOffset`,
then the profile's `ProfileToneCurve` or the default curve every DNG reader shares (`DNG_DEFAULT_TONE`, nineteen
readings of the SDK's table) — applied per channel. **Why**: his report (a DNG «looks way better» on his Mac);
measured on eight public DJI files, the metered gain under our Standard curve sat 0.100 of mean encoded luminance
from the camera's render on average (worst +1.2 stop, 27.7 % of a frame at white), the intent 0.020. A Mac,
Lightroom and darktable read these tags; nothing here did (`dng-profile.ts` parsed them for a description).
**How to apply**: the decoder's 1.0 IS the sensor's white (LibRaw normalises on the smallest multiplier, `linear-dng.ts`
reproduces it), so the exposure lives in the curve and `rawGain` is 1 — never both. A negative exposure is the SDK's
`dng_function_exposure_tone`. A positive one is NOT clipped as the SDK clips it: it is rolled off from
`DNG_SHOULDER_KNEE` (half of white) to the sensor's top — under the knee the SDK's value, above it a sky the sensor
held (the one departure, said in the module). A file with a `ProfileGainTableMap` (ProRAW) is given NO intent — its
intent needs that table — and keeps the old opening, as does every RAW that is not a DNG. A develop TAKEN from the
Develop tool (`opts.develop`) is itself, untouched.

**Rejected, with the measurement**: (1) *Auto first* (the curve measured on the embedded render) — refused on
seven of the eight files (DJI's JPEG is locally tone-mapped), and a recap mixing measured and unmeasured frames of
one drone would not hold together; (2) the same intent as a ratio on LUMINANCE — 31 % of a frame at white against
the camera's 1.8 %, see below; (3) a hard clip of a positive exposure — 15.6 % at white against 2.6 % rolled off.

**Recap's kept prints carry the recipe's figure**: `printKey` writes `#sensor2`; a print under a bare `#sensor` is
never read again and `pruneMedia` drops it (`isStalePrint`). **How to apply**: when what `sensorStill` opens on
changes again, raise the figure — a kept print is a picture, not a cache of bytes.

**The curve is a choice outside Develop since 2026-12-15** (`sensor-curve.ts`, `SensorStillOptions.curve`): `file`
is this intent, the four named ones the Develop tool's at the METERED gain — `sensor-outside-develop-build.md`.

**Not done, his call** (brief §6): the Develop TOOL still opens a climbed picture on Auto → Standard at the metered
gain; no default noise reduction or sharpening; `FixBadPixels*` unread; sRGB only.

## A base curve applied per channel, the hue kept (`BaseCurve.per`, 2026-12-14)

**Decision**: `per: 'channels'` on a base curve runs it in `developLinear` BEFORE the tone stage, on the brightest
and the darkest channel, the middle one put back between them — the DNG SDK's `RGBTone`. Absent means luminance, as
every stored picture and every menu choice reads: **no stored picture moves**. **Why**: a tone curve as one ratio
over luminance keeps the chromaticity, so the colour does not follow the contrast, and a channel brighter than the
luminance (a blue sky) is carried past white then pulled to white by `clipToDisplay` — measured, that alone was the
pale sky. **How to apply**: `ToneShape.base` is null in that mode (the curve has already run; the bands act on its
luminance) while the reference white and black still go through the curve; the head carries it as a SIXTH table row
(`CubeHead.base`, domain `baseTop` = what a CHANNEL can reach, not the luminance) and `HEAD_APPLY` reads it for max
and min — `check-render.mjs` holds GPU to CPU on three per-channel rows (≤ 0.66 code). A grey lands where the
luminance mode puts it, to the bit. Only `dngIntent` sets it: the curves a person picks by name (the Develop
tool's menu, and `sensor-curve.ts` outside it) are on luminance.

## FixVignetteRadial rides the Gain map rung (2026-12-14)

**Decision**: opcode 3 is read (`DngOpcodes.vignette`) and folded into the gain field by `gainFieldFrom` — a field
of its own (65 nodes on the long side) when the file has no grid, else multiplying the grid's nodes. **Why**: a
Mavic Pro (FC220) writes ONLY this, 3.20× at its corners, and offered no rung at all; a Mini 2 writes it beside a
grid that then holds colour shading alone. Measured against the camera's render: corners at 0.46 of the centre →
0.70 (camera 0.68). **How to apply**: r is in PIXELS over the optical centre's distance to its farthest corner (the
SDK's normalisation — two crops of one body carry different terms for that reason). It is a gain on light before the
warp, like the grid. **Trap, said**: a roll picture ALREADY stored on *Gain map* for such a body gains the
correction — the rung was half of what the file asks; his own bodies (`dji_fly_*`, grids only) are not concerned.
The rung's label stays «Gain map»; the summary line says `vignette up to 3.20×`.

## Running the gates here

`check-render.mjs` imports `playwright` as ESM and names a browser path this container no longer has: a symlink of
the global `playwright` under `/home/user/node_modules` (outside the repo) and `CHROMIUM_PATH=/opt/pw-browsers/chromium`
run it. Real DJI DNGs for a measurement are public at `raw.pixls.us/data/DJI/` — fetched into the scratchpad, never
the repo.

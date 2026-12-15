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

**Not done**: sRGB only (Display P3 is another session's). **`FixBadPixels*` MEASURED and deliberately NOT applied
(2026-12-15, his «go 3»)**: only the Mavic Pro of the eight files lists bad pixels (`OpcodeList1`, in the RAW
SubIFD — `raw-probe.ts` reads list 3 alone, IFD by IFD), and on the full-size decode at ×4 its 2 169 points are no
further from their surround than random pixels (2.52 against 2.49 codes; none hot in the shadows). **How to apply**:
do not build an opcode-list-1 repair on a hunch — it would have to follow a point through the decoder's flip, tiles,
regions and half size (`raw-decoder.ts`) — unless a file of HIS shows dots at 100 %; then measure it the same way
first (listed points against random ones, ring median, per channel).

## The same opening inside the Develop tool — `File` (2026-12-15, his «go 1»)

**Decision**: the intent is a base curve KIND of its own, `file` (word *File* in the menu), stored as points like
Auto's and Profile's and always per channel (`perChannels`). **The gain stands down under it, in ONE place**:
`rawGainOf` answers 1 where `carriesExposure(baseCurve)` (a `file` curve that is READ) — the metered `rawGain` stays
stored, so *File* ↔ *Standard* is one patch either way, no re-meter, no re-decode, and the pair cannot disagree.
Unread (`needsFileCurve`: a paste, a preset, a climb before the head was read) it draws Standard under the gain,
like an unmeasured Auto; the workbench then reads THIS file's intent (`fileToRead`), or goes to Auto and says so
where the file states none; the export fills it from the RAW, Standard where there is none (it cannot measure).
`dngIntent` returns that kind, so `sensorStill` and the tool hold one curve. **Why not `rawGain: 1` beside a
`profile` curve**: leaving for Standard would have needed a re-meter, and a preset would carry a gain of 1.
**What opens on it — new openings only**: (1) the menu's climb, for a `.dng` (another RAW still opens on Auto);
(2) a follower of a roll whose SENSOR was chosen from this day on — `RollDoc.sensorOpens: 'file'`, written by
`withRollChoice` whenever the choice becomes `sensor` (the new-roll window, the menu's foot, the `develop.opensOn`
command), carried by a `.roll.json`; absent, a follower is on Standard as before: a kept roll never moves.
`followerCurve` is the one rule the stage (`developNowOf.followCurve`), the export's followed branch and
`ontoRollSensor` share. **The rung moved with it**: a climb now lands on the TOP rung the file carries (it landed on
`gain`), and such a roll's follower stands there too (`followBase`). **Why**: measured on FC7303 `0109`, *File* on
the `gain` rung read 0.389 of mean luminance on the stage against the camera's 0.468 — the uncorrected vignette —
and 0.500 on the top rung; the export always climbed to the top, so the stage was the one that differed.
**Traps**: the workbench effect that reads a `file` curve must NOT run for a follower (`!following`) — patching the
draft writes the picture; the delivery sentence builds its own synthetic follower (`use-roll-export.ts`, `open`) and
must stand on the same rung or it claims «the file will differ from the stage». With *File* offered, the file's own
*Profile* curve is hidden (it is half of it) unless a LOADED `.dcp` is chosen or the picture is already on it.
The decoder is still handed the METERED gain (its 8-bit as-shot bytes, a look table's value axis) where
`sensorStill` hands 1: differs only for a file that carries a `ProfileLookTable` — none of the eight DJI files.
Driven at 1440 on that public DNG as a local file: the climb (File ticked, + Warp, «At the exposure its file
states.»), Standard (0.80) and back, a roll created on RAW (follower unwritten, same picture), its export 4000 × 3000
at 0.501 against the stage's 0.500. Not driven: a paste or preset carrying *File*, a Winnow roll, a `.dcp` loaded.

## The detail a DNG opens with — noise and sharpen from its own tags (2026-12-15, his «go 2»)

**Decision**: no second rule — the opening IS Auto detail (`auto-detail.ts`), which on the SENSOR now reads the
file's own noise before its ISO: `DngProfile.noiseProfile` (tag 51041, the planes averaged; `baselineNoise`,
`baselineSharpness` read beside it) → `relativeNoise` = σ / signal at 18 % → colour = 25 × n / 0.02 (Adobe's default
at a small sensor's base ISO, capped 80), luminance from a bilateral range of `LUMINANCE_SIGMAS` × the encoded noise
(0 until that passes the slider's first step, so base ISO gets none — as Adobe's default), masking = luminance, the
sharpen 35 × `BaselineSharpness`. **Why the file and not the ISO**: all eight DJI files state a `NoiseProfile` and
`BaselineNoise` = `BaselineSharpness` = 1; at «ISO 100» a Mini 2 measures 2.5 % and a Mavic 3 1.8 %, where the ISO
rule gave both nothing. **Where it opens**: (1) `sensorStill` as taken passes `openingDetail(head)` to the render —
never beside a TAKEN develop, which brings no detail record (none is invented for a picture that had none); Recap's
print key is `#sensor3` for it; (2) the Develop tool's climb sets a flag and applies the Auto detail VERB once the
picture is on its sensor and its tags are read, only where the detail is still default — so the switch shows ON and
one click undoes it; another RAW states nothing and opens with none; (3) a follower of a roll with
`sensorOpens: 'file'` draws `detailDraft ?? followDetail` (stage, facts corner, the Detail tab's sliders) and its
export passes the same; **trap**: a follower's first develop write puts it on its OWN sensor, so that write also
sets the detail draft (`followDetailRef`), or the sharpening it was seen with vanishes with the roll's base. The
follower's Auto switch reads off while its values are the roll's — known, harmless (a click writes the same record).
**Measured** on FC7303 `0109` at 4000 px, a 512 px crop: chroma high-frequency energy 2.4 → 1.7, luma 6.25 → 8.55,
no halo seen. Every constant is a named taste constant; NOT matched against his Mac's own amounts. Driven in the
pane: the climb (Auto detail lit, Colour 32, Amount 35, «the file's noise 2.5 % · the sensor») and a RAW roll's
follower unwritten with the same values. Not driven: the follower's first write, a high-ISO file.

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

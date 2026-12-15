# Display P3 — a wide picture shown and delivered wide

2026-12-15. Item 5 of `docs/dji-dng-rendering.md` §6 (his «go»): a Mac draws a RAW into Display P3, Atelier
clipped everything to sRGB. This is the audit, the design, the plan in commits and what is his to decide. The rules
a later agent must keep are `docs/memory/display-p3.md`. It supersedes `docs/lightroom-gaps.md` §11, which measured
the same three clips in September and was parked «until a P3 screen he delivers to».

## 1. The goal, and the two things it must not do

A picture whose source holds colours outside sRGB — first a RAW read from its sensor, then any wide still (a phone's
P3 HEIC or JPEG) — is **shown** in Display P3 on a screen that has it and **delivered** as a P3-tagged still when
asked. It must not move a stored picture, and it must not change what an sRGB screen or an sRGB export shows.

## 2. The audit — where sRGB is assumed

| Where | What assumes sRGB / Rec.709 | Wide needs |
| --- | --- | --- |
| RAW decoder (`raw-image.ts` `applyCameraMatrix`, `applyLookTable`, `applyLookLinear`; `linear-dng.ts` `developTile`; LibRaw's own sRGB when the read has no `rgb_cam`) | camera → **sRGB**, then a clip to [0, 1] per channel: every colour past sRGB is gone at decode | one more 3×3 before that clip |
| As-shot bytes (`RawDecoded.bytes`, an untagged `ImageData`) | read as sRGB by every 2D canvas | tagged with the plane's space |
| The develop (`develop.ts`, `mixer.ts`, `grading.ts`, `HEAD_APPLY` in `glsl.ts`) | Rec.709 luminance weights in five places; `rawWb.matrix` stored in linear sRGB; `clipToDisplay` pulls to the sRGB cube | weights and matrix of the working space |
| The lattice (`composeLutStack`) | domain [0, 1]³ of sRGB codes; every `.cube` and film stock authored for Rec.709 | a wide domain, looks wrapped |
| The graph (`graph.ts`) | default `drawingBufferColorSpace` and `unpackColorSpace` (`srgb`): an 8-bit P3 source is clipped on upload, the canvas is sRGB | both set per render |
| Spatial passes (detail, presence, layers, film, vignette, gain map, repair) | a Rec.709 luma for a mask or a kernel; the sRGB **transfer** | nothing: Display P3 has the sRGB transfer, and a luma for a kernel is not a colour |
| Every 2D canvas between the grader and a screen or a file (the stage's, `roll-render.ts`'s, thumbnails, pickers, statistics) | default `srgb` context | only the ones that must stay wide (§4) |
| Encoders | `toBlob` JPEG, `png-write.ts` (`iCCP` = our sRGB profile), `icc-srgb.ts` stamped on every JPEG, EXIF `ColorSpace = 1`, Ultra HDR (`linearFromBytes`, a check that decodes into sRGB) | a P3 profile and tag |
| Video (`webcodecs-export.ts`, `colour-tag.ts`) | Rec.709 SDR by construction; mp4-muxer has no P3 primaries | **nothing — stays Rec.709** |

Measured here first (headless Chromium, `scratchpad` probe): a WebGL2 canvas takes `drawingBufferColorSpace =
'display-p3'` and can be switched back; a P3 red drawn into an sRGB 2D canvas reads `255,0,0` (clipped, the colour
managed), into a P3 one `255,0,0` kept; `toBlob` from a P3 canvas writes a profiled JPEG and PNG that decode back to
`254/255,0,0` in P3; `unpackColorSpace` keeps or clips on upload as asked; an sRGB red lands at `234,51,35` in P3.
`--force-color-profile=display-p3-d65` makes `(color-gamut: p3)` true, so the P3 branch can be DRIVEN here.

**The one fact the design stands on**: the browser colour-manages every canvas-to-canvas draw. A canvas this work
does not touch keeps receiving sRGB — correctly converted, clipped — so the plumbing can be done one surface at a
time and nothing in between is ever wrong, only narrow.

## 3. The design

**One wide space: Display P3** (D65, the sRGB transfer). Not Adobe RGB, not Rec.2020: his Mac, iPhone and iPad are
P3 screens, a browser canvas speaks exactly `srgb` and `display-p3`, and sharing the transfer means no spatial pass
moves.

**A picture has a working space** — `DevelopSettings.gamut: 'p3'`, absent on every stored picture (= sRGB). It is
calibration, like the base and the camera profile: read only on a RAW rung, carried by no preset, paste or batch verb
(`withoutBase`). A picture NEWLY put on its sensor gets it; a stored one gets it only by a switch (*Colour space* in
the base menu). So no stored picture moves.

**A render has an effective space** — `renderGamut(develop, destination)`: P3 only when the picture's working space
is P3 AND the destination takes it — the stage on a `(color-gamut: p3)` screen, an export asked for Display P3.
Otherwise the render is handed the develop WITHOUT its gamut and is today's sRGB path to the bit: an sRGB screen and
an sRGB export see what they saw.

**In P3 the chain's numbers are P3 codes, end to end** — the develop runs in the picture's working space, as
Lightroom's does in its own:

- *Decoder*: `RawDecodeOptions.gamut` folds sRGB → P3 into the camera's matrix (and after the hue/sat map and the
  look table), BEFORE the clip. The decode cache key carries it.
- *Luminance* is the working space's (`0.2290, 0.6917, 0.0793`): exposure, the tone curve, the luma curve and
  saturation are functions of true luminance or linear in the colour, so they give the SAME colour as the sRGB path
  wherever that colour fits sRGB. `rawWb.matrix` is conjugated (`S→P · M · P→S`): the same too.
- *What reads a colour's channels* — the per-channel base curve, levels and channel curves, temperature and tint,
  vibrance's weight, the mixer's and the B&W mix's bands, the grading wheels — reads the working space's channels. An
  in-gamut colour may then differ from its sRGB render by a little; measured in §6.
- *A look is authored for Rec.709* and answers in Rec.709: inside the lattice each layer is wrapped P3 → sRGB (clipped)
  → the cube → P3, so a look does exactly what it did to every colour it was made for, and a picture under a look at
  40 % keeps 60 % of its wide colour.
- *`clipToDisplay`* pulls to the P3 cube: that is the widening.
- *The graph* reads the space off its passes (the cube says `gamut`) and sets the drawing buffer and the unpack
  space for that render.

**Rejected, with the reason**: (1) *extended sRGB* (negative channels through the chain) — the lattice is [0, 1]³, so
any picture with a look or a mixer would be clipped at the cube anyway, and every `pow` in twelve shaders would need
a sign; (2) *a P3 buffer under sRGB maths with no weights moved* — greys drift under saturation, measured;
(3) *showing every RAW wide on a P3 screen* — it moves stored pictures; (4) *a wide working space for video* — HDR
and wide video are ruled out (`media-pipeline.md`).

## 4. Which canvases go wide

Only these; every other one (thumbnails, statistics, the dropper, the making-of, video) stays sRGB and stays right.

- The Develop stage's visible canvases, when the screen is P3 and the picture is wide.
- `roll-render.ts`'s delivered canvas, its float cut and its sharpening (`ImageData` tagged), for a P3 export.
- The files: our own P3 ICC profile (`exif/icc-p3`), `iCCP` in a 16-bit PNG, EXIF `ColorSpace = 0xFFFF`.

## 5. The plan, in commits

| # | Delivers | Verified by |
| --- | --- | --- |
| 1 | This brief, the memory file | — |
| 2 | `shared/colour/gamut.ts` (pure): primaries → matrices, weights, conjugation, code conversions; the P3 ICC profile | specs; the profile's matrix against the module's |
| 3 | The develop in a working space: `DevelopSettings.gamut`, weights through `developLinear`, the mixer, the wheels, `clipToDisplay`; the head's `lum` and conjugated matrix (CPU and GLSL); looks wrapped in the lattice; `CubeLut.gamut` | specs (a grey stays grey, in-gamut agreement, sRGB untouched); `check-render` green |
| 4 | The decoder: `RawDecodeOptions.gamut`, the plane in P3, the tagged bytes, the cache key | specs on `applyCameraMatrix`; a real DJI DNG both ways |
| 5 | The graph: drawing buffer and unpack space per render; `scripts/check-gamut.mjs`, the gate | a synthetic wide source rendered both ways and read back; GPU head against CPU in P3 |
| 6 | Develop's export: `RollExport.space`, the delivered canvas, profile and tags, the Export tab's section, the run's line | a file exported, decoded back in P3; an sRGB export byte-identical to before |
| 7 | Develop's stage on a P3 screen; a new opening is wide; the *Colour space* switch; the chip says it | driven with the forced P3 profile; a stored roll unmoved |
| 8 | A sensor still outside Develop (`sensorStill`'s `gamut`), Recap's prints and stills | the print's pixels in P3; the film still Rec.709 |
| 9 | Wide 8-bit stills (a phone's P3 JPEG / HEIC) through the Develop tool | a P3 JPEG developed and delivered, read back |

Built in this pass: see §6. What is not built is said there, never implied.

## 6. Built and measured

*(filled by the commits that build it)*

## 7. His calls — each built on the recommendation, each reversible

1. **A RAW newly on its sensor is wide by default** (recommended: it is what his Mac does and the gap he reported).
   The other way: sRGB unless switched.
2. **Display P3 is asked per EXPORT, off by default** (`RollExport.space`, like HDR) — the web still assumes sRGB and
   Instagram re-encodes. The other ways: per target; or on by default for a wide picture.
3. **A look answers in sRGB** (wrapped). The other way: run the cube on P3 codes as if they were sRGB — wider, and
   every look shifts.
4. **An Ultra HDR file stays sRGB** in this pass: its check decodes into sRGB and its map is measured on Rec.709
   luminance. P3 + gain map is what an iPhone writes; it is a pass of its own.
5. **Stored pictures**: a *Make every RAW of this roll wide* verb is not built; the switch is per picture.
6. **Trips and the Studio** draw a sensor still through sRGB canvases and deliver video: they stay sRGB until he
   asks for wide stills there.

## 8. Unseen

Headless Chromium here has no P3 panel. Everything in §6 is NUMBERS read back from canvases and files — which
colours are kept, which are clipped, what a file decodes to. Nothing was LOOKED at on a P3 screen: whether his Mac's
picture now sits beside Preview's is his to see, on one of his `dji_fly_*.DNG`.

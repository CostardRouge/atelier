# Rendering a DJI DNG the way the camera did — research, measurements, plan

2026-12-14. His report: *«when I open the DNG on my Mac it looks way better than in my tool»*. This is what was
found, what was measured on real files, what was built the same day and what is left for his word. The rules a
later agent must keep are in `docs/memory/dng-intent.md`.

## 1. What a DNG reader is supposed to do

A DNG is a sensor **and a recipe**. Adobe's reference renderer (`dng_render.cpp` in the DNG SDK) runs, in this order:
default crop → camera space to ProPhoto → `ProfileHueSatMap` → **exposure** (`BaselineExposure` +
`BaselineExposureOffset`, in stops; a positive one is a gain that clips at white, a negative one a curve that keeps
white, `dng_function_exposure_tone`) → `ProfileLookTable` → **tone curve** (`ProfileToneCurve` when the profile has
one, else the default `dng_tone_curve_acr3_default`, a table of 1025 values that lifts 18 % to 38.7 %) applied **per
channel with the hue kept** (`RGBTone`: the brightest and the darkest channel through the curve, the middle one
interpolated) → the output space's gamma. Before all that, `OpcodeList1/2/3` are mandatory corrections.

Lightroom is that renderer with more on top. Apple's RAW engine (`CIRAWFilter`, what Preview, Photos and Quick Look
use) honours the same tags by default — baseline exposure on, a global tone curve («boost» 1), lens correction,
noise reduction and sharpening that «vary by image», gamut mapping — and has no camera-specific support for DJI
bodies (none is on Apple's list), so it reads them as generic DNGs: by their own tags. darktable 5.x applies
`BaselineExposure` and a DNG's `GainMap` by default; RawTherapee and LibRaw read `baseline_exposure` and use it for
nothing, and LibRaw applies no opcode outside the Adobe SDK.

## 2. What Atelier did instead

Outside the Develop tool (Recap, Trips, the Studio — `sensor-still.ts`), a RAW's sensor opened on a **metered gain**
(`autoBrightGain`: the brightest 1 % at white) under **our own Standard curve**, applied **on luminance** as one
ratio. Three departures from the file's intent, each measurable:

1. the file's exposure and curve were ignored — the gain depended on the scene's brightest percent;
2. a curve applied as a luminance ratio keeps the chromaticity, so the colour does NOT follow the contrast (flatter
   greens and seas) and a bright blue sky is carried past white by its luminance, then pulled to white by the clip;
3. `FixVignetteRadial` was counted as «not applied»: a Mavic Pro's DNG carries only that (3.20× at the corners).

## 3. The files

Eight public DNGs from <https://raw.pixls.us/data/DJI/> and two pixls.us threads, six bodies.

| Body | `BaselineExposure` | Profile curve | `OpcodeList3` |
| --- | --- | --- | --- |
| FC220 (Mavic Pro) | 0 | none | FixVignetteRadial (3.20× corners); list 1: FixBadPixelsList |
| FC7303 (Mini 2), two files | −0.75 | none | FixVignetteRadial (2.63× / 2.08×), WarpRectilinear, GainMap 49×65 (colour, 0.97–1.16) |
| FC4382 | +1.32 | `Embedded`, 128 points | a near-identity warp |
| FC9287 | 0 | `Embedded` | a near-identity warp |
| L2D-20c (Hasselblad) | +0.47 | `Embedded` | GainMap, WarpRectilinear |
| Mini 3 Pro | 0 | `Embedded` | GainMap |
| a 2025 body (pixls thread 52484) | 0 | `Embedded` | — |

The embedded curve is the same on every body that has one (18 % → 28.6 %) with a 36×10 hue/sat map. Every file also
states `NoiseProfile`, `BaselineNoise` 1, `BaselineSharpness` 1 and a 960 px preview.

## 4. Measured

Each file through `sensorStill` at 1600 px, against the camera's own render inside it. Mean and median of the
encoded luminance (0–1), and the chroma (mean of max − min channel).

| File | Camera | Before | After |
| --- | --- | --- | --- |
| FC220 | 0.507 / 0.625 | 0.575 / 0.616, corners 0.46 of the centre (camera 0.68) | 0.586 / 0.669, corners 0.70 |
| FC7303 `0765` | 0.396 / 0.355 | 0.401 / 0.352 | 0.391 / 0.347 |
| FC7303 `0109` | 0.470 / 0.485 | **0.682 / 0.701** (+1.2 stop) | 0.502 / 0.505 |
| FC4382 | 0.373 / 0.251 | 0.300 / 0.129 | 0.362 / 0.182 |
| FC9287 | 0.533 / 0.466, 1.1 % at white | 0.488 / 0.395, 9.3 % at white | 0.544 / 0.472, 1.0 % |
| L2D-20c | 0.507 / 0.483, chroma 0.208 | 0.383 / 0.321, chroma 0.131 | 0.507 / 0.464, chroma 0.191 |
| 2025 body | 0.349 / 0.287, chroma 0.199 | 0.418 / 0.356 | 0.347 / 0.291, chroma 0.209 |
| Mini 3 Pro | 0.393 / 0.290 | **0.599 / 0.489**, 27.7 % at white | 0.370 / 0.253 |

Mean distance to the camera's render: **0.100 → 0.020**; worst file 0.212 → 0.079.

Two things found on the way, which decided the design:

- **The luminance ratio, not the curve, paled the skies.** The file's own exposure and curve applied as a ratio
  put 31 % of FC9287's frame at white (the camera: 1.8 %); the same curve per channel, 1.2 %. Simulated offline
  first, then confirmed through the pipeline. Chroma moved with it on every file (0.094 → 0.114 against the
  camera's 0.123 on a Mini 2).
- **Auto (the curve measured on the embedded render) is refused on seven of these eight files**: «a local tone
  mapping» (two halves of the frame 7–11 codes apart) or too few tones. DJI's own JPEG is locally tone-mapped;
  one global curve cannot be fitted to it, and none should be expected to reproduce it (FC4382's lifted shadows).

## 5. Built (2026-12-14)

1. **A base curve can be applied per channel, the hue kept** — `BaseCurve.per: 'channels'`, the SDK's `RGBTone`:
   in `developLinear`, a head table of its own and the shader (`check-render.mjs`: GPU against CPU ≤ 0.66 code).
   Absent on every stored picture, so none moves.
2. **`FixVignetteRadial` is read** and folded into the gain field of the *Gain map* rung — alone (a field of its
   own) or multiplying the file's grid.
3. **A DNG's sensor still opens on its own intent** (`dng-intent.ts`): exposure and tone curve as ONE per-channel
   curve at gain 1. A positive exposure is rolled off from half of white to the sensor's top instead of clipped
   (the one departure from the SDK: on FC4382, 15.6 % of the frame at white becomes 2.6 %, the median unmoved).
   Recap's kept sensor prints are keyed `#sensor2` and made again.

## 6. Left, in the order it would show — his calls

1. **BUILT 2026-12-15** (his «go»): the Develop tool opens a DNG newly on its sensor on its intent — *File* in the
   Base curve menu — at the top rung its file carries, and a roll set to RAW from then on does the same; kept
   pictures and rolls do not move (`docs/memory/dng-intent.md`).
2. **BUILT 2026-12-15** (his «go»): a DNG on its sensor opens with the detail its tags ask for — Auto detail reading
   `NoiseProfile` and `BaselineSharpness` (`docs/memory/dng-intent.md`). The amounts are derived from the file's
   noise and Adobe's published defaults, not matched to a Mac's.
3. **Hot pixels — MEASURED 2026-12-15, nothing to build** (his «go»): of the eight files only the Mavic Pro (FC220)
   writes an `OpcodeList1` — a `FixBadPixelsList` of 2 169 points, in its raw SubIFD — and those pixels do not
   stand out in the decode: at ×4 gain on the full 4000 × 3000 frame, the listed points sit 2.52 codes from the
   median of their ring against 2.49 for as many random pixels, 12 channel samples of 6 471 are more than 20 codes
   over against 2, and in the dark areas none is twice its surround. The seven newer bodies list none. A repair
   would cross the decoder's tiles, flips and half sizes for a defect that is not on the picture; it is not built.
   A DETECTED hot-pixel filter (a long night exposure, which no list covers) is another subject, not asked.
4. **The camera's local tone mapping** (FC4382: shadows lifted far beyond the profile's curve) is not in the file's
   tags; only a local operator would follow it. Not proposed.
5. **Display P3 output**: Apple renders RAW to P3; the suite delivers sRGB. A wider subject (the whole render core).
6. **Opcode order**: a Mini 2 lists its GainMap AFTER the warp, so strictly it applies in warped coordinates; it
   is applied before, as every grid here (0.97–1.16, colour only — under a code at 1600 px).
7. `ProfileGainTableMap` (Apple ProRAW) is still not applied: such a file keeps the old opening.

## 7. Sources

- DNG SDK, `dng_render.cpp` (exposure ramp, exposure tone, default curve, `RGBTone`):
  <https://android.googlesource.com/platform/external/dng_sdk/+/refs/heads/main/source/dng_render.cpp>
- DNG specification 1.6 (BaselineExposure, ProfileToneCurve, opcodes): <https://paulbourke.net/dataformats/dng/dng_spec_1_6_0_0.pdf>
- Apple, `CIRAWFilter`: <https://developer.apple.com/documentation/coreimage/cirawfilter>; WWDC21 «Capture and
  process ProRAW images»: <https://developer.apple.com/videos/play/wwdc2021/10160/>; cameras Apple supports:
  <https://support.apple.com/en-us/127493>
- darktable release notes (DNG GainMap, baseline exposure): <https://github.com/darktable-org/darktable/blob/master/RELEASE_NOTES.md>
- RawTherapee, `rawimagesource.cc`: <https://github.com/Beep6581/RawTherapee/blob/dev/rtengine/rawimagesource.cc>
- LibRaw data structures (`baseline_exposure` parsed, unused): <https://www.libraw.org/docs/API-datastruct-eng.html>
- Sample files: <https://raw.pixls.us/data/DJI/>; threads
  <https://discuss.pixls.us/t/dji-dng-files-in-darktable/52484>,
  <https://discuss.pixls.us/t/looking-for-samples-smartphone-dngs-with-embedded-gainmap/27296/76>,
  <https://discuss.pixls.us/t/wierd-colour-casts-around-the-image-dji-mini-2-drone/39808>

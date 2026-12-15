# Develop — the workbench, its hosts, and the Develop tool

Read when you touch `src/shared/develop/`, the Develop modal in Trips or the
Studio, or the Develop tool. The engine (the develop stage in the cube) is in
`media-pipeline.md`; each host's storage rules are in `roadtrip.md` and
`studio.md`; the tool's plan is `docs/develop-tool.md`; delivering from an
original is `docs/develop-originals.md`. The roll document, the preset book,
the tool's shell and its editor are in `develop-roll.md`.

## The Develop tool is the third editor, over a roll (2026-09-15)

**Decision (maintainer).** A third official tool beside the Studio and Trips,
"with about the same interface as the modal". Four choices, all his: it opens
a **roll** (a document of pictures, each with its develop, crop and — since
roll v5, 2026-09-23 — its own look, plus the roll's export — not a Library view, which would lose its numbers on
reload, and not a hash-keyed catalogue, which would break never-inherit);
**presets are one personal book** shared by the tool and both modals, synced
like a document, trips' lists merged in once and never written again; **v1**
has crop · straighten · flip, JPEG export + send home, filmstrip + batch, a
histogram; and **the shared foundations were built first**, the per-tool
document plumbing left for the roll's own phase (the third copy is where it
gets extracted). It reverses `photo-develop.md` §7.5 ("no ninth tool") and is
NOT the photo studio `studio.md` rejected in August. Plan, seams and phases:
`docs/develop-tool.md`.

## The workbench is shared blocks, and the modal is one layout of them (2026-09-15)

**Decision.** The maintainer wants a third official tool for developing
photographs "with the same interface as the modal", and asked that what the
two share be built once, before the tool exists. So `DevelopSheet.tsx` is now
a dialog that LAYS OUT blocks, and every block is usable by a full-screen
host:

- `use-develop-draft.ts` — `useDevelopDraft(value, stack)`: the numbers, riding
  the host's stack (`stack.setDevelop`) while mounted and put back on unmount;
  `result()` is null when as shot. `useTold()` is the fleeting status line.
- `use-develop-picture.ts` — `useDevelopPicture({file, videoTimeSeconds, cube})`:
  decode within the stage budget, ONE held grader, the paint with the split,
  `usePictureZoom`, and the wipe gesture as `handlers`. State only.
- `DevelopViewport.tsx` — draws that state; the HOST sizes it (`className`) and
  says what an empty frame means (`emptyText`). `DevelopCaption` is the line
  under it.
- `DevelopSliders.tsx` — Light · Tone · Colour and `DevelopSlider`.
- `DevelopSections.tsx` — `DevelopClipboardActions`, `DevelopPresetsSection`
  (owns its naming field, reports it through `onNaming` so Enter belongs to the
  field), `DevelopApplySection`, `DevelopLookSection`. Each reports what it did
  through `onTold`.
- `develop-host.ts` — the host contracts `DevelopPresets` (with `keptOn`, said
  in the ⓘ, and an optional `place`: where the list is kept and the move) and
  `DevelopApplyVerb`.

**Why**: the sheet held Trips' wording ("tick one in the Library", "kept on the
trip") and a tool would otherwise have copied 700 lines including the grader
lifetime and gesture traps. **How to apply**: a change to how a picture is
developed goes into a block, never into `DevelopSheet.tsx`; host words come in
as props; a host that shows another picture under a mounted workbench remounts
the draft with a `key` per picture (`value` is read once — the never-inherit
rule). Verified in the Browser pane on Trips after the split: eleven sliders,
the wipe, the zoom pill, Save current as… with Enter kept by the field, a
preset applied after As shot, Copy enabling Paste, Done writing `+0.7 EV` to
the Picture tab row.

## The inspector row is one component too (2026-09-15)

`DevelopSection.tsx` is the settled row every host draws (sentence · `↺` ·
`Develop…`); Trips' Picture tab and the Studio's Grade tab carried the same
markup twice and differed only in the id, the ⓘ and what opening does. A third
host (the tool's inspector, a lightbox verb) draws it rather than a copy.

## Writers that do not belong to a tool (2026-09-15)

The list rules for presets (a taken name replaced in place keeping id and
position; a blank name or an as-shot develop saves nothing and hands back the
SAME list; a name is taken whatever its casing, and the new spelling is kept)
are `develop-presets.ts`'s `savePresetIn` / `removePresetFrom`, and the book
(`preset-book.ts`) goes through them. The Studio's per-media map goes through
ONE writer, `media-develop.ts`'s `writeDevelop` (Done and the batch verb had
each a copy).

## The histogram is a strip of what is DELIVERED (2026-09-15, D1)

`histogram.ts` (pure, tested) + `DevelopHistogram.tsx`, read by
`useDevelopPicture` and drawn at the top of the column. Rules: it measures the
GRADED picture whole — never the split or "hold for before", which are ways of
looking, not what goes out — so it is keyed on the source and the cube, not the
wipe. It reads a 160 px copy (`HISTOGRAM_SAMPLE_EDGE`): the shape does not
change with pixel count and a stage-sized read-back would cost tens of MB per
slider step. Luma is Rec.709 on the ENCODED values (what a screen shows); a
pixel is clipped when ANY channel is at 254+, crushed only when ALL are at 1-;
the shape is scaled on the inner bins so a blown sky does not flatten the rest
— the end bins are capped and the marks say the share in words. **Trap**: the
read is scheduled on `requestAnimationFrame` so a slider paints first, but a
page that is not compositing (the desktop app's hidden Browser pane) never
fires rAF even while `visibilityState` says visible — a 120 ms `setTimeout`
races it, whichever comes first. The bars are a fixed light over `bg-frame`,
never a theme token: `paper` is dark in the darkroom. Verified in the Browser
pane on a PNG with a known 6.25 % white block: `whites 6.3 %` at as shot, 28 %
at +1.5 EV (over the hook's stored +0.7), none and `blacks 2.5 %` at −2 EV.

**RGB, the clipping view and the readout (2026-09-23, audit item 15).** The
strip draws R, G and B apart (`channelShapes`, one scale for the three, SVG
`mix-blend-mode: screen` so overlap goes white); `Histogram.bins` (luma) stays
for the curve's backdrop. What counts as clipped is ONE rule,
`render/clipping.ts` (`clipOf`: white if ANY channel ≥ 254, black only if
EVERY one ≤ 1), read by the strip's percentages, by `clip-pass.ts` (its GLSL
twin, tested on the value the canvas WILL round to — ≥ 253.5/255, < 1.5/255)
and by the readout. The view is a PASS after sharpen and under the mask's wash,
asked for only by the stage and the loupe (`graderFrom`'s last argument) — the
histogram, `delivered()`, `snapshot()` and every export pass nothing, so it can
never leave (measured: the percentages do not move with J). The **readout**
reads ONE pixel of the stage canvas per animation frame under a mouse or pen
(never a finger, which pans) and is a STORE (`readout-store.ts`), not state:
as state it re-rendered the whole workbench per mouse move; only
`DevelopHistogram`'s line subscribes. A painted pixel would read as the mark's
own numbers, so the marks are Lightroom's red `255,0,0` and blue `0,128,255`,
each with a channel at 255 — no UNPAINTED pixel within a step of one can exist
(it would be clipped to white and painted), so `readoutOf` decodes a mark back
to *clipped to white* / *crushed to black* exactly. Known limit: the film node
draws LAST, after the pass, so a grained picture's marks carry grain and a
readout over them shows numbers. The view is never remembered past the session
(a red wash met on the next visit reads as the picture). Verified headless on
a PNG with white, black, a red-only clip and a mid grey: every mark where the
rule says, the readout decoding each, J and the end words toggling.

**Under the hand the stage is graded at HALF size** (2026-10-14, P3, his
«vas-y pour la P3»; `docs/develop-performance.md` §2.6): `stage-hand.ts`
(pure) + a second slot in `useDevelopPicture` (`handSlot`), drawn up through
the stage's own `drawDelivered`, whole again once the hand lets go. **The
hand is a held POINTER, a recent wheel or a step close behind the last
paint — never time alone**, and the settle waits for the pointers to lift:
on a slow device React and the histogram between two steps outlast any
window, so a time-only test never engaged, and a settle on the delay alone
drew a whole stage mid-drag. The second grader is warmed 700 ms after a new
picture's first paint. **How to apply**: a new interactive surface that
re-grades per step reads `handSize` / `isHandStep` rather than its own
timer; the export, the histogram, thumbnails, `delivered()` and the crop
stage never take the half grader.

**Inside a burst of steps the histogram waits** (2026-10-14, his «pas du
tout fluide» about the sliders): a read is a second render AND a readback,
and the readback waits for the GPU to finish the stage's own render — in a
production build 11 reads in a 1.6 s Contrast drag cost 0.93 s of the main
thread (headless, SwiftShader). The read now runs the next frame only at
rest; within `HISTOGRAM_BURST_MS` (400) of the last read it waits for the
steps to stop (`HISTOGRAM_QUIET_MS`, 150) or for the burst's read to fall
due — 5 reads for the same drag. **How to apply**: anything that reads a
graded picture back per change (a readout, a thumbnail, a measure) follows
the same rule; a dev build hides this cost, its renders being slow enough
that rAF already folded the steps — measure a drag on `vite build`.

**The histogram renders through a slot of its OWN** (2026-10-02, the audit's
PERF-02): `histSlot`, a 160 px grader (`fitRenderSize` to
`HISTOGRAM_SAMPLE_EDGE`) borrowing the stage cache's cubes like the
thumbnails' `belowSlot`. Measuring through the stage's slot — asking WITHOUT
the looking passes the stage draws with (a mask's wash, a blink, the
clipping) — swapped the stage's passes twice per slider step and rendered
the whole stage twice; and with nothing shown, the second render of an
unchanged picture is exactly what makes the held grader copy the stage to
the CPU every step (`held-grader.ts`) — the 2026-09-22 pass had recorded it
and left it. The kernels scale with the sample (`pixelScale × 160 / stage`),
which at this size is noise; the post-crop vignette is passed now, as the
stage's own call does — it is part of the picture and the histogram had left
it out. A mechanism, not a timing: the bench's counters cannot tell a 4K
render from a 160 px one.

## The curve editor is a workbench block, and its drag taught two rules (2026-09-17, P1)

`DevelopCurve.tsx` (the paint and the pointer plumbing) over `curve-edit.ts`
(pure, specs on `pointAt`, `moveCurvePoint`, `addCurvePoint`,
`removeCurvePoint`, `curvePath`). One square with the picture's own histogram
behind it, the five channel tabs, and the `curves.ts` spline over the identity
diagonal. Drawn by BOTH hosts from the same block — `DevelopSheet` and the
tool's `PictureWorkbench` each gained three lines — and the draft hook grew
`patch(partial)` for a field `set(key, value)` cannot name.

**Two rules the browser found, neither of which any test could have:**

- **A drag must read the value from a REF, not from the render's closure.**
  Pointermove fires far faster than React re-renders, so every move of a drag
  applied to the curve as it was when the pointer went DOWN, and the last write
  won: a drag from the middle of the diagonal stored TWO points instead of
  three, silently throwing away the point the same gesture had just added.
  `liveRef` (the curve) and `grabRef` (the point) advance synchronously on
  every write; the `dragging` state is kept for the PAINT alone. Same family as
  the crop pinch's "two writes in one event" (`develop-roll.md` D8) and the
  roll's one updater — **assume it for any new drag that writes a structure.**
- **`vectorEffect="non-scaling-stroke"` puts `strokeWidth` in SCREEN pixels.**
  With a `0 0 1 1` viewBox a width of 0.008 is then sub-pixel and the curve did
  not appear at all — invisible, with all four gates green and no console
  error. Every stroke in that box now carries the attribute AND a pixel width.
  A drawing whose only failure mode is "nothing is there" has to be looked at.

**Levels have no panel on purpose.** The engine carries them
(`curves.ts`), but a curve whose END points drag is already the black/white
point gesture, so a second control for the same thing would be clutter. The
numeric row arrives with the auto-adjust that computes it (P2 of
`docs/photo-editor.md`), which is what levels are naturally the target of.

Verified in headless Chromium against the real dev server, on a canvas-made
gradient dropped onto a roll: the editor drew with the histogram behind it, a
drag from mid-diagonal to 0.12 stored
`luma: [{0,0},{0.5,0.68},{1,1}]` through the roll's write-through, the stage's
pixels moved (26→49, 89→177, 150→255 on the ramp), the settled row read
`curve luma`, the tab wore its dot, and no page error fired.

## The tone curve rolls off at both ends and never clips a hue (2026-10-05)

**His report**: moving highlights, shadows or whites left parts of the picture
burned where Capture One stays soft and controlled; he wants that *«pour
toutes les expositions»*. **Read in the code, four causes**: `toneCurve`
clamped to [0,1] after the bands AND after contrast (contrast +100 made every
code above 0.80 white, blacks −100 every code under 0.2 black); `developLinear`
clamped the luminance to 1 BEFORE the curve, so a RAW's headroom was never a
number the curve could act on; the highlights band was the shadows' mirror, a
bump ZERO at white — so highlights −100 darkened the three-quarter tones and
left the top tenth untouched, a burned hole ringed by the recovery (the sky
case he saw); and the end of the stage clipped PER CHANNEL, which rotates
hue (a warm highlight turns yellow, then white) while every other stage keeps
«a grey stays grey, no hue rotates».

**Decision — the engine** (`develop.ts`, the GLSL twin in `glsl.ts`
`HEAD_APPLY`, the table in `develop-head.ts`): (1) the curve's domain is
EXTENDED above white, `encodeTone`/`decodeTone` — sRGB to 1, then
`1 + 0.3047·log2(Y)`, C¹ at white (the encode's slope there times ln 2). (2)
`bandWeights.hi` is `u(2 − u)`: zero at mid-grey, 1 at white with zero slope,
held at 1 above; whites `u²`, held at 1 above; the lower half unchanged (a
lifted black is fog, a burned white is a defect — the asymmetry is on
purpose). (3) `ToneShape` (`toneShape(d)`, once per develop, on
`DevelopShapers.tone`): `top` is where the bands + contrast send the REFERENCE
white — the displayed white after the gains (so exposure +1 rolls off), moved
up to the sensor's top (`rawGain`) by the RECOVERY `min(1, −highlights/100 +
−whites/100)` — and the shoulder is a cubic Hermite `[knee, top] → [knee, 1]`
(slope 1 at the knee, 0 at white, white above), `knee = 1 − min(0.35,
0.75·(top − 1))`; `bottom`/`toe` mirror it at black. `top` is 1 — no shoulder,
every pixel bit-identical — unless a slider or a gain pushes the reference
past white, and it grows continuously with them; it is capped two stops up
(`TONE_ROLLOFF_STOPS`), past which a burn is a burn and the J view says so.
Fritsch–Carlson: the compression ratio stays under 2.8, so the cubic is
monotone. Order: bands → contrast → toe → shoulder → brightness (a gamma that
keeps both ends, so it never overshoots what the shoulder bounded). (4)
`clipToDisplay` at the stage's end, the HUE kept always: a blend on the hue
line between the pixel SCALED by its brightest channel (colour kept,
brightness given up) and the pixel pulled toward the grey of its luminance
until that channel is white (brightness kept, colour given up; white when
brighter than white), weighted `max(max − 1, min) / max` toward the latter —
so a saturated colour just past white keeps its colour, far past white or
near grey it goes to white, and a ramp through the clip never darkens. One
rule in the CPU stage and the shader, applied once at the HEAD's end (and at
the tail's, for a wheel that pushes past white). **Why not the
luminance-keeping projection alone** (the first version, caught by the
gate's half-source row at 20 codes): pure yellow's luminance is 0.93 of
white's, so keeping it turns a clipped yellow near-white at once — a cliff
where half a code of red moved blue by twenty.

**What changed for stored documents, accepted**: any develop with highlights
≠ 0 renders differently at its top (the band's shape); any with exposure > 0,
contrast > 0 or whites > 0 rolls off where it clipped; a clipped saturated
highlight keeps its hue where it shifted toward a secondary. A develop that
pushes nothing past white is the same to the ulp. `auto-develop.ts` solves
`autoBands` against `bandWeights` and needed no change (the shoulder never
engages on a render with a negative band).

**What C1 does that this does not**: its default curve already carries a
shoulder (Film Standard), so its as-shot RAW rolls off before any slider;
here the as-shot is linear to the display and the rolloff attaches to the
sliders — the metered `rawGain` keeps its meaning, and «untouched is
bit-identical» holds. Lightroom's Highlights is a LOCAL (edge-aware) tone
mapper; this one is global, like C1's HDR tool.

**Measured** (`develop.test.ts`, «the toe, the shoulder and the display
clip»; the gate's «the tone engine's TOP» rows in `check-render.mjs`): the
GPU twin on two stops of headroom with highlights −100, contrast +20,
temperature +40 — worst 0.64 code against the CPU, no step down along the
ramp, the sensor's top at white (its last fifth within four codes of it,
the shoulder's zero slope), R ≥ G ≥ B kept on the warm row; the gate's
half-source row now allows 3 codes (one pixel at a yellow's clip onset).
The one cost found: the TAIL's lattice (a grading wheel under the head) now
bends in all three channels where one crosses white, and 33³ interpolates
across it at up to 2.65 codes in its last cell (`lut-stack.test.ts`);
nothing elsewhere moved past 0.35 of a code.

**How to apply**: a new tonal control is a term of `rawTone` and, if it can
push past white, a term of `toneShape`'s reference — never a `clamp01`; never
clamp the luminance before the curve; a tone table on `CubeHead` spans
`[0, toneTop]` and the GPU reads it at `L / u_headToneTop`.

## A RAW's BASE curve rides the head's tone table (2026-10-07)

**His ask**: Capture One's *Base Characteristics → Curve* (Auto · Film Extra
Shadow · Film High Contrast · Film Standard · Linear Response). On the sensor
rung Atelier had NO base curve — the decode in linear light, sRGB-encoded,
times `rawGain`: C1's Linear Response — while the camera render carries the
camera's curve, which is why a sensor picture read flatter than its render.
**Decision** (`base-curve.ts`, pure; `DevelopSettings.baseCurve`, optional):
`linear` · `standard` · `contrast` · `shadows` · `auto` · `profile` (C7,
`camera-profiles-build.md`); ONE Fritsch–Carlson
curve (`makeCurve`) on the EXTENDED encoded luminance, drawn on [0,1] and
continued above white as a line at its own slope there (floored at 0.25) so a
RAW's headroom stays a number for the recovery and the shoulder. Applied as
the FIRST step of `toneCurve` (`rawTone(base(L))`), i.e. after the Kelvin
matrix, temperature, tint and exposure, before the bands, contrast, toe,
shoulder and brightness; `toneShape` sends its reference white and black
through it, and exists (non-null) for a curve alone. The named three are OUR
designs, said so on screen — C1's are unpublished, never claim them. **Why
no shader change**: the head's tone table is `toneCurve` tabulated, so the
curve is IN the table and `HEAD_APPLY` reads it as it reads the sliders — one
truth, held by the gate's «a RAW's BASE curve» rows (GPU vs CPU ≤ 0.64 code
on black → two stops past white, four cases; Linear = no curve, 0 codes).
**Rules**: absent = Linear, so nothing stored changes; it acts only where
`isRawDevelop` (`effectiveBaseCurve`) — on a render it would be the camera's
curve twice; it is NOT an edit on a render (`isDefaultDevelop` ignores it) but
IS worth carrying (`carriesDevelop`: the clipboard, a preset); `withoutBase`
KEEPS it but strips an Auto's measured points (`portableBaseCurve`) — an
unmeasured Auto (or unread Profile) draws Standard; numbers that LAND (paste, preset, apply-to,
reset, `setDraft`) go through `landBaseCurve`: the source's curve where it
chose one, else the target's own, and an incoming bare Auto keeps the
target's own measurement. `developTail` zeroes it (head only). **How to
apply**: a new tone stage that belongs to the MATERIAL goes before
`rawTone` in `toneCurve` and through `toneShape`'s reference, never in the
shader; any new door that writes a develop onto another picture uses
`landBaseCurve`.

**Where it is chosen** (`DevelopBase.tsx`): a *Base curve* row under the
sensor's row in the file's menu — a `Segmented` of four fixed words drawn
whether or not the picture is on the sensor (no control appears or moves),
the chosen curve's sentence under it only while on the sensor, the prose
behind an ⓘ; a pick from below the sensor CLIMBS to `steps[0]` first.
**The opening curve** (`openingBaseCurve`: the picture's own, else
Standard) is written by every door that PUTS a picture on its sensor and by
nothing else — the menu's climb (`PictureWorkbench` `onBase`), the roll's
sensor (`ontoRollSensor`, the follower's `developNowOf` / `rollBase` in `develop-now.ts`,
both synthetic develops of `use-roll-export.ts`) — so the stage and the
export agree for a follower never written, a remeter (rawGain → null) never
adds one, and a develop stored before 2026-10-07 stays Linear. A follower
that picks a curve is written (the write-through counts `baseCurve` like
`rawWb`). Driven headless on a synthetic DNG LibRaw decodes (`testing.md`'s
recipe): the climb wrote Standard, each pick stored and moved the stage's
grey ramp (codes at 1/11 of it: Linear 9 · Standard 6 · Contrast 4 ·
Shadows 12), no page error.

**Auto, measured** (`base-curve-fit.ts` pure, `measure-base-curve.ts` the
browser half): the stage's OWN decode (`RawDecodedInfo.half` + `file`, so
nothing decodes twice) as linear luminance × the gain, against the render
the file carries asked of `decodeStill` at 512 px (the one door — never the
full-size bitmap), both read on a 72-cell grid, FLAT cells only (an edge
mis-registered by a cell is a wild point), the render through a
magnification searched over 0.98–1.08 about the centre (a DJI render is
4.93 % tighter than its sensor), the median render tone per band of 24,
pool-adjacent-violators, (0,0) and an extrapolated white. **Refusals, said
and stored as Standard**: render long edge < 640 (`FIT_MIN_RENDER_EDGE` —
NOT a fit limit: on synthetic data the grid reads the curve within 2 codes
from 1920 down to 320 px; it guards against THUMBNAIL renders, a HIF's 160 ×
120, a DNG's 256 px preview; a DJI's 960 × 540 passes), an aspect > 3 %
apart, < 6 bands of tone, a median residual > 4 codes, or two HALVES of the
frame (left/right, top/bottom) disagreeing by > 6 codes band by band — the
median residual alone let a local lift through at 0.12 code, measured, so
the halves are the real «one curve» test. **Measured, synthetic only**
(`base-curve-fit.test.ts`): Sony-like same frame 0.07 code residual, 0.18
worst gap to the true curve; DJI-like 960 × 540 at 4.93 % found scale 1.05,
gap 1.9 codes (the 0.005 scale step); headless on a synthetic DNG LibRaw
decodes, 0.22 code and the stored points on the S the render was made with.
**Never on a real ARW or DNG of his** — a real camera's colour (saturation
moving luminance per hue) may raise the residual and the halves' gap past
their thresholds on some pictures; tune `FIT_MAX_ERROR` / `FIT_MAX_SPLIT` on
his files before trusting a refusal rate. **Rules**: measured ONCE where an
Auto has no points (newly on the sensor, picked, or a preset/paste's bare
Auto — `needsMeasuring`), on the decode in hand, points stored with the
median error like `rawGain`; picking Auto on a measured Auto keeps it (no
silent re-measure; Standard then Auto measures anew); an unmeasured Auto
draws Standard everywhere, the export included, and the export never
measures. **Defaults** (his decision 1): the menu's climb writes a bare
Auto (measured on the decode it causes, Standard on a refusal); the roll's
sensor choice keeps `openingBaseCurve` = Standard, because a follower
nobody opened has no decode to measure on and its export must equal its
stage.

## Auto is TWO verbs, measured on the picture as shot (2026-09-17, P2)

`auto-develop.ts` (pure) + the `Auto` and `Levels` sections of
`DevelopAuto.tsx`, drawn by both hosts; `useDevelopPicture` gained `stats`, an
AS-SHOT read keyed on the source alone. Rules a later phase must keep:

- *(2026-12-06: what Auto tone WRITES and how it is solved changed — next section; the rules below about measuring as shot, the two verbs apart, the dropper and the clamp said out loud stand.)*
- **Tone and colour never share a click.** A tonal stretch is almost always an
  improvement; a white balance is *exactly wrong* on a sunset, a candle-lit
  room or anything warm on purpose. One "Auto" doing both would make the good
  half unusable, so there are two buttons and no menu.
- **Auto measures the SOURCE, never what is displayed**, so it SETS the numbers
  instead of nudging them and a second press is the same answer. Driven in the
  pane: pressing both twice more left every number identical. A read off the
  graded result would compound, which is the whole reason `stats` is a second
  sample and not the histogram.
- **The maths is solved against this suite's own model**, not against a
  textbook: the level's gamma is `ln(m)/ln(target)` because `makeLevel` raises
  to `1/gamma`, and the white balance is solved for `developLinear`'s two
  reaches (`TEMPERATURE_REACH`, `TINT_REACH`, exported for it). So what Auto
  writes lands where it aimed — a spec develops a flat field through the
  numbers and asserts the channels meet.
- **Two traps the numbers hid.** Round the temperature BEFORE solving the
  tint, or green aims at a level red and blue never reach (a slider holds whole
  units). And solve the tint against the temperature actually KEPT: a cast past
  the sliders' reach clamps, and the tint must aim at where red really landed.
- **A clamp is said out loud** (`AutoColour.clamped` → "as far as the sliders
  reach"): two gains with a range cannot neutralise every cast, and a panel
  that quietly hands back a still-cast picture as though it were balanced is
  the fabrication the battery gauge refuses.
- **Clipped and crushed pixels do not vote** for the white balance: a blown sky
  is (255,255,255) whatever it really was, and letting it in drags every
  picture toward neutral.
- **The median is pulled only PART of the way to mid-grey** (0.6 of it), so a
  picture that is dark because it was meant to be keeps its character.

**No Kelvin on an 8-bit picture, and that is deliberate.** Temperature here
is a channel GAIN, and an 8-bit render carries no as-shot white balance to
offset from, so a number in kelvin would be invented. On a RAW it is real since
2026-09-23 (`raw.md`, «White balance in kelvin») — and only there.

`DevelopSliders.tsx` gained `RangeSlider` — the same row with an explicit
label, range and reset — because Levels needed it and a second copy is how two
panels come to disagree about what a slider looks like.

**The eyedropper is the same solve on a different input** (2026-09-17, P2's
second commit). `whiteBalanceFor(linear)` is extracted from `autoColour`, which
now calls it with the picture's mean while *Pick grey* calls it with the pixel
the author said was neutral — one solve, so the button and the dropper can
never disagree. Rules:

- **It reads the picture AS SHOT**, never the graded canvas, or every pick
  would be measured against the last one.
- **It re-renders the ungraded source through the VERY SAME draw branch the
  viewport paints with** (`drawFramed` when a crop is open, else the plain
  `drawImage`) and reads there. That is why no inverse of the framing transform
  has to be derived, and why a crop cannot make the dropper read the wrong
  pixel — the one place a coordinate mapping could have gone quietly wrong.
- **The letterbox is undone by hand, the zoom is not**: the canvas is
  `object-contain`, so the bitmap sits inside the element box, but the box's
  own `getBoundingClientRect` already carries the zoom/pan transform.
- **A 5×5 average, not one pixel**: one pixel of a photograph is noise, and a
  white balance set from noise wanders.
- **While armed the dropper takes the gesture WHOLE** — the viewport's wipe and
  pan handlers are dropped for that click, since they are the same pointer and
  would drag the picture out from under the pick.

Verified in the pane on a picture that is blue on the left and warm grey on the
right: picking each half gave opposite answers (+100/+100 against −84/+36), which
is what proves the mapping reads where the pointer actually is.

Verified in the pane on a deliberately flat, warm JPEG (70..150, 1.18/0.82
cast): Auto tone wrote `black 69 · white 155` and NO colour; Auto colour wrote
temperature −100 (clamped, said) and tint −36; both pressed again changed
nothing.

## Auto tone writes the luminance sliders, and every answer is CHECKED (2026-12-06)

**His report**: «quand j'applique le mode auto, ça a tendance à saturer et
brûler … je suis toujours obligé d'ajuster». **Measured** on synthetic scenes
(`auto-scenes.ts`): Auto tone wrote `levels.rgb`, a stretch of EACH channel
with a hard clip, from a LUMINANCE percentile — foliage and sky 0 → 43 %
clipped and +80 % chroma, a sunset 12 → 50 %, snow greyed, a night lifted to
murk. **Decision (his yes to the eight recommendations of
`docs/develop-pass-2026-12.md` §3)**, built in `auto-develop.ts`:

- **Tone writes `exposure`, `contrast`, `whites`, `blacks`** — luminance as
  one ratio, the roll-off of 2026-10-05 applies, no hue moves — and writes
  `levels: null`, clearing the stretch an older click left. The tone slot owns
  the five fields; **a memo is compared and put back over the fields IT
  holds** (`sameSlotValues`, `shapedLike`), so a memo stored before the change
  (`levels` alone) still reads, lights, and turns off without touching a
  hand's exposure. Levels are by hand only now.
- **Solved NUMERICALLY through the develop itself** (`lumThrough` = the
  exposure then `toneCurve`; `solveSlider` bisects one monotone slider), not
  by a closed formula: a change of the tone model moves Auto with it. This
  replaces "the maths is solved against this suite's own model" above — same
  intent, no formula to keep in step.
- **The white point is read on the BRIGHTEST CHANNEL** (`SourceStats.peakBins`)
  and a channel rides the luminance RATIO found at the top of the luminance —
  never the curve read at the channel's own value (that over-predicted and
  wrote whites −38 on a flat warm picture).
- **Exposure moves only into the room the picture has**: brighter no further
  than its LIGHTS reaching the top (`LIGHTS_CLIP`, a thousandth — nine small
  lamps were under the white point's 0.3 % and a night went up 1.5 EV when
  driven), darker by how far its blacks stand off black. That is the whole
  "key" rule: an underexposed frame has room at the top, a night does not;
  `AutoTone.key` says *kept dark* / *kept bright*. Only the median's EXCESS
  past a band around the middle is pulled.
- **Contrast** opens a flat picture part of the way, fades out as the median
  leaves the pivot, and stops before either end; **whites/blacks** are placed
  last. Negative whites and a contrast that an end would have to undo were
  tried and removed: two sliders pulling against each other read as an Auto
  that does not know what it wants.
- **The check** (`guardAuto`): the answer is run through `developStage` over
  `SourceStats.sample` (≤ 4096 of the picture's pixels) and backed off — ends,
  then contrast, then exposure — until it burns and crushes no more than
  `AUTO_CLIP_BUDGET` (0.5 %) BEYOND what the material already showed. A verb
  backs off its OWN fields only.
- **Every slider has an Auto cap well inside its range** (`AUTO_*_MAX`): an
  Auto that pegs a slider is one he has to undo.
- **Bands read the picture as tone's EXPOSURE left it** when tone holds
  (`autoBands(stats, tone)`), so a raised frame is not lifted twice — through
  the exposure ALONE: tone's contrast and blacks darken the low end on
  purpose and a band that lifted it back would be one verb undoing the other.
  Held back on a low-key / high-key median. The "+100 at black" pegging is
  gone (the shadows band has no weight at black; the cap is 50).
- **A RAW**: the as-shot sample is the 8-bit copy that ALREADY carries the
  gain (`RawDecoded.bytes`), so `lumThrough` applies no `rawGain` and the
  check converts the sample back to the sensor's range before `developStage`
  (which applies it); the base curve rides `toneCurve`, so its contrast is
  counted. `AutoMemory.develop` hands the material to `runAutoVerb`.
- **`AutoMemory.holds(verb)`** is the truth INSIDE the tick that wrote: the
  one Auto runs tone then bands in one tick and `state()` still reads the
  render before (`live` ref beside `held`).
- **Auto colour**: half the cast (the geometric middle, through the dropper's
  solve) of the NEARLY GREY pixels — saturation `(max − min) / max ≤ 0.2`,
  relative to the pixel, never `/255` (a dark brown ground voted and cooled a
  sunset when driven) — capped ±30, `refused` under 5 % of grey. Pick grey is
  still solved whole. Still off the default plan.
- **Stats for Auto are asked for** (`measureSource(…, …, true)`): the sample
  and `peakBins` are NOT in what a shot record keeps (`shot-bake.ts`), which
  feeds the model and would have grown by 12 kB a picture.
- **The gate is `auto-golden.test.ts`**: per scene, added clipping and gamut
  edge under the budget, chroma +0.03 at most on a colourful scene, a night's
  median < 0.25, snow's > 0.75, a backlit p10 not lowered. Move a constant,
  keep the invariants.

- **What Auto did is said by the SLIDERS, once** (A8): Exposure, Contrast,
  Whites and Blacks sit right under the Auto bar with their departed dots, so
  the menu does NOT repeat the values (a fact said twice — `MEMORY.md`, his
  UX laws). The menu's Tone row says only what no slider shows, while the
  switch is on: *kept dark* / *kept bright* / *highlights kept*
  (`MenuVerb.note`, re-solved from the stats when the menu opens, keyed on
  the material, never on a slider). Keeping the told line until the next edit
  was planned and NOT built: `useTold` is pass E's to change (errors that
  stay), and the sliders already hold the answer.

**Driven** in the Develop tool on four generated JPEGs (foliage and sky,
sunset, night with lamps, snow) through `develop.auto`: foliage contrast +39 ·
whites +50 · blacks −50 with 0 % clipped and chroma 0.338 → 0.344; each
switch lit, the memo holding the five fields. NOT seen by him, nor on a RAW
of his — the taste constants are named for that pass.

## Auto's Amount is ONE dose in the ▾ menu, riding each memo (2026-12-07, lab L1)

**His verdict** on lab L1 (https://claude.ai/artifact/PP5oUnCrijAE1vtfqUmEfp):
the recommendations, but the slider in the **▾ menu** (face B's place) «comme
ça, on n'encombre pas l'interface» — so the bar's summary says the Amount when
it is not 100 % (`Tone · Bands · 60 %`), face B's one fault. Rules taken as
recommended: default **100 %** (the new Auto is held back already), range
**0 → 150 %** in 5 % steps, **one** Amount for every lit verb, **per picture**
in its memos, the last one chosen is this DEVICE's next click
(`autoAmountPref`), and *Auto on each* uses it (all paths go through
`runAutoVerb`).
- **The dose rides the memo** (`AutoMemo.dose {amount, values, held}`,
  `auto-amount.ts` pure): `after` stays Auto's whole answer, `values` what
  the fields hold; the state reads `heldValues(memo)`, so a dosed verb is ON.
  At 0 % the fields equal `before`, which `switchState` would call `nothing`
  — `memoState` turns that back to `on` while a dose is held, or the Amount
  row would vanish under the hand.
- **Only `on` verbs move**: one a hand moved (`edited`), off, or that changed
  nothing is left. My own, Detail, Level, Upright are separate switches and
  are not dosed; Pick grey writes at 100 % (a click of the author's).
- **Past 100 %** `doseAt` brings the share down in 5 % steps until
  `withinClipBudget` (Auto's 0.5 %, the picture's other Auto fields around)
  passes, never under 100 %; the dose says `held`, the Tone row says
  *highlights kept*. The white balance is not checked.
**Driven** in the panel on a generated JPEG: 50 % halves exposure and the
ends, 130 %, double-click back to 100 %, Tone lit throughout, one undo step per
drag. NOT seen by him; no agent command sets the Amount yet.

## The Auto verbs are SWITCHES, each taken back alone (2026-10-02)

**Decision (the maintainer, from his lab https://claude.ai/artifact/BQSDJ7VWvuWGTH1t8L3xzv,
face A, his four questions answered by its recommendations).** After Auto tone
then Auto colour, only one of them may have helped, and ⌘Z — a stack of whole
documents — could only take back the LAST. **Why it is cheap**: every verb
writes its own fields and none is written by two (tone → `levels` until 2026-12-06, the four luminance sliders since — section above —, colour and
Pick grey → `temperature`/`tint`, bands → `shadows`/`highlights`), so a click
is two small records, its slot before and after, and taking it back is
`before` on that slot alone. **How it is built**: `auto-slots.ts` (pure,
specced) + `use-auto-memory.ts` + `AutoSwitch.tsx`. Rules:

- **The state is READ from the develop, never stored on it**: on while the
  slot holds `after`, off once it holds `before`, `nothing` when the click
  wrote what was there (dashed), `edited` when anything else moved it
  (half-lit). That is what makes ⌘Z/⇧⌘Z light and dim the switches with no
  wiring into the history.
- **One click rule**: off → apply; on, edited or nothing → put `before` back
  (an `edited` turn-off drops the hand change on that slot too, said in the
  told line; undo returns it). Pick grey's switch, when lit, turns off before
  it would arm the dropper.
- **A turned-off memo is KEPT and marked `off`**: without the mark a hand
  moving the slot after the turn-off read as `edited` and the next click
  "restored" the pre-auto values over the hand's.
- **Colour and Pick grey share the `balance` slot**: the newer replaces the
  older and INHERITS its `before` while the slot is held, so turning it off
  returns the balance from before any auto.
- **Kept on the develop, per picture (2026-11-12, his ask «auto develop
  status saved in the project»; was session-only since 2026-10-02)**: the memos
  are `DevelopSettings.auto` (`AutoMemos`, read by `normaliseAutoMemos`,
  copied by `cloneDevelop`, compared by `sameDevelop`), so every host that
  stores a develop — the roll, a recap's picture, a Trips slide, a Studio
  media — keeps them through its own `developOrNull`, with no host code and
  no migration (absent = every switch off, the old reading). Each click writes
  its values AND its memos in ONE `onPatch` (one history step); an undo
  restores both, so ⌘Z still lights and dims the switches. **Rules**: the
  STATE is still read off the values, never stored; `withoutBase` drops
  `auto` (a preset, the clipboard, a batch verb carry numbers, never this
  picture's clicks — elsewhere a turn-off would write values it never had);
  `setDraft` (paste, preset, As shot) KEEPS the picture's memos, which then
  read edited/off as the session map did; `isBlankDevelop` ignores them (a
  develop that is memos only stores null — nothing to turn off). Cost
  accepted: a memo-only change (a click that changed nothing) re-keys the
  caches that hash the develop (`JSON.stringify`), once.
- **"Already neutral" still WRITES 0/0** (kept on purpose): with the switch,
  turning it off gives a hand-set temperature back, which was the hidden cost.
- **Trap**: the lit look appended to `developButtonClass` LOST to its own
  `border-line-strong bg-paper text-ink-soft` (Tailwind's order, `frontend.md`)
  — measured `rgb(210,200,179)` on a lit switch; the old armed-dropper look had
  the same bug. `AutoSwitch` picks each state's colours whole.

**The Auto ROW is one bar and a menu (2026-10-20, his pick D of the lab
https://claude.ai/artifact/Wy9RR2chSzhYEXXYgAZhRN; since 2026-12-07 Pick grey is NOT in it — lab L2, «Adjust is in the order of a pass» below — so what follows about its arm describes the picker of White balance)**: six pills wrapped to two
lines at 22rem and three at 18rem (≈330 px off, ≈380 lit, for ≈326 of room).
Now `DevelopAutoSection` draws a split bar as wide as the panel — `AutoSwitch
shape="bar"` running `all`, a mono summary of the verbs not `off` (Pick grey's
armed state says *click something grey*), and a ▾ opening an `AnchoredPopover`
(role dialog, stays open across toggles) where each verb is a whole-line
`role="switch"` row with its state word and a `ToggleField`-looking mark
(on filled, edited half, nothing dashed). Arming Pick grey CLOSES the menu (it
would cover the picture). Rejected faces: A (master Auto in the header + short
chips), B (one segmented well — reads as an exclusive choice), C (glyph tiles,
54 px tall). Cost accepted: a verb is two clicks away, not one. A host without
`all` gets a bar that only opens the menu. Driven in the pane at 1280 and 860
(dark): toggles, Auto's take-back, Pick grey's arm and pick; and in BOTH
hosts' sheet (Trips' Picture tab, the Studio's Grade tab): menu over the
modal, Escape closing the menu only, Done writing the develop. At 375 px
(touch): the bar and ▾ are 44 px, the menu FLIPS above the bar (rows 44 px),
Pick grey's arm closes it and a tap on the picture picks — in the tool's
drawer and the Trips sheet alike. The sheet's FOOTER wraps on a phone (2026-10-20): its
words (`footerHint` · `told`) are one `line-clamp-2` paragraph that takes the
row's free width and, under 820 px, a row of its own above Cancel / Done —
beside them it was squeezed to one word per line. The sheet's settings COLUMN keeps a right gutter of
`pr-2` (2026-11-12, his «slight horizontal scroll»): the presets' rows, their
naming form and *Save this picture's light…* bleed `-mx-2` for their hover
wash, and the column's 6 px made it 2 px wider than itself (354/352 at 1440,
368/366 at 390, measured on every fold and every segmented choice). **Rule**:
a bleed of N needs a gutter of at least N in the column that scrolls it; the
tool's own column has `pr-3` (and `overflow-x-hidden`), which is why only the
sheet showed it. The left half of the bleed is clipped by the scroller in both.

**The Crop tab's Auto level and Crop to subject are switches too** (his
question 3, same day): `tools/develop/crop-switches.ts` (pure, specced) over
the generic `switchState` of `auto-slots.ts`, `use-crop-switches.ts` held by
the WORKBENCH (the panel exists only on the Crop tab; the memory must outlive
a visit to Adjust), and two members on `CropZoneApi` — `stored()` (current
inside the click that wrote, read off `live`) and `restore()` (written like an
undo: zone re-derived as the intent, chip moved only if the format did). Both
verbs write the ONE stored crop, yet the memo is PER VERB, not one slot: level
then subject then subject off must give back the LEVELLED picture (a shared
slot inheriting `before` threw the level away — measured, then reversed). A
crop to the subject waits on the model, so `useSubjectCrop` takes a `record`
callback read through its `live` ref at the write, never a stale closure.
Driven headless: a 4° horizon levelled (lit), off → uncropped, ⌘Z relit, Crop
to subject from the centre (lit), off → the levelled crop with Auto lit again.

Driven headless in the Develop tool (flat warm JPEG): tone + colour lit, tone
off kept colour, ⌘Z relit tone, ⇧⌘Z dimmed it, bands dashed, Pick grey took
the slot and its turn-off gave back as shot, a hand nudge read edited and the
turn-off put 0/0 back. The Trips/Studio sheet shares the section and the hook
and was NOT driven.

## A RAW draws today, from the render its camera wrote inside it (2026-09-17, P3)

`shared/exif/raw-probe.ts` (pure) walks a RAW's IFDs through
`exif-parser.ts`'s OWN reader — `parseIfd`, `num`, `nums` are exported for it,
so the suite has one TIFF parser and not two — and `extractRawPreview` slices
the camera's embedded JPEG out. **No decoder, no dependency, no network**: a
DNG or an ARW now opens in Develop, where it used to say "no browser decodes
this". Rules:

- **PHOTOMETRIC is the discriminator, never compression.** A DNG's sensor
  plane is very often compression 7 as well (lossless JPEG), and taking it for
  a preview hands the browser a CFA mosaic. A render says YCbCr or RGB (6, 2,
  1); a sensor plane says 32803 (CFA) or 34892 (LinearRaw).
- **Walk the SubIFDs (tag 330).** A DNG keeps the sensor plane and the
  full-size render there; reading IFD0 alone finds the thumbnail and misses
  both.
- **Do NOT bounds-check the preview pointer inside the probe.** It reads only
  the first megabyte, and a full-size render in a 60 MB DNG sits far past it —
  checking there threw away the one preview worth having. `extractRawPreview`,
  which knows the real file size, is where the pointer is checked. Pinned by a
  spec with a 45 MB offset.
- **The decode falls back in `loadBadgeSource`, not only in `decodePhoto`** —
  that was the first attempt's mistake, and the picture stayed black. Every
  editor stage decodes through `badge-render.ts`; `photo-frame.ts` is the
  export path. Both now try the preview, and both keep the honest refusal for a
  RAW that carries none.
- **The Library's cover comes from the same render** (2026-09-23, the
  maintainer's ask): `loadImageMeta` falls back to `extractRawPreview` for a
  RAW the browser refused, cuts the 200 px cover from it, and lists the
  SENSOR's pixels (`rawSizesFrom`, the head read once and handed to both) —
  never the render's, which on a DJI would caption a 36-megapixel file
  `960×540`. A RAW with no render keeps the type-only box, and the lightbox
  still refuses (an `<img>` over a RAW says where the picture can be seen).
- **`pictureFidelity` tests `isRawImage` BEFORE the media type.** A RAW off a
  disk usually carries an EMPTY type, so asking the type first labelled every
  DNG a clip. The chip reads `RAW · camera render` and the note says it is the
  camera's JPEG and not the sensor data — the picture on screen is a RENDER,
  and letting it pass for the file's own pixels is the fabrication this rule
  exists to stop.

**The spike is ANSWERED for a DJI DNG** (2026-09-20, two of the maintainer's
own files): an uncompressed 16-bit sensor plane, a **960×540** embedded render
against 8064×4536, GainMap + WarpRectilinear opcodes LibRaw ignores, and the
decode timings — all of it in `raw.md`, «What a DJI DNG actually holds». The
`8064×6048 · sensor JPEG XL · preview 4032×3024` line once written here was a
format EXAMPLE and never a measurement; the real files say something else, and
this is why a DNG looks pixelated beside macOS. ProRAW JPEG XL and ARW still
need his files (`docs/photo-editor.md` P3).

Verified in the pane on a synthetic DNG built around a real canvas JPEG: the
probe read `4000×3000 · sensor JPEG · preview 640×480 · 1 opcode list`, the
stage drew the embedded gradient, the chip read `RAW · CAMERA RENDER`, and the
filmstrip cell showed it.

## A picture says its PIXELS, not only its bits (2026-09-20)

**Why.** `pictureFidelity` named the material and never the size, so a DJI
`dji_fly_*.DNG` read `RAW · camera render` — true, and useless against the
report it caused (*"sharp in macOS Preview, pixelated in Atelier"*). The
render inside that file is **960 × 540** against an 8064 × 4536 sensor plane:
0.5 of 36.6 megapixels, 8.4× short on the long edge. The number IS the answer,
and nothing on screen was saying it. `DecodedPhoto.viaRawPreview` had been
returned by `photo-frame.ts` and read by nobody since P3.

**What it is now.** `pictureFidelity(file, base, pixels)` — the chip carries
`· 960 × 540`, the note the megapixels and, when the file's own pixels are
known, the shortfall (`8.4× short on the long edge of its 8064 × 4536`).
`megapixels`, `pixelsLabel` and `shortfallLabel` are pure and tested beside it.
Rules a later agent must keep:

- **Nothing is claimed that was not measured.** With no `pixels` every
  sentence is exactly what it was before; `shortfallLabel` returns null inside
  2 % of the file's own long edge, so rounding is never dressed up as a loss.
- **`usePicturePixels` measures only where the size SURPRISES and the decode
  is cheap** — a source's proxy (2048 px at most) and a RAW (its render is
  small by definition). An ordinary original is NEVER decoded a second time to
  caption it: a 48-megapixel decode is 194 MB, which is the whole reason the
  stage works to a pixel budget. A host that already measured passes `shown`.
- **The file's own pixels come free**: `MediaOrigin.width/height` behind a
  proxy, `rawSizes()` (a megabyte of the head, no decoder) for a RAW's sensor
  plane. `rawSizesFrom` is its pure twin, for a head already fetched.
- **`rawSizes()` reports the pixels as they are SHOWN** (2026-09-22): both
  sizes are transposed where the capture was held on its side, so the chip and
  the *sensor* rendition row stop printing transposes of each other for one
  photograph, and the delivery headroom is measured on the right axis.
  `RawIfd.width/height`, `sensorIfd()` and `describeRaw()` stay the file's own
  UNROTATED statement — the two views are deliberate, do not unify them
  (`media-pipeline.md`, `raw.md`).
- **The sheet says it, not its hosts.** `DevelopSheet` computes the fidelity
  from the file it was given; Trips and the Studio passed two strings each and
  now pass none, so the three Develop screens cannot drift apart. The props
  survive as overrides that nobody uses.
- **`measurePicture` goes through `decodePhotoSource`**, so a RAW is measured
  at all: a bare `createImageBitmap` refuses a DNG, which left the *Delivers*
  row saying `—` for every RAW on a disk while the run cheerfully delivered
  its embedded render.

Verified in the pane on a synthetic DJI-shaped DNG (an 8064 × 4536 CFA SubIFD
and a real 960 × 540 canvas JPEG as the render — the recipe is in
`testing.md`): the chip read `RAW · camera render · 960 × 540`, `I` drew
*"960 × 540 · 0.5 MP, 8.4× short on the long edge of its 8064 × 4536"*, and
the Export tab's row read `Camera render 960 px → 960 · exact` where it used
to read `—`. An ordinary JPEG beside it read `JPEG · 8-bit · 1600 × 1200`.

## The colour mixer is a develop STAGE, last, in every host (2026-09-23, audit item 12)

`mixer.ts` (pure, tested) + `DevelopMixer.tsx`: `DevelopSettings.mixer`, three
arrays of eight (hue · saturation · luminance, −100..100, Lightroom's bands at
0/30/60/120/180/225/270/315°), null for none — optional, so nothing migrated,
and wired into `isDefault`/`clone`/`same`/`normalise`/`developLines` like the
curves. It runs LAST in `developLinear` (after saturation and vibrance, as in
Lightroom), so it bakes into the one cube and reaches the stage, every export,
every layer and the presets/clipboard for nothing. Rules: the bands are a
PARTITION OF UNITY (a raised cosine between neighbouring centres — equal moves
on all bands equal one global move, no hole between two); every move is
weighted by the pixel's HSV saturation on the ENCODED values (0 at grey, full
by 0.5 — `chromaWeight`), so a grey is bit-identical whatever the bands say;
a hue shift (±30°, never past the next band) is rescaled to the luminance it
had, so hue does not double as luminance; luminance is a gain (±1.5 stops at
full colour); headroom above white is read on its colour and scaled back. It
is in the Trips/Studio SHEET too, not only the tool: it is a global number of
the develop record like the curve, and a mixer pasted or preset into a sheet
that could not show it would render with no control to undo it — "the modals
gain rendering, not panels" is about layers, masks and repair. Not built: the
targeted tool (drag on the picture to move the band under the pointer).
Verified headless: blue luminance −100 took a `70,130,220` sky to `43,83,144`
with a red and a grey unmoved; red hue +100 turned `220,60,40` orange at the
same luminance; ⌘Z undid it.

## Black and white takes the mixer's PLACE, and the mixer waits (2026-09-23, audit item 18)

`DevelopSettings.mono` (`MonoMix` in `mixer.ts`): null is colour, `{ mix }`
IS the treatment — a straight conversion at all zeros is NOT as shot
(`isDefaultDevelop` says so, a document stores it). While set, `monoLinear`
replaces `mixLinear` in `developLinear`: the pixel's luminance times the light
of the bands its hue sits in (the mixer's `bandWeights` and `chromaWeight`,
±1.5 stops), so a grey stays its own grey; the colour mixer is KEPT, not
applied (Lightroom's behaviour — switching back finds the colour work), and
grading runs after, so the wheels tint the grey (a split tone). UI: the
Colour / B&W switch heads the mixer section, which then draws the eight
lights; `V` flips it in the Develop tool (⌘V stays paste). Verified headless:
V turned a `70,130,220` sky to `130` grey at its own luminance, red +60 /
blue −100 took it to `84` and a red to `154`, a shadows wheel tinted the
grey, Colour gave the picture back untouched.

## Colour grading is the stage after the mixer, three ranges that sum to 1 (2026-09-23, audit item 14)

`grading.ts` (pure, tested) + `DevelopGrading.tsx`: `DevelopSettings.grading`
— four wheels (shadows · midtones · highlights · global: hue 0..360,
saturation 0..100, luminance −100..100) plus `blending` (0..100, 50) and
`balance` (−100..100) — optional, null for none, wired into the record like
the mixer and run AFTER it in `developLinear` (Lightroom's order), so it bakes
into the cube and reaches both sheets, layers, presets and the clipboard.
Rules: the three ranges are a PARTITION OF UNITY over the encoded luma
(`zoneWeights`: shadows fall from black to a pivot, highlights rise from it,
midtones are the rest and peak AT it; balance moves the pivot ±0.25,
blending is a gamma `2^((50 − b)/50)` on the two ramps); weights are read at
the luma the pixel ENTERS with, so a wheel's own light cannot move it into
another range; a tint is a per-channel gain of luminance 1 (`hueGain`)
pulled by the saturation (×0.25 at 100), and the pixel is brought back to its
own luminance before the zone's stops (±1) apply — a wheel colours and never
brightens, black stays black. Hue is kept while the saturation is 0, so the
colour is found again. Blending and balance with no wheel moved are "none" and
do not survive a reload — they shape nothing. The wheel is a `role="slider"`
div over a CSS conic gradient (0° at the right, clockwise — `wheelPoint` /
`pointOnWheel` are the geometry, in the spec), arrows turn/strengthen it,
double-click clears its colour. Verified headless on a 30/128/230 grey ramp:
shadows 220°·70 gave `27,29,43` with the 128 midtone untouched; highlights
40°·40 by keyboard `238,228,222`; global light +50 lifted all three; ⌘Z
undid the last move.

## The inspector's sections FOLD, for the session (2026-09-23, the maintainer's ask)

Once the Adjust tab passed a dozen blocks, every section holding two
controls or more became an `InspectorSection` — the one fold Trips and the
Studio already use, not a second one — through `DevelopFold`
(`shared/develop/DevelopFold.tsx`, ids `develop.<block>`): Light, Tone,
Colour, Presence, Levels, Curve, the mixer, grading, Presets, Apply to…,
Look on Adjust; Repair, Noise, Sharpen on Detail. **His rules**: the fold
survives changing picture but is NEVER on the document — it lives in
`sessionStorage` (`remember: 'session'`), so a reload keeps it and a new tab
starts from the defaults; Auto is NOT foldable (one bar), nor is
Fringing (one slider) or an Apply-to with one verb — they wear the same
header with no chevron (`foldable: false`). **Mine** (he left it to me):
folded by default are Levels, Curve, the mixer and grading, what a pass over
a picture reaches for last; a folded section with anything set in it keeps
an accent dot after its title (`marked`), or folding would hide an edit. A
layer's sliders and curve fold under their own ids (`foldPrefix="layer."`).
The Develop tool and the Trips/Studio sheet share the ids. The column's
`gap-4` was dropped on Adjust, Detail and in the sheet: a section brings its
own rule and padding, and both was the air twice. **Trap met**:
`shared/develop/DevelopSection.tsx` already exists (the settled row) — a
`cat >` over it erased it; it was restored from git, hence the name
`DevelopFold`.

**Adjust is in the order of a PASS, not of the pipeline (lab L2, https://claude.ai/artifact/NBKwkJK73U2N9bmt3Kx8vk, his «oui, tes recommandations» of 2026-12-06; built 2026-12-07).** The column was the maths' order, sixteen blocks, ten open, 2 313 px, with the presets and the look — where a develop usually STARTS — at 1 643 and 2 032 px. Now fourteen: Histogram · Auto · **Start from** · **White balance** · Light · Tone · **Presence** · then folded: Colour mixer · Curve · Levels · Colour grading · Vignette · **Look layers** · Camera profile (· Apply to…, until the Sync door of L3). The look still APPLIES after the correction; only its place on the page moved. This REPLACES three older rules: the pipeline order, «the look stays open», and the fold defaults above (Levels/Curve/mixer/grading) — the same order in the Develop sheet of Trips and the Studio.
- **Start from** (`DevelopStartFrom.tsx`, not foldable): two buttons on one line. *Preset* names the preset whose numbers ARE the picture's with a dot (`presetInUse`, nothing stored — a slider moves, it reads *None*) and opens the 2026-10-22 rows (`DevelopPresetList`, no longer a section) in a box under the line, a `BottomSheet` on a phone; a pick closes it. *Look* names the FIRST layer of the stack (`startLook`) and opens the gallery; a pick REPLACES that layer in its place (`placeLayer`, the adders' `replaces`), so the line reads as one choice — stacking a second look is *Look layers*' job. The bar under the line is that look's strength (0–300 %, no reset: a look is dosed, never «put back» to 100). The sheet of Trips/Studio passes no `look`: Preset alone, full width.
- **ONE White balance**, one fold id (`white-balance`) drawn by two components: `WhiteBalancePanel` (kelvin) on a RAW developed from its sensor, `DevelopWhiteBalance` (the relative Temperature and Tint the Colour section held) everywhere else — «No Kelvin on an 8-bit picture» KEPT. On a RAW the relative pair is hidden at zero and reads as one row «Offset +10 · +3 ↺» when a preset, a paste, Auto colour or the picker set it: never two pairs of sliders. **The grey picker lives ONLY there** (it left Auto's menu, against his pick D of 2026-10-20, on his L2 q1), a 36 px button beside the list (44 under a finger), `W` arms it (`'grey'` in `roll-editor.ts`), Escape puts it down, and its armed line replaces the «as shot» foot. It still writes through `auto.apply('pick', …)`, so Colour and it keep sharing the balance slot. **Not built as drawn**: the lab showed a pick on a RAW becoming «Custom · 6100 K»; a pick writes the relative pair, so on a RAW it shows as the Offset row — solving a kelvin from a clicked grey is a different maths, his to ask.
- **Presence is five bars** (`DevelopPresence.tsx`, shared): Texture, Clarity, Dehaze over the detail record, then Vibrance and Saturation; a clip and the Trips/Studio sheet (no `detail`) draw the last two. The **Colour section is gone** for a picture; a LAYER's column still draws Light · Tone · Colour (`DevelopSliders` without `groups`), having no white balance section of its own.
- **The eyes follow the folds** (`parked.ts`): the group `colour` is split — `whiteBalance` = `rawWb` + `temperature` + `tint`, `presence` = `saturation` + `vibrance` (Texture/Clarity/Dehaze switch bar by bar, another record). The A/B's «before without a section» lists Presence and never White balance (a RAW's kelvin is the decode's); the two sliders stay offered one by one.
- **B&W is a switch ON THE BAND of the mixer** (`InspectorSection.aside`, drawn folded or open, never folds the band), where the Colour · B&W segment only showed once the fold was open; `V` unchanged, the title still turns to *B&W mix*.
- Camera profile is folded at the foot with its name on the band (`summary`); *Look layers* likewise (`stackSummary`).

**Crop tab and every row's prose, 2026-09-24 (his second ask: "mettre tout ça
sur une petite icône d'information")**: Crop, Apply crop to…, Borders, Apply
borders to…, Perspective and Lens are `DevelopFold`s too (Borders and both
Apply-to folded by default, marked when set; the Reset moved into the
header's actions, the one-line notes into the ⓘ), and the Crop tab lost its
gap like Adjust and Detail. Every `FieldRow` / `SwitchRow` `hint` inside the
Develop inspector folds behind an ⓘ beside its label — `FoldHints` in
`shared/ui/Inspector.tsx`, a context the workbench turns on around its panel;
OFF by default, so Trips and the Studio are unchanged (140 hints, most in the
openers' panels — his ask was Develop's). A hint that says a STATE rather than
a why passes `hintShown` and stays in the open (the delivery's reason, the HDR
display line, the copyright that will be written, a caption not written); a
standalone status `<p>` (a grain cell's size on this preview) is not a hint
and stays too. `GradePanel`'s standing paragraph on how looks combine is an
`InfoDot` everywhere, "N of M looks active" beside it in the open.

## Slider reset: a dot, bold and a dimmed ↺ — never hover-only (2026-09-20)

**Decision (maintainer, from an artifact proposal comparing five variants).**
`RangeSlider` (`DevelopSliders.tsx`) draws a changed field with an accent dot
ahead of the label, the label in bold, and a small ↺ button (`Icons.reset`)
that stays visible but dimmed at rest and turns accent-coloured once changed
— never hover-only, since the workbench is used on phones with no hover. The
row's own double-click-to-reset (already shipped) is kept alongside it for
whoever already reaches for it. **Why**: of the five variants drawn (a
hover-revealed icon, this persistent dimmed icon, a label-only double-click,
an appearing "Reset" text link, and this combination), only the persistent
icon and the text link work without a pointer that hovers; the dot+bold pair
beat italic/a tinted label because it reads fastest scanning a column of
eleven sliders at a glance. **Verified**: `RangeSlider` mounted directly
against the real dev server (it takes plain props, so no fixture picture is
needed) and screenshotted at 4×, to check the glyph is the shared
`Icons.reset` and not a hand-drawn one.

## A replaced source is released one commit later (2026-09-21)

`useDevelopPicture` used to release the previous `BadgeSource` in the decode
effect's own cleanup. That is one commit too early whenever another paint
input moves WITH the file — the stage's scale when the delivered file changes
under it (R3a) — because the paint effect then runs once more, in the same
commit, with the state's still-old source and draws a closed bitmap:
`InvalidStateError: The image source is detached`, and the tool's boundary.
The rule the Studio already keeps (`studio.md`) now holds here: a replaced
source is RETIRED and released when `source` next changes, or on unmount.
One subtlety measured against a stub instance: the source the state now holds
can itself be on the retired list — a proxy whose decode landed in the same
commit as the RAW arrived was retired by that commit's cleanup — so the
release skips whatever `source` currently is, and that one waits its turn.
Otherwise the next paint draws a bitmap of width 0 and the cube pass logs
`GL error 0x501` on its first draw.

## The stage's stills are HELD across a switch, and the neighbours warmed (2026-10-06, P4 of `docs/develop-performance.md`)

←/→ decoded the next picture at the stage's budget every time, twice
(measured: two stage-size decodes of one file per switch), and a picture
stepped back to again — 750–1 316 ms a step on 24 MP files headless, 53–112
after, 0 decodes. Rules:

- **A still decoded for the stage lives in a BORROWED cache**
  (`media/borrowed-cache.ts`, pure, specced; the instance in
  `develop/stage-sources.ts`, keyed `fileKey@budget`), under a byte ceiling
  (`still-fit.ts`, `stageHoldFor`: 48 MiB on a phone, three stage pictures;
  256 MiB on a computer). The open picture is BORROWED — counted, never
  evicted under the stage — and `BadgeSource.release` HANDS IT BACK instead
  of closing it; the cache closes a bitmap only once nobody holds it and the
  room is needed, least recently used first, the newest never. `clear()`
  (a phone's tab hidden, the RAW cache's rule) disposes the free ones now
  and dooms a borrowed one to its last release. A value given under a key
  already held is disposed unless it IS the held one: two decodes of one
  picture never both stay.
- **One decode per key at a time** (`inFlight`): the stage and a warm
  asking for the same picture share it. That is what folded the second
  decode per switch.
- **The roll warms the two pictures beside the open one** (`warmNeighbours`
  in `RollEditor.tsx`) once the open picture has RENDERED — its snapshot is
  the signal, 700 ms after the paint — in the one background slot
  (`enqueueRollDecode`, newest first, the next queued after the previous so
  it decodes first). Left alone: a clip (a video element, never held), a
  picture developed from its sensor (its RAW has its own cache, `raw.md`),
  one that opens on a chosen file of its own (`rendition`) and a roll that
  opens on a role (`opensOn`) — the stage would not decode the file in hand.
- **Only the stage's own decode goes through the cache**: `isVideoSource`
  (one rule in `badge-render.ts`, read by the hook too) sends a clip to
  `loadBadgeSource`; the loupe, the exports, the thumbnails and the RAW keep
  their own decodes and are never held here.
- Not driven on his phone; the ceiling at 48 MiB is arithmetic on the
  budget, not a measurement there. Bench and its two traps: `testing.md`,
  «The switch bench».

## The stage's grader LIVES with the source — never disposed for want of work (2026-10-02)

**The freeze he reported (*"ui / app freeze"* while editing his DNGs with
layers).** `graderFrom` used to DISPOSE the stage slot's grader whenever a
call needed no GPU. Every caller that measures or delivers — the histogram
one frame after each paint, `delivered()` for the crop stage and the
snapshot, a thumbnail's `layerInput` — asks for the picture WITHOUT the
looking passes (the mask's outline or wash, a tap's blink, the clipping
view). So on a picture whose ONLY reason for the GPU was such a pass — a
fresh Subject layer with its sliders at zero, on a photograph with no look
or develop yet, which is exactly how a mask session starts — each measure
threw the WebGL2 context away and the next paint built a new one: shaders
compiled, the 4K bitmap or the RAW's half-floats uploaded again, on every
slider step and every blink. Measured headless (`testing.md`'s layers
bench): a 12-step drag of Tolerance made **22 contexts**, 33 stage paints
and 159 s of long tasks under SwiftShader. **Rule**: once a slot holds a
grader it is kept until the hook unmounts (the loupe's slot has its own
release); a call that needs nothing returns null and leaves it. The context
is one per stage and its programs are cached by pass id, so keeping it is
what makes a swap cheap; disposing was never a saving.

**The readout re-reads once per PAINT, never per render** (same day): the
pixel under a resting pointer was read again by an effect with no deps, so
every render of the workbench — six per slider step, measured, with a mask
being refined — cost a one-pixel `getImageData` off a 2D canvas just drawn
from the WebGL one, each a GPU sync. It now follows the paint effect alone;
a clip's own frame loop reads nothing.

## A picture is read by its NAME before its type (2026-09-21)

`pictureFidelity` asked `file.type` before anything else, and a JPEG fetched
from an instance carries NO type (`materialize` hands an original over with
`''`), so a delivered original on the stage was captioned `clip · 8-bit`. The
name decides first (`classifyPart`); the type is consulted only where the
name says nothing. The same trap already bit `loadBadgeSource`, which tests
the extension beside the type — keep every "is this a clip?" test on both.

## The sheet plays a clip, and wears the A/B (2026-09-29, the maintainer's ask)

*"In the develop modal that would be nice to have the possibility to play/pause
a video and also have the a/b compare feature too."* Both were the sheet's
alone until 2026-09-30, when the Develop TOOL took clips too — the same
`DevelopTransport`, the same Space rule, over `PictureWorkbench`
(`develop-roll.md`, «A roll takes CLIPS»).

- **The stage follows its own element.** For a clip `BadgeSource.image` IS the
  `<video>` (`badge-render.ts`), so `useDevelopPicture` exposes it as
  `video` and drives the paint itself: the stage paint is a function held in a
  ref (`paintStage`), called by the old effect when an input moves and, while
  the element plays, once per PRESENTED frame (`requestVideoFrameCallback`,
  measured firing on the detached decoder element in headless Chromium;
  rAF where it is absent, not driven), plus on `seeked` / `pause` / `ended`. No React render
  per frame of the workbench: `restedFrame` is bumped only when the clip comes
  to REST on another frame, and is what re-runs the histogram and Auto's
  as-shot `stats` — so Auto measures the frame on screen, never mid-play. It
  is exposed as `DevelopPicture.frameSeq` since 2026-10-01 for a surface that
  draws `delivered()` itself (the tool's crop stage, `develop-roll.md`).
- **The grade is keyed on the instant.** `grader.render(image, currentTime)`
  for a clip: `holdGrades` holds by source identity + seconds, and the element
  is the same object at every frame, so without the seconds a playing clip is
  served the first frame's grade for ever (and the grain would never re-roll).
- **The transport is the suite's** (`DevelopTransport.tsx` over
  `useVideoTransport` + `useVideoScrub`, `spaceToggles: false`). Two fixes it
  needed in the shared hook: an element handed over ALREADY loaded fires no
  `loadedmetadata`, so the hook now reads `duration`/`currentTime` when it
  finds `readyState ≥ 1` (a tool that sets a new `src` finds HAVE_NOTHING and
  is unchanged); and `durationchange` is listened to, because a
  browser-recorded WebM says `Infinity` until played to its end. Viewing only:
  where the clip is paused is written nowhere, the host's moment stays its own.
- **Space is the sheet's while it is open** — the capture-phase rule in
  `frontend.md`. On a photograph it does nothing, which also fixed the Trips
  deck / Studio clip playing unseen behind the modal.
- **A/B is the tool's own switch**, same word, same three states (dashed while
  the dropper holds it), and the SAME preference (`atelier.develop.compare`,
  `useLocalFlag`, default on): one answer per machine for every Develop screen,
  like the pixel view. **Turning it ON with the divider never placed (0) opens
  it on the middle** — the Studio's A/B does, and a press that changes nothing
  on screen reads as dead. That rule lives in `useDevelopPicture`, so the tool
  has it too; a divider already placed is still remembered where it was — and since
  2026-10-24 across pictures too: the sheet holds it above its keyed body
  (`develop-roll.md`, «The A/B divider survives a page»).

Verified headless (recipe in `testing.md`): a WebM with a bar crossing it
played (bar 38 → 172 → 286 px, clock and ▶/❚❚ following), Space paused it with
0 presses reaching a window listener standing in for the host, A/B off → on put
the split at 0.5 (left 52 as shot, right 88 at +1.5 EV) and both halves moved
while playing, the clip learned its length at its end and a scrub to 0.5 s
landed; at 390 px under `LayoutModeProvider` the A/B sits in the wrapped row
beside the clipboard verbs; a PNG kept its grade (64 → 90), no transport,
Space swallowed. Not driven on the maintainer's machine or on H.264/HEVC.

## The sheet SWIPES too, and a page WRITES (2026-10-07, his «fais pareil dans le Develop sheet de Trips et du Studio»)

The tool's deck (`develop-roll.md`, «A swipe pages the roll when A/B is off»)
reaches the modal: `DevelopSheet` takes an optional `deck` (`SheetDeck`:
`current`, `previous`, `next`, `onStep`) and the same hands — A/B off, fitted,
no dropper: a drag reveals the neighbour, a flick or a quarter pages, a
sideways sweep pages, the ends resist — plus **← / → at the fit**, which the
sheet's arrows did nothing with (a slider or a field keeps them). Rules:

- **A page WRITES the open picture's numbers first** (`onStep(dir, draft)`), as
  Done would, and the sheet stays open on the next; Cancel then takes back
  only the picture on screen. The alternative — a draft carried across pages,
  or a page refused while dirty — is a modal holding several pictures'
  unwritten numbers, which no host stores.
- **The sheet is TWO components**: the default export holds the three stills'
  object URLs and keys the body (`DevelopSheetBody`) on
  `current.key ?? current.id`, so the draft, the view and the decode start
  afresh per picture (the never-inherit rule) while the landed body opens on
  the URL its slot showed. A slot draws its file in an `<img>` only where one
  can (`drawsInImg`: JPEG, PNG, WebP, GIF, AVIF); a RAW, a HEIF or a clip
  shows its name. No cell thumbnail exists in the hosts, so the slot is the
  file AS SHOT and the landed sheet grades it — a visible step, accepted.
- **Trips** walks the piece's slides that HOLD a picture (the closing card and
  an empty slide stepped over), entering a collage on its lead; a neighbour's
  id is `key:0`, the landed `current.id` is `key:cellIndex`, and its still is
  `resolve(slide.media)` because the Library's tick (the stage's file) follows
  the slide a render late. The sheet's FILE stays the tick, as the stage's
  does: a slide whose picture is not ticked in the Library shows the ticked
  one there too — not this feature's to change.
- **The Studio** walks the project's media in the Library's order
  (`clips[activeIndex ± 1]`) and keys the body on `id:hash`: a media's develop
  is hash-guarded, and the hash used to be the LAST media's for one render
  after a switch, which restored nothing — so `activeHash` is now held with
  the file it was read from (`studio.md`).
- **Recap** walks the photographs the recap SHOWS (`recap.md`, «Develop per
  picture»).
- **Two ARROWS page too** (2026-12-14, his «add media navigation arrows»):
  `DeckArrow`, the lightbox's own round button, on the stage's two edges at
  mid-height (the corners hold the pills), in a wrapper OUTSIDE the viewport
  element, which answers the pointer for the wipe, the pan and the swipe.
  Unlike the lightbox's they show under 820 px, at 44 px under a finger: with
  A/B on (the default) a drag places the divider and the swipe pages nothing,
  so on a phone the arrows are the only way across. None at an end, none
  without a deck. They are the SHEET's, so Trips and the Studio got them with
  Recap. `SheetDeck.at` (`{ index, count }`, optional — only Recap gives it)
  writes «3 / 16» AGAINST the name: at the end of the name's room it moved
  with the row's verbs, which come and go with each decode.
- **A still stands in for a file on its way**: the sheet tells the viewport
  `hasFile` when it has the file OR the deck's still, so a host whose file
  arrives a moment after the page (Recap reads a print from its store) shows
  the slot's still under the hairline, never the empty frame's words on black.
- **A host's file state must be named with its picture.** The render right
  after `onStep` has the NEW key and the OLD file in a `useState`; the body is
  keyed on the new picture and would decode the old one's bytes. Recap holds
  `{ key, file }` and reads the file only when the key is the open one's.

Driven headless (`drive-sheet.mjs` and `drive-trips.mjs` in the scratchpad:
three JPEGs in the Library, a Studio project, and a trip seeded through
`createTripDoc` / `putTrip` with a hook and two slides): a drag pages, the
next picture opens as shot, → steps, the last resists, a finger and a sweep
come back, the first picture kept the exposure the page wrote, A/B on places
the divider. Trap for the Trips drive: the Library's ACTIVE file must be among
the TICKED ones (`useActiveAsset`), so a drive that ticks one picture pins the
stage, and the sheet, to it. Not on his devices.

## Automating the develop: the record is the contract (2026-10-02)

**Decision (the maintainer, `docs/auto-develop.md`).** Every automatic
develop — a heuristic verb, a model learned on his own rolls, a language
model, an agent — WRITES `DevelopSettings` plus the picture's crop, layers
and repair, through the same `patch` / crop API a hand uses, and never
pixels. **Why**: the engine renders a record identically everywhere, so one
contract keeps preview = export, undo, presets, apply-to and the house style
working on anything an automatism wrote, and lets one approach's output be
another's training data. **How to apply**: a new automatic verb is a pure
module beside `auto-develop.ts` with a `.test.ts`, drawn by the panel its
field belongs to (the Auto row for the record, the Crop tab for the crop),
reporting through `onTold`; it keeps the four rules Auto tone fixed above
(measured AS SHOT so a second press is the same answer; solved against this
suite's own maths; a clamp or a refusal said out loud; nothing written where
nothing was measured). The three heuristic verbs are §5 of the brief (Auto
bands, Auto level, crop to the subject); a model's inference lands through
the very same seam (*My own*), and an agent's edits through the commands —
the in-app LLM is closed (2026-10-16, `auto-develop.md` §4.3).

**Auto bands (A1, built 2026-10-02).** `autoBands(stats)` in
`auto-develop.ts`, the third button of the Auto row in both hosts. It reads
the 10th and 90th percentiles of the as-shot bins: under `DARK_LEAN` (0.10)
the picture leans dark and `shadows` lifts that percentile 0.6 of the way to
`DARK_TARGET` (0.14); over `BRIGHT_LEAN` (0.88) `highlights` pulls it toward
`BRIGHT_TARGET` (0.84). Each value is SOLVED against `toneCurve` — the shift
at L is `value/100 × reach × bandWeights(L)`, so `HIGHLIGHTS_REACH`,
`SHADOWS_REACH` and `bandWeights` are exported for it — and a spec develops
the percentile through the written number and asserts it lands within a
slider unit of the aim. Rules: whites, blacks and the levels stay Auto
tone's (a stretch and a compression are different answers, so a third
button and never a menu); the band has NO weight at black itself, so a
picture with a tenth crushed to 0 gets `shadows 100` and "as far as the band
reaches" said; the four constants are TASTE, named and exported so they can
be moved from his pictures (`docs/auto-develop.md` §8); "nothing to recover"
still writes both bands to 0 — leaving a stale value where no reason for one
was found would be a nudge. The bands act BEFORE levels in `developLinear`,
so Tone then Bands compounds, each still SET from the source. Not driven in
a browser: the module is pure and the button is one `onPatch`.

## A canvas pixel is a FLOOR, found by ONE function (2026-10-02)

`canvasPointAt` (the letterbox of an `object-contain` canvas undone, the
element's zoom/pan undone for free by the rect — fractional, unbounded) and
`canvasPixelAt` (floor, null outside the canvas) in `shared/ui/pan-zoom.ts`
are what the eyedropper, a mask's point and the pointer readout read
through. The stage hook used to undo the letterbox in three hand-written
copies that rounded three ways (`round`, nothing, `floor`): pixel *i* covers
[i, i+1), so `round` put a pointer in the second half of a pixel on the next
one, and the 5×5 dropper sampled beside the pixel the readout named, worst
under the loupe. **How to apply.** A surface that maps a client point onto
a canvas calls these two and never re-derives the arithmetic; specs in
`pan-zoom.test.ts`.

**The histogram reads SATURATION too (2026-10-12, for dosing a look).** `luminanceHistogram` counts the hexcone's CHROMA — (max − min) / 255 of the encoded channels, 0 for any grey, 1 for a primary — in twenty bins, its mean, and `gamutEdge`: colourful pixels (chroma ≥ 0.3) with a channel at 0 or 255, colour flattened against the wall, which `clippedHighlights` (every channel white) never counts. `histogramReading` answers `saturation: {mean, p95, vivid (≥ 0.5), gamutEdge}`, read by `develop.measure` and `fit-strength.ts`. Measured on a stage: a vivid film stock took the mean from 0.27 (no look) to 0.32 at 40 %, 0.40 at 100 %, 0.61 at 300 %, `gamutEdge` from 0 to 0.25 — monotonic, so a search over the strength is sound. **How to apply**: judge a look's saturation against the SAME picture with the look off, never against a fixed number; the chroma is display-referred, which is what a viewer sees.

## Holding the picture still shows it AS SHOT (2026-10-20, his ask)

**Decision**: one gesture on every device — a press held still 350 ms on the stage (`hold-before.ts`, the suite's `LONG_PRESS_MS` / `PRESS_SLOP`) turns it to its before until the lift; the `◐ hold for before` pill is drawn only for a fine pointer (`useCoarsePointer`), `\` stays. **Why**: the phone convention; a separate mobile/desktop grammar was weighed and refused — what tells a hold from a swipe is the hand's TRAVEL, not the device. **How it is kept apart**: the hold lives in `use-develop-picture.ts`'s React handlers, beside the zoom machine, and LOCKS the press once on: the deck's handler is wrapped so its moves are dropped and its end is `cancelled` (no page, no tap — the machine's native capture listener ends the drag BEFORE React's `pointerup`, which is why the wrapper reads `hold.current.on` rather than a flag set on the lift), the divider's tap is skipped, a second finger ends it. A mouse with A/B on is never armed (its press places the divider at once); a mask tool or the dropper (`suspended`) never. Android's long-press menu is refused by `onContextMenu` while a hold is armed, iOS's callout by `-webkit-touch-callout: none`. Driven in the pane with synthetic touch and mouse pointers (hold, wander, tap, swipe, A/B on and off), and confirmed by him on his own devices the same day.

## Pass E — the interface's direct corrections (2026-12-06, `docs/develop-pass-2026-12.md` §2)

- **An error stays until dismissed (E2).** `useTold` gives a third element: `fail(message)` says a line that does NOT fade (role `alert`, a ✕ beside it), `tell` keeps its 2.4 s. **Why**: a fetch that failed or a profile that could not be used vanished before a person who looked away could read it. **How to apply**: a message saying something did NOT happen and needs the person (a fetch, a profile, a patch that cannot be made) goes through `fail`; a report of what a verb did stays `tell`. Auto's own result line is pass A's, left on `tell`.
- **P and M mean one thing (E3).** `P` / `M` / `U` are the delivery state's on every tab; the mask's view is `O` (Lightroom's overlay letter) and Pick / Paint / Place is `K`, both on the Layers tab only; ⇧A presses Auto's switch (`useAutoAll().onClick`, the button's own — it runs, or turns off), as ⇧L and ⇧C are their verbs'. **Why**: his pick 3.7 — a key whose meaning moved with the tab was learnt twice and misfired once. Detail in `develop-roll.md` and `subject-picking.md`.
- **The facts have a door, and a phone sees them (E5).** The zoom pill's panel carries a *Facts* switch at every width (the `I` key had no button). On a phone's immersive layout (`verbsPlace === 'float'`) the facts leave the stage's bottom corner — under the band — and ride the floating verbs' column above `ParkedPill`, through `StageFacts` (exported by `DevelopViewport`). The histogram's clipping switch is ◤ / ◥ with the share beside it (no more «blacks —»), each end a `touch-halo` (44 px under a finger).
- **The wording pass (E6) — what each label became, and the rule.** Paste ▾ *Paste options*, its head *Paste includes:* (the source picture moved to the head's tooltip); *Save preset…* / *Preset name*; the Presets ⓘ one line; New roll *Edit from* · *Fast preview* / *Camera render* / *RAW* (`CHOICE_WORDS`: the sensor is «RAW» everywhere, the proxy «Fast preview» wherever a person CHOOSES the bytes — the fidelity chip and `viewLabel` still say *Proxy*, a description of a file, not a choice); *Save to* in every new / import / clone sheet of the suite (the galleries' *Keep on X…* is a MOVE and kept its verb); Export *From file* (Develop, Trips, Studio — one row, one word) and *Quick export (previews)*; *Making-of…* (the button said *Timelapse…*); the zoom panel's *Magnified* · Smooth / Pixels; the crop's gestures behind an ⓘ under the stage; the shortcut sheet's rows at ~8 words. Auto's strings were pass A's and were not touched. **How to apply**: a label names what the person gets, in one word used everywhere; the why goes behind the ⓘ.
- **One reset idiom, and a dot is always a switch (E7).** A section's reset lives in its header's ⋯ — the parked menu where the fold has a switch (Levels, the mixer, the B&W mix: their inline links show only where no `switched` is given, i.e. a host without parking), `DevelopFold.onReset` (a ⋯ with the one item) where it has none (Detail's Presence, Noise, Fringing, Sharpen; the tab-wide Reset row is gone). A Develop slider draws its dot ONLY as the hide-switch: `SliderBar.dot={false}` from `RangeSlider` and a layer's Opacity, so a set value with no switch shows its weight and its ↺, never a dot that does nothing. Presence and Detail now PARK like the develop (`DetailSettings.parked`, `toggleDetail` / `writeDetail` / `shownDetail` / `storedDetail` in `render/detail.ts`; `holdsDetail` keeps a record whose only work is off, in `pictureEdits` too). The B&W mix's Reset (`parked.ts`, `resetKeys`) writes a STRAIGHT mix and keeps the picture black and white — the field's default (null) would have turned it colour. The Levels Reset now clears the per-channel levels as well (the inline link kept them; no panel sets them by hand). The parked PILL lists Detail's waiting values beside the develop's (`ParkedProvider.detail`, chips named by `DETAIL_TITLES`); Invert, ↩ and Show all act on both records (an Invert's step keeps `detailPrior`), while a menu's Show only stays the develop's. **How to apply**: a new section's reset goes in its ⋯, never as a link under the sliders; a new parkable record gets `parked` and a dot, or no dot at all.

## Moved from the MEMORY.md index (2026-10-22)

The index outgrew its ~200-line budget, so its long entries were moved here verbatim on 2026-10-22; the index keeps a one-line pointer to this section. Fold an entry into the matching section above when you next touch it.

### Decisions (were "Decisions at a glance")

- The Develop stage's GRADER lives with its SOURCE (2026-10-02): `graderFrom` KEEPS a slot's WebGL2 context when nothing needs the GPU — a histogram, a snapshot or `delivered()` asking WITHOUT the looking passes (a mask's outline, a blink) used to dispose it, and the next paint rebuilt it, shaders and a RAW's half-floats included, on every slider step and every blink: the reported freeze, 22 contexts for a 12-step drag measured headless, 0 after. A thumbnail or a colour sample draws through a 512 px grader of its OWN that borrows the stage's CUBES (`LayerPassCache.cubeOf`) and never its passes; the subject model runs in a classic WORKER (`segment-worker.ts` — `importScripts`, so never a module worker) — `develop.md`, `mask-ui.md`, `subject-model.md`, the bench recipe in `testing.md`.
- **The tone curve ROLLS OFF and never clips a hue** (2026-10-05, his report that highlights/shadows/whites burned where Capture One stays soft): the curve reads a luminance scale that continues ABOVE white (`encodeTone`, a log of the stops a RAW kept), ends in a cubic SHOULDER (and a toe) keyed on where the sliders send the REFERENCE white — exposure +1, contrast + and whites + roll off instead of clipping, and on a RAW highlights −100 is RECOVERY, the whole headroom under white with its detail, −50 one stop of two — capped two stops up; the highlights band reaches white itself (it was zero there: the burned hole he saw); `clipToDisplay` keeps a pixel's HUE and blends colour against brightness (a saturated colour just past white stays its colour, far past white or near grey it goes to white) — a luminance-keeping clip alone is a cliff on yellows, measured. `top = 1` leaves every pixel bit-identical; a stored develop with highlights set renders differently at its top, on purpose — `develop.md`, «The tone curve rolls off».
- **A RAW on its sensor may carry a BASE tone curve** (2026-10-07, his ask after Capture One's *Base Characteristics → Curve*): `DevelopSettings.baseCurve` — Linear (absent, today's sensor to the bit), our Standard / High contrast / Lifted shadows, Auto, or (C7) the DNG profile's own curve where the file carries one — one monotone curve on extended encoded luminance, the FIRST step of `toneCurve` (after the gains and exposure, before every tone slider), riding the head's tone table so the shader needs nothing; acts only on a RAW base, travels with a preset and a paste without an Auto's measurement. Auto is the camera's own curve MEASURED once on the render the file carries (grid, flat cells, a magnification search, refused below a 640 px render or where two halves disagree — then Standard, said); a picture put on its sensor by hand opens on Auto, by the roll on Standard. Thresholds set on synthetic captures only, never on his ARW/DNG — `develop.md`, «A RAW's BASE curve».
- **Under the hand the Develop stage is graded at HALF size** (2026-10-14, P3, his ask): a second grader while a pointer is held, a wheel turns or steps follow close, drawn up; whole again once the hand lets go; never the export, the histogram or a thumbnail. The hand is never told by time alone — on a slow device it never engaged — `develop.md`, «Under the hand».
- A picture's CORRECTION (a *develop*: exposure, tone bands, white balance, saturation, vibrance — `shared/develop/develop.ts`) is the FIRST stage of the one cube, before every look and the output transform — **and since 2026-10-05 its HEAD (everything up to saturation) runs PER PIXEL on the `CubeLut` and never in the lattice** (`CubeLut.head`, `develop-head.ts`; measured 42 codes off in a RAW's shadows when it was baked), only the TAIL (mixer, mono, grading) being baked, so a look under a develop keeps its own lattice — `render-core.md`; it is never inherited by the next picture, an untouched pixel comes back bit-identical, and a source developed at decode (a RAW) grades through `composedForDeveloped` so the numbers never apply twice — `media-pipeline.md`, `docs/photo-develop.md`. Since 2026-09-17 it also carries the five CURVES and the per-channel LEVELS of `shared/develop/curves.ts` (`luma` as a ratio so a grey stays grey, `rgb` and the three channels directly because tinting is what they are for; monotone cubic, display-referred, the 33 floor kept on measured error) — which is what made the record stop being flat numbers, so a keeper clones through `cloneDevelop` and equality is `sameDevelop`, never a spread and never `===` — `media-pipeline.md`. In Trips it is per SLIDE (v17), every renderer takes its slide's own cube from `LutStack.composeWith`, and ONE `DevelopSheet` (whose draft rides `stack.develop`) opens from the Picture tab's settled row — `roadtrip.md`. In the Studio it is per MEDIA in the bound half (`ProjectMedia.develops`, v15), keyed like a trim, guarded by the file's hash, re-keyed by `adoptRenames`, never in `.atelier.json`, opened from the Grade tab's settled row over a photo or a clip — `studio.md`.
- A picture says its PIXELS and not only its bits (2026-09-20): `pictureFidelity` carries the frame and the megapixels, and the shortfall against the file's own pixels where they are known — a DJI DNG reads `RAW · camera render · 960 × 540`, *8.4× short on the long edge of its 8064 × 4536*, because the render inside that file IS 0.5 of 36.6 megapixels. Nothing is claimed that was not measured, an ordinary original is never decoded a second time to caption it, and the *Delivers* row calls those pixels `Camera render` — `develop.md`, `develop-roll.md`.
- A compare reads BEFORE → AFTER, left to right, in every tool (2026-09-22): the picture as shot on the LEFT of the divider, the corrected one on its right — so in `useDevelopPicture` the wipe is the divider's POSITION and no split is 0, not 1. The before/after split is also a SWITCH the host owns, and it SUSPENDS itself while a mask tool holds the pointer — a picture wiped at 0.5 showed a layer's effect on one side only, and a tap that missed the frame threw the divider; the wipe is remembered, never reset (turned ON while never placed, it opens on the middle). Since 2026-09-29 the Trips/Studio Develop SHEET wears the same `A/B`, one browser preference with the tool, and PLAYS a clip graded per frame with Space claimed in the capture phase so the host behind never plays — `develop.md`, `frontend.md`. A picked subject point is DRAWN (`framePoint` + `stagePoint`, from the view's arithmetic and never a measured rect, which lags a frame): a `+` disc that becomes `−` under the pointer, over a `cursor: copy` stage, answering its own press so the stage's hit-test cannot remove it twice. A layer's visibility is a verb (an eye), never a checkbox — `develop-roll.md`.
- **With A/B off, the Develop stage SWIPES like the lightbox** (2026-10-07, his ask): a fitted pointer nobody claims — the split off, no tool armed — is the roll's DECK's through the one gesture machine (`stage-deck.ts`, `use-stage-deck.ts`): a drag reveals the neighbour's cell, a flick or a quarter of the stage pages through the editor's own step, a sideways trackpad sweep pages too, the roll's two ends RESIST (the arrows clamp where the lightbox wraps), and the landed stage opens on the very still its slot showed. Zoomed it pans, A/B on it wipes, ←/→ stay instant; the PILL decides, never whether a divider is drawn. The deck lands by leaving the neighbour in the middle slot across the workbench's remount (the route is a `hashchange` later), and a second trackpad sweep inside the first's momentum is lost to Chrome's wheel latch — accepted — `develop-roll.md`, «A swipe pages the roll when A/B is off», `frontend.md`. **The Trips/Studio Develop SHEET swipes too** (2026-10-07), over the piece's slides that hold a picture or the project's media, ← / → included, and a page WRITES the open picture's numbers as Done would — `develop.md`, «The sheet SWIPES too».
- An `ImageBitmap` on the stage is released **one commit after** it is replaced, never where the new one is decoded: painting a detached bitmap throws inside rAF and kills the render loop — `studio.md`. The Develop stage (`use-develop-picture.ts`) does the same since 2026-09-21, and skips a retired source that is ALSO the one the state holds — `develop.md`.
- **The Auto verbs are SWITCHES** (2026-10-02, his pick of face A): a second click puts back what that verb's own fields held before it and touches no other verb's; the state is READ from the develop against a per-picture, session-only `{before, after}` memo, so ⌘Z lights and dims them by itself and nothing reaches the document. The Crop tab's Auto level and Crop to subject follow the same rule, with a memo PER VERB so turning the subject crop off gives back the levelled picture — `develop.md`, «The Auto verbs are SWITCHES».
- **Automating a develop means producing the RECORD, never pixels** (2026-10-02, `docs/auto-develop.md`): whatever decides — code, a model learned on his own develops, a language model, a person — writes `DevelopSettings` and the picture's crop, layers and repair, so preview = export, undo, presets and apply-to work on all of it. Three approaches, not five (his "train on my montages" IS the local model, with Atelier building the dataset itself; "bring your own key" is where the LLM's key lives; the agent is the LLM in batch), in the order heuristics → the collection half of the model; the in-app LLM was CLOSED on 2026-10-16 (his call: the agent bridge IS the assistant, Atelier itself calls no language model). An automatic verb SETS from the picture as shot, is solved against this suite's own maths, says its clamp or refusal, and never invents — `develop.md`, `local-first.md`.

### Open items (were the index's "Open items")

- 2026-09-13 — **The photo editor (`docs/photo-develop.md`) is under way: P1 to P4 built.** The maintainer chose `libraw-wasm` for the RAW decoder; the engine (`media-pipeline.md`), Trips' side (`roadtrip.md`, «A picture's DEVELOP is per slide»: v17, the `DevelopSheet`, the Picture tab's settled row, one cube per slide through `composeWith`) and the Studio's (`studio.md`, «A media's DEVELOP is bound-half»: `ProjectMedia.develops` v15, hash-guarded, the Grade tab's settled row, the same sheet over a photo or a clip) are in, and so are the time-savers (`roadtrip.md`, «One light on many pictures»: a session clipboard shared by both hosts, the trip's presets, apply-to verbs that write copies now while Done writes the open picture). Next: P5 (the RAW spike on his own DJI, ProRAW lossless and **ProRAW JPEG XL** files — LibRaw reads JXL tiles only when built with Adobe's DNG SDK 1.7 and the npm build likely refuses, so a refusal turns the choice into a wasm build of our own), P6–P8. Still his to decide: whether a developed picture goes home to Winnow as an edit (the Develop tool's v1 says yes, `docs/develop-tool.md`), and the bridge carries the hook's develop since 2026-09-24 (`roadtrip.md`). The histogram is decided and built (2026-09-15).
- 2026-09-17 — **The photo editor is BRIEFED and four decisions are taken; nothing is built.** The maintainer wants to replace his Capture One 2024 licence (`docs/photo-editor.md`, written from his own list: white balance, keystone, masking / subject segmentation, lens correction, layers with opacity, HDR, auto adjust; then denoise, dust, defringe, levels, curves, stacking, vignetting, clone/heal, gradients). His four calls: **build the float16 multi-pass render core** (not "cheap wins only", not "RAW first" — both became phases of it); **the Develop tool grows** into the serious workbench while Trips and the Studio keep the global sheet (they gain rendering, not panels); **the segmentation model ships in `dist/`** from our own origin, so the README's network callout is unchanged and the accepted cost is a ~5 MB MediaPipe-class model — subject/background, never click-anywhere, and ML denoise is ruled out with it; **HDR means headroom AND gain-map output** for stills (§4.4's reversal above). Recommended and not asked: **WebGL2, not WebGPU**, because `scripts/check-shader.mjs` is the only remedy the repo has for CI's shader blindness and one shading language keeps it — WebGPU compute for denoise alone is the recorded next step if a measurement asks. Fourteen phases. **P0 (the brief) and both halves of P1 are built** — `curves.ts` + the two fields on `DevelopSettings` + the bake, then `DevelopCurve.tsx` over a pure `curve-edit.ts`, drawn by the modal and the tool alike; levels deliberately have no panel yet (`develop.md`). **P2's first commit is built too** — `auto-develop.ts` and the Auto/Levels sections: TWO verbs (tone writes levels and no colour; colour is a white balance and is wrong on a sunset), measured on the picture AS SHOT so a second press is the same answer, with a clamp said out loud; **Kelvin was CUT as a fabrication** (temperature is a gain, an 8-bit render has no as-shot white balance to offset from — it waits for RAW). P2's second commit added the EYEDROPPER, the same `whiteBalanceFor` solve on the pixel the author points at, reading the source through the viewport's own draw branch so a crop cannot misplace it. **P3 is PARTLY built**: `shared/exif/raw-probe.ts` walks a RAW's IFDs through the EXIF parser's own TIFF reader and slices out the render its camera wrote inside it, so a DNG or an ARW OPENS IN DEVELOP today with no decoder and no dependency — that spike is ANSWERED for a DJI DNG on 2026-09-20 from two of his own files — an UNCOMPRESSED 16-bit sensor plane, a 960×540 embedded render against 8064×4536, GainMap + WarpRectilinear opcodes LibRaw ignores, and the decode timings (`raw.md`, and the open item dated 2026-09-20 below); ProRAW JPEG XL and ARW still need his files. **P4's first commit is built**: the float16 multi-pass core exists (`shared/render/`, `render-core.md`) and is MEASURED pixel-identical to `lut-gl.ts` by `scripts/check-render.mjs` — the engine change was committed apart from the switch-over so it could be proved a null result first, and **`makeFrameGrader` now builds the core**, so the stage, every export and every thumbnail run on it through that one seam — sixteen call sites, none of them changed. **P5's engine is built too**: a keystone as a homography (`render/geometry.ts`, `keystone-pass.ts`) — the first pass that MOVES a pixel, which no cube could ever do — with its y convention MEASURED against the matrix on a GPU rather than reasoned about; wired in the second commit, where `makeFrameGrader` GREW an optional pass list rather than being bypassed, so a warp reaches all sixteen consumers the way a look does. **P6's engine is built**: distortion, lateral CA and vignetting as ONE radial pass (`render/lens.ts`, `lens-pass.ts`), its slider reaches bounded by the point at which the radius map would FOLD rather than by taste, and checked on a GPU against the pure module — but **no lens profiles ship, deliberately**: a profile is MEASURED calibration data and invented coefficients would be a fabricated correction that looks authoritative, so the manual sliders are the whole of it until there is real data for his gear. Wired in the second commit, where the ORDER of the warps (lens, then keystone) became one module every renderer reads — `picture-geometry.ts` — and a repaint bug already shipped with the keystone came out with it: a callback that reads fresh values through a ref STILL needs its identity to track them, or a consumer keyed on the callback never redraws. **P7 is built, both commits**: three procedural masks (linear · radial · brightness) and adjustment LAYERS whose adjustment IS a `DevelopSettings` — the very record and the very `composeLutStack`, so a local exposure, white balance and curve arrived at once and the same panel edits both (`render-layers.md`); blend modes were in the plan, are not in the ask, and were left out. They run AFTER the one cube rather than between develop and look as the brief said, so a slider does what the screen shows instead of acting in the log space a conversion LUT reads. Found on the way and fixed apart: `makeKeystonePass` mirrored y unconditionally, which is right for a canvas and WRONG for an `ImageBitmap` — every decoded photograph took its perspective correction upside down; a pass that asks WHERE a pixel is now converts with `imageUv` (`render-geometry.md`) and every geometry row of the gate runs from both source kinds. **P8 is built, three commits**: painted masks as VECTOR strokes, rasterised on the CPU into an alpha map the GPU samples — the same function the pure module defines, not an approximation, so the gate holds it to the procedural shapes' tolerance; then a grader that SWAPS its passes rather than rebuilding its WebGL2 context (without which a stroke's point-per-pointermove is no gesture at all, and which the keystone and lens drags got for nothing — it also made a pass's own textures leakable, so `RenderPass` gained `dispose`); then the gesture, over `unframePoint`, the inverse of `drawFramed` that a painted mask is the first thing to need. **P9 is built, both commits** — the maintainer pointed at his own `CostardRouge/p5-templates`, which settled three things the brief had wrong: the cost is the WASM and not the model (**16.9 MB**, not "~5 MB" — `vision_wasm_internal.wasm` alone is 9.6 MB, and the nosimd twin is deliberately not shipped); `InteractiveSegmenter` + `magic_touch`, so **click-anywhere is the feature, not the thing to avoid** (semantic segmentation answers about CATEGORIES, and a photographer pointing at the second of three people is asking about THIS ONE); and the selected object is category **0**, backwards from the obvious reading — the other way selects the BACKGROUND and looks like a working feature. Everything is served from our own origin and nothing loads at boot, so the README's network callout is unchanged; the document stores the points and the model id and NEVER the pixels — `render-layers.md`. **P10 to P13 are built (2026-09-20) — the fourteen phases are done**: the RAW develop on `libraw-wasm` behind one decoder seam with the sensor's data crossing the graph as a half-float source (`raw.md`); denoise, defringe and sharpen as four classic passes with pure twins, and the LOUPE that decodes the file whole past the stage's 1:1 (`render-detail.md`); heal, clone and dust as one patch list drawn first on the source (`render-repair.md`); the Ultra HDR JPEG whose gain map is measured from a second, darker render of the RAW and claimed only after the file is read back, with the display and the canvas detected and said rather than an HDR stage pretended (`hdr.md`). Two things stay open (§11): what "pixel piping" meant (read as pixel PEEPING, so P11's loupe) and the RAW-on-a-phone verdict — P3's JPEG XL answer came on 2026-09-26 without a wasm build of ours (`raw.md`, «ProRAW in JPEG XL»); the develop DOES cross the Trips/Studio bridge since 2026-09-24 (`roadtrip.md`).
- 2026-10-02 — **Automating the develop is BRIEFED and approach 1 is BUILT** (`docs/auto-develop.md`): he said *"Go, écris le brief et commence par l'approche 1"*. §5's three verbs are in (Auto bands, Auto level, Crop to subject — `develop.md`, `develop-roll.md`; the last two driven headless on a synthetic picture, none on a photograph of his), and since 2026-10-07 two more — Auto detail from the ISO and the material, Auto upright from the lines that converge, solved against the keystone's own matrix (`develop-roll.md`) —, each a VALUE switch over a whole record (`value-switch.ts`) — and ONE `Auto` over a plan the DEVICE holds (Settings → Automatic: which steps, and whether an untouched picture gets it as it opens, journaled `via: 'auto'`), tone/bands/detail ticked by default and colour/level/upright waiting for his tick; §6's collection is UNDER WAY (2026-10-07, his «start and everything that could be autodevelop … we have a settings panel so options let the user choose»): B1 and B2 are BUILT — each picture as shot beside its record, a device setting on by default, and the training file written from the same Learning section (`develop-roll.md`, «Each picture AS SHOT is kept beside its record») — B3 (the trainer, outside the repo) and B4 (the model's verb) wait on a few hundred pairs; every day without the pairs was dataset lost — his Capture One projects are gone, only the exports survive; §7 (the LLM assistant, his own key) is CLOSED (2026-10-16): the MCP bridge does it from his machine, with no fourth network exception — §4.3. Taste constants (A1 thresholds, A2 confidence floor) are to be moved from his pictures.
- 2026-10-06 — **Develop on a phone: the work a slider step costs is MEASURED and the plan is in commits** (`docs/develop-performance.md`, his ask beside the tone engine: units of work, caches, sizes and thumbnails, step by step, IndexedDB if needed, *«très ambitieux pour que ce projet fonctionne sur mobile»*). P1, the kept upstream, is BUILT (`render-core.md`), and so are P2, the band's cells on demand (audit PERF-03: a roll of 300 opens on 15 cells and no decode — `develop-roll.md`, «The band draws the cells near the view»), and P4, the stage's stills held across a switch with the neighbours warmed (a 24 MP step 750–1 316 ms → 53–112 headless — `develop.md`, «The stage's stills are HELD across a switch»), and P5, the entry chunk 650 → 425 kB (`architecture.md`, «The shell reads the stores through one dynamically imported module»; PERF-05's door read measured at no gain — the cure is an `updatedAt` index, a schema bump after DATA-09) and the gazetteer parsed and ordered in a worker (main thread 364 → ~130 ms, the clone of the list being what remains — `roadtrip.md`, «The gazetteer is read in a worker»), and P3, the stage at half size under the hand (2026-10-14, his ask: frames during a drag 24–28 → 55–57 headless — `develop.md`, «Under the hand»); P6 (the graph in a worker over an `OffscreenCanvas`, only if a drag still stutters on his devices) is next, with the bench's counts before and after. His to decide (§4): an IndexedDB cache of a Winnow picture's bytes (declined once as a byte cache; «s'il le faut» reopens it only on his word), a second thumbnail size. The bench recipe: `testing.md`, «The GPU-work bench».

## A new field on `DevelopSettings` is threaded in five places (2026-10-24, learned adding `parked`)

`DevelopKey` is `Exclude<keyof DevelopSettings, …>`, so a new field that is not a slider must be ADDED to that exclusion or every `Record<DevelopKey, …>` (ranges, labels) demands it. Then: `cloneDevelop` (deep copy — the clipboard and presets clone through it), `sameDevelop` (or the change never dirties the roll), `normaliseDevelop` (or a reload drops it), `developOrNull` and every other place that STORES a develop as null when empty (the draft's `result`, the workbench's write-through, Trips' `develop-apply`, the Studio's `saveDevelop`, the agent commands, batch writes, picture sections) — they ask `isBlankDevelop` (nothing drawn AND nothing parked) while the places that only DRAW ask `isDefaultDevelop`; a field that draws nothing but holds work is lost by the wrong one, and `pictureEdits` in `roll-types.ts` (the edited test behind the remove confirmation). `withoutBase` decides what a preset and a paste carry off the picture's material. A draft's `set` / `patch` must also forget a parked value for the field they write (`forgetParked`). **How to apply**: `parked` (`parked.ts`, `docs/slider-peek.md` §7) is the worked example — grep it to see every site.

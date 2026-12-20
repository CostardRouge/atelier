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

## The decoder clips at the gamut's edge, not at sRGB's (2026-12-15)

**Decision**: `RawDecodeOptions.gamut` folds linear sRGB → P3 into the camera's matrix BEFORE the clip, in every
path: `applyCameraMatrix` (and after its hue/sat map: the way back from ProPhoto goes to the gamut), `applyLookTable`
/ `applyLookLinear` (in and out of ProPhoto through the gamut), `developTile` (`LinearDngColor.out`, the JPEG XL
path), and LibRaw's own-sRGB fallback (its clipped plane carried in with the identity). `RawDecoded.gamut` says what
came out; the as-shot `bytes` are an `ImageData` TAGGED `display-p3`; `decodeCacheKey` ends in `|gamut=p3`, so the
two decodes of one file are held apart. Default arguments are the old call, to the code. **How to apply**: a decode's
gamut MUST be its cube's (`CubeLut.gamut`) — read it there, never from the stored develop.

**Measured on four public DJI DNGs** (`raw.pixls.us/data/DJI/`: FC7303 ×2, FC9287, FC4382), real decoder, headless,
at the stage's 2 MP and at full density: in-gamut pixels agree between the two decodes to 5e-5 of linear light on
average (the 16-bit code's rounding), and **under 0.01 % of a frame lies outside sRGB at decode** (deepest channel
−0.03). Aerial landscapes hold almost nothing past sRGB before the develop; what P3 keeps on such a file is what the
DEVELOP pushes out (a per-channel curve, a saturation). Do not promise a visible change on every RAW.

**Trap, found 2026-12-20 (step 8)**: the decodes agree, yet the P3 RENDER of a DJI DNG came out redder in the
corners — the shading grid's per-channel gains were multiplied in P3's primaries. Fixed in the pass
(`render-gain-map.md`, «per CHANNEL»). **How to apply**: comparing the two paths, measure the frame's mean signed
difference by ZONE (centre against corners), not only the mean of absolute differences, which hides a tint.

**The metered gain is taken on the plane it is decoded into** (`autoBrightGain` reads the brightest CHANNEL): 1.465
in sRGB against 1.514 in P3 on one file, 0–3 % apart on the four. It is stored once (`rawGain`), so one picture
keeps one gain across screens; two devices may store slightly different ones for a picture first opened on each.

## A grader has ONE gamut for its life (2026-12-15) — the trap that decided it

**Trap, measured in headless Chromium** (a WebGL2 canvas cleared to green, read through 2D canvases): a WebGL
canvas keeps the colour space of its FIRST SNAPSHOT (`drawImage`, `createImageBitmap`). After it,
`drawingBufferColorSpace` still reads back the new value, and the buffer is CONVERTED into the old space at each
snapshot: an sRGB-then-P3 canvas hands a P3 render clipped to sRGB (`117,251,76` in P3 where `0,255,0` was drawn),
a P3-then-sRGB one hands an sRGB render rounded through 8-bit P3 (`2,255,0`). A resize, a wait, a second read change
nothing; only a canvas never snapshotted (drawn, or `readPixels`) follows the switch. **Decision**: the space is the
GRAPH's, set when its context is made (`createRenderGraph(canvas, gamut)`), and a grader takes it from its FIRST
cube (`makeGraphGrader` → `GraphGrader.gamut`, `FrameGrader.gamut`). `RenderPass.gamut` (the cube pass says its
cube's) is only CHECKED against it, in development. **How to apply**: an owner that swaps a look in place asks
`sameGamut(grader, cube)` before `setLut` and builds another grader when it differs — exactly as for a picture of
another size; a pool of parked graders keys on it. A first design switched the space per render and passed every
row but one of its own gate: that row is why this is written down.

**The gate is `scripts/check-gamut.mjs`** (dev server up, `CHROMIUM_PATH=/opt/pw-browsers/chromium`): a synthetic
wide half-float source through the real graph, read back through 2D canvases of BOTH spaces. Its rows, with what
they read on 2026-12-15: GPU against the CPU twin in P3 on five develops (worst 1 code); the three P3 primaries kept
(`255,0,0` …) and, drawn into an sRGB canvas, converted and clipped by the browser (worst 1); the sRGB path's red at
`234,51,35` in P3, 65 codes from the wide one; ten in-gamut colours through both paths 1 code apart; an 8-bit P3
bitmap kept on upload by a wide grader and clipped by an sRGB one; the 16-bit read-back in the cube's own codes
(0.11 code); a look at full strength answering in sRGB, at 40 % letting the wide red through. Run it with
`check-render.mjs` after touching the graph, the head, the bake or a canvas's colour space; edit nothing meanwhile.

## The bake is sRGB unless the RENDER names a gamut (2026-12-15)

**Decision**: `composeLutStack(layers, output, interpolation, develop, gamut = null)` takes the develop WITHOUT its
stored gamut unless its caller passes one — and `LutStack.composeWith(develop, gamut?)`, `rollCubes().cubeFor(grade,
develop, gamut?)` pass it through. **Why**: a stored develop that says `p3` reaches a dozen hosts that know nothing
of gamuts (thumbnails, the making-of, the histogram, Trips' and the Studio's carried edit, Recap); each bakes a cube
and decodes the RAW itself. Had the bake read the develop's own field, every one of them would have drawn a P3 cube
over an sRGB decode — too vivid, silently — the day a picture was first opened wide. Now a host that does nothing is
sRGB, and only a host that also decodes, draws and encodes wide asks. **How to apply**: a NEW wide host passes the
SAME gamut to its bake and to its decode (`cube.gamut` is the one to read back), widens its layers
(`layersInGamut`), and makes its canvases `display-p3`. `auto-develop.ts`'s clip check runs on sRGB bytes and strips
the field itself (`withGamut(d, null)`); `layerCube` is the one bake that reads `gamutOf(develop)`, because a
layer's develop only ever carries a gamut its host gave it.

## The Develop stage is wide only on a P3 screen, for a picture whose working gamut is P3 (2026-12-15)

**Decision**: `PictureWorkbench` decides ONE thing, `stageGamut = renderGamut(onSensor ? gamutOf(develop) : null,
useDisplayP3())`, and bakes every cube it hands the stage in it (its `composeWith` wraps the stack's with the gamut:
the draft, the split's before, the HDR preview's darker render). `useDevelopPicture` reads the gamut OFF THE CUBE
(`rawGamut = cube?.gamut`) — the sensor's decode and the loupe's ask for it, the as-shot canvas and the three picture
canvases are made in it (`context2dIn`), and `DevelopViewport` KEYS those three canvases on it (`canvasKey`): a
canvas has one 2D context for life, so a change of gamut must be a new element. `graderFrom` refuses a half-float
source whose gamut is not the cube's (`BadgeSource.gamut`: for the beat before the new decode lands the stage draws
as shot), widens the layers (`layersInGamut`) and swaps a look in place only within one gamut (`sameGamut`). The held
copy of a wide grader is a P3 surface (`held-grader.ts`'s `rasterCopier`) — an sRGB copy would clip the stage from
its second paint on. **New openings are wide**: `OPENING_GAMUT = 'p3'` (`raw-choice.ts`, his call 1, one word to
flip) rides `openOnSensor`, `ontoRollSensor`, the roll's following base (`develop-now.ts`) and the base menu's climb;
a stored develop keeps its own (none = sRGB) and leaving the sensor clears it. *Colour space · sRGB · Display P3* is a
row of the base menu (`DevelopGamutRow.tsx`), and the fidelity chip ends in `· P3` while the stage draws wide.

**Measured, the real Develop tool driven headless over FC7303 `DJI_0765.DNG`** (roll on the sensor by the base menu,
then `develop.set` saturation 55 …): on an sRGB display (`--force-color-profile=srgb`) the stage canvas hashes
`85c616f1…` opened and `0b5b7532…` developed — the SAME bytes as the branch's base — while the stored develop says
`gamut: 'p3'`; on a forced P3 display (`--force-color-profile=display-p3-d65`, `(color-gamut: p3)` true) the canvas
is `display-p3`, the chip says `· P3`, 1.7 % of the developed frame lies past sRGB, and *Colour space · sRGB* puts it
back on an sRGB canvas with the field cleared. `check-perf develop-drag` stage digest `f6cbb4d5` on both trees
(the throttled base once read a stage not yet painted: read the unthrottled digest); its budgets are red here before
and after alike (SwiftShader, `performance.md`). **Trap**: the gain is metered on the plane decoded, so a picture
first opened on a P3 screen stores 1.51 where an sRGB one stores 1.462 — and keeps it on either screen after.

**Not wide yet** (`docs/display-p3.md` §5, step 8): the sensor still outside Develop (Recap, Trips, the Studio).

## A phone's P3 still in Develop (2026-12-15, step 9, his «fais l'étape 9»)

**How a still is known to be P3**: `colour/still-gamut.ts` (pure) reads the file's first 512 KB — a JPEG's `APP2`
ICC (chunks re-ordered), a HEIF/AVIF `meta › iprp › ipco › colr` (`nclx` primaries 12, or a `prof`/`rICC` ICC), a
PNG's `cICP` — and calls an ICC Display P3 by its COLORANTS against ours within 0.006 (the browser's own and Apple's
round differently); a PNG's deflated `iCCP` is not read. **The browser keeps P3 by itself** — measured: a P3 JPEG
through `createImageBitmap` whole, resized, re-resized, and a `unpackColorSpace = 'display-p3'` upload all read
`254,0,0` — so the 8-bit path needed no decoder change; only the grader and the canvases clipped, as for a RAW.

**Decision — which still is wide** (`stillWorkingGamut`, `export-space.ts`): its develop says `p3` → wide; never
developed (a blank record) and its file P3 → a NEW opening, wide; developed before step 9 → sRGB, whatever its file
(stored pictures never move); a RAW develop → never this rule. `DevelopSettings.gamut` is now kept on ANY develop
(`normaliseDevelop`), not only on a RAW base. An untouched wide still is drawn through an IDENTITY cube that says
`p3` (`composeLutStack(…, null, 'p3')`, and `composeWith` no longer short-cuts a default develop when a gamut is
asked), so its grader, canvases and export are wide with no develop at all.

**Trap, found by driving it**: the first numbers on a P3 still may be written by something other than the
workbench's write-through — an agent's `develop.set`, a paste — and such a record had no gamut, so the picture fell
back to sRGB as «developed before». The workbench therefore decides a NEW opening ONCE per visit (`openedWide`),
when the file is in hand and read — never on the beat before the picture's `file` arrives, which read as sRGB — and
its write-through puts the gamut on whatever was written. **Not covered**: a P3 still developed only by a batch
while never opened stays sRGB.

**Measured, the real tool headless, a P3 JPEG made by the browser** (sky, a P3 green field, a P3 red flower, a grey
card): on a forced P3 display, as shot, the stage is `display-p3`, the flower `243,19,27` (the sRGB path gives
`234,51,35`), the chip `JPEG · 8-bit · … · P3`; after `develop.set` the record says `gamut: 'p3'`, the stage stays
wide; the P3 export carries our profile and the flower at `255,11,11`, the sRGB export `233,60,48`. On an sRGB
display the stage hashes the SAME before and after step 9 (as shot and developed) — the record alone differs.

**HEIC through libheif** (`wasm-still.ts`, Chrome and Firefox — Safari decodes HEIC itself): libheif turns YCbCr
into RGB and does no colour management, so an iPhone HEIC came out as P3 codes in an untagged (= sRGB) `ImageData`,
drawn DULLER than it is everywhere in the suite. The `ImageData` (whole and thumbnail) is now tagged with the file's
gamut. **Unmeasured**: no real iPhone HEIC was available here; checked by spec on built boxes only.

# Display P3 in the hosts — a phone's still in Develop, a sensor in Recap

Read before making a host other than Develop's RAW path draw or deliver wide: a still whose FILE is P3
(`colour/still-gamut.ts`, `export-space.ts`), Recap's prints, stage and exports, `sensorStill`'s `gamut`, and before
Trips or the Studio go wide. The core — the maths, the decoder, the grader's one gamut, the bake — is
`display-p3.md`; the brief and its measurements `docs/display-p3.md`.

## Recap: the stage wide on a P3 screen, the files never by the screen (2026-12-20, step 8, his «oui»)

**Decision**: `sensorStill(file, { gamut })` makes the as-taken JPEG in that gamut (the cube's, so the decode's too;
the browser tags the JPEG); its held key ends in `|p3`. Recap prints a SENSOR in the screen's gamut
(`PrintContext.gamut`, from `useDisplayP3`) under a key of its own — `<key>#sensor3-p3`, `…-p3:<curve>`
(`printKey(…, gamut)`, `printGamutOf`) — so the sRGB print is never overwritten and an sRGB screen reads the bytes
it read. The stage canvas is keyed on the gamut (`RecapStage.gamut`), a graded copy is graded in its print's gamut
(`gradedCopy(…, gamut)`; one nothing grades in sRGB is not sent through an identity P3 cube), the small copies are
tagged too. A render's print (a proxy, a phone's JPEG) is untouched: wide only through its sensor.
**Why the files do not follow the screen**: painted from the P3 prints, the film stood 4 – 5 codes from the sRGB
one (50 at worst) — out-of-sRGB colours clipped per channel by the browser instead of by `clipToDisplay` — so one
recap would have made two films. **How to apply**: every export reads its stills through `ExportInput.stillsIn(
gamut)` — the film with `null`, the stills and carousel with `stillsGamut(doc.delivery)` (`RecapDelivery.space`,
`'srgb'` by default, a switch under *Export* shown only when a picture is on its sensor; a stored field, not
optional, so `recap.set` can write `"srgb"` back). Measured in `docs/display-p3.md` §6: sRGB stills byte-identical
on `main` and on both screens, P3 stills byte-identical from both screens, the film the encoder's noise apart.
**Not wide**: Trips' and the Studio's stages and exports (their sRGB canvases and graders; `sensorStill` is ready).
The P3 prints cost one more decode per sensor picture on a P3 screen, then kept (`recap.md`'s prints).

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

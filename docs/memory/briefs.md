# Briefs, audits and plans — read before new work

Moved out of the `MEMORY.md` index on 2026-10-22 (verbatim), where it had grown to ~290 lines. These are not memory files: they are the
repository's long-form briefs and audits under `docs/`, each with what it is, its status and when to read it. Keep an entry
current when its brief changes status; add one when a new brief is written.

Not memory files, but read them before starting new work, or before touching
anything about media sources or document storage:

- **`docs/display-p3.md`** — Display P3, item 5 of the DJI brief's §6 (2026-12-15, his «go»): the audit of every
  place that assumes sRGB, the design (a picture's working space, a render's effective space, the develop run in
  P3 codes, looks wrapped), the plan in nine commits with what verifies each, §6 what is built and measured, §7 his
  six calls. Supersedes `lightroom-gaps.md` §11. Rules in `display-p3.md` (memory).

- **`docs/dji-dng-rendering.md`** — why a DJI DNG looked better on his Mac (2026-12-14): what a DNG reader is
  supposed to do (the SDK's order, Apple's defaults, with sources), eight public DJI files measured against their
  own camera renders, what was built the same day (the file's intent, a curve per channel, the radial vignette) and
  §6, what is left for his word — the Develop tool's opening first. Rules in `dng-intent.md`.

- **`docs/recap.md`** — the Recap instrument (2026-11-04): a template as a
  recipe over five axes (selection rule, layout, background, overlays,
  motion), the device rule, videos in a layout (in turn by default), the
  Sheets for a month in a carousel (an output is a list of pages from V1),
  the proposed V1/V2/V3 and the bricks to reuse. Canvas lab 1:
  https://claude.ai/artifact/9jwFzpczK7jSA6QteE4KzM. Framing lab 2 (2026-11-05, his ask: the background framed in the format, a picture framed in its cell, a clip drawer with thumbnails, lengths and Live Photos marked): https://claude.ai/artifact/XVsNZ23LoXFUzeN8T2eFY1 — his answer 2026-11-05: every default recommended (A1 + A2 on one frame, framing on the PICTURE, double-click, Live Photos last with their dot, the drawer asks the Winnow for the period's clips), plus the loop band draggable whole between its handles. V1 BUILT 2026-11-04 (his
  «C'est parti» + `/goal`, the canvas's V1 validated); V2/V3 open.

- **`docs/storytelling-first-episode.md`** — Storytelling's R6 (2026-11-02): the
  checklist for EP.00 on his Mac (Winnow's new `story` kind and CORS, the
  script kept, the trip, Count, the sound, *Before you export*, the export and
  its measured line, the phone, the second device) and what to send back.
  OPEN until he runs it; update it with what breaks.

- **`docs/audit-2026-11-10-performance.md`** — the performance audit (2026-11-10, his
  Trip card report then «refaire une passe sur les autres instruments»): three audits
  (per-frame re-renders, resources that outlive their use, heavy work in render paths),
  every finding with its status and its fix in one line. Read before touching a
  transport, a stage, a panel, an engine or a cache; the rules are `performance.md`.
- **`docs/audit-2026-10-02.md`** — the project audit (2026-10-02): the
  inventory (Phase 0), every finding with its location, impact, fix, effort,
  risk and verification (Phase 1, domains A–I plus Develop's own), the
  priority table, the batches, what is explicitly NOT done and the twelve
  decisions that are the maintainer's (Phase 2), and what was executed on its
  branch (Phase 3). Read it to pick the next piece of hygiene work, and
  before re-auditing anything: a finding there is verified, not a hunch.
- **`docs/audit-mobile-layout-2026-10-06.md`** — the phone layout audit:
  what holds after #234, every remaining cause of a page moved by code, a
  control past the edge or a missing bottom room (with lines), the guards
  that would stop the class, seven commits and three decisions. Read it
  before touching `PageBar`, `index.css`'s field rule, a `focus()` or a
  full-screen height.
- **`docs/roadmap.md`** — twelve proposed features (2026-09-07), each traced to
  the open item, deferred decision or stated direction it comes from, with its
  constraints, deliverables and size. **A proposal, not a set of decisions**:
  nothing in it has been agreed with the maintainer, so read it to find the next
  piece of work and its rules, never as an authority on what was chosen. It also
  carries a table of ideas deliberately left off, which duplicates no memory
  entry but points at them.
- **`docs/winnow-bridge.md`** — the agreed design for connecting Atelier to
  Winnow (the maintainer's media-triage project), the two adapter seams it rests
  on, and the phases. Verified 2026-08-29 against the Winnow repository itself
  (`~/Documents/GitHub/winnow`, `CostardRouge/winnow`), so its claims about both
  sides carry paths and can be re-checked; rewritten 2026-08-31 around the source
  model, with several instances and scheduling marked *later* but designed for.
  **Phases 0, 0.5 and 1 are built**; 2 (write-back) and 3 (remote documents) are
  not.
- **`docs/roadtrip-editor.md`** — the agreed plan (2026-09-06) to give the Road
  Trip piece editor the Studio's shape: six tabs instead of the 16-section
  accordion, click-to-select and block-drag on the badge stage, and **grading
  from Road Trip through the Studio's own engine** (`useLutStack` +
  `makeFrameGrader` + `exportVariantVideo` — no second exporter, which is what
  the earlier rejection was actually about). Four phases, one commit each.
  **All four phases are built (2026-09-06)**; the decisions they fixed are in
  `roadtrip.md`. Unverified in the container: the hook clip's graded encode
  (no H.264 encoder here) — the PNG deck and the preview were checked.
- **`docs/roadtrip-export.md`** — what a Road Trip piece can and cannot deliver
  (2026-09-09), and the plan to make an animated piece leave as a video from
  Road Trip itself. **A proposal, not a set of decisions**: §2–§3 are traced to
  files and are fact, §4 onwards awaits the maintainer, and §9 lists the four
  choices to make first. Read it before touching `use-post-exports.ts`,
  `deck-export.ts`, `hook-video*.ts` or anything that encodes frames without a
  source clip.
- **`docs/roadtrip-overview-mobile.md`** — what the trip overview measures on a
  phone (2026-09-22) and three directions out of it. §1–§2 are fact, traced to
  `day-grid.ts`, `ShortDayStrip.tsx` and `stage-ruler.ts` and measured at
  390px; §3 onwards is the design he chose (B) and §8 its full shape — **all
  of it built on 2026-09-22**, §9 being what is still his. Read it before
  touching `MonthCalendar.tsx`, `YearMap.tsx`, `DayStrip.tsx`,
  `LegsSheet.tsx`, `StageRuler.tsx` or `month-grid.ts`.
- **`docs/picture-motion-ui.md`** — the redesign (2026-09-24) of how a
  picture's motion is EDITED, from his report that the needle is not
  intuitive: §1–§2 are fact (the built feature and the six rules that make it
  hard to read, traced to files), §3–§6 the three faces and the proposal (A ·
  Cards as the face, four rule changes, six commits), §7 his four questions.
  **He picked A and §6.1–6.5 are BUILT (2026-09-24)**; §7 was answered by
  its own recommendations and is still his to overrule. Read it before
  touching `motion-cards.ts`, `MotionCards.tsx`, `PanZoomSection.tsx`,
  `TourMap.tsx`, the cards half of `PostEditor.tsx` or the band's marks.
- **`docs/hook-engine.md`** — the agreed design (2026-09-13) for many hook
  variants over one badge: the contract, the three decisions that shaped it,
  the picker, how a synthesised sound bed reaches the MP4 through the export
  that already exists (the `p5-templates` pattern minus the server), the
  missing `exportGeneratedClip` seam, and seven phases of one commit each.
  **Every phase is built** (engine, picker, Défilé and its ticks — mixed into a clip's own sound on request — and the route trace, which changed nothing in the contract but one optional context field and was then retired by the Itinerary); phase 4 turned out to exist already as `encodeFrames`. Read it before touching
  `shared/roadtrip/hooks/`, `badge-layout.ts` or anything that would add audio
  to an export.
- **`docs/winnow-timeline.md`** — what Winnow's forthcoming timeline (media
  grouped into chapters by place and date) means for Atelier: the chapter ↔ stage
  mapping, ingesting by chapter, seeding and completing a Road Trip, the finals
  going home, and the list of questions to check the spec against. Written
  2026-09-03 from Atelier's side alone, so its Winnow claims are assumptions and
  are marked as such. **All five phases are built on Atelier's side (2026-09-06)**,
  verified against a stubbed instance only. **Winnow's timeline shipped the same
  day** and its chapters turn out to be derived per request (ids are not stable)
  — the brief's status block and §7.1–7.2 record what that changes.
- **`docs/roadtrip-persistence.md`** — the agreed design (2026-09-06) for
  keeping a Road Trip on a connected Winnow so it resumes from another device:
  bridge phase 3 applied to `TripDoc`. Four decisions are fixed there (local
  write unchanged + remote flush on idle with a status pill; a generic
  `kind: trip | project` bucket with trips first; own docs for any signed-in
  role, scoped by `user_id`, foreign rows 404; thumbnails re-baked, never
  uploaded), plus the security answer, the Winnow migration `0041` + route
  pair, and five phases. **All of them shipped, and the maintainer confirmed
  trips persisting on the deployed pair on 2026-09-07** — read it now for the
  four decisions and the security answer, not for a plan. Projects (P4) ride
  the same bucket. Never exercised: a network drop and a 401 mid-edit.
- **`docs/photo-develop.md`** — the design (2026-09-13) of the photo editor
  the maintainer asked for: per-picture corrections (exposure, brightness,
  contrast, highlights/shadows/whites/blacks, temperature/tint, saturation,
  vibrance) as a **develop** distinct from the grade, applied as the FIRST
  stage of the one baked cube so all six renderers get it with no shader
  change; a RAW (DNG) developed at decode into the picture the cube then
  takes, behind one decoder seam; ONE sheet opened from the Trips Picture tab
  and the Studio Grade tab, no ninth tool; presets and apply-to verbs as the
  time-saver. **A proposal, not a set of decisions**: §2–§3 are traced to
  files and are fact, §4 onwards awaits the maintainer, §11 lists the seven
  choices (the decoder is the one real dependency decision). Read it before
  touching `lut-stack.ts`, `use-lut-stack.ts`, anything about RAW files, or
  before adding a tone/colour control anywhere.
- **`docs/develop-tool.md`** — the plan (2026-09-15) for the Develop tool, the
  third editor: what the modal already shares (§1), the maintainer's four
  decisions (§2), the roll document and the personal preset book (§3–§4), the
  screens, the seams still missing (a framing-aware still export, the finals
  panel in `shared/`, and extracting the document plumbing at this third
  consumer), phases D1–D10 and what is still open (§8). Read it before
  building anything in `shared/develop/` or a new document kind.
- **`docs/lut-packs.md`** — the agreed plan (2026-09-19) for purchased LUT
  packs: a private vault on Winnow (document index + a new file store +
  a local cache), the author-grouped tree picker, pre-baked thumbnails, and
  the fix for "Upload .cube" inlining lattices. **Decided, not built.** Read
  it before touching `GradePanel`, `LutGalleryModal`, `saved-grade.ts`,
  `restore-grade.ts`, "Upload .cube", or anything that stores a LUT.
- **`docs/slide-capacities.md`** — the evaluation (2026-09-16) of the maintainer's
  question: should a slide's POSITION still decide what it may hold? It separates
  position (first, last — structural) from capacity (a picture, an opener, a
  badge, shades, text — the slide's own), an additive v29 on `PostSlide`, and
  masked text and blend modes on `OverlayElement`. §1–§3 are traced to files and
  are fact; **all six commits of §11 are built (2026-09-28)** on the brief's own
  answers to §9, which still lists the five choices that are his to settle.
  Read it before touching `slide-render.ts`, `deck.ts`, `PostBadge`/`PostSlide`
  or before adding a field to `OverlayElement`. Interactive bench:
  https://claude.ai/artifact/Q8paemaSsDENij7Lck2ti4
- **`docs/develop-originals.md`** — the proposal (2026-09-15) for developing
  and delivering from the ORIGINAL rather than Winnow's proxy: two axes kept
  apart — *pixels* (proxy 2048 ↔ full size, exact, chosen at export per piece,
  `Auto` fetching an original only where the proxy crop would upscale) and
  *material* (8-bit render ↔ 16-bit RAW, NOT exact, a `base` on the develop
  chosen in the sheet and never switched by the export). **Decided
  2026-09-15** (§7), not built. Read it before touching `MediaOrigin`, the Develop
  sheet's fidelity chip, or any export that could fetch an original for a
  still. It refines P5–P7 of `photo-develop.md`.
- **`docs/capture-renditions.md`** — the proposal (2026-09-21) for reaching
  the RAW of a capture whose RAW is a SEPARATE FILE (Sony `.ARW` + `.HIF`,
  DJI `.DNG` + `.JPG`), and for saying which bytes a tool works from in ONE
  vocabulary — a capture's *renditions*, three roles (`proxy`, `delivered`,
  `sensor`), the four-rung ladder derived from them rather than parallel to
  them. §2 and §10 are fact, traced to files in this repo AND in Winnow's;
  §9 is what he decided, §11 the thirty questions still open. **Read it before touching
  `MediaOrigin`, `materialize.ts`, `AssetParts`, `PictureWorkbench`'s
  `rawOffer`, or anything that decides which file of a capture is opened.**
  It refines `develop-originals.md` §7 and P10 of `photo-editor.md`; it
  revises neither's decisions.
- **`docs/run-sheet.md`** — one line per commit across the renditions and
  progress plans (2026-09-21): what is built, what is next, what is blocked and
  which four questions are the maintainer's. An INDEX, not a plan — the
  reasoning stays in the two briefs. Read it to find the next piece of work;
  keep it current or delete it.
- **`docs/map-openers-next.md`** — the Itinerary's and Virée's next round,
  decided and BUILT 2026-10-07: the stops panel and its popover, a stop
  that knows its state (from the search, a trip place or the shipped town
  index), the camera module and its presets, grouping nearby places, the
  trip recap and the build order; only §5's «later» items are left. Read it before touching `stops-editor.tsx`, `StopsMapSheet.tsx`,
  `MapStop`, Virée's camera or its stops.
- **`docs/remaining-work.md`** — what is LEFT across the whole project
  (2026-10-07), one row per item in four tables: measurements never made on
  his devices, decisions that are his, work that needs no decision, and
  Winnow's side — each row naming the brief or memory file that holds the
  detail, and a suggested order for an agent left to choose. An INDEX like
  `run-sheet.md`, not a plan: read it to pick the next piece of work in a
  fresh session, keep it current when a row closes, delete it when stale.
- **`docs/slide-length.md`** — a slide's length in Trips (2026-10-13): the
  ten holes of rule D's controls traced to lines and measured, three faces in
  a lab, the model B asks for (`SlideLength`, the v32 migration keeping every
  stored length), six commits and four questions. Read it before touching
  `slide-timing.ts`, `SlideDelivery.tsx`, the band's grips, `fitRender` /
  `FitRow`, or anything that decides how long a slide lasts.
- **`docs/look-picker-redesign.md`** — the "Choose a look" dialog measured
  against its code (2026-10-01, from his screenshot: ten faults, each traced
  to a line), three faces drawn as working mocks (lab
  https://claude.ai/artifact/WcwvdZ5zD7Gbnoecdep17R, the old dialog beside
  them at four screen sizes), the measured table, and **his pick, A, built
  the same day**. §7 holds the two questions still his. Read it before
  touching `LutGalleryModal.tsx`, `LookScene.tsx` or `look-scene.ts`.
- **`docs/mask-ui-redesign.md`** — Develop's layers and masks measured
  against their code (2026-10-02: 22 mask-kind buttons on one screen, a layer
  row that cannot be renamed, the layer's sliders 857 px down, a subject that
  only adds, the model asked for its category mask only) and ONE proposed face
  (lab https://claude.ai/artifact/5jy9NnEg1SoRdUNjDcAMas): one `+ Layer`
  palette, rows with the real mask's thumbnail, Mask | Adjust, the mask as a
  recipe of terms, and a subject that ADDS and REMOVES with Tolerance,
  islands, Grow/Shrink and Edge; the model's four paths with ONNX Runtime
  measured. **Built, §5.1–5.7 (2026-10-02)**; §6 answered by its
  recommendations. Read it before touching
  `LayersPanel.tsx`, `MaskPanel.tsx`, `use-subject-masks.ts` or
  `segment/segmenter.ts`.
- **`docs/develop-roll-browser.md`** — Develop's filmstrip measured against
  its code (2026-10-02) and four faces to redraw it (band, column, contact
  sheet, their synthesis), with what each costs the picture on four screens,
  the cell's read/act split, seven commits and six questions. **A proposal:**
  read it before touching `Filmstrip.tsx`, the band half of `RollEditor.tsx`
  or the selection and key rules of `roll-editor.ts`.
- **`docs/winnow-day-sheet-verdicts.md`** — the Winnow PICKER (2026-10-01):
  §2 and §7.1 are fact read in both repos (the culling on every row,
  `collapse=1` folding bursts, what `WinnowBrowser`, `WinnowDaySheet` and
  `DayPicker` each do); §7 is his pick — the rail, one shared modal for the
  Library's *browse all* and Develop's *Add a day*, the `PickerHost` contract,
  nine commits, five questions. §1–§6 are the first round, kept as record.
  Read it before touching `shared/sources/winnow/picker/`, `LibraryPicker.tsx`,
  `RollPicker.tsx`, `DayPicker.tsx`, `use-scope-rows.ts`, `client.assets()`'s `collapse`, or any
  surface that lists an instance's day.
- **`docs/deduce-ux-laws.md`** — the Deduce window measured against his
  twenty UI/UX laws (2026-10-02): the list as he gave it (16 and 17 are the
  same law), what each one changed and what already held. Read it before
  touching `src/tools/roadtrip/deduce/`, and as the worked example of the
  measure for any other screen he calls cluttered.
- **`docs/press-feedback.md`** — why a press gets no answer on a touch screen
  (2026-10-03, six causes traced to lines), four axes and six faces for a
  verb's feedback (press, while it works, done, echo on the target), E
  chosen and built in five commits (§6). Read it
  before touching `Button.tsx`, `IconButton.tsx`, `Segmented.tsx`,
  `DevelopActionsGroup` or any verb that takes time.
- **`docs/slider-touch.md`** — why a slider was unusable under a finger
  (2026-10-13: a track sharing the label's line, a 16 px grab), the six rules,
  the three faces, his pick B and what is built (§6), with what is small
  elsewhere. Read it before touching `SliderBar`, `SliderRow`, `RangeSlider`
  or adding any `type="range"`.
- **`docs/slider-peek.md`** — seeing the picture WITHOUT one setting or one
  group (2026-10-24, picked, not built): lab 1's six faces, then his pick
  (§6) — the dot becomes a switch, a menu (reset · hide · show only ·
  invert), a reversible Show only, a pill on the stage; the HELD press
  refused as tiring. §7: hiding is an EDIT (the export follows the
  screen), built by PARKING the value in `DevelopSettings.parked` so the
  ~50 readers of a develop need no change. P1–P5 built (§6–§7). Read it before giving `SliderBar` or
  `DevelopFold` a new gesture, or adding an on/off to a Develop group.
- **`docs/touch-targets.md`** — the small targets under a finger (2026-10-14):
  what stayed at 28 px or less, three faces measured in a lab with a finger
  disc and an overlap check, the five rules (T1–T5), his pick C and what is
  built and measured (§6).
  Read it before touching a control's size, `useFingerSize`, `TrimBar`'s
  handles or the curve's grab radius.
- **`docs/progress-feedback.md`** — the proposal (2026-09-21) for saying that
  something is taking time, across the whole suite: one task registry
  (`shared/tasks/`), two surfaces (a hairline on a media's edge, a pill with a
  popover and a Cancel), five phases and five open questions. §2 is fact — the
  dozen `onProgress` callbacks already in place, the absence of any progress
  element in `shared/ui/`, and the absence of any `AbortSignal` anywhere. Read
  it before adding a spinner, a bar or a "please wait" anywhere.
- **`docs/photo-editor.md`** — the brief (2026-09-17) for what comes after the
  Develop tool's v1: the maintainer's ambition to replace Capture One, the
  **render core** that his list requires (a float16 multi-pass GPU graph in
  which today's cube survives as two nodes), the edit-stack model (layers whose
  adjustment IS a `DevelopSettings`, vector brush strokes, a segmentation raster
  cached and never stored) and fourteen phases. §1–§3 are traced to files and
  are fact; §4 records the four decisions AND the HDR reversal for stills; §10
  is what was weighed and declined, including four things a browser will not do.
  **Read it before touching `lut-gl.ts`, `frame-grader.ts`, `held-grader.ts`,
  `roll-types.ts`, or before adding any adjustment that needs to know WHERE a
  pixel is.** It supersedes neither `photo-develop.md` (the develop record) nor
  `develop-tool.md` (the roll), and it is a brief, not a built thing.
- **`docs/lightroom-gaps.md`** — the audit (2026-09-23) of what Develop
  still lacks against Lightroom Classic and Capture One: bugs, consistency
  gaps, tools, output, workflow, a proposed order and his five questions. Read
  it before picking the next piece of Develop work.
- **`docs/develop-timelapse.md`** — the proposal (2026-09-30) for a picture's
  MAKING-OF: a journal of the edit steps on the picture (roll v7), a pure
  script (chapters, captions, a camera per chapter, a hook and a reveal), one
  painter for the preview and the MP4, a storyboard sheet, seven commits.
  §2 is fact (the undo stack is in memory and unlabelled, `encodeFrames` is
  H.264 only, no export draws a before/after today); §3 onwards awaits the
  maintainer, §6 his eight questions. Read it before touching
  `RollEditor.update`, `roll-render.ts`'s pass chain, or before recording
  anything about HOW a picture was edited.
- **`docs/film-simulation.md`** — the brief (2026-09-16, adjusted 2026-09-17
  against the photo editor) for a Fujifilm-style film simulation: why its
  colour is a generated LOOK LAYER and not a stage (F2 — ordering against a
  conversion LUT), the emulsion model in stops (§5: per-channel softplus
  curves re-speeded to an exact mid grey, coupling, DIR inhibition, a paper
  stage), the texture design the future `FilmNode` builds to (§6), the lattice
  measurement that fixed 33³ (§8), and the three requirements it hands to
  `photo-editor.md` P4 (§10). Read it before touching `shared/film/`, before
  adding a look that is not a `.cube`, or before building grain, halation or
  any spatial effect anywhere.
- **`docs/auto-develop.md`** — the evaluation (2026-10-02) of automating a
  photograph's develop and the plan out of it: §2 is fact (the record is the
  contract, what already writes one), §3 the three approaches merged from his
  five, §4 the decisions, §5–§7 one plan per approach in commits, §8 what is
  his. Read it before adding any automatic verb to Develop, before storing
  anything of a picture "for training", and before any call to a language
  model anywhere in the suite.
- **`docs/opener-inspector-redesign.md`** — the openers' inspector measured
  (2026-10-12: 103 controls in Virée, 71 in the Itinerary, nothing folds, a
  phone sheet over the stage), six faces and the recommended one in seven
  commits, his four questions. Read it before adding a control to an opener's
  panel or touching `panel-ui.tsx`, `HookPicker.tsx` or the Look tab's host.
- **`docs/mosaic.md`** — the Mosaic instrument (2026-10-31, decided; M1 the
  pure core, M2 the measuring pool and stores, M3 the document, its file,
  gallery and shell built the same day, M4 the picker door and the
  measuring run, M5 the stage in Single mode and M6 the animated modes on
  2026-11-01, then his second review as lab 2
  https://claude.ai/artifact/Aoe4TKy6uSFKwbawpXE7i8 — twelve rules R1–R12
  over the card, the shape, the chain's queue, the zoom as a crop, the
  matching in lots and a Performance panel, built as F1–F7 the same day;
  then his review of the animations as lab 3
  https://claude.ai/artifact/JpM4MT2LF8qdXGJhzFhgjh — today's four modes
  taken apart (one step: photo, mosaic, a camera move, the next photo), a
  step GRAMMAR with every part optional, seven recipes, a live mock of the
  departures, the carousel bug's three hypotheses, seven commits A1–A7 and
  seven calls answered by recommendation, built the same day (A5 folded
  into A6, the section being what it owed);
  M7 (the exports), M8 (kept on a Winnow) and M9 (agent commands) built 2026-11-01 — every phase; the rules it fixed in
  `mosaic.md`): macOS's « Mosaic » screen saver over his Winnow — a picture whose
  every cell is another picture. §1 is fact (`thumb-metrics.ts` measures one
  mean colour on the main thread, the picker's span, the atlas's document
  and remote shape, the wall's kept squares); §2 his four picks (a 6 × 6 grid
  of mean colours per picture, the cell in screen pixels, Winnow the only
  source, a `.mosaic.json`); §3–§7 the model, the pipeline (thumbnails
  fetched on main, decoded and read in a worker pool, grids and 160 px tiles
  kept in `atelier-mosaic`, matching pure and in the worker past 20 M
  operations, the mosaic painted once and animated by transform), five
  modes, nine commits; §8 his seven questions. Lab:
  https://claude.ai/artifact/6CZzJywDu19CsJWZR6eSMi. Read it before
  creating `src/tools/mosaic/` or `src/shared/mosaic/`, and before measuring
  colour on anything else — it is where the grid measure should live.
- **`docs/camera-profiles.md`** — camera colour profiles (2026-10-07): what
  LibRaw does with a RAW's colour, MEASURED (the D65 matrix alone, no
  interpolation, no forward matrix), the gap to the DNG spec in ΔE, what a
  DCP and an ICC input profile are, where one could come from without a
  network exception, what it costs in the head and how it meets the base
  tone curves, nine commits and his seven questions. Read it before touching
  `librawSettings`' colour, `linearDngColor`, the kelvin maths' matrices, or
  anything that would load a `.dcp` / `.icc`.

- **A signature in the exports** (2026-11-10 lab, BUILT 2026-11-19 in Recap, Mosaic and Flight Atlas on his «go with your recommendations»): lab https://claude.ai/artifact/Divt1R8MoTts4c97PTx6cF; the rules and what is owed (Trips, Storytelling, a handle variant drawn for his verdict) are in `signature.md`.


- **`docs/develop-pass-2026-12.md`** — the Develop pass (2026-12-06, his ask: Auto « sature et brûle », a mouse cannot zoom the stage, gestures, speed, a more telling interface). Five read-only audits in one file; **nothing built, his eight calls in §3 unanswered**. What it fixes as fact: Auto Tone burns because it writes per-channel LEVELS from a luminance percentile, with no check of the result and a median pulled to 0.5 whatever the scene (measured: foliage 0 → 43 % clipped, chroma +80 %); the wheel's mouse/trackpad guess (`wheel-source.ts`) fails on macOS's small accelerated notches, and a wheel read as a trackpad does nothing at the fit; a brush stroke, the curve and the grading wheel follow ANY pointer; `seal()` has no caller; no window-level drop guard; one slider step renders the workbench three times; Develop recovers no lost WebGL context and has no `check-perf` scenario. Five passes of commits (A Auto, B mouse, C gestures, D performance, E interface + four labs). Read it before touching `auto-*.ts`, `wheel-source.ts`, a drag handler in Develop, or the draft → cube path — and do not re-audit: start from its commit list.

- **Export to Immich, and settings that follow him** (2026-12-06 lab 1, https://claude.ai/artifact/Rg2rdKEsuoypAaUyt1Z4pF, his ask: «exporter sur Immich» from every Export tab, Develop first, album name and media chosen, configured ONCE for all his devices through Sésame). **Nothing built, his calls open.** Proposed: Develop's *Deliver* gains a `To · Folder | Immich` switch (album = the roll's name, reused never doubled; which media = the roll's existing *leaving* set and the button's menu, no new control; one target sends; stack on the original; a re-send replaces, the old copy to Immich's trash since Immich cannot overwrite; vermilion button = leaves the machine), one shared brick for Recap, Mosaic, Trips, Studio, Atlas, and an Immich row on `#/sources`. Facts measured that day: his Immich is `https://immich.steeve.website` (NAS, v2.1.0), not behind Cloudflare Access, signs in through Sésame's OIDC, and has NO CORS for Atelier (homelab, untested from a browser); Sésame holds no per-user data or secret (brief §2 « state that follows him » and §5 « Postiz's key: vault or PRF » unanswered); stockage (`CostardRouge/stockage`) already keeps JSON per (person, app) with `If-Match`, its `sealed/` space (keys encrypted on the device by the passkey's PRF, his yes in stockage's memory) is NOT built. Since 2026-12-13 the `atelier` app exists in Sésame and the addresses follow him (`local-first.md`, « His connections follow him »): an Immich row would add its entry to that same book. Recommended: Immich connected through its OWN Sésame login (no key to keep; to prove on v2.1 — Atelier's return address on Immich's client), a `settings` document in stockage for addresses and choices (never a secret in clear), sealed keys later for Postiz/Winnow; a vault relaying calls rejected (30 MB photos through a relay, an open door). Read before touching `deliver-files.ts`, a Deliver section, or anything that persists a connection.
- **Nest, the nested pull-back** (2026-12-10 lab 1, https://claude.ai/artifact/2DP6uBzyUGQ38k4RGxQpn9, his ask from an Instagram trend's screen recording: each picture shrinks into a spot of the next as the camera pulls back, one inset per step, recursive). **BUILT 2026-12-10** as the Recap template `nest` (`recap.md`, «Nest»), his open calls settled by the lab's recommendations. Read off his recording (2.9 s, three pictures): ~0.9 s a step, exponential zoom eased out (fast start, soft landing), the inset hard-edged, unbordered, ending at ~1/8 of the width, the outer picture soft while magnified, the inset landing on a QUIET zone (blurred ground, sea), never the subject, the recording looping (the first picture already holds the last). The lab's model, worth keeping when built: a step is ONE similarity map (complex affine `z → a z + b`) and the camera its power `a^u`, so the zoom is log-linear and a tilt spirals for free; placement scores every frame-shaped window of the next picture on an OKLab summed-area grid (texture std + ΔE to the inset's mean + a pull towards the thirds), a hand placement keyed `inner>outer` wins. **Home DECIDED 2026-12-10: a RECAP template** (his yes; five to fifteen chosen pictures, order, Develop, reel safe zones, beat, MP4, Publish already there), borrowing Mosaic's colour measure as a pure `shared/` brick. **Placement, his rule (same day): one choice of three per recap** — *Colour* (optional: the host's spot whose average colour is closest to the landing picture's colour; the lab offers its DOMINANT colour, the largest of five OKLab k-means clusters weighted by chroma, recommended over the plain average which turns a flower grey-green, plus a *Prefer calm areas* weight), *By hand* (his V2: each step its own spot AND size, to drop a picture into a frame, a window, any frame-shaped thing in the host; an unplaced step starts on its colour spot), *Chance* (with a reshuffle). Lab v2 shows both colours and their ΔE on pause. His calls left: dominant vs average, build order (Colour + Chance first, By hand next), pictures by hand or drawn, the defaults, one move per beat. Picking the pictures from a Winnow scope (folder, session, month) is studied apart (`docs/recap-picking-study.md` when it lands).
- **The new-recap window: its period and its layout** (2026-12-12 lab 1, https://claude.ai/artifact/X7JL1ia16uk6HXW5hZSVH9, his ask: the period chosen by day, week, month, year or longer, «comme une recherche de voyage», and a bigger preview). **BUILT 2026-12-13** on his «Yes, build it»: layout 1 (two halves), period A (the calendar to scale), month and year lists as the title, shortcuts under the calendar; the rules are in `recap-when.md`. Added to the lab: Shift-click beside the drag. Not taken: layouts 2–3 and periods B–C.
- **Nest lab 2 — a clip that plays, a soft edge, an order by colour** (2026-12-15, https://claude.ai/artifact/VoUgUYWDYd5xDbZ2WbMqbz, his three asks in one message; DRAWN, nothing built, his verdict owed). What the code says today, read for the lab: a clip in a Nest is a still poster (`nestPlan` gives every page `clips: new Map()`); elsewhere in Recap a clip plays «in its turn» from its start at 1×, `CLIP_TURN_MAX` at most, muted (`recap-motion.ts`, `recap-export.ts`) — no per-clip speed, excerpt or pause exists, only the looping background has a `speed` and a dragged loop band; a Nest picture's passage is ONE number for all (`hold + move`, 1.1 s by default); the Edge section is Border · Corners · Shadow, no shape but a rounded rectangle, no feather; placement *Colour* chooses WHERE the next picture lands, nothing orders by colour. The lab: (1) an inspector block *This clip* — one segmented *Plays*: *Whole clip* (the speed said), *Excerpt* (0.5× · 1× · 2×, a window dragged on the clip's strip, its length = time on screen × speed), *Still* — plus *On screen*, a per-clip passage; (2) *Edge* extended — *Shape* Rectangle · Circle · Diamond, *Fade reach*, *Falloff*, *Opacity at the edge*, the shape settling DURING the pull-back (full frame its corners would be cut), Border · Shadow off while it fades; (3) *Sort by colour…* — his order beside the proposed one, a *Strength* from his order to colour only (a chain minimising a blend of OKLab distance between dominant colours and distance from each picture's own place), *Keep the first picture*, Apply as one undo step. His six calls, each with the lab's recommendation: a clip's own time on screen (yes); what an added clip opens on (Excerpt, 1×, from its start); whether it keeps playing once nested (no — one clip decoded at a time, `check-perf recap-nest` is at its budget); its sound (silent, as every recap clip); the edge per Nest (yes; a true circle on the width); the sort never applying itself (never). **His YES to all six, 2026-12-15** («je valide tous les choix du lab 2»). BUILT WHOLE the same day: part 3, *Sort by colour*; part 2, the edge; part 1, the clip (`recap.md`, «An order proposed by colour», «The inset's edge», «A clip in a Nest plays»).
- **`docs/recap-picking-study.md`** — choosing a recap's pictures BY HAND inside a scope (2026-12-10, his «je vais partager le mois de décembre … j'ai choisi celles qui m'intéressent dans ce dossier», for Nest). **His yes to A (2026-12-10); A built whole** (held = what the recap shows, `heldAssets`; *Use these N*, `withHandPicked`, tick order; `carousel.byHand` + `pickedFrom`, the picker opening on a folder; moments as headings, `picker/moments.ts`, the gap adaptive — the study's recommendation, his word not given); B his call (§4). Found: the shared picker already shows a month (Span), a folder (the navigator), a subject and a map box, ticks in TICK order, and Recap already opens it on the recap's month — but Recap's host (`RecapEditor.tsx`, `pickerHost`) draws every POOLED picture as held, and the auto-fill pools the whole month, so a month recap's own pictures cannot be ticked (true for every carousel recap today); and ticks JOIN the rule's selection (`withJoined`), outside the recap's days they stay in the pool silently. Session and moment need NO Winnow work: folder = Winnow session, burst = `burst_id` piles, moment = a cut on the local time gap (+ place runs), chapters = `timeline()`; only a Recap hand-off from Winnow (option B, a span scope there) is Winnow's. Recommended A: held = the selection, a pure `withHandPicked` (the ticks ARE `carousel.chosen`, his order, the range stretched), a hand-picked template opening on the picker (`start.scope: 'session'` for a folder), moments as picker headings; B later; C (a Recap-only importer) rejected as a second picker. Read before touching Recap's picker host, `withJoined`, or adding a scope to the picker.
- **Nest lab 3 — rotating the inset by hand** (2026-12-18, https://claude.ai/artifact/JF6a7TxpvqMYfnpT2XVXsV, his ask: turn a picture placed *By hand* to match the host's textures and get a pull-back that turns; his YES to the five calls 2026-12-20, BUILT the same day — `recap.md`, «A pair turned by hand»). What the code said then: `NestHand.tsx` moves and sizes (corner, about the centre) but already DRAWS the pair's angle; the only rotation is Layout › Inset › *Tilt* (0–15°, alternating, per pair by `tiltOf`) for EVERY placement; a step is one similarity `z → A z + B` with `A = s·e^{i·tilt}` (`insetMap`) and the camera is its power (`cameraAt`), so an angle makes the pull-back SPIRAL with nothing more. The lab: a round knob above the outline (44 px), the angle read while turning, magnets at 0/±90/180, Shift by 15°, a double click/tap back to 0, ⌥ ← → by 1°; the turned outline kept inside the frame; Play today beside the proposal; *Rotation* (−180…180, reset) under Placement › *By hand* for the pair in hand, *Forget the placements* forgetting the angles too. His five calls, each recommended: ±180° with magnets; a hand angle REPLACES Tilt for that pair (unplaced pairs keep Tilt; the first grab starts from the angle shown, no jump); the turned box clamped inside the host; the spiral is the camera's own, no «straight camera» switch until asked; *Colour* and *Chance* get no rotation beyond Tilt (his wish: a rotation is assumed, by hand only).
- **Nest lab 4 — clips that keep moving, a frame rate** (2026-12-24, https://claude.ai/artifact/KaExjwD9TFgW5kgXF7K9Dq, his ask: does a Nest handle videos, does a clip go on or stop once it shrinks, and a rate of 24, 10 or 5 a second for the trend's jerky charm, the clips inside having their own; BUILT the same day on his «Construis le lab 4», the six recommendations taken — `recap.md`, « A film's rate and its clips' »; the example video he offered never seen). What follows is the state BEFORE it. What the code said then: a clip plays on its own page, hold AND move (`clipWindow`), holds its FIRST frame while it is revealed on the page before and its LAST once nested (`clipTime`, `hold`); no rate exists but the file's, 30 or 60 (`RecapDelivery.fps`). The lab: (1) Motion › *Frame rate* — *Film* Full · 24 · 15 · 10 · 5 and *Clips* Same · Full · 24 · 15 · 10 · 5, two clocks, so a smooth camera over jerky clips or the reverse; (2) *This clip › Plays while* — four moments, *Revealed · Held · Shrinking · Nested* (Held always on, Nested implies Shrinking, one level deep only); (3) the same Nest at four rates side by side. His six calls, each recommended: every Recap template, the opener and end card staying smooth; one rate for all clips, none per clip; an added clip plays Revealed + Held + Shrinking, Nested by hand (one more decoder on a phone — it reopens lab 2's call 3), stored Nests unchanged; the count of held images restarts at each picture so it lands whole; motion blur off at 15 and below; the file stays 30 / 60 with images repeated, only 24 written at 24. Worth keeping when built: the lab lets the element PLAY and copies its frame at each tick, instead of seeking per tick. Its footage is CC0 from archive.org; it also takes his own files.
- **The homepage for fourteen tools** (2026-12-22 lab 1, https://claude.ai/artifact/FujEszpU9zpef7FA4fBv57, his ask: «revamp the homepage we now have many tool», then «create multiple variants»). **Lab 2 BUILT 2026-12-22 on his «construis le mix»** (`frontend.md`, « The home is an INDEX »). Lab 1: five structures on the suite's own tokens, each with a phone: **A Shelves** (recommended: five intents — develop pictures, edit a clip, tell a journey, make one from many, look back at a flight — each editor beside the instruments that belong to it), **B On the bench** (the last documents large, every tool as a small tile), **C Index** (names in large serif, one preview following the pointer), **D Contact sheet** (two film strips, no prose, one screen), **E I have…** (photos · clips · drone flights · a whole trip, and the tools that take it). What the lab found in today's page: seven doors in rows of three leave one alone, `DoorArt` has no drawing for Mosaic nor Recap (empty tiles), no instrument has one, and Atlas, Storytelling, Mosaic and Recap never show their last document (`PlainDoor`). All five keep `frontend.md`'s door rules (a door opens the GALLERY, nothing moves on hover, «Work in progress»). His answer (2026-12-22): **C, but the picture must never need a hover nor vanish on a phone**, drawn from what the tools already hold, and **the tool's NAME is the heading, never an intent** (Develop may take clips one day, so « Develop pictures » would age). **Lab 2, the mix** (https://claude.ai/artifact/Rso5JidBukGJchxVSjkNeN): one row per editor — name in large serif and the last document's line, its picture beside it, then the instruments that belong to it (Develop: LUT Studio, Compare, EXIF · Studio: Overlay, Composer · Atlas: Flight Map, DJI Telemetry; an editor with none gives its picture the width) — the same row on a phone, name left, picture right, instruments under. The pictures exist already: Recap, Mosaic and Atlas each keep a poster per document (`getThumb` in their stores), Storytelling paints its covers (`covers.ts`, only once his script is on the device), Studio, Trips and Develop as today's doors; the drawing (`DoorArt`) stands in until a document exists.
- **Pile — pictures pile over the title, then leave** (2026-12-24 lab 1, https://claude.ai/artifact/QvsuiQAPV2689bMLUnKHBS, his ask from an Instagram reel's screen recording: a Recap template «de plus pour présenter mes images rapidement»). **BUILT the same day on his «Construire Pile»**, the six calls by recommendation (`recap.md`, «Pile, pictures over the title, then gone»). Measured on the recording (60 fps, frame differences): a loop of 12.22 s, 43 pictures, hard cuts in and out, no rotation, border or shadow, 29–50 % of the page wide in mixed ratios; a SNAKE path, x ≈ 0.5 − 0.25·cos(π·i / 3.8) while y runs down the page, the last three larger and centred; arrivals over 6.05 s on `0.54·p + 0.46·p⁷` (≤ 0.06 s off every arrival), departures over 5.0 s on about the SAME curve in arrival order (four left early, while others still arrived), the ground and title alone 0.8 s at the seam; the title is BEHIND the pictures over a sharp photograph; the sound is a ratchet slowing with them. The reel's foot was outside the recording. What the code said then: a sharp picture ground already exists (`background.kind: 'blur'`, blur and veil at 0), but a page's words are always drawn AFTER its cells (`drawPage`), and no cell ever leaves — those two, the path, the large last ones and the ticks (`tick-kits.ts`, as the Défilé) are what to build. Recommended: a list template chosen by hand like Nest, first in first out, *Most on screen* off, clicks off, clips as stills in V1, an opener later.
- **Peek — the next picture blinks through a grid at the edge** (2026-12-24 lab 2, https://claude.ai/artifact/JQhLuz1JTeb59vubRMjDfa, his ask the same day from an Instagram carousel's first slide; «t'es pas obligé de le coder tout de suite … on va décider ensemble»). **Nothing built, his six calls open.** Measured: a CLIP under a 30-column grid of square cells (a line ≈ 3 px of 1288, a faint light edge each side), an exact 8.0 s loop; each cell a hole onto another picture laid full frame in place, on or off by hard cut, INDEPENDENT of its neighbours (correlation ≈ 0) and of the music (≈ 0.4 s a beat); share of time on by column ≈ `0.9·((u − 0.37)/0.63)^2.5`, nothing left of a third; a cell stays on 0.9 s (median; 0.45–2.5 s for the middle 80 %). Unverifiable there: that the hidden picture IS slide 2 (only slide 1 was recorded). The lab's noise: per cell, uniform knots round the loop, smoothed, thresholded at the wanted share's quantile — it closes on itself by construction. What to build: the grid, the link between a slide and the next one, and a carousel PAGE exported as an MP4 (today only a clip's own slide is one; pages leave as stills). Recommended: the name Peek (Mosaic is a tool), carousel first, then a Reel where the tiles take the whole page (the lab's addition, not in his video), the last slide with its grid and no tiles, 8 s a slide.
- **Relay — each picture hands the page to the next, tile by tile** (2026-12-24 lab 3, https://claude.ai/artifact/WRSi32v5n52qKJaqTZ1tTH, his ask the same day from a third Instagram recording: «quadriller les images et les faire apparaître de manière élégante … balayage, wipe, spirale ou cercle … double balayage», and what the INTERFACE to choose these passages would look like). **BUILT the same day on his «Construire Relay»**, the open calls by recommendation (`recap-relay.md`). His call: Relay and Peek stay TWO templates («Garder deux modèles»), against the recommendation to merge them. Measured (60 fps, per cell): 8 pictures, 8 passages, a 7 × 5 grid on a horizontal film, 12 s; every tile a hard cut, only the ORDER differs; a step is 0.10 s (spiral, chevron, diamond) or 0.133 s (snake, wipe). In order: a mirrored SNAKE from the middle row outwards (2.2 s), a diagonal wipe from the top right CHASED three steps behind by a second one (1.3 s each, three pictures on screen: his «double balayage»), a square SPIRAL from the centre, one tile a step (3.4 s), a CHEVRON from the left, top and bottom rows ahead (0.9 s), a DIAMOND from the bottom middle (`|dc| + |dr|`, his «cercle», 0.9 s), the chased wipe again. No rest between passages but on the last picture (≈ 1 s), over which the grid's lines fade out. The model: a pattern is a RANK per tile (`ranks(p, C, R)`, pure), a tile flips at `start + rank × step`; ties flip together; *Chasing* starts the next passage N steps behind. The interface: a TRACK of the pictures with a button between each two, drawn as the pattern's own ranks (dark first); a tap selects the passage and the stage loops it alone; a gallery of nine patterns (Wipe, Chevron, Spiral, Circle, Diamond, Snake, Blinds, Checker, Noise) painted with the two real pictures, moving under the pointer; a 3 × 3 pad for where it starts, or a tile clicked on the stage; Order, Turns, Lasts, Next one starts (After it · Chasing it), A tile arrives (Cut · Fade · Grow); *Apply to all* and three sequences (his video's, Calm, Restless). Recommended for the rest: his video's sequence as the default, Cut, the beat as an option, a Photo dump's reel taking the passages later.

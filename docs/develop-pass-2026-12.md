# The Develop pass — Auto, the mouse, gestures, performance, the interface (2026-12-06)

His ask: Develop must read as a professional tool. Auto « a tendance à saturer
et brûler », so he always readjusts; a mouse cannot zoom the stage the way a
trackpad and a phone can; gestures, drag and drop and multitouch must be
robust; the whole must be faster, steadier and say more.

Five read-only audits ran in parallel (Auto, the stage under a mouse, gestures,
performance, the interface). This file is their synthesis: what is wrong, with
the evidence, then the work as COMMITS in five passes. **Nothing was built when this was written; §3 says what started since.**
"Verified" means read or run on the tree of 2026-12-06; "suspected" means it
waits on a profile or on his devices.

## 1. What is wrong

### 1.1 Auto saturates and burns — four causes, measured

Auto Tone writes **Levels** (`auto-develop.ts:138`, `DevelopAuto.tsx:59`).
Verified by running the real functions on synthetic scenes (tone + bands):

| Scene | Clipped in any channel | Mean chroma | Median |
| --- | --- | --- | --- |
| Foliage and sky, flat | 0 → **43 %** | 0.33 → **0.60** | 0.49 → 0.56 |
| Sunset, saturated sky | 12 → **50 %** (red) | 0.39 → 0.41 | 0.35 → 0.50 |
| Fog | 0 → 1.3 % | 0.05 → **0.12** | 0.61 → 0.50 |
| Night, sodium lamps | 1.8 → 3 % | 0.08 → 0.15 | **0.07 → 0.38** |
| Snow, high key | 11 → 0 % | — | **0.86 → 0.67** |
| Backlit | 12 → 0 % | — | p10 **0.11 → 0.02** |

1. **Levels stretch each channel on its own**, with a hard clip
   (`curves.ts:369`), after the tone curve — the roll-off of 2026-10-05 never
   reaches them. The gaps between channels widen: +80 % chroma on foliage,
   ×2.5 on fog. The same stretch on luminance alone leaves chroma where it was.
2. **The white point is a LUMINANCE percentile** (99.75 %). A sunset's red
   sits at 247 while luminance's percentile is at 175: half the frame burns.
3. **Nothing checks the combined result.** Clipping goes 0 → 43 % unseen.
4. **Every scene is pulled to a median of 0.5.** Night is lifted to murk, snow
   goes grey, a backlit subject is crushed by the sky that owns the median.

Around them: on a RAW the measure is the flat linear picture, and the base
curve then adds contrast BEFORE the Levels (fog 1.3 → 8.2 % clipped, simulated);
Auto colour, when ticked, clamps at ±100 on five scenes of seven; the 160 px
sample averages small speculars away; a look at 40 % adds its own contrast on
top (inferred). `auto-develop.test.ts` holds greys and single casts only —
nothing checks chroma, per-channel clipping, the verbs together or a scene key.

And the interface hides it: the answer lands in the **Levels** fold, closed by
default (`DevelopAuto.tsx:369`), while Exposure and Contrast still read 0 — he
corrects on top of a stretch he cannot see; what Auto did is said for 2.4 s in
the status line by the file name (`use-develop-draft.ts:89`).

### 1.2 The mouse wheel is guessed, and guessed wrong

The wheel is split by device since `3d067cf0` (`wheel-source.ts:42`): a
"mouse" is `deltaMode ≠ 0`, a legacy `wheelDeltaY` multiple of 120, or
`|deltaY| ≥ 50`. Anything smaller is a trackpad, and only the trackpad reading
is sticky. macOS accelerates a notch into small deltas and smooth-scroll mice
(MX Master, Magic Mouse) stream like a trackpad (suspected — his mouse is to be
measured). Read as a trackpad, the wheel does **nothing at the fit** and only
pans vertically when zoomed (`use-picture-zoom.ts:200`); read as a mouse, a
slow notch zooms ~1 % (`exp(-deltaY/400)` on a raw, un-normalised delta).
There is no Space+drag hand, no double-click fit ↔ 100 %, no ⌘+ / − / 0 / 1;
`Z` is fit ↔ ×1.5. The middle button and a left drag when zoomed already pan;
the zoom pill and its menu already exist.

Beside it: zoomed, a **brush stroke or a dropper click also pans**
(`wipeClaims`, `use-develop-picture.ts:114`, ignores an armed tool); no file
handles `lostpointercapture`; the wheel means different things per surface
(a vertical glide pans in Develop, zooms in the crop, the lightbox and Mosaic);
Recap's framing has its own wheel curve and lets Safari pinch the page.

### 1.3 Gestures: one finger is never named

Sound already: `SliderBar` under a finger, the crop stage, `useListReorder`,
the band's carry, the roll's file drop. What is not (verified unless said):

- **Blocker — a pinch during a brush stroke keeps painting**: the stroke does
  not record its pointer (`use-develop-picture.ts:2469`), so both fingers feed
  one stroke.
- The curve (`DevelopCurve.tsx:147`), the grading wheel
  (`DevelopGrading.tsx:66`) and the overlay stage
  (`use-overlay-stage.ts:630`) follow ANY pointer: a second finger makes the
  point jump. On the curve a press adds a point at once and the square is
  `touch-none`: a vertical swipe on a phone adds points and cannot scroll.
  Removing a point is double-click only.
- **`seal()` has no caller** (`history.ts:136`): undo steps are cut by time
  alone (700 ms), so a paused drag is two steps and two quick gestures are one.
- **No window-level drop guard**: a file dropped outside a drop zone makes the
  browser open it and leave the app.
- Under 44 px: the repair ring (22 px), the band grip (12–14 px, fold by
  double-click only), the A/B handle (28 px), the ruler (34 px), the Library
  row's ✕ (hover-only, 20 px).
- HTML5 `draggable` where touch needs a pointer reorder: Develop's layers
  (`LayersPanel.tsx:208`), Recap's slides (no fallback at all).
- Escape cancels no drag but the band's; raw `<input type="range">` survive in
  four tools; Compare's divider follows hover only.

### 1.4 Performance and stability

- **One slider step renders the workbench three times and `RollEditor` twice,
  and the picture repaints after the third** (verified by reading; cost to
  profile): the draft is pushed up into `useLutStack`'s state in `RollEditor`
  (`use-develop-draft.ts:47`), which re-renders an un-memoised
  `PictureWorkbench` with ~60 props, and the deferred bake does it again. The
  inspector tree holds no `memo` at all (only `RollBand` has one).
- The A/B divider is `useState` in `RollEditor` (`:299`) and the zoom view is
  state in the workbench: a drag, a pan or a pinch re-renders the whole tree
  per pointermove.
- **A lost WebGL context is never recovered** in Develop (`graph.ts:887`
  returns the dead canvas; the only listener in `src` is the overlay stage's)
  while the workbench holds up to seven contexts — the iOS failure.
- Each save clones the whole roll (58–64 ms in node on a 300-picture roll,
  several times that on a phone) and opens the database anew.
- Each ← / → rebuilds the stage's GPU state (contexts, shaders, uploads) —
  suspected; stage canvases are not zeroed on unmount — suspected.
- A landing thumbnail re-renders the editor, N times on a cold open.
- `check-perf.mjs` has **no Develop scenario**. The entry chunk is back to
  678 kB against 425 kB after P5a.

### 1.5 The interface

- **A mouse click on a slider moves it** (`SliderBar.tsx:245`): a press places
  absolutely, the whole bar is the track. A click to focus, to aim a
  double-click or to type changes the value first. His pick of 2026-10-13
  («a mouse places absolutely») — changing it is his call.
- A mouse cannot type a value (hold-to-type is a finger's; the number is
  `pointer-events-none`).
- P and M change meaning on the Layers tab; two white balances on a RAW, the
  picker two clicks away in Auto's menu; up to sixteen sections in Adjust with
  presets and the look last; six ways to reset; three ways to sync and no Auto
  over a selection; the facts overlay has no button on a phone; the shortcut
  sheet is 52 rows; `faint` text is 2.1:1 and `muted` 3.2:1 on the surface.

## 2. The work, in passes of commits

Each commit runs the four CI gates; a commit touching a stage or a transport
quotes `check-perf.mjs` at `THROTTLE=4` before and after. Two writers never
share a file: `use-develop-picture.ts` (B1, C2, D4) and `PictureWorkbench.tsx`
(D2, D3, E) are worked ONE pass at a time.

### Pass A — Auto that never burns (first: it is his daily pain)

Pure modules, a spec beside each; stored develops do not change, only a new
click of Auto answers differently.

- **A1 — Scenes and invariants, with the first cure.** `auto-scenes.ts` (the
  seven synthetic scenes) + `auto-golden.test.ts` through `developStage`: new
  clipping per channel ≤ 0.5 %; chroma change ≤ +0.03 when chroma ≥ 0.25;
  night's median stays < 0.25 and snow's > 0.75; a backlit p10 never falls.
  Ships with A2 so CI stays green.
- **A2 — Tone writes the luminance sliders** (exposure, contrast, whites,
  blacks), which take the roll-off, instead of Levels. `auto-develop.ts`,
  `auto-slots.ts`, and `normaliseAutoMemos` still reads a stored `levels` memo.
- **A3 — A white point that sees the brightest channel**: a 99.7 % percentile
  of max(R, G, B), gathered in `measureSource`.
- **A4 — The closed loop** (`auto-guard.ts`): the whole answer (tone + bands)
  through `developStage` on the sample, backed off until the clip budget holds;
  the residual is reported.
- **A5 — A target that reads the scene's key** (log-average against median):
  night and snow keep their character, a backlit frame is metered on its dark
  mass.
- **A6 — Measure what the stage shows**: stats through the effective base
  curve and `rawGain`, a RAW's headroom counted from the half-floats.
- **A7 — Auto colour made safe**: a 50 % pull, a cap near ±30, refusal on an
  already colourful or deliberately warm scene.
- **A8 — What Auto did, said where it acts** (`describeAuto`): each lit verb's
  row carries its values («Exposure +0.3 · Whites −12 · sky kept»), and the
  line stays until the next edit. No lab: words in an existing row.
- **A9 — Auto over a selection** (the selection bar's More menu), each picture
  measured on its own — the agent command exists, the button does not.
- *After lab L1*: **A10 — one Amount** scaling every lit verb from its before
  (default ~65 %), stored in the memo so the switch still reads as on.
- *On his word only*: vibrance by measured chroma (never Saturation), metering
  weighted by a Subject layer.

### Pass B — The stage under a mouse

- **B0 — Measure, no commit.** He runs the snippet of §4 with his mouse and
  trackpad in Chrome and Safari; the traces become the fixtures of B2.
- **B1 — An armed tool owns the press when zoomed** (`wipeClaims` takes
  `paint` and `picking`).
- **B2 — The guess, decided per burst** (`wheel-source.ts`): one decision per
  burst held both ways, from `deltaX` anywhere in it, the event rate, repeated
  equal steps and a session memory of a notch; `normalizeWheel` (lines, pages)
  and a floor of ~×1.15 per notch.
- **B3 — A device preference «Mouse wheel: Zoom · Scroll»** in Develop's
  settings, for the mice no guess can tell from a trackpad; Shift+wheel pans
  sideways, ⌘/Ctrl always zooms. A new local key: the legal notice and
  `local-first.md` in the same commit.
- **B4 — Space is the hand on a still** (`space-hand.ts`); on a clip Space
  stays the transport and the middle button is the hand.
- **B5 — Double-click toggles fit ↔ 100 % at the pointer**, when no tool is
  armed and not on the divider or a ring; the crop keeps its own.
- **B6 — ⌘/Ctrl = − 0 1** (`zoom-keys.ts`), the browser's page zoom prevented.
- **B7 — The crop takes `handPan`**; **B8 — Recap's framing on
  `useZoomGestures`**; the lightbox on his word.

### Pass C — Gestures that name their finger

- **C1 — `useDrag` over a pure machine** (`drag-gesture.ts`): one tracked
  pointer, capture, an end on `pointercancel`, `lostpointercapture` and Escape
  (the start value restored), a second pointer yielded or ignored, start/end
  hooks.
- **C2 — The brush on it, taken back when a pinch starts.**
- **C3 — The curve and the grading wheel on it**; a point is added on a tap,
  removed by dragging it off the square or a long press.
- **C4 — A gesture seals its undo step** (`seal()` at each end).
- **C5 — The shell's drop guard and one `DropZone`** (overlay, folders, «n
  skipped»).
- **C6 — Layers and Recap's slides on `useListReorder`**, Escape in the hook.
- **C7 — Finger-sized targets**: ring, band grip (with a double tap), A/B
  handle, ruler, the Library's ✕.
- **C8 — The overlay stage tracks one finger; Compare's divider drags; the
  raw ranges become `SliderBar`** (a lint rule against `type="range"`).

Only C2 and C5 can be called done headless; the rest needs his phone.

### Pass D — Speed and steadiness

- **D1 — Develop in `check-perf.mjs`**: `develop-drag`, `develop-wipe`,
  `develop-pinch`, `develop-switch` (with a forced `loseContext()`),
  `develop-band`, `develop-save`; a baseline recorded.
- **D2 — The cube computed in the workbench**, the draft no longer routed
  through `RollEditor` (`DevelopSheet` keeps its path).
- **D3 — Memo boundaries**: the tab bodies as memoised components over the
  existing `callbacks` ref, `usePictureMaterial`, a memoised stack object.
- **D4 — The divider and the zoom view in an external store**, committed to
  React when the gesture settles.
- **D5 — A lost context comes back**: the graph reports it, a grader slot
  rebuilds, the stage repaints.
- **D6 — Thumbnail landings batched; stage canvases zeroed on unmount.**
- **D7 — The stage graders kept across ← / →.**
- **D8 — One kept IndexedDB connection**; per-picture records wait on
  DATA-09's schema handling.
- **D9 — The making-of clock; the entry chunk's static-import walk.**

### Pass E — An interface that says more

One commit each, no lab:

- **E1** a click on a slider's number types it (mouse).
- **E2** errors stay until dismissed (Auto's line is A8).
- **E3** keys: O the mask view, K pick/paint, ⇧A Auto — P and M mean one thing.
- **E4** `faint` and `muted` lifted to ≥ 4.5:1.
- **E5** phone: Facts in the zoom menu, a 44 px clipping toggle (◤ ◥).
- **E6** the wording pass (seventeen strings: «Bands» → «Highlights &
  shadows», «Pictures open on: Proxy» → «Edit from: Fast preview», the
  130-word Auto hint → one line a verb, …).
- **E7** one reset idiom: the section's ⋯, the dot a switch everywhere.

Behind a lab each (only the changed part drawn, today's beside it):

- **L1** Auto's Amount (→ A10). DRAWN 2026-12-06, his verdict owed: https://claude.ai/artifact/PP5oUnCrijAE1vtfqUmEfp —
  face A (a slider under the bar while Auto holds) recommended, and a default of 100 %, not the 65 % first proposed:
  the rebuilt Auto is already held. The values in the menu were dropped (the sliders say them).
- **L2** Adjust's order: Auto → starting point (presets + look) → ONE white
  balance with its picker → Light/Tone → Presence → the folded rest.
- **L3** one «Sync…» door for the three ways to carry a develop.
- **L4** the shortcut sheet in six groups.

## 3. His calls

**Answered 2026-12-06: yes to all eight** («je réponds oui à toutes les
recommandations»), and the passes started the same day — A in the main
session, B, C, D (first half) and E as parallel sessions on their own
branches, the labs L2–L4 drawn apart.

**Merged 2026-12-07** on his word: B, C, E and D (first half, up to the lazy
Sources / Agents / Legal screens) are on `main`, one merge commit each, the
four gates green after each. D3 and D7 followed the same day, after the labs.
D4 followed, on its own branch cut from the merged `main`.
Left: the Amount behind L1, and everything that needs his hand — the
wheel traces, his phone, a RAW of his.

**Labs L2–L4 built 2026-12-07** on his word, on branch
`claude/develop-labs-l2-l3-l4` cut from the merged `main`, one commit a lab,
the four gates green after each, merged the same day: L4 the shortcut sheet
(`docs/memory/frontend.md`), L2 Adjust's order (`docs/memory/develop.md`), L3
the Sync door (`docs/memory/develop-roll.md`). Each entry says what was not
built as drawn.

1. **Auto Tone moves sliders instead of Levels** — recommended: yes; it is the
   cure, and the moves become visible where he corrects.
2. **Clip budget and Amount**: 0.5 % and ~65 % recommended.
3. **Night and snow keep their key** — recommended: yes.
4. **Auto and a look**: stay measured as shot, guarded through the base curve;
   a look's own contrast is not Auto's to undo — recommended.
5. **A mouse drags a slider RELATIVELY and a plain click does nothing** — it
   reverses his 2026-10-13 pick; recommended, with E1.
6. **The wheel's default for a mouse**: Zoom.
7. **O / K / ⇧A** for the keys.
8. Still open from before: RAW by default in a new roll.

## 4. B0 — the wheel snippet

In the browser's console on the Develop stage, then spin the mouse wheel slow
and fast, glide and pinch on the trackpad, and copy what `copy(window.__w)`
puts on the clipboard:

```js
window.__w = []; addEventListener('wheel', (e) => __w.push([Math.round(e.timeStamp), e.deltaX, e.deltaY, e.deltaMode, e.wheelDeltaY, e.ctrlKey]), { capture: true, passive: true });
```

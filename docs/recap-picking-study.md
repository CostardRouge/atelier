# Recap — choosing a scope, then ticking the pictures in it

*Study, 2026-12-10. No code changed. His ask, for the Nest template (lab 1
https://claude.ai/artifact/2DP6uBzyUGQ38k4RGxQpn9, `docs/memory/briefs.md`) and
any recap that wants 5–15 pictures chosen BY HAND: «je vais partager le mois de
décembre, on détecte les photos, et j'ai choisi celles qui m'intéressent dans ce
dossier. Quitte à créer un importateur custom, juste pour le besoin de la
récap.» Read from the code at `0c6d8162` and from Winnow's
`docs/ATELIER-HANDOFF.md` (its checkout beside this one, 2026-12-07); his
instance was never contacted.*

**The answer in three lines.** The shared Winnow picker already shows a month,
a folder, a subject or a map box and ticks inside it; Recap already opens it on
the recap's month. What breaks his flow is Recap's half: the picker draws every
picture of the auto-filled month as already HELD (never tickable), and what he
ticks is ADDED to the rule's choice instead of BEING the choice. Fix the host
(three small commits), add *moments* as headings in the picker, and no custom
importer is needed.

## 1. What exists today

### 1.1 How a recap gets its pictures

- **The pool, filled by the rule's days.** `templateDays(doc)` (`src/shared/recap/recap-slots.ts:144`) names the
  days a template reads (its day slots, else `doc.range`, at most 400 days); `fillWindows`
  (`src/tools/recap/recap-fill.ts:13`) merges them into runs; `fillFromWinnow` (`recap-fill.ts:33`) asks one
  `allAssets({dateFrom, dateTo})` per run, capped at 4 000 (`recap-fill.ts:26`), drops rejects and non-media, and
  stores REFERENCES (`pictureOfRow`, no bytes). The editor fills a NEW recap once by itself
  (`src/tools/recap/RecapEditor.tsx:575-581`) and again whenever its days move (`RecapEditor.tsx:583-595`,
  `filledFor`). The pool is everything; the SELECTION is computed from it.
- **The selection, by the rule.** `resolveRecap` (`recap-slots.ts:205`) fills each slot through the filter and
  `rankPictures` (♥, pick, stars, nearest 13:00); dump/grid/single spread `spreadPick` (`recap-slots.ts:157`)
  over the period. A carousel (dump, sheets, highlights after the first page — `hasCarouselPictures`,
  `src/shared/recap/recap-selection.ts:188`) holds `count` pictures, at most 60 (`countMax`, `:117`).
- **Corrections freeze it.** ✕ `withRemoved` (`recap-selection.ts:37`), ⇄ `withReplaced` (`:43`), a drag
  `withSwappedFlow` / `withMovedFlow` (`:57`, `:72`), «Let the rule choose again» `withRuleAgain` (`:83`). The first
  correction writes `carousel.chosen` (`isFrozen`, `:22`); `resolveRecap` then lays exactly those keys in that
  ORDER. A frozen `chosen` is already what a hand-picked recap needs: an ordered list of his keys.
- **Adding by hand JOINS.** The picker's «Add N to the recap» and his local files go through `withJoined`
  (`recap-selection.ts:196`): each picture is inserted at its moment into the rule's selection, which freezes and
  grows (`count` raised up to `countMax`). Two conditions drop a tick silently into the pool only: the recap draws
  no carousel (month, week, single, Wrapped…), or the picture is outside the recap's days (`inScope`).
- **Per slot.** With a cell selected the picker is FOR it (`RecapEditor.tsx:633-641`, his ask of 2026-11-05):
  nothing held, the first ticked pinned there (`withPick`, `src/shared/recap/recap-doc.ts:856`), the others only
  join the pool. Under the slot card, `DayChooser` (`src/tools/recap/DayChooser.tsx`, pure half
  `src/shared/recap/recap-chooser.ts`) shows the recap's month on a log scale and one day's photos 24 at a time
  (`DayChooser.tsx:17`), ♥ · Picks · All; **+** joins after the held picture (`withJoinedAfter`,
  `recap-chooser.ts:106`). Built for correcting a slot, a day at a time — not for choosing ten across a month.
- **The gallery's Suggestions** (`recap-suggest.ts`) propose PERIODS (the next month or week of a series), never
  pictures. The new-recap dialog (`NewRecapDialog.tsx`) asks the period through `WhenCalendar`, which takes a whole
  month in one click (`recap.md`, «A whole-month period follows the month shown»).

### 1.2 The shared Winnow picker

One modal for every tool (`src/shared/sources/winnow/picker/WinnowPicker.tsx`, contract `picker-host.ts`, memory
`docs/memory/winnow-picker.md`); hosts today: the Library, Develop, Storytelling's wall, Mosaic, Flight Atlas, Recap.

| Offers | Where | Notes |
| --- | --- | --- |
| Scopes **Day · Span · Folder** | `WinnowPicker.tsx:96`, the control `:1048` | Folder = a Winnow session (one import folder), chosen in the `FolderNavigator` (tree rebuilt from `source_path`, recent five). Span = any run of days, loaded in parts on demand, drawn virtual, a month strip (`span.ts:149`, `:178`). |
| Span presets | `span.ts:65` | the host's own span first, then last 7 / 30 days, this month, this year — all ending TODAY; a past month is the host's span or two dates. |
| **Subject** (people, Describe / In text, place) | `PickerSubject.tsx` | sent to the server with every scope (`subjectQuery`). |
| **Map** view, a drawn box ticks | `PickerMap.tsx`, `map-pick.ts` | rows with GPS only. |
| Rail facets | `pick-filter.ts` | buckets from the culling, ★, type, device, tags, ♥, *One per burst* (`oneBurst`, `:201`), not held. |
| Ticks | `:549`, `:607`, `:696` | click, ⇧-click range, All · None · Invert · Picks (P) · ★5 · ★4+, over what is DRAWN. `ticked` is a `Set`, so `tickedRows` (`:573`) arrives in TICK ORDER for a click-by-click choice. |
| Day headings | `:1439` (`dayRuns`, `span.ts:119`) | in Span and Folder ordered by time. No finer grouping. |
| What the host decides | `picker-host.ts:15` | `title`, `destination`, `start` ({day, scope `'day' \| 'span'`, span, view}), `held` + `heldLabel`, `openTicks`, `accepts`, `narrow`, `reach`, `extras`, `actions` (`run(rows)` gets the ticked rows). |

Remembered per instance (`browse-state.ts`): the last folder, recent folders, the last span, the facets and sort.
`start.scope` cannot name a FOLDER: a host opens on a day or a span; Folder is one click away, on the last folder.

**Recap's host** (`RecapEditor.tsx:629-668`): opens on `doc.range` (else the slots' first..last day) as a SPAN, so a
month recap already opens on its month; `held` = every Winnow picture IN THE POOL (`:631`, `:641`); `openTicks:
'none'`; one action, «Add N to the recap» → `withPictures` + `withJoined` (`:649-659`). Opened from the Sources
section (`:821`), a slot's *Choose…* (`:869`) and the DayChooser's *Elsewhere* (`:888`).

### 1.3 The Winnow API behind it (`src/shared/sources/winnow/client.ts`)

`calendar(from, to, filter)` `/api/assets/calendar` (`:1126`, day counts) · `allAssets(query, cap)` `/api/assets`
walking cursors (`:1274`; `AssetQuery` `:342` takes `dateFrom/dateTo`, `sessionId`, `ids`, `burstId`, `bursts`,
people, verdict, stars, words…) · `sessions()` `/api/sessions` (`:1166`, folders with `captured_at_min/max`,
`asset_count`, eight `sample_assets`, `WinnowSession` `:737`) · `timeline()` `/api/assets/timeline` (`:1186`,
CHAPTERS grouped by place and date, `WinnowChapter` `:414`, wire keys assumed ⚠, read today by Trips only) ·
`geoDays` `/api/assets/geo` (`:1221`) · `search` `/api/search` (`:1303`, CLIP) · `assetsByIds` (`:1384`).

What a row already carries (`WinnowAssetRow`, `:89`): `session_id` (folder, `:101`), `captured_at` +
`capture_date` (`:104`), `capture_offset_min` / `captured_at_source` (`:173`, the local hour —
`capture-moment.ts:58` `localWallMs`), `gps_lat/lon`, `place_country/region/city/poi` (`:202`), `device`,
`burst_id` / `burst_cover_id` / `burst_count` (`:182`, Winnow's piles), `group_kind` (`:185`, a RAW+JPEG or Live
Photo PAIR — not a burst), `favourite` (`:199`), verdict, stars, tags, `face_count`, `ocr_text`.

### 1.4 The hand-off from Winnow («Open in Atelier…»)

Winnow writes a hand-off row and opens `#/handoff` (`app/HandoffScreen.tsx`, pure half
`shared/sources/winnow/handoff.ts`, targets `app/handoff-targets.ts`; memory `architecture.md`, 2026-11-29).
Scopes Winnow sends: `asset · selection · day · session · picks · favourites · atelier`
(`handoff.ts:55`) — no month, no span, no chapter (Winnow lists «the Timeline's chapter» as a later entry
point, its `ATELIER-HANDOFF.md` §4.3). Wired tools: Develop, Studio, Trips only (`handoff.ts:177`); each is a
`Destination` (`handoff-targets.ts:103`: list, mirror, make, addTo, verb). **Recap is not one**, though its
documents already travel as Winnow kind `recap` (`src/tools/recap/recap-remote.ts:21`).

## 2. What is missing for «share December → see its photos → tick mine»

Walked on the code as it stands, a dump (or a future Nest) of December 2026:

1. *New recap → December* works (`WhenCalendar`, «Take all of December»).
2. The editor auto-fills the pool with every non-rejected December picture and the rule lays `count` of them.
   **He sees the rule's choice first, not his month** — fine for a dump, wrong for a hand-picked template.
3. *Add from <instance>* opens the picker on December as a span — **and draws every December picture HELD,
   «in this recap», untickable** (`RecapEditor.tsx:641`: held = in the POOL). Only the rejects and other months
   can be ticked. This is the blocking defect: the host confuses the pool (references the rule may read) with
   the selection (what the recap shows). It holds for every carousel recap today, not only Nest.
4. Switching to Folder works (the navigator, his folders), but a folder's pictures are December's too: held.
5. Had he ticked nine, they would JOIN the rule's selection (`withJoined`), not replace it; ticks outside the
   recap's days (a folder straddling 30 Nov – 2 Dec) stay in the pool silently; a non-carousel template drops
   them all into the pool.
6. Nothing groups a month into MOMENTS: the grid has day headings only, and a busy day (300+ frames) is one wall.
7. Starting from Winnow is impossible: Recap is no hand-off destination, and Winnow has no month scope.

**G1** held = selection, not pool · **G2** a verb that makes the ticks THE selection, in his order ·
**G3** the recap's days follow his ticks (or a hand-picked template has no days) · **G4** a host can open on a
folder (`start.scope: 'session'`, `start.sessionId`) · **G5** moments as headings, tickable as a block ·
**G6** (optional) Recap as a hand-off destination.

### Can "session" and "moment" be derived from what Winnow sends? Yes, with no Winnow work.

| Scope | Source | Winnow work? |
| --- | --- | --- |
| **Month** | `calendar` + span parts; Recap's period | none — exists |
| **Folder** (Winnow session = an import folder) | `sessions()`, `allAssets({sessionId})`, `FolderNavigator` | none; its local days are still read in the browser's zone (`folder-days.ts`, the open Winnow fix: send `capture_date` min/max on `/api/sessions`) |
| **Burst** | `burst_id` / `burst_count` on every row, *One per burst*; `findDuplicates` (`duplicates.ts:54`, 3 s on one body + thumbnail hash) where an instance has no piles | none |
| **Moment = a run of time** (a shoot, a walk, an evening) | `captured_at` read locally (`localWallMs`), cut where the gap between consecutive frames exceeds a threshold (≈ 45 min, adaptive to the day's density), a change of body not cutting it | none — a pure `moments.ts`, like `dayRuns` with a gap rule |
| **Moment = a place** | `place_city` / `place_poi` runs inside a moment, GPS distance as tie-break (`haversine`, `shared/roadtrip/hooks/geo.ts`); the Map view's box for a free shape | none |
| **Chapter** (days at a place) | `timeline()` — Winnow's own place+date chapters, day granularity, wire keys assumed ⚠ | none to READ; Winnow's to offer as a hand-off scope (its §4.3 «later») |

The only Winnow-side work is for G6, and only if he wants to start there: Recap in its tool list
(`handoffRules.ts`) and, for «share December» literally, a SPAN (or month) hand-off scope; a selection made in
Winnow's grid already travels as `selection`.

## 3. Options

### A — The shared picker, a hand-picked host for Recap (recommended)

Reuses: the whole picker (scopes, folder navigator, span loading, subject, map, ticks, ⇧-range, tick order),
Recap's frozen `chosen` (order, ✕ ⇄ ↺, drags), `WhenCalendar`. Commits (one task each, CLAUDE.md rule 1):

1. **Recap's host draws the SELECTION as held** (`RecapEditor.tsx:631-641`): held = a key of the current
   carousel / slots, never the pool. Fixes G1 for every carousel recap today. *Verify*: stub, a December dump,
   the picker ticks a pooled picture.
2. **«Use these N» — the ticks become the selection** (pure `withHandPicked(doc, keys)` in
   `recap-selection.ts` + spec): `carousel.chosen = keys` in TICK order (the order he clicked; time order when a
   verb ticked a block), `count` = N, `doc.range` stretched to the ticks' days so `inScope` keeps them (G2, G3).
   The picker's action list gets it as the primary for a hand-picked template, «Add N» stays for the others.
3. **A hand-picked template opens on the picker** (`RECIPES` gains `selection: 'hand'`, seeded by Nest; dump may
   offer it): no auto-fill selection (the pool still fills, for the DayChooser and ⇄), the editor opens the
   picker once on the recap's month, Folder one click away; `PickerHost.start` takes `scope: 'session'` +
   `sessionId` so a recap re-opens on the folder it was picked from (G4; `doc.pickedFrom` remembered — the
   one useful idea of C).
4. **Moments in the picker** (pure `picker/moments.ts` + spec; headings under the day headings in Day, Span and
   Folder when ordered by time — «07:12 – 09:40 · Noosa Heads · 46»; a heading's tick box ticks the moment,
   ⇧ adds). Every host gains it (G5).
5. **Memory, README, CHANGELOG** of each user-visible commit in the same commit; the gates; `check-perf` on the
   picker with a 2 000-row span (commit 4 adds a pass over the rows: one pass per scope, memoised on `rows`).

Laws: **Jakob** / **similarity** — the same picker he knows from the Library, Develop and the wall; **Tesler** —
the scope work (month, folder, burst, moment) is the system's; **Occam** — no second grid to maintain;
**Fitts / target distance** — a moment's tick box sits on its heading; **Miller** — a month read as ~20 moments
instead of 900 tiles; **Zeigarnik / goal-gradient** — «7 of ~10» in the bar for a hand-picked template.
Against it: **Hick** — the picker is already dense (rail, three scopes, three views); mitigated by opening on
the month, grid, ♥/Picks already narrowing, the rail folded on a phone.

### B — Recap as a destination of Winnow's hand-off

He ticks in Winnow (where he culls), *Open in Atelier… → Recap*, and the landing makes a recap (template asked
on the landing, Nest when hinted) or adds to one. Reuses `HandoffScreen`, `Destination`, the claim/register
machine, `recap-remote.ts`'s kind, `withHandPicked` from A.2. Commits: a `recap` `Destination`
(`handoff-targets.ts`: list, mirror, make, addTo) + `WIRED_TOOLS` / `TARGET_KIND` / `toolFit`; the template asked
on the landing; in **Winnow** (another repository, his): Recap in `handoffRules.ts`, and a span/month scope if
«share December» is meant literally. Laws: **target distance** (the choice where the culling is), **peak-end**
(one landing). Against: two apps and two repositories per change, a round trip (the 582-media run took seconds a
step), Winnow's grid must show a whole month with multi-select, and no moments there. Best as a SECOND door
once A exists, never the only one.

### C — A Recap-specific importer with a template-level scope field

`RecapDoc.scope: {kind: 'month' | 'folder' | 'moment' | 'chapter', …}` filling the pool from that scope, and
Recap's own «Pick» screen (scope bar, contact grid, numbered ticks). Reuses `client.ts` and the pure helpers
only. Against: it is a second picker — the decision of 2026-10-01 is ONE modal for every place that takes media
(`winnow-picker.md`), and every fix (folder days, span loading, bursts) would be made twice (**Jakob**,
**similarity**, **Occam** broken); five-plus commits for what A gets in three. Its one good idea — the recap
remembering where it was picked from — is folded into A.3.

**Recommendation: A** (commits 1–3 make his flow work end to end; 4 makes a month readable; 1 is a fix worth
doing even without Nest), **B later** if he wants to start from Winnow.

## 4. His calls

1. A, and in that order? (1 alone fixes today's held defect for every carousel recap.)
2. The ticks' ORDER for Nest: the order he clicked (recommended — the nest is a sequence he composes), or time?
3. The moment's gap: a fixed 45 min, or adaptive to the day (recommended: the day's median gap × k, floor 20 min)?
4. B (Recap in Winnow's «Open in Atelier»): wanted, and with a month scope on Winnow's side?

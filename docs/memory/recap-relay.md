# Relay — a picture hands the page to the next, tile by tile

Recap's template `relay` (2026-12-24, lab https://claude.ai/artifact/WRSi32v5n52qKJaqTZ1tTH, built on his «Construire Relay»). `src/shared/recap/recap-relay.ts` is the model (pure), `recap-relay-paint.ts` the drawing, `src/tools/recap/RelayPanels.tsx` the panels. What the reel measured and what the lab drew: `briefs.md`.

**The open calls, settled by the lab's recommendations** (announced to him, not contested so far): the reel's sequence by default (*Varied*), tiles by hard cut, the beat as an option (the existing *Cuts on the beat*), a template beside Peek and not merged with it (his call), the same passages in a Photo dump's reel LATER.

**A passage belongs to its PLACE, not to its two pictures.** `RecapRelay` keeps a `sequence` repeated to the number of pictures, and in `own` only the passages set by hand, by index (0 = first → second, the last back to the first). Why: pictures are added, moved and swapped all the time, and the rhythm is what was composed. `relayPassages(relay, n)` is the ONE reading: it forces the last passage to `after` and to let the first picture be seen (1 s, or what was set by hand). *Apply to all* is the sequence `one`; choosing a sequence forgets `own`.

**The plan is made at the length it will have.** `planFilm` returns early for a Relay: `fittedSeconds` (shared with Pile) gives the author's length or the sound's loops, and `relayTimes` stretches every passage alike; on the beat each start moves to the next beat, the end to a bar, and with a length set the film runs faster until its beats fit, or leaves them. Nothing stretches or shifts it afterwards, so `FilmPlan.relay` (the turns) never has to be carried by `shiftPlan` / `scalePlan` — a new step in `planFilm` after that return does NOT apply to a Relay.

**A page per picture, though the film never shows some of them whole** (one chased off by the next). `PagePlan.whole`: `restAt` is `allOn` EXACTLY, and the painter draws the page's picture whole at that instant when it is not playing. Anything that takes a still must go through `restAt`; `allOn + 0.05` is a film frame, with tiles.

**Frame rates** (`recap-rate.ts`, merged the same day): `stillAt` names the one instant a Relay's or a Pile's page has a still at, and `filmMoment` / `restTime` never move it to a held image — at 5 a second a held image falls before the last tile. Anything new that rests on a page goes through it.

**Clips**: every page carries every clip's windows (two or three pictures share a page), each from its passage in to its passage out. The first picture has TWO windows, start and end of the film, whose offsets make one run across the seam. The clip's own settings are Nest's (`NestClipSection timed={false}`): its time on screen is the transitions'.

**A clip's length comes from its stored `duration`** on the painter's side (`clipTime(windows, pic.duration ?? 0, t)`), and 0 means a poster, silently. `clipMeta` read it after `video.load()` had emptied the element, so every clip added from a FILE was stored at 0 and never played, in any template; found here (2026-12-24). **How to apply**: read a media element's figures before releasing it.

**Drawing**: every picture covers the page, so a tile is a copy from one place to the SAME place. Each picture is laid once at the canvas's size (`RelayPages`, four held per canvas), a frame copies runs of tiles. A copy is laid again when its drawable, its frame or its words change, always for a playing clip. Edges fall on whole device pixels, or a seam shows.

**One transition looped alone**: `relayHand` in the editor, `relaySpan` for its bounds; the tick loops the span in place of the film. Left by another tab, the strip, the scrubber or a sequence. For a spiral, a circle or a diamond the stage's click aims (`onAim`) instead of selecting — only while it loops alone, or the pictures could not be selected any more from Motion.

**Not as drawn**: the lab's own *Undo* is the editor's; «As your video» reads *Varied*; the Grid's columns, lines and darkness are in Layout, beside Format, as Pile's; with a title shown (off by default) the words are printed on the first picture and leave with its tiles.

**Measured** (cloud container, CPU ×4, `check-perf recap-relay`: eight pictures, the Motion tab open and a pattern previewed): frame p95 33–67 ms, long tasks 85–393 ms in 4 s, a transition taken 230–360 ms — green, with little room on the click (budget 400): the previews at rest are drawn two a frame AFTER it for that reason. `recap-film` and `recap-nest` red as often on the untouched tree as on this one. Driven headless only: generated pictures, one test clip, 1440 px and 390 px, an MP4; never on his pictures nor his devices, the beat never heard.

**Known**: signed, the film ends on the signature's card and no longer loops — as a Nest's and a Pile's.

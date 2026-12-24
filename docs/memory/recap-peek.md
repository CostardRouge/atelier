# Peek — the next picture blinks through a grid at the edge

Recap's template `peek` (2026-12-24, lab https://claude.ai/artifact/JQhLuz1JTeb59vubRMjDfa, built on his «Construire Peek»). `src/shared/recap/recap-peek.ts` is the model (pure), `recap-peek-paint.ts` the drawing, `src/tools/recap/PeekPanels.tsx` the panels. What his recording measured and what the lab drew: `briefs.md`.

**The six open calls, settled by the lab's recommendations** (announced to him, not contested so far): the name Peek; both a carousel and a reel, the carousel first; the picture before OFF, a setting; the last slide under its grid with no tile; a slide lasts 8 s, a longer clip cut and a shorter one looping; the blink on the music LATER (the reel's take-over could fall on a beat).

**One document, two films.** `peek.made` says which one the STAGE plays; the Export tab writes both whatever it says. `planFilm` plans the one in `doc.peek.made`, and the painter reads `FilmPlan.peek.made`, never the document's: the editor plans the other one beside it (`films` in `RecapEditor`), the video taking the reel and the slides `ExportInput.slides`. **How to apply**: anything that writes or counts a carousel's pages reads `input.slides ?? input.film`; anything about the video's length, the film.

**A slide goes round alone.** Playing a carousel, the stage loops the slide in hand (`spanAt` in the tick) and never moves on by itself: the strip, the arrows and the scrubber change it, an opener plays before the first. The page after a page is read off `layout.pages`, so the author's order decides what blinks; the twentieth slide is a last one too (`carried`: what the carousel holds, less an opener's slide).

**A carousel page can be a VIDEO.** `slideIsVideo` is the one answer (the Export tab's count, a post's media, the writer), and `exportCarouselSlides` the ONE writer behind the Export tab, a post and an agent — three copies of that loop stood there before. A page that does not move stays a PNG, painted alone (`exportPages`' `only`). `renderCarouselFiles` turns a PNG into the JPEG Instagram takes.

**The blinking closes by construction**: a tile's noise is `peekKnots` random values round the 8 s loop, eased; the share of time a column is on is turned into a threshold by the noise's OWN distribution (`peekThreshold`, drawn once). Do not threshold the raw share: the smoothed noise is not uniform. Each page sits at another moment of the noise (`APART`), the left side on another column range (`LEFT`), so nothing blinks alike.

**The still** (`PagePlan.whole`, as a Relay's): `allOn` is the page's first instant EXACTLY, and there, not playing, the painter shows `PEEK_REST` seconds into the loop — without it the reel's stills would have no tile. Drawing reuses Relay's `RelayPages`: a picture laid once at the canvas's size, a frame copying runs of tiles down each column.

**Clips**: each slide carries its own clip's window and its neighbours', all from the slide's first second; in the reel every page carries them all, the first picture's across the seam (`seamWindows`, shared with Relay). A clip whose length is not the loop's jumps once every 8 s.

**Not as drawn**: *Made for* and the grid are in Layout (choosing Reel takes 9:16, Carousel gives 4:5 back, `withPeekMade`; the format can be changed after), the tiles and *Each one stays* in Motion; *Glass edge* goes with the line at None; no *Reset* (the editor's undo, and each slider's own). With a title shown (off by default) the words are printed on the first picture and go with its tiles.

**Measured** (cloud container, CPU ×4, `check-perf recap-peek`: eight pictures): a slide looping p95 33–50 ms and 58–63 ms of long tasks in 4 s, a slide clicked ≤ 158 ms, the reel p95 33–50 ms. Driven headless only: generated pictures, one test clip, 1440 px and 390 px, three slides and a reel written as MP4; never on his pictures nor his devices, nor posted.

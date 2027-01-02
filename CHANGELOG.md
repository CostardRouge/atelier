# Changelog

What each release of Atelier brings to the person using it. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html); `.github/workflows/release.yml` turns each section into a
tag and a GitHub Release once it reaches `main` (COMMON-PROJECT-SPEC C13 in `second-brain`). Written in English, like
the code. Codenames are pigments, in alphabetical order, starting again at A after Z with a pigment not used yet.
Versions 0.1.0 to 0.12.0 were given after the fact to the history's turning points. The agent bridge keeps its own number (v1, v2…), apart from this one.

## [Unreleased]

### Added

- Recap: a new template, **Pile**. Your pictures land one after the other over the title, in a snake down the page, the
  last ones large in the middle, then leave in the same order until the title is alone again, so the video loops. You
  pick the pictures and their order. *Layout* sets their size, how many end large, the path (Snake, Rows, Spiral,
  Chance) and whether they pass over the title or under it; *Motion* sets the length, how much it slows down, how many
  stay on screen, how they leave and arrive, and a click on each one.
- Recap: a new template, **Relay**. Each picture fills the page and hands it to the next one tile by tile, the last back
  to the first, so the video loops. *Motion* shows your pictures in a row with a transition between each two: click one
  to see it alone, over and over, and choose among nine patterns drawn on your own two pictures (Wipe, Chevron, Spiral,
  Circle, Diamond, Snake, Blinds, Checker, Noise), where it starts, how long it lasts, whether the next one waits for it
  or chases it, and how a tile arrives. Three ready sequences, *Apply to all*, *Surprise me*, and transitions on the
  beat of your sound. *Layout* sets the columns and the grid's black lines. Clips play while they pass.
- Recap: a new template, **Peek**. A fine grid lies over each picture, and near its right edge the tiles blink to show the
  next one, as if it lay behind. *Made for* Carousel, each slide is a video that loops without a jump and announces the
  next, the last one resting under its grid; *Made for* Reel, the tiles end up taking the whole page, picture after
  picture, back to the first. *Motion* sets how far the tiles reach, how many at the edge, how long each stays and whether
  the picture before shows too; *Layout*, the columns and the lines. Clips play in their slide.
- Recap: *Motion › Frame rate*, for every recap — the film at 24, 15, 10 or 5 images a second for a jerky, hand-made
  feel, and the clips at a rate of their own (a smooth camera over jerky clips, or the reverse). The opener and the end
  card stay smooth; the file stays at 30 or 60 with its images repeated, and a film at 24 is written at 24.
- Recap: a clip in a Nest keeps moving where you say — *This clip › Plays while*: as it is revealed, held, shrinking, or
  nested in the next picture, where it loops. A clip you add now moves from its reveal until it has landed; the Nests
  you already made play as before.

### Changed

- Recap: a *Blurred* background with its blur at 0 shows exactly its frame, no longer slightly closer.

- The home page is an index of the tools by name: one line per editor, with your last documents beside it as pictures (projects, a trip's days, a roll, an atlas, the series' covers, mosaics, recaps), at every width and without hovering. The smaller tools sit on the line of the editor they go with. A line still opens the tool's gallery.
- Flight Atlas, Storytelling, Mosaic and Recap show what you last made there on the home page, and Mosaic and Recap have a drawing until you have made something.

### Fixed

- Recap: a clip added from a file on this device plays. Its length was read as zero, so it showed its first picture only
  (add the file again in a recap made before).
- The app's icon on an iPhone or iPad stays readable with iOS's Dark icons: a light frame on a dark tile, as on
  Android. An icon already installed changes only once you remove it and add it again; export the documents you keep
  in that app first, as iOS may delete them with it.
- Develop: the first time you drag the before/after divider from the picture's left edge, the before side and its line
  show while you drag, not only once you let go.

## [1.19.0] - 2026-12-21 — Malachite

### Added

- Recap: on a Mac, an iPhone or an iPad, a RAW shown from its sensor keeps its Display P3 colours on the stage, and
  the stills and carousel can be exported in Display P3 (a switch in Export). The film stays sRGB, and every file
  is the same whatever screen made it.
- Recap: in a Nest placed *By hand*, turn the picture inside from the round knob above its outline (magnets at 0°,
  ±90° and 180°, Shift for 15° steps, a double-click back to 0°, ⌥ ← → by a degree) or from *Layout › Placement ›
  Rotation*. The camera spirals as it pulls back. A pair you turn keeps its own angle instead of *Tilt*; *Colour* and
  *Chance* keep *Tilt* alone.

### Fixed

- Develop: a drone RAW developed in Display P3 no longer has slightly red corners — the camera's own shading
  correction now lands exactly as it does in sRGB.

## [1.18.0] - 2026-12-20 — Lampblack

### Added

- Develop: an iPhone's photograph (a Display P3 JPEG or HEIC) keeps its colours — shown in P3 on a P3 screen and
  delivered in P3 when the export asks. Pictures you developed before stay as they were.

### Fixed

- A HEIC opened in Chrome or Firefox is no longer drawn duller than it is: its Display P3 colours are read as such.

## [1.17.0] - 2026-12-15 — Kaolin

### Added

- Develop: *Deliver Display P3* in the Export tab's new **Colour space** section. A picture developed on its RAW in
  Display P3 leaves as a P3 file — the reds, greens and oranges sRGB cannot hold are kept, and the file carries the
  Display P3 profile. Every other picture leaves sRGB as before, and the run says how many of each. Off by default.
- Develop: a RAW put on its sensor is developed in Display P3, and on a Mac, an iPhone or an iPad the stage shows it
  so — the colours past sRGB that a Mac's own viewer shows. On an sRGB screen nothing changes. *Colour space* in the
  picture's menu switches it back to sRGB; pictures developed before keep sRGB until switched.
- Sources: signed in with Sésame, your connections follow you — a new phone or computer lists the Winnows you
  connected elsewhere, and knows your Postiz's address, account and rhythm; you only sign in to it again. Tokens and
  keys are never put in your storage.
- Sources: connect your Postiz by signing in to it — *Connect Postiz* opens your Postiz, you allow Atelier there, and
  you come back connected, with no API key to copy. A refused access offers *Sign in again*, keeping your account,
  collaborator and rhythm. Pasting an API key still works (*Use an API key*).
- Sources: one sign-in with Sésame opens your Winnow too, and adds it to Sources by itself — no address to type.
  Nothing asks you to sign in there again, on the phone's home screen included. A sign-in made before your Winnow was
  part of it says so, with *Sign in again*. A Winnow that does not take it yet, or an account not linked to Sésame,
  keeps its own sign-in.
- Sources: *Sign out* of your storage signs you out of Sésame too, so the next sign-in on that device asks for your
  passkey again.
- Recap: Export › Length says how long each picture (or slide) stays on screen, and warns when the film gets too fast
  to read.
- Recap: a new recap's period is chosen by day, week, month, year or longer. Press one, drag (or Shift-click) across
  several, or give two dates; each shows how many files your Winnow holds. Shortcuts under the calendar take today, last
  week, the busiest month, everything, or your last trip. Month, Week and On this day keep their own span.
- Recap: `{period}` writes the recap's days on the picture as shortly as it can — «2026», «May → Aug 2026».
- Recap: *The rule*, in the inspector's Pictures tab, says and sets how a recap chooses its pictures, in the same place
  for every template: what it draws from, what it leaves out, what it prefers. Month, Week, On this day and One second
  a day follow it too. A recap you already made keeps its pictures until you press *Use this rule for them too*.
- Recap: the window that makes a recap says the rule in one line.
- Recap: Develop's sheet has *Apply to N other pictures* — the correction on screen written onto every other
  photograph the recap shows — and each preset's ⋯ menu has *Apply to all N pictures*, which puts that preset on all
  of them at once. One undo takes a batch back.
- Recap: in Develop's sheet, the chip that says what a RAW is read from is the menu that changes it — its proxy (or
  camera render) or its sensor — as on the picture's card. The sheet stays open and your sliders stay; while a sensor
  is read the picture before stays on screen.
- Recap: Develop's sheet moves to the photograph before or after without closing — two arrows on the picture's
  edges, ← / →, or a swipe with A/B off — across the photographs the recap shows, counted beside the name («3 / 16»).
  Moving on keeps what you set on the picture you leave, as Done would; the stage behind follows.
- Trips, Studio: Develop's sheet, which already moved to the next slide or media by a swipe or ← / →, shows the same
  two arrows on the picture's edges.
- Recap: a slide whose picture is still on its way — a RAW being downloaded and read from its sensor can take a
  while — shows a turning ring on its thumbnail under the stage. In the Pictures tab a RAW you added shows its
  picture as soon as it is read, where its tile stayed a file name until the recap was reopened.
- Recap: a RAW on its sensor chooses its **base curve**, as in the Develop tool — *The file's own* (a DNG),
  *Standard*, *High contrast*, *Lifted shadows* or *Linear* — under the camera render / sensor rows of the picture's
  menu, on its card and on the chip of Develop's sheet. The chip says a chosen curve, each one's copy is kept, and
  *Apply to N other pictures* carries it to the other RAWs with the numbers.
- Recap, Nest: **Sort by colour** (Pictures tab) proposes an order in which each picture is close in colour to its
  neighbour, so the pull-back jumps less from one picture to the next. Your order and the proposal are shown as two
  ribbons of colours with their mean gap; *Strength* goes from your order to colour alone, *Keep the first picture*
  holds the opening, and nothing moves until *Apply* — one step to undo.
- Recap, Nest: the inset's **edge** (Layout › Edge) — a *Shape* (rectangle, circle, diamond) that settles while the
  camera pulls back, so a picture seen full frame never has its corners cut, and a fade that starts at the edge:
  *Fade reach*, *Falloff* (linear, smooth, steep) and *Opacity at the edge*. A fading edge wears no border and no
  shadow. A Nest made before keeps its hard rectangle.
- Recap, Nest: a **clip plays** where it showed its poster. Its slide's **This clip** says how it spends its time on
  screen — *Whole clip* (stretched or squeezed into it, the speed said: «6.0 s in 3.0 s · 2×»), *Excerpt* (a part
  chosen on its filmstrip, at 0.5×, 1× or 2×, looping when the clip is shorter) or *Still* (paused on one frame) —
  and **On screen**, its own time, where every picture had the Nest's 1.1 s. It waits on its first frame before its
  page and stops on its last once nested in the next picture.
- Winnow picker: *Search further* at the foot of a description's results (« bird ») asks Winnow for the next 200
  closest, as many times as you like, when the first answer is not enough.

### Changed

- Develop: a DNG newly put on its sensor opens as its file asks — a new **File** among the base curves (the
  exposure the file states and its tone curve, per channel, in place of the metered exposure) and all the
  calibration the file carries (gain map, vignette, warp), where it opened on *Auto* at the first rung. It is what a
  Mac or Lightroom draw from the same file. A roll set to *RAW* from now on opens its DNGs the same way. Pictures
  already developed and rolls already set to RAW do not change; *File* is one click away in their menu.
- A DNG read from its sensor opens with the noise reduction and the sharpening its own file asks for — colour noise
  reduced by the noise the file states (`NoiseProfile`), the demosaiced sensor sharpened — where it opened with
  none. In Develop it is **Auto detail**, switched on when a DNG is put on its sensor and one click to take off, and
  that switch now reads the file's own noise instead of its ISO; in Recap, Trips and the Studio the sensor's copy
  carries it (Recap makes its kept copies again). Pictures already on their sensor in a roll do not change.
- Recap: the window that makes a recap has two halves — a much bigger preview that plays the whole film and is titled
  with your period, and the settings beside it. The calendar's title is two lists, the month and the year, and your
  choice follows them. It opens on the precision you used last for that template, a Nest on the year.
- Sources: a simpler page, in four groups — This device, Photo library, Publishing, Agents — one row each, its
  *Connect* opening the address on the row, explanations behind an ⓘ, and Postiz's rhythm and collaborator folded
  into one line each. The author's private sign-in (Sésame and his storage) is no longer shown to visitors: it
  appears on a device already signed in, or opened once with `#/sources?owner`.
- Recap: the number of pictures follows the ones you pick — it rises and falls with each one added or taken out, and a
  recap chosen by you shows it as a number rather than a slider; by the rule, it says when the pool holds fewer.
- Recap: a recap holds 60 pictures at most, and now says so — «Use the first 60 of 100» in the picker, a notice when
  an «Add» did not fit — instead of leaving the rest out silently.
- Recap: a Nest's motion blur shows while the stage plays, not only in the exported film and when scrubbing.
- Recap, Trips, Studio: a DNG read from its sensor — a drone's — opens the way its own file asks: the exposure it
  states, its tone curve (the usual default where it has none) and colour that follows the contrast. That is what a
  Mac or Lightroom show for the same file, and close to the camera's own picture; it could sit more than a stop too
  bright or too dark before, with paler skies. Recap makes the copies it kept again.
- Recap: a recap you come back to shows its pictures sooner. Each one is also kept small on this device: the strip
  under the stage draws from those, and the stage shows them at once while the full pictures arrive behind.

### Fixed

- Develop, Recap, Trips, Studio: the vignette correction some DNGs carry as a single radial curve (a Mavic Pro, a
  Mini 2) is read and applied with the *Gain map* step — their corners, up to 1.7 stops dark, are even again. A Mavic
  Pro's DNG, which carries nothing else, now offers that step.
- Recap: a recap of a whole year or longer is titled with it, not with its first month. Past 5,000
  files it reads your picks and stars first, then a sample spread over the period, and says so.
- Recap: a Wrapped made early in the year no longer stops December from suggesting the year's.
- Recap: a photo dump asked for more pictures than its pool holds no longer shows empty slides, and one of 60 pictures
  shows all 60 — the last ten could be left out.
- Recap: Delete always takes out the picture shown — the one in hand, or the slide's only picture when nothing on
  it is in hand (a Nest, a full slide) — also while the film plays; it could do nothing at times.
- Recap: *Add* in the Winnow picker (and *Add files*) now always puts the pictures in the recap — a picture from
  another day joins a carousel and stretches its period, a recap without a carousel fills its empty places — and says
  when one found no free place. It could do nothing, above all on a new, empty recap.
- Recap: Develop's sheet no longer calls a picture from your Winnow «JPEG»: its chip says *proxy*, or *camera
  render* for a RAW file of yours, and says so when a sensor asked for could not be read.
- Recap: «N pictures on the way» under the stage no longer stays once every picture has arrived.
- Recap: the strip of slides under the stage shows every slide and follows the one on screen — it stopped at twenty,
  so a Nest of more pictures (or a month of one second a day) had slides only the arrows could reach. Slides past the
  twenty a carousel carries have a fainter number.

## [1.16.1] - 2026-12-10 — Jet

### Changed

- Recap: a new Nest moves with the **Smooth** easing by default (Snap before); a Nest already made keeps its own.
- Recap: Play starts from the slide shown instead of the film's beginning; while the film plays, a slide of the strip,
  ← →, or a picture clicked on the stage jumps the film to where that slide begins and it keeps playing.

### Fixed

- Recap: Delete only removes the picture on the slide shown, and does nothing while the film plays — it could take
  a picture held on another slide.
- Recap: clicking a slide while the film played could make the stage flip between two slides without end.

## [1.16.0] - 2026-12-10 — Jet

### Added

- Develop: Auto has an **Amount**, at the top of its ▾ menu while a verb is lit — from 0 % (the picture before
  Auto) to 150 %, 100 % being Auto's own answer. It moves every lit verb's sliders together, keeps their switches
  on, and past 100 % holds back before anything burns. Your last Amount is the next Auto's on this device, *Auto on
  each* included; the bar says it when it is not 100 %.
- Recap: the Winnow picker's **Use these N** makes the pictures you ticked the recap's carousel — exactly
  those, in the order you ticked them. A photo dump's period widens to their days when they run past it.
- Recap: a photo dump or The Sheets can be **Chosen by me** when you make it — the rule picks nothing, the
  Winnow picker opens with the recap, and it reopens on the folder your pictures came from. *Choose them
  myself…* under *In the carousel* does the same for a recap the rule filled.
- Recap: a new template, **Nest** — the pictures you choose, in your order, each landing inside the next as
  the camera pulls back (or dives in), and the last back inside the first so the Reel loops. A picture lands
  where the next one's colour matches its own, where you drag it on the stage (its corner sizes it), or by
  chance; the inset's size, fade, tilt, border, corners and shadow, the move, the hold and the easing, the
  softness of the magnified picture and the motion blur are yours to set.
- Winnow picker: in time order, a busy day is cut into **moments** — a shoot, a walk, an evening — each under
  a heading with its hours, its place and its count. Tick the heading to take the whole moment.

### Fixed

- Recap: *Add from Winnow* no longer greys out every picture of the recap's own month as «in this recap». Only
  the pictures the recap shows are held; any other picture of its days can be ticked and joins the carousel.

## [1.15.0] - 2026-12-07 — Ivory

### Added

- Develop: **Auto on a selection.** *More › Auto on each* in the selection bar runs the Auto button's own steps on
  every marked picture — each one measured on its own, never copied from another — with a progress bar and a stop.
- Develop: the Auto menu says what Auto tone held back — *kept dark*, *kept bright*, *highlights kept* — beside its
  switch.
- Develop's settings › Device › **Wheel**: Auto, Zoom or Scroll — what a bare wheel does on the stage on this
  device, for the mice (a free-spinning wheel, a Magic Mouse) that stream like a trackpad. Shift + wheel always moves
  sideways, ⌘/Ctrl + wheel always zooms.
- Develop: on a photograph, **Space held** is the hand — drag a zoomed picture whatever tool is armed, let go and the
  tool has the press again. On a clip Space still plays and pauses.
- Develop: a **double-click** on the picture goes from the fit to 100 % about the pointer, and back.
- Develop: **⌘ = · ⌘ − · ⌘ 0 · ⌘ 1** (Ctrl off a Mac) zoom the picture in, out, to the fit and to 100 % instead of
  zooming the whole page; on the Crop tab they zoom the crop's view.

### Changed

- Develop: dragging the before/after divider and zooming or panning the picture follow the hand more closely on a
  phone — the editor no longer redraws around the picture at every step, only once the hand rests.
- **Develop's Auto no longer burns or saturates.** Auto tone now moves Exposure, Contrast, Whites and Blacks —
  the sliders you correct with — where it used to stretch Levels, which pushed colours through white and
  strengthened them. It reads the white point on the brightest colour channel, checks its answer on the picture
  itself and backs off before more than half a percent of it would burn or crush. A night with its lamps and a
  snow field keep their character (*kept dark*, *kept bright*). Pictures already developed keep what they have;
  a new click of Auto gives the new answer and clears the old Levels stretch.
- Develop: Auto bands reads the picture as Auto tone left it, so a frame Auto raised is not lifted a second time,
  and it stops well short of the sliders' ends.
- Develop: Auto colour takes half the cast off what is nearly grey — thirty units at most — and says so when a
  picture has nothing grey to read a cast on, where it used to neutralise the average of a sunset or a forest.
- Develop's Crop tab: a trackpad's two-finger glide and the middle button move a zoomed view instead of zooming it, as
  on the Develop tab; a mouse's notch and the pinch still zoom, and the **Wheel** preference applies.
- Recap: framing a picture or the background, the wheel and the pinch zoom about the point under the pointer or the
  fingers instead of the middle, on the same curve as Develop, and Safari no longer zooms the page under the pinch.
- Develop resets a section from its ⋯ only (Levels, the mixers, Detail's sections), the B&W mix's Reset keeps
  the picture black and white, and a slider's dot is always its hide switch — Presence and Detail sliders
  switch off too, and the pill over the picture lists them with the rest.
- **A click no longer moves a slider.** Under a mouse every slider now drags from where its value is, as a finger
  already did — Shift held while dragging for fine steps — and a click to focus or to aim a double-click changes
  nothing. Click a slider's number to type a value; a double-click still resets it.
- Develop: an error — a picture that could not be fetched, a camera profile that cannot be used — now stays on the
  editor's line until you dismiss it with its ✕, instead of fading after two seconds.
- Develop keys: **P**, **M** and **U** now mean the same on every tab (send ↔ hold, ignore, back to the rule); on the
  Layers tab the mask's view moved to **O** and Pick / Paint to **K**. New: **⇧A** runs Auto.
- Secondary and quiet text across the suite is darker (lighter at night), so every caption, count and hint reads at
  4.5:1 or better on the paper — the paper itself is unchanged.
- Develop on a phone: the picture's **facts** have a switch in the zoom menu (the `I` key's, for a finger) and now
  show above the controls instead of under the band; the histogram's clipping switch is ◤ / ◥ at either end, with the
  share clipped beside it, and is easy to hit with a finger.
- Shorter labels in Develop: *Paste options*, *Save preset…*, *Edit from: Fast preview / Camera render / RAW*,
  *From file* and *Quick export (previews)* on Export, *Making-of…*, *Magnified: Smooth / Pixels* in the zoom menu,
  the crop's gestures behind an ⓘ and a shortcut sheet that reads at a glance. Every new, import or copy sheet in
  the suite now asks *Save to* instead of *Keep on*.
- **Develop: one Sync… door.** The word beside Paste (or ⇧⌘V, or *Sync…* in the selection bar) opens one panel
  where you tick what goes — the ten sections, with a dot on those this picture has something in — choose who gets
  it, and read exactly what will happen before the button: *Develop · Look → 12 pictures*. Two new targets beside
  the selection and the other pictures shown: **Same light** and **Same camera and lens**, on rolls from a
  connected Winnow. The band rings the pictures about to change. It replaces the ▾ beside Paste, the *Settings
  of…* sheet and the four *Apply … to…* sections; a section's ⋯ has *Sync crop…*, *Sync border…*, *Sync look…*
  for one section alone, and Look layers' ⋯ has *Reset look*.
- Develop: syncing never resets. A ticked section the picture has nothing in is skipped, where the old sheet wrote
  it as shot onto every target.
- **Develop's Adjust tab follows a pass over a picture.** Right under Auto, a new **Start from** line holds your
  presets and the picture's look — they were at the very bottom of the column — with the look's strength as a bar
  beside them; choosing another look replaces it. Then one **White balance** (kelvin on a RAW, temperature and tint
  elsewhere), Light, Tone, and **Presence** with five bars: Texture, Clarity, Dehaze, Vibrance, Saturation. The
  Colour section is gone, and the mixer, curve, levels, grading, vignette, the look's layers and the camera profile
  wait folded below, each saying what it holds. The Develop sheet of Trips and the Studio takes the same order.
- Develop: the **grey picker** is in White balance, beside the sliders it sets, and **W** arms it; it is no longer
  in Auto's menu. On a RAW, what it finds reads as an *Offset* under the tint, with its reset.
- Develop: **B&W** is a switch on the mixer's header, there whether the section is open or folded.
- **Keys and gestures reads at a glance.** Develop's sheet (`H` or `?`) is six groups side by side — Move, Zoom,
  Compare, Edit, Select and send, Masks and repair — with every key drawn as a key and a few words beside it, where
  it was one long grey column to scroll. Off a Mac the ⌘ keys read Ctrl. Under a finger it opens on **Gestures**,
  what a hand does on the glass, with the keys one tap away. The Studio, Recap and Storytelling use the same sheet.
- Develop: **Z** goes from the fit to 100 % and back, like a double-click, where it went one step closer; ⌘ = and
  ⌘ − step the zoom.
- Develop: the picture follows a slider as you drag it on a slower phone or tablet, where it used to wait for the
  drag to end — a step of a slider no longer redraws the whole editor around the picture.
- Develop: a big roll opened for the first time stays responsive while its thumbnails fill in — they arrive a few at
  a time instead of redrawing the editor for each one.
- Develop: the editing panel redraws once per slider step instead of twice, and no longer at all while the filmstrip
  scrolls or fills in, so both stay smoother on a phone.
- Develop: stepping to the next or previous picture shows it about a quarter sooner, and no longer builds new
  graphics contexts for each picture — fewer of the reloads a phone forces when it runs short of them.
- Develop: the making-of preview plays without redrawing its whole sheet on every frame, so it stays smooth on a
  phone.
- The suite opens faster: the first download every page waits for is less than half its size (1.1 MB → 481 kB), the
  Winnow hand-off screen, the library's picker, the sign-in library and the Sources, Agents and Legal pages now
  fetched when they are used.

### Removed

- Develop: the *Settings of…* sheet, with its deliberate **Copy** of sections left as shot and its **Reset** of the
  ticked sections. A section resets from its own ⋯ (the look now has one); layers are removed one by one.

### Fixed

- Develop: holding `\` to see the picture as shot no longer sticks when you switch to another window mid-hold; 100 %
  stays one pixel of the picture per pixel of the screen when the window moves to a display of another density; a pan
  cut short by the browser (the pointer taken elsewhere) ends instead of carrying on at the next press.

- Develop and every stage that zooms: a mouse wheel zooms at least ×1.15 a notch, even where macOS turns a slow notch into a few
  pixels, and a trackpad glide is told from a wheel once per movement — a flick no longer turns into a zoom halfway.
  Firefox's wheel (counted in lines) zooms at the same speed as the others.
- Develop: zoomed in, a brush stroke, a subject tap or the grey dropper no longer drags the picture along with it —
  the armed tool owns the press; the middle button and a trackpad's two fingers still move the view.
- Develop: a pinch that starts while a mask is being painted no longer paints with both fingers — the stroke is taken
  back and the pinch zooms. Escape mid-stroke takes it back too.
- Develop's tone curve under a finger: a second finger no longer makes the point jump, a swipe up or down over the
  curve scrolls the panel instead of adding points (a point is added by a tap), and a point is dropped by dragging it
  off the square or holding it still. Arrow keys nudge the point in focus, Delete drops it; Escape mid-drag puts the
  curve back.
- Develop's colour-grading wheels: the puck moves with the hand from where it is instead of jumping to the press,
  Shift moves it finely, a second finger is ignored and Escape mid-drag puts the colour back.
- Undo counts a drag as ONE step however long you pause during it, and two quick drags as two — it used to cut steps
  by time alone. In every editor, for sliders, the curve, the wheels and the brush.
- A file dropped where nothing takes files no longer makes the browser open it and leave the app: it is refused, and
  « Not here » says so. Develop's roll and the galleries' *New* tiles say how many of the dropped files they skipped
  («1 skipped — not a .roll.json file»), and a tile no longer flickers while a file crosses it.
- Develop's layers and Recap's slides and slide pictures can be reordered with a finger: a layer by its grip, a
  slide or a picture by holding it still a moment (a swipe still scrolls the strip). The others make room as you
  drag, and Escape puts it back.
- Under a finger, small targets are grabbed on 44 px: a repair patch's ring (and a wobbling tap on it stays a tap),
  the before/after divider, the band's grip (now folded by a double tap on a phone or tablet too), the roll's ruler
  and the Library's ✕, which is now shown instead of being an invisible tap target.
- The Studio's and Telemetry Overlay's stage: a title or a gauge follows the one finger that took it — a second finger
  no longer steals the drag — and Escape puts it (or the compare divider) back. Compare A/B's divider now follows a
  finger dragged across the picture; it only followed a hovering mouse before.
- Develop: the picture no longer turns black when the browser reclaims the graphics memory it was drawn with (a
  phone short of memory, many tabs open) — it is drawn again by itself.

## [1.14.0] - 2026-12-06 — Hansa

### Added

- Open in Atelier: the screen now says what stayed in Winnow and why — « Left in Winnow: 46 already in «Noosa edits»
  · 534 outside Picks » — when Winnow sent only part of a folder (its own filter, or only what a document lacked).
- **Your storage, on every device.** Sign in with Sésame on *Sources* and every gallery — trips, Studio projects,
  rolls, atlases, mosaics, recaps — offers your storage beside this browser and your Winnow: *Keep on* moves a
  document there, and it reopens on your iPhone, iPad or another computer signed in. Only the document travels,
  never a photo or a clip; signed out, nothing is asked of the storage.
- Open in Atelier: when photos and videos come together and go to Develop, you choose where the videos go — **clips
  on the roll**, as before, or **a Studio project** of their own under the same name. One confirmation makes both, a
  closing screen opens either, and Winnow's *In Atelier* list shows both documents.

### Changed

- Open in Atelier: when the media sent include videos, Develop's choice says what happens to them — « 62 videos join
  as clips: colour, look and crop » — since a roll takes a video as a clip, graded and cropped as a whole.

### Fixed

- Open in Atelier: a big hand-off (hundreds of media) no longer looks stuck. The screen shows a bar while it reads
  what Winnow sent, then says each step as it goes — reading the media 400 at a time, saving, opening the tool — and
  the run appears in the masthead's activity pill too.

## [1.13.0] - 2026-11-29 — Graphite

### Added

- **Open in Atelier** from Winnow: a link from Winnow's *Open in Atelier…* lands on a screen that shows what came and
  sends it to **Develop** (a roll), the **Studio** (a project, the media fetched into the Library) or **Trips** (a trip
  over the days they were shot) — a new one, or added to one already started (the one chosen in Winnow is
  pre-selected) — after asking to allow the instance when this browser has not yet. Winnow's *In Atelier* list on the
  folder then links back to it, and lists the rolls filled from Atelier's own Winnow picker too.

- Develop: **⇧L** levels the picture from any tab (Auto level; pressed again, the crop from before comes back), and
  **Same angle on…** under Straighten writes the angle alone onto the selected pictures — or the rest of the roll —
  each keeping its own crop.
- Develop: on the stage, the **middle mouse button** drags a zoomed picture whatever tool is armed (a brush, a subject
  pick), and a trackpad's **two-finger** glide moves it instead of zooming — the pinch zooms, as does a mouse wheel.

### Changed

- Develop's Look section is shorter: *Interpolation* and *Big pictures* live in Develop's settings only, and how looks
  combine is behind the section's ⓘ instead of a loose ⓘ at its foot.

- The Winnow picker's *Folder* scope is a navigator instead of one long list: type any words of a folder's name, a
  month or a device to find it, go down your own folder tree in **Columns** (with a preview of the folder at the
  end), a **List** that unfolds or **Icons** with each folder's covers, and come back to your five last folders in
  one click. Each folder shows how much of it is already sorted in Winnow. On a phone it is a full sheet, one level
  per screen.

### Fixed

- Develop: a film stock's dials and the grain and halation dials carry a ↺ like every other slider — back to the
  stock's own number, or to where the switch turned them on.
- Develop: the first subject picked says that the model is loading (17 MB, once per visit) — on the stage's hairline,
  in the masthead and under the Subject buttons — instead of waiting in silence.
- The Winnow picker's *Folder* list gives each folder the days it was shot on where you are, not in UTC: in
  Australia a folder used to read one day early (Sony's `10061122` listed as 21 November), while *Day* showed its
  pictures on the right date.

## [1.12.0] - 2026-11-23 — Fuchsine

### Changed

- Every editor's black stage is drawn the same way — the Studio, Storytelling, Mosaic, Flight Atlas, Compare, the LUT
  and overlay tools, the flight map, Composer and Develop: the same black and corners, and no grey outline round it
  any more (Flight Atlas, the map, Composer and Storytelling's wide stage had one).

## [1.11.0] - 2026-11-22 — Eosin

### Added

- A clip slide in Trips played at another speed can choose how its sound follows, as a Studio variant can: *Pitch
  kept* (voices stay voices) or *Tape*, the pitch moving with the speed like a tape — 0.5× an octave lower, 2× an
  octave higher. The **Sound** row appears under the slide's *Speed* as soon as the clip is re-timed.

## [1.10.0] - 2026-11-22 — Dioxazine

### Added

- A Studio variant exported at another speed can choose how its sound follows: *Pitch kept* (as until now, voices stay
  voices) or *Tape*, where the pitch moves with the speed like a tape or a record — at 0.5× an octave lower, the
  slow-motion rumble of an engine or the wind; at 2× an octave higher. The **Sound** row appears under *Speed* as soon
  as the variant is re-timed, and a *Tape* file is named `-tape` so it sits beside a *Pitch kept* one.

### Changed

- The Studio's transport is one row: Play, the time, the trim rail, then a speaker, the loop, the preview speed, A/B, the
  capture and a ⌨, all of one shape. The stage now plays the clip's own sound when the speaker is on (`M`, its volume
  under the speaker on hover; off by default, remembered on this device); `L` loops the range. A cut range is said
  where the duration was, with a ↺ to take the whole clip back, and the line of hints under the rail is gone: every key
  and gesture is in a sheet behind ⌨, `?` or `H`. On a phone the row keeps Play, the time, the rail and the speaker,
  and a ⋯ holds the rest.
- Every editor's bar says whether its document is saved the same way, at the same place: a round pill with a coloured
  dot, right after undo and redo — in the Studio, Recap, Mosaic, Flight Atlas and Develop as in Trips. The word
  *Saved* is gone; hover the dot for the sentence. Only a save the browser refused spells itself out (*Not saved*).

### Fixed

- On a phone, the Studio's black stage now runs to the screen's edges, as Develop's and Mosaic's do: an 8 px grey stripe
  showed either side of it. Storytelling's stage lost the grey hairline that framed it on the same black.

## [1.9.0] - 2026-11-22 — Cerulean

### Added

- The signature can be placed by hand: drag it on the stage in Recap, Mosaic or Flight Atlas and the export wears it
  where you dropped it (the arrows nudge it). In a recap each slide keeps its own place; picking a corner in the
  Signature panel puts every mark back in that corner.
- A signature in what Recap, Mosaic and Flight Atlas export: «Made with Atelier · Recap». A still, a poster or a
  carousel slide wears a small sticker in a corner; a video wears nothing over its pictures and closes on a 1.2 s end
  card instead — the mark's corners close in, the dot lands, the words rise. One line at the foot of each Export,
  just above the button that writes the file, says it: its tick turns it on or off for that recap, mosaic or atlas,
  and the line opens a small panel with the face (a line, the sticker, a round stamp, the frame's corner), the words
  (the brand alone, with the tool, with the site's address), the corner and, for a carousel, which slides wear it.
  The face and the words are one choice for every tool, kept on this device; on or off and the corner travel with the
  document. The stage shows the mark where the file will wear it. It is on by default, and a 9:16 page keeps it clear
  of where Instagram draws its own buttons and caption.
- Publishing reaches every network your Postiz holds, not only Instagram: the Sources screen lists your Instagram,
  TikTok, YouTube, Bluesky, Threads and X accounts with their marks, and *Refresh* asks your Postiz again after you
  add one there.
- A recap goes out on several networks at once: under *Publish*, the Export tab has a **Where** section with a chip
  per account saying what it will receive there — a Reel, a Short, a video, a carousel's first pictures — or why it
  cannot. The recap is rendered once, each file sent once, and each network is scheduled on its own: one that refuses
  never holds the others back, and the note says which and what to do. The accounts ticked are those of your last
  send of that template. *Instagram first, the others 2 h later* staggers them; a send to several networks counts
  once in your rhythm. An agent picks the accounts too (`recap.schedule` `on`).
- **Words** has a tab per account ticked: each network gets the caption cut to its own length — at a sentence, two
  hashtags kept — with a dot on its tab until you have read it; type there and those words become that network's own.
  YouTube and TikTok get a title, the recap's heading until you write one. A counter says how much of the network's
  length is used.
- **Sound** chooses what a published Reel sounds like: the recap's own sound everywhere, or a track of the network's
  own music library where your account has one through Postiz (Instagram with the Facebook Business connector, TikTok
  Business) — the other networks keep the recap's sound, and a list says what each account will hear. You search the
  library or see what is trending, **listen to any track before choosing it**, see its waveform and its tempo (with a
  mark when it suits your cuts), set the track's volume and the film's own under it, and *With the film* plays the
  recap on the stage with the track over it. The network itself picks which excerpt of a track plays. An agent
  searches and sets it too (`recap.music`, `recap.postMusic`).
- Above *Schedule*, one line says what is about to leave: the file every network takes, or what is worth a look first
  — words shortened for a network that you have not read, a network that would get no sound.
- In the gallery's *Planned*, a recap sent to several networks is one tile, its networks stacked on it and the one
  that failed ringed in red; its card lists each network's state with a link once it is out, says why one failed and
  what to do, and *Send again* reopens the recap with only that network ticked.

### Changed

- A clip exported at another speed keeps its sound, stretched to match without changing its pitch: at 0.5× voices and
  music play twice as long, not an octave lower. It used to go out silent. This holds in the Studio's variants, in
  Trips' slides and wherever else a clip is re-timed. In Trips, an opener's ticks now reach a re-timed clip that has
  sound only with « Mix in », as they already did at normal speed.
- What Recap **publishes** is capped at what the networks take, whatever the Quality setting: 30 frames a second and
  *High* at most (16 Mb/s at 1080 × 1920, AAC 128 kb/s). A *Maximum* or 60 fps film could be refused on its bitrate
  once a network laid its music over it; saving a file to your device keeps your setting.
- The Export tab shows what matches where the recap goes: the files' choice under *Save*, and *Where · When · Words*
  under *Publish*.

### Fixed

- A video from a Sony camera (XAVC S, XAVC HS) keeps its sound when exported — graded with a LUT in the Studio, in
  Trips, the LUT tool or anywhere else a clip is exported. Sony records uncompressed PCM, which the export did not
  recognise as sound at all, so the file came out silent; that sound is now encoded to AAC, in sync with the picture,
  trims and the "Mix in" switch included. The same holds for any camera or recorder that writes PCM in its MP4 or MOV.
- Develop's **Auto** switches are kept with the picture: turned on in the Develop window of a recap, a trip or a
  Studio project (or in the Develop tool), they show lit again when you reopen the picture, after a reload too —
  they used to come back off while the values stayed. Pictures developed before keep their values, switches off.
- The Develop window opened from Recap, Trips or the Studio no longer scrolls sideways by a hair in its settings
  column.
- Recap's **Planned** shows only what Atelier sent, no longer the posts your other apps schedule through the same
  Postiz (your Sketchbook). Every post Atelier sends now carries the tag *Atelier* — create a tag of that name once in
  your Postiz so it sticks — and a post a recap of this device sent shows even without it. The posts left out still
  take their slots: a line under the week counts them, and the free slots, the next one and the week's ceiling are
  about your whole account. `recap.calendar` lists Atelier's posts the same way, with how many of other apps it left
  out.
- A post Bluesky refused with "missing jobId" now says why in Recap's *Planned*: Bluesky turned the video down,
  most often because the account's email is not verified in Bluesky, and what to do about it.

## [1.8.0] - 2026-11-11 — Brazilwood

### Added

- Recap's *Layout* sets what the cells say for the first slide, the slides after it, or one slide alone — a chip above
  the cells names whom you set and follows the stage. A month's calendar can lose its day numbers while its highlights
  keep theirs. The date has a format (*10*, *Mon 10*, *10 Nov*, *Mon 10 Nov*, *Monday 10 November 2025*) and can sit
  under the picture; the highlights' dates have their own text style; the running head can say each slide's days. A
  new month's highlights say their date («10 Nov») instead of their rank; a recap made before keeps what it showed.
- Recap writes a place as Trips does — *Albany*, *Albany, WA*, *Albany, Western Australia*, *Albany (WA)* — and can
  add the country never, after a border, or on every pill. A picture's card says its place and where it comes from,
  and gives it another: one of the recap's places, one of the covering trip's, or one typed — a picture with no GPS
  can be placed too, and the day's other photos without a place with it. ↺ gives Winnow's back.
- Recap's *Pictures* tab follows the slide on the stage: on a highlight slide it shows that slide's pictures, names
  the one in hand by its slide (*Slide 3 · 2 of 4*), and offers the recap's days under it — a month shaded by each
  day's shots, then the open day's photos, all of them, best first, 24 at a time, narrowed to your ♥ or picks. A tap
  puts a photo in the place in hand, **+** adds one to the highlights right after it, and each photo says where it
  already shows. A photo you liked on the calendar's day can now become a highlight in one tap.

- Recap reads a camera RAW from its sensor, at full quality: a drone DNG no longer shows the 960 × 540 picture
  inside the file, blown up. The picture's name in its card chooses between its camera render (or Winnow's proxy)
  and its sensor, and one line applies the choice to every RAW of the recap; a RAW file of yours whose render is
  too small goes to its sensor by itself, a RAW on your Winnow only when you ask, since its original is downloaded.
- Recap's export with *Originals* reads a RAW on its sensor again at the page's density for every picture a page
  enlarges, in the video, the PNGs and the carousel.
- Trips reads a slide's camera RAW from its sensor at full quality: a menu beside its Develop door chooses the
  camera render (or Winnow's proxy) or the sensor, and the stage, the Develop sheet and every export follow; a
  drone DNG of yours goes to its sensor by itself.
- The Studio's chip of a photo's files offers its sensor when the photo is a camera RAW: the stage shows it and the
  JPEG is delivered from it, at full quality.
- A picture developed on its sensor in Develop can be taken by Trips and the Studio: they read the same sensor and
  draw the develop as Develop renders it, instead of refusing it.
- Recap, a new editor that turns your pictures into recaps to post: a month as a calendar of its days, the same day
  a year, a month and a week ago, a week, a grid, a single picture or a photo dump over a carousel. It fills itself
  from your Winnow's days (or your files), lets you pin, swap or empty any day, filter by device, develop each picture
  with Develop's sheet under one look, set it over a looping video with a sound, and exports a Reel, PNGs or a whole
  carousel whose clips get slides of their own. Each of its texts has its own face, size, weight, colour, outline,
  shadow and glow, or one of the suite's title styles (Or ciné, Rouge plein cadre…); the video's length can be set;
  the shadow under its pictures is a setting. The background and every picture can be framed — moved and zoomed in
  the inspector, or straight on the stage with a double-click, a drag and the wheel or a pinch — and straightened by
  a few degrees without an empty corner; a picture keeps its framing wherever it goes. The background's clip is chosen from a drawer of thumbnails — the recap's own days
  first, Live Photos marked and offered as short loops — and its loop is a band on a filmstrip, set by its two
  handles or dragged whole. A cell's words never pass its edge: you choose which camera settings it says (for the
  whole recap or one picture) and whether they stand on one line, stacked, or packed to fit. The video export has
  its quality (Standard, High, Maximum), 30 or 60 frames a second, two passes where the browser allows it, and your
  originals instead of the light copies — every clip, the background first, and every picture that would otherwise be
  enlarged — and every picture and frame scaled with the browser's best filter, with the file's size said ahead and a progress bar that
  tells what it is doing, how fast and how long is left. *Keep as my style* makes a recap's look the starting point
  of every new recap of its template. An original your browser cannot play — an iPhone HEVC `.MOV` behind a recap —
  can be converted for the video by ffmpeg, in your browser: only the part the film shows, at the size it is shown,
  kept on the device for the next export. Every slide of a carousel sits in a strip under the stage, in its order,
  to look at and drag around; a month is followed by its highlights (or a slide per week); you leave pictures out
  and the next best comes in, a burst enters as one frame you can change, a slide's layout can be set, and the
  first slide's title can repeat on the others. A new template, The Sheets, lays a period on one long sheet cut into
  slides — in rows, a collage, a film strip or a timeline — with pictures across the cuts to make people swipe
  (never a face, one picture at most per cut), and its Reel is a camera travelling along the sheet. Each arrangement
  has its own settings (rows and a big top row; a collage's density, tilt and border; one or two film strips with
  their edge print; a timeline's spacing and marked days), and a slide can take a layout of its own — one picture
  edge to edge, a pair, or a pause with a line of yours. A day with no
  picture can be given one from your Winnow — any picture, even one from another day, marked as chosen by hand.
  Taking a picture out of a carousel no longer brings another in: ✕ removes it and the carousel holds one fewer, ⇄
  replaces it with one you choose among the next best; your selection stays as you made it until you let the rule
  choose again. The rule draws from your Winnow favourites (♥) or picks when they fill the carousel — or from your
  ♥ only, showing fewer pictures rather than others — puts a ♥ first wherever it chooses the best, and leaves out screenshots,
  bursts and look-alikes by the same conditions as Storytelling's wall. Drag a picture onto another in the carousel's
  list, or on the stage, to swap them — or onto its edge in the list to put it before or after it. The number of
  pictures can be changed again once you have corrected the selection — at the head of the carousel's list in
  *Pictures* as well as in *Layout* — and pictures you add by hand join the carousel.
  A recap's Reel can start with an **opener**, as in Trips: a **Défilé** (its pictures flicking by, faster and faster,
  over a tape of its days, with a tick at each) or a **Badge** (one picture slowly pushed in, its day, its place and
  its camera) — then the recap; or one of Trips' own openers with every one of its settings, in the same numbered
  chapters as in Trips: **Virée**, **Itinerary**, **Vitrine** or the **Trip card**. The trip they drive is chosen in a
  small drawer of thumbnails — your trips on this device, or a `.roadtrip.json` dropped on it — and copied into the
  recap (its legs, places, road and vehicles, never its pieces), so the recap reopens without it and what you change
  from the recap never changes the trip; with no trip, the recap's located pictures are the road. A Badge or one of
  Trips' openers can also be the carousel's first slide. An agent can list the trips an opener can drive, give the
  recap one (or a trip file) and set an opener's own settings.
  A new template, **Wrapped**: a year (or any period) in numbers, a slide each — your pictures counted, the busiest
  day, your camera, the place you came back to, the hour you shoot most, your best picture — then the rest in a
  grid.
  **Cuts on the beat**: a recap's sound has its beat found on your device, and the slides change, the pictures enter
  and the film ends on it.
  A new template, **One second a day**: a second of each day of a period — a clip's middle, a Live Photo's motion or
  a still slowly pushed in — with the day in a corner.
  Every template lists its places in *Pictures*, where a picture is dragged onto another to swap them; a slow drag in
  the carousel's list no longer falls through.
  Choosing a recap's period: a month shown in the calendar is the period (no need to click its days), *Take all of
  <month>* takes it in one click, and a whole month is named by its name.
  A blurred background is the best photograph of the recap's own days, or the one you choose among them — any picture
  of the pool when you force it.
  A week's seven bands move in its Reel: each day in turn opens wide (Accordion), fills the screen (Spotlight), rides
  a wave, slides past or stays bright while the others dim (Focus), each picture drifting inside its band.
  The recaps' gallery has three sections you open and close — Suggestions, Your recaps, New recap — and when a month
  (or a week) has ended, the recaps you made for the one before are ready for it, in the same dress, one tap to make.
  A picture can say its town in a small glass pill with a red map pin, in a corner of its cell — off until you turn
  it on, then only where the place changes (or on every picture, or the first of each place).
  Your own **Postiz** can be connected on the Sources screen (its address and an API key): you choose the Instagram
  account Recap publishes to, a collaborator it proposes, and your publishing rhythm — the week's slots and how many
  posts a week at most.
  A recap's *Export* tab can then **publish** it: rendered, sent to your Postiz and scheduled on Instagram as a Reel
  (or a Trial Reel), a carousel or a story, in the next free slot of your rhythm, now, or as a draft — with a caption
  written from the recap's own words (its title, the place, the route, hashtags from the places) that you edit.
  The recaps' gallery has a **Planned** section: one week as a strip of seven days, read from your Postiz — what went
  out, what will, what failed and why, your free slots — each post shown by a small picture of what it sent, with its
  time and state over it, its actions one tap away and your Postiz one link away.
  An agent can drive the whole posting routine: the recaps ready to make, your calendar and free slots, the facts a
  caption is written from, the caption itself (which waits for your approval), scheduling and taking a post back —
  and the pictures: browse all of a recap's pictures, bring in any picture of your Winnow, and set the carousel in a
  given order. A month or a week can
  show its runs of days in one place — a red line under them, *Albany · 8–14* — when you turn them on, and a title
  can say `{place}` (the place you came back to most, the pin before it) or `{places}` (the route).
  Its inspector is a panel of its own beside the stage: its six tabs on one row stay at the top while the settings
  scroll under them, and each section's title stays in view as you scroll through it. In its Export tab the button
  that exports or schedules stays pinned at the panel's foot whatever the scroll — with a Save · Publish switch when
  your Postiz is connected and the other deliveries behind ▾ — and becomes the progress bar while an export runs,
  on every tab; Quality, Export and Publish fold to one line that says what they are set to. *When* a post goes out
  is said first, in big type — the next free slot of your rhythm — and *Change* opens your rhythm as a small grid
  of its slots over three weeks, the taken ones hatched.
- Storytelling: the before/after block shows a picture you developed — Count finds your Gallery finals of the trip's
  days and their originals on your Winnow, and the block wipes from the original to the final.
- Storytelling: a map scene can be drawn as Trips' Itinerary or as Virée's 3D drive, on the series' trip and the leg
  you choose, with its caption kept — or as the series' map, as before.
- Storytelling: your own pictures inside the blocks — each device of the gear block shows a picture it took on the
  trip, and the app's grid, a burst's frames and the folders of pictures draw the wall's pictures instead of colour
  tiles, once counted.
- Storytelling: captions are laid like the hook — a column you set, a line limit past which a long caption shrinks
  (or grows upward, as before), and the buttons of the short-video apps as an edge the words never cross, even when
  the caption is dragged.
- Storytelling: every block's own words are typed where they are drawn — select a counter's number, the gear's names,
  the folders' path, the clocks, the transfer, the names, the season's posts, the opening's title or the closing card
  and its Content section shows each of its words in a field, written into this post's script.
- Storytelling: the living wall — Look › *Motion* sets the wall's rows or columns moving: Marquee, Metro, Waterfall,
  Shuffle board, Flip board, Calm, or each lane its own mode with a click. *Smart* holds the first picture while the
  camera lands, moves a stage's band as one, slows under your voice, steps on your music's beats and ends aligned;
  *More pictures* brings in pictures from off the frame as a lane turns. For the series or one post.
- Storytelling: every export is measured on the device that makes it — how long it took against how long it plays,
  the video profile and the sound codec, the file's size, the memory at its fullest — and listed under Export with
  *Copy*.
- Storytelling: keep a series on your Winnow (Script › *Keep on …*) so your Mac and your phone open the same one:
  edits are saved there once you pause, a newer copy from another device is taken when you come back, and a change
  made on both is never overwritten — *Keep mine* or *Take theirs*. *Series kept on …* opens one in a new browser.
- Storytelling: the script's last ten versions are kept in this browser as you work — Script › *Versions on this
  device*, each with *Restore*. Loading a file or restoring a version keeps the script it replaces first, so a wrong
  file loaded is one click away from undone.
- Storytelling: *Before you export* — the Export panel checks the post first and lists what would come out wrong in
  the file: a fact not counted (drawn with its braces), the map's tiles or the wall's pictures missing from this
  device, a face not loaded, words under the buttons of TikTok, Reels or Shorts, a hook shrunk to fit its lines. Each
  line opens what fixes it.
- Storytelling: start a series with no file — *New series*, then name it under Script. Until the series has its
  Winnow, its trip and a first Count in this browser, the map of subjects lists what is missing, each step with the
  gesture that fixes it, and *Check the connection* tells you when your Winnow does not allow this app's address yet.
- Storytelling: the hook's big text and second line take your own line breaks — press Return in their field, now a
  text area. Choose how a long one is laid: Wrap (your breaks and the column's), Your breaks only (shrunk so the
  widest line fits) or One line; set how many lines Wrap may take before it shrinks, and the line spacing.
- Storytelling: *Correct the wall…* has Recap's gestures — ✕ takes a picture off and the wall holds one fewer
  (nothing comes in; the pictures after it close up), ⇄ lets you choose its replacement among the next best, nearest
  in time first, and a picture dragged onto another trades places with it, or onto its edge moves before or after it.
  Your first correction freezes the wall in your order, kept by every Count until *Let the rules choose again*.
- Winnow picker (Develop, Mosaic, Storytelling, the Library, Flight Atlas): a **Subject** section in its filters —
  choose the **people** in the frame (one, several, or all of them together), **describe** what is in the picture
  (*a dog*, *a parrot*, *sunset over the sea*: the image index your Winnow keeps lists its closest pictures across
  the whole library, whatever day is open — in English, unless your Winnow's index reads other languages)
  or look for words in the file's name and the text read in it, and pick a **place** by your Winnow's own names
  (country, region, city, point of interest). Remembered per instance, like the other filters.
- Winnow picker: a **Map** view beside Grid and Logbook — each picture a dot where it was taken; hold ⇧ and drag, or
  switch *Draw a box* on and drag with a finger, and every picture inside the box is ticked; a dot ticks on a click.
  Pictures with no position are counted beside the map. The map background stays the usual opt-in.
- Winnow picker: a description reaches **Precise** (the 200 closest) or **Broad** (everything that stays close to the
  best match, up to 3 000) — Mosaic opens on Broad to gather as many pictures as a description can find, the other
  tools on Precise, and you can switch it for a search. Going past 200 needs a Winnow that pages its search.

### Changed

- Recap: a click in the empty space around the page lets go of the cell, text or ground in hand, as Escape does, so a
  recap can be looked at with nothing selected.

- Mosaic and Flight Atlas wear the inspector Recap got: one block beside the stage, what chooses its content pinned
  at its top, a section's title in sight while its rows scroll, and what the Export writes as ONE button pinned at
  its foot — *Save film* / *Save image* in Mosaic, *Export the video* in the atlas, the others behind ▾ — which
  becomes the progress and its Cancel while a file is written, on every tab. Mosaic's five parts are tabs on one row,
  the same five a phone opens as drawers.
- Flight Atlas: `←` `→` step the film a second (five with Shift) and `Home` goes back to its start.
- The bands and stages of every editor share one corner radius (the Flight Atlas, the Trips map, Grade, Compare,
  Composer, Flight Map and Overlay bars had kept the larger one of cards).
- Recap: Enter keeps a framing and Escape gives the picture back as it was (Escape used to keep it too). While you
  frame, the arrows move the picture, `+` `−` zoom, `[` `]` turn it and `0` centres it. Outside a framing, `←` `→`
  turn the pages, Enter frames what is selected, Delete empties the place in hand, and `H` or `?` lists every key.
- The picture in hand in Recap is one card: a larger thumbnail, one wide **Develop** button that says *Developed*
  and what was changed once it is, *Replace* and *Frame* beside it, and the rarer verbs (centre, back to the rule,
  empty) behind ⋯. Trips' Picture tab and the Studio's Grade tab wear the same Develop button.

- Trips' Vehicles panel in the overview's Map view folds: one row per stage says its vehicle, hops, kilometres and a
  strip of its hops, and opens on the stage of the day shown or one that drives over the sea; inside, only the hops
  that differ are listed and the others fold into one line. On a wide screen the whole card folds to its one line.
- An older trip's question about the sea no longer takes a band across the top of the overview: it waits in the
  Vehicles panel, with a dot on the Map switch and on the panel pointing to it.
- Recap's Suggestions follow your series, whatever today's date: after the recap you made last of each kind comes the
  next month or week in the same dress (July 2025 made, August 2025 suggested), never one already made or not yet
  ended, and never past the last day of the trip it belongs to. With nothing to suggest, the section stays and says
  why in one line.

### Fixed

- The LUT tool's preview no longer goes black after switching to another clip.
- Recap over a blurred background plays smoothly: the blurred picture is chosen and blurred once, not on every frame.
- Composer no longer works the machine while a clip is paused, and its strength slider no longer rebuilds the grade
  on every step.
- Naming places is much faster everywhere it happens in bulk: Winnow's statistics, Trips' deduced legs, place names
  written into Develop's exports.
- On a phone or a tablet, what a heavy job held is let go once it is done: the video converter and the subject mask
  free their memory after a short rest, a converted clip leaves with its file, Flight Atlas no longer keeps every
  log in memory, Storytelling keeps only its last map backgrounds, and a Trips collage frees the looks of cells it
  no longer shows.
- Composer and Flight Map play a clip without redrawing their whole window on every frame of it: only the
  composite, the map's marker and the live readout follow the clip.
- Editing a Trips piece that holds several openers answers faster: an edit prepares again only the opener it
  touched, not every Virée or Itinerary of the piece.
- Trips plays a piece far lighter: the piece editor no longer redraws all its panels on every frame, only the stage
  and the band follow the film — on a phone or a tablet it stays smooth, the Look tab included.
- Recap plays its film far lighter: the editor no longer redraws all its panels on every frame, only the stage and
  the playhead follow the film — on a phone or a tablet the player stays smooth and the panels answer while it plays.
- Recap no longer slows to a crawl once the Trip card is chosen: its settings were rebuilt and its six face previews
  redrawn on every frame of the player, so the stage stuttered and every click waited seconds. The settings of
  Trips' openers in Recap now redraw only when something they show changes.
- Picking the Trip card's face, look or words — in Recap, and for Virée's summary card in Trips — answers at once
  instead of after a second or two.
- Recap: a highlight's grid of candidates said «2 300 that day» but showed the whole period's best 60, with no way to
  reach the rest; the days are now the days.
- Recap's day shading reads under the editor's dark surround (the heatmap's night rungs were missing there).

- Recap's export with *Originals* no longer replaces a drone DNG's sharp copy with the tiny picture inside the file:
  an original that gives a page no more pixels than the copy already shown is left aside.
- Mosaic: Space no longer does nothing after a slider was dragged, and no longer plays behind the target chooser.
- Recap: Space, Enter and Escape no longer do nothing — or press the last button again — after a click on any button:
  a button a click left focused gives the key back to the editor. Enter after *Frame* used to start the framing
  again instead of ending it.

- *Transcode to H.264* — converting a clip your browser cannot play — failed before it started: ffmpeg could not be
  loaded. It loads again.
- Storytelling: two places close on the map (Parramatta and Sydney) no longer write their names over each other — a
  name moves above its dot or to its other side, and is left out only when there is no room.
- Storytelling: the wall's number says what was counted when your script names none, instead of 100 000.
- Storytelling: *Before you export* now flags a scene whose caption is still a placeholder (« ⟨ caption 2 ⟩ »), with a
  link to type it.
- Storytelling: the before/after's BEFORE label stays on the original's side while the developed picture wipes in.
- Storytelling: starting a new export clears the previous one's files, so Archive can never send a video that no
  longer matches the post.

## [1.7.0] - 2026-11-02 — Aureolin

### Added

- Mosaic, a new editor (work in progress): one picture rebuilt out of hundreds of others from your Winnow, each cell a
  photo whose colours match, then played as the screen saver that dove from picture to picture — or pulled back, revealed
  the picture cell by cell, or drifted over it — on the whole screen if you like. Choose the target from a grid of your
  pictures, its shape (16:9 to 9:16, square), and the part of it rebuilt by dragging a frame on it. A big mosaic is
  matched in lots painted as they land, spreading from the cell you clicked, with a hairline saying how far it has come;
  a Performance section sets this device's workers, lots, propagation and animations. The chain is a band of pictures
  under the stage, ten ahead and refilled as it goes: replace, remove, add or shuffle them, or let it end on your last
  pick. Zooming the stage while nothing plays frames it (an Auto-frame switch turns that off): what you see becomes the part
  rebuilt, with as many cells on it; undo and
  redo step through every edit, and a ‹ › pair in the bar walks back and forward over the targets visited. On a phone the editor takes the whole screen: one header line, the
  stage, the chain's band and the transport, and the settings as five tabs of the floating bottom bar, each a drawer
  under the stage. The animated modes are recipes of one step — a departure, a trajectory, an arrival —
  and *Mosaics*, the default, goes from mosaic to mosaic without ever showing the photo; *Wave* lands the next mosaic's
  cells on this one from the aimed cell outward, *Slideshow* cuts to a new mosaic at a steady beat, *Steer* lets a click
  on the held mosaic choose where the chain goes next; a Motion section opens every part of the step (departure,
  arrival, the reveal's direction, sharpening, aim, move, hold, cadence, drift) and a part set by hand makes the mode
  *Custom*; the camera never cuts between steps, and the Performance section measures how long a step takes to be ready. Each mosaic, the colours of its
  pictures and a small tile of each are kept in this browser; a `.mosaic.json` file carries it elsewhere. Save the mosaic as a PNG
  up to 4K, or its motion as an MP4 film of the steps you choose — the same chain Play shows, more cells for a bigger
  file or the stage's own. Keep a mosaic on your Winnow to open it from any device, its pictures' colours
  included so nothing is measured again. An agent connected through the bridge can make, fill, tune,
  play, look at and export a mosaic with the same gestures, each one undoable. The modes are one button opening a drawer of
  animated tiles in three families (Travel, Transform, Watch); Still sits beside it and Play plays the mode on the
  button. While a mode plays, the Target card shows the picture whose mosaic is on screen. On the stage a drag moves
  the view — with Auto-frame it slides the frame across the picture — and a click on a cell makes it the target at any
  zoom. Zoomed in without Auto-frame, the cells load sharper pictures from your Winnow and the tint
  fades, so a close look shows the photos themselves.
- Connect a Winnow from another site with an app token: Atelier running on your computer can now reach your Winnow on
  its server. Paste a token minted on the instance's Users › App tokens; it stays in this browser until you forget the
  source.
- Storytelling, a new editor for a series of short narrated videos: each post plays on a vertical stage with its
  captions, its map and its counters, from a script file of your own that stays in this browser. Add a voice-over, a
  music bed and sound effects from your own files (or the built-in sounds), and export the post as an MP4 with its sound, or its cover as a PNG. The ending of each
  post names the next one and shows its cover.
- Storytelling opens on a map of subjects: every subject of the series by pillar, against every channel, each crossing a
  state (idea, in progress, ready, published, not for that channel) changed with a click and saved back into your
  script.
- Storytelling can send an exported post and its cover to a connected Winnow, to archive them there.
- Storytelling: choose the trip and the Winnow a series takes its data from, under Sources. They are saved in your
  script and shared by every post of the series.
- Storytelling: with a trip chosen under Sources, the maps follow its real road from Trips and name the towns where
  each stage starts or ends.
- Storytelling: *Count* takes the exact number of photos and videos of the trip's days from your Winnow; write
  `{media.total}` (or `{media.photo}`, `{media.video}`, `{days}`) in a caption, a title or a block's setting and the post
  shows the number.
- Storytelling: the wall of the first episode shows your own pictures — one per day of the trip, from your Winnow — in
  place of coloured squares. They are kept in this browser once fetched.
- Storytelling: counting also gives each camera's media, the days with and without a position and the trip's
  kilometres, stages and places to cite in the script; the map with holes draws the days without a position on the
  road, and a season recap lists the season's posts when the script does not.
- Storytelling: leave stages of a trip out of the map and the counts, and choose which places the map names and what it
  says for each — the place, the stage, the place and its day, or nothing.
- Storytelling: choose exactly which days are counted, on a calendar of the trip where each day shows its media and
  can be left out.
- Storytelling: choose the wall's pictures yourself — hide one, or pick another picture of the same day.
- Storytelling: a post can open on a hook instead of its title — your words over the first picture, typed letter by
  letter with a key click each, then a word landing as a sticker. Edit it under Hook: its lines, how they arrive and
  leave, its timing, place and ink, its sounds (built-in or your own files), variants to test, and the post's promise.
- Storytelling: choose the series' look under Look — the wall's columns and rows, the gap between pictures, rounded
  corners, some pictures twice as big, the order the days are laid in and how close the camera ends — and the grain and
  vignette over every post. The wall can also be grouped by stage of the trip or by month, each group a band of rows
  named on its first picture.
- Storytelling: choose the wall's pictures in the same Winnow picker as Develop's *Add a day*, filtered by camera, type,
  extension, picks and stars — so screenshots and PNGs stay off the wall.
- Storytelling: choose the wall by rules under Sources — leave out rejects, screenshots, all but the best of a burst and
  look-alikes; spread the places over days, folders or weeks, the same each or more on busy ones; and prefer, in your
  order, picked pictures, stars, edits, people and sharpness. *Correct the wall…* shows what the rules chose and why:
  remove a picture and the next under the same rules takes its place, pin one so it stays whatever the rules, or swap
  it for another of its day. Your corrections are kept in the script, apart from the rules.
- Storytelling: choose what the series' maps are drawn over — the coastline shipped with Atelier, no land at all, or
  OpenStreetMap's streets and terrain, greyed, natural, sepia or night like Flight Atlas's ground, and how strongly they
  show. Set it under Charte & look › Maps or from the chip on the stage while a map is shown. The tiles are fetched only
  once this device says yes, and their credit appears on the map's frames alone, as an object you can move, size and
  set in another face.
- Storytelling: over OpenStreetMap, a map seen whole no longer shows a band at the foot of the frame — the sea carries
  on to the edge, in every tone.
- Storytelling: in the Studio a click selects the object whose letters are nearest, not the biggest one around — the
  badge's header, second line and place can be picked beside its glowing big text — and the selection's outline hugs
  the letters rather than their glow.
- Storytelling: the Studio's list folds — the series, the post, each scene and the hook's pieces — and keeps what you
  folded on this device; the scene under the playhead and the selected object's group open themselves.
- Storytelling: in the Studio's inspector, Turn is now called Rotation, and an object's text settings come before
  where it sits.
- Storytelling: an object's inspector opens on what it says — type the hook's big text and second line, a scene's
  caption or the camera right there; for a text the series computes (the badge's header, place and why now) it shows
  where it comes from and takes this post's own words over it; the HUD and the header take this post's own number;
  the map's credit says the licence fixes it.
- Storytelling: the hook's settings — its words, variants, badge, motion and sounds — open when you select the Hook
  itself, in the list or from any of its pieces, above where it sits; the Hook row under This post leads there too.
- Storytelling: choose what the map says at each point, on two lines — the place, the town it is in or near, the
  state or its code, the country, the stage, the day of the trip, the date or the kilometres so far — with a place
  written as in Trips (« Perth, WA »), which points carry their name (all, those passed, the current one, the first
  and last, none), and a line said once. Ready-made settings cover the usual ones; a stop of your own list can be
  renamed by hand. A new series says the town and its state's code.
- Storytelling: the maps follow the road as Trips drives it — smoothed into a ribbon by default — instead of the
  recorded points joined corner to corner, so a camera close on the route no longer jerks at every point. The trip's
  road settings (which points, the detail, how the line is driven) can be tuned under Sources › The map, and they are
  the trip's own: Trips' openers and the story maps change together.
- Storytelling: the map's camera can follow the route like Trips' openers do — Calm, Navigation (the map turning so
  the road runs up the frame) or Documentary, or your own view width, smoothing, look-ahead and wide shots — under
  Charte & look › Map camera. The posts already made keep their camera until you choose one.
- Storytelling: draw a map's route by the distance or by the days lived (a week in one town takes its share), pause
  it at each stop, and mark its tip with a dot or an arrow along the road — under Charte & look › Map camera.
- Storytelling: a post's hook is drawn as Trips' badge — a header (the series and the post's number), your big text
  typed or wiped in, your second line popping on its beat, then the place, why now (« il y a un an ») and the camera —
  in Trips' title styles (Or ciné by default, Pixel CRT, Rouge plein cadre, Neutral) or the series' charte, stacked,
  centred, split top and bottom or on a band. Each piece is an object of the Studio, a post can write its own, and the
  typed lines with a sticker remain one choice away.
- Storytelling: the hook's big text and second line break at words inside a column you set, and the pieces under them
  make room — a long sentence no longer runs off the frame; past three lines it shrinks (or keep it on one line with
  Shrink to fit). The Numeral sets the whole badge's size, from 4 % to 30 % of the frame's width.
- Storytelling: place the hook's badge on Trips' 3×3 anchor grid; Stack, Centre, Top and bottom and Band remain as
  starting places.
- Storytelling: in the Studio the hook's badge moves and grows as one block — drag any of its pieces, or set its Size,
  and the whole badge follows; a piece's Text size is its share of the stack, the pieces under it making room instead
  of being covered. A piece's font, colour, case and spacing now reach the badge too.
- Storytelling: shades under the hook's badge, Trips' own — up to four, each a direction, a reach, a strength and a
  colour; one that follows the badge lands on its edge or sits in its cell of the grid and moves with it.
- Storytelling: the hook's pieces arrive in a cascade, Trips' own — one entrance for all, a beat apart, in the order
  you choose (top to bottom, big first, random…) and the curve you choose; on by default, rising top to bottom. Your
  typed lines keep their own entry and key clicks unless you say otherwise.
- A new entrance, Flicker: a piece blinks on and off, then stays — shown or not, never half. With Cut (shown at once)
  it makes a raw « tac tac tac » sequence. Offered in Trips' badge pieces and cascade, the Studio's elements and
  Storytelling's hook.
- Storytelling: a post can keep its own place and shades for the hook's badge, over the series' — its picture is its
  own — under Hook › This post's badge place and shades.
- A title style can be exported as a `.badge.json` file and imported back — in Trips' Look tab, the Studio, Flight
  Atlas and Storytelling alike — and Storytelling can take a trip's own badge style.
- Storytelling: the Studio — a post opens with the list of its scenes and of the objects each draws (captions, the
  HUD, the hook, the scenes' parts), the stage, and an inspector to set the selected object: shown or hidden, its place,
  size, turn and opacity, its font, weight, size, spacing, colour, case and outline, a shadow and a delay — for every
  post of the series or this post alone. A timeline under the stage shows the scenes, the hook, the captions and the
  HUD on one clock: click a bar to select it, drag a scene's end or a caption's edges to time them in this post. Click an
  object on the stage to select it — it is outlined — and drag it to move it.
- Storytelling: the series' charte — its six colours (or a whole palette: linen, night, kraft, white paper, sea), its
  faces for titles, text, numbers and hand, and its weights — every block is drawn in it.
- Storytelling: every part of every scene is an object of its own in the Studio — the wall's number, the map's route,
  the counter's label, the HUD's progress line… — and every change in the Studio can be undone and redone (⌘Z / ⇧⌘Z).
- Storytelling: the Studio is laid out like Flight Atlas — the stage stays in place while the inspector scrolls, on a
  phone too — with Space to play and pause, and the safe areas of TikTok, Reels and Shorts (and a grid) over the
  preview, never in the export. Twelve faces
  ship with Atelier for it.
- Storytelling: H (or ⌨ beside the guides) lists every key and gesture of the Studio. A finger picks an object on a
  phone's stage, Forget asks before it drops the script, and an open script is edited in one tab at a time — another
  tab shows it read only, with *Edit here*. If the browser refuses to keep the script, the tool says so.
- Storytelling: an agent connected on Sources can read the open post, move its playhead, select an object, set its
  style for the series or the post, undo, and look at any frame.
- Storytelling: tell a series in English or French. The counted numbers, the map's days and the words the blocks write
  themselves (next episode, before / after, midnight…) follow the language chosen under Script.
- Develop: switch a setting off without losing it. Click the dot beside a slider's name, or the eye in a section's
  header (Light, Tone, Colour, White balance, Levels, Curve, the mixer, Colour grading): the bar greys and keeps its
  number, and a second click — or moving the bar — brings it back. What is off is saved with the picture, taken back
  by Ctrl/⌘+Z, and left out of the export exactly as on screen. The same switches are in Trips' and the Studio's
  Develop sheet.
- Develop: a menu on each set slider and section — right-click, the section's ⋯, or hold its dot or eye on a touch
  screen — with Reset, Hide or Show, Show only and Invert hidden. After a Show only, the same line reads "Show the
  others again" and puts back exactly what was on before.
- Develop: while a setting is off, a pill over the picture names what is off — tap a name to bring it back — with a
  way back from the last Show only or Invert, Invert, and Show all.
- Develop: a mask layer's sliders and curve can be switched off and have the same menu, acting on that layer alone;
  its row in the layer list says what is off.
- Develop: the A/B's before side can show your correction without one section or one slider — pick it on the
  "before ▾" label — to compare side by side what that setting brings. The choice stays as you move through the roll.

### Changed

- Storytelling: choose the stops the series' map names under Sources. Take the trip's stage ends, starts or every
  place, then remove, move or add stops, here or on the same big map as Trips' openers; nearby stops can be drawn as
  one, and the road now runs from your first stop to your last, so a stopover before or after the trip leaves the map.
- The Winnow picker over a long span: a click on a month goes there at once and loads that month first, with a
  spinner on it and the month named on the status line; the scrollbar covers the whole span from the start; requests
  nobody needs any more are cancelled. A new filter, One per burst, keeps the best picture of each burst.
- Choosing a font shows each one in itself: the Storytelling charte and its objects, the Studio's title styles and
  elements, and Trips' Look tab list every face written in it, over a line of your own text, with a search. In
  Storytelling the picture tries the face as you move through the list; Escape puts it back.
- Flight Atlas is now one of the main tools: it has its own card on the home page and among the editors in the tool
  menu, and it is no longer marked experimental.
- Each tool's card on the home page shows a drawing of what the tool does until you have a project, trip, roll or atlas
  of your own; then your latest one takes its place.
- Storytelling carries a « Work in progress » badge on the home page and in the tool menu; hover it to see what is still
  coming.

### Fixed

- Storytelling: a map's route and stops can no longer drift off the land. They move, grow and turn with their map —
  dragging the route moves the whole map — and an offset given to them alone before is dropped.
- Sending exports to a Winnow with an app token no longer ends in « not allowed to do that » after the files arrived:
  an archive is not reconciled, and finals sent by an editor say that linking them needs an admin.
- Exports keep their sound in browsers that cannot encode AAC (Chromium on Linux, for one): the voice, music, ticks
  and effects are then encoded to Opus, in sync with the picture, instead of being left out.
- An export whose sound this browser cannot encode now says it went out without its sound, rather than without its ticks.
- Flight Atlas: the intro and the outro no longer jump. Their lines used to shift each time the next one faded in (the
  title moved up when its second line, then the drone, appeared; the summary moved as its totals and the drone came in),
  and the totals' row could re-flow as it counted. An atlas now starts playing once its fonts, coastline and place names
  are in — a few seconds at most — so the place name no longer pops in as the title, and nothing pauses the intro
  halfway through its fade. The same holds in an exported video.

## [1.6.0] - 2026-10-24 — Zaffre

### Added

- Develop: the A/B divider catches the middle and the two edges as you drag it, with marks along the bottom of the picture
  while you drag; hold ⌥ (Alt) to pass them. Double-click the picture to put the divider back in the middle.

## [1.5.0] - 2026-10-24 — Xanthophyll

### Added

- Develop: press / to turn the A/B divider on and off, in the Develop tool and in the Develop sheet of Trips and the
  Studio — on a computer, and on an iPad or phone with a keyboard.

### Fixed

- Develop: the A/B divider stays where you left it when you move to another picture, so you can page through a roll and
  see each one before and after without placing it again. Opening a picture in the editor still starts on the corrected
  picture.
- Develop: dragging the A/B divider is smooth again — it no longer redraws the picture on every move.

## [1.4.0] - 2026-10-23 — Woad

### Added

- Develop: ↑ and ↓ move to the nearest picture in the row above or below when the band is pulled up into rows,
  stands beside the picture, or the contact sheet is open — rows with nothing to work on are stepped over, and the
  column is kept while you go on.
- Develop on a phone or an iPad with a keyboard: the arrow keys and the editor's other keys work in the contact sheet too,
  as they do on a computer.
- Develop: Delete or Backspace takes the open picture, or every selected one, off the roll — on a computer, and on an
  iPad or phone with a keyboard. A card (a sheet from the bottom on a touch screen) shows what leaves and asks;
  Delete or Enter again removes, Escape keeps, and Ctrl/⌘+Z brings them back.

### Changed

- Develop: moving to another picture leaves the inspector where it was — the same section in view, and the colour
  mixer and the curve on the channel last used — so the same setting is under your hand on the next picture.
- Develop: presets are a list of rows — click one to apply it, read what it does under its name, and see which one the
  open picture wears. Its ⋯ updates it with the open picture, renames, clones or removes it, and a removal can be undone
  for a few seconds. The same list in the Develop sheets of Trips and the Studio.
- Develop on a computer: the settings button is now the rightmost one of the header, after Add.
- Develop on a computer: the zoom level above the picture is plain text with its ▾, like the file it is developed
  from, instead of a box taller than the buttons beside it; a click opens the same zoom menu.

### Fixed

- Develop: a picture just added from Winnow, still showing the instance's thumbnail, can be dragged to another place
  on the roll like any other.
- Develop: dragging pictures in the band pulled up into a grid, or standing beside the picture, now slides the band at
  its edges, so a picture can be carried past the rows on screen, as it already could in the single row.
- The Winnow picker: an unfolded burst shows its frames whole, focus ring included, instead of cut at the top and
  bottom.

## [1.3.0] - 2026-10-22 — Viridian

### Added

- An `llms.txt` at the site's root describes the suite and links every tool, the agent guide and the legal
  notice, so an AI assistant asked about Atelier finds what it is and where each tool lives.

## [1.2.0] - 2026-10-21 — Ultramarine

### Changed

- Develop on a phone: the picture sits on black from edge to edge, under the Dynamic Island too, with no margin or
  rounded card around it, so a photograph is judged against the most contrast the screen has.
- Develop on a phone: the band of pictures now lies on the bottom bar and the editing buttons sit on the band, so no
  strip of picture is lost between them; the header, the band and the zoom button have squarer corners that match the
  buttons they hold.
- Develop on a phone: the band's header is a ruler of the roll, one mark per picture with the open one in red; drag a
  finger along it to travel the roll and lift to open the picture under it. The filter, Select and the contact sheet
  are icons beside it, and the filter in use is named next to the count. A thin frame on the ruler shows which
  pictures the band has on screen.
- Develop: when the open picture leaves the band's view, the band brings it back to the middle instead of the edge,
  so a jump lands with the pictures on both sides of it; stepping between pictures in view leaves the band still.

## [1.1.0] - 2026-10-21 — Tyrian

### Added

- Trips: a ＋ on every Library picture (local or from Winnow) adds it as a new slide of the open piece and keeps the
  Library open, so a day can be gone through picture by picture; the ＋ becomes the slide's number, which takes it
  back on a second press. On a phone the Library's sheet shows the piece growing at its head.
- Trips: a picture looked at large offers **Add as slide N** and **Add and next**, and the `A` key adds it, so a day can
  be paged through and kept one picture at a time.
- Trips: drag a Library picture into a gap of the band under the stage to insert it there as a new slide.
- Trips: **Select** in the Library ticks several pictures, each showing the slide number it will become, and adds them
  in one step — in tick or capture order, at the end or after the open slide, or as one collage of 2 to 9.
- Trips: **Suggest** ticks a few pictures of the day from Winnow's picks, stars and bursts, spread over the day, each
  with the reason it was chosen; nothing is added until you press the verb.
- Trips: the band's `+` opens the **Audition** — the day's pictures one at a time, each drawn cropped to the piece's
  frame and through its look, kept with Add (A, or a swipe up) or passed with Skip, the piece growing at the foot.
- Develop: press and hold the picture still to see it as shot, until you lift — on a phone, a tablet or with a mouse.
  A press that moves is still a swipe to the next picture, and a quick tap still hides the controls. On a touch
  screen the "hold for before" button is gone; a computer keeps it, and the \\ key.
- Develop: drag pictures along the roll or the contact sheet to reorder them (⌥←/→ moves the open one), and sort the
  roll by name, by date, or reversed.
- Develop: each picture's history — its steps and named snapshots — opens from a glyph beside undo and redo (no extra
  tab); a click goes back to one, and ⌘Z undoes it. Undo can step back the whole roll (the default) or only the open
  photo, a choice kept on the device; ⌥⌘Z always steps the open photo, even after a reload, through its saved
  history. A snapshot can be taken of every picture at
  once and brought back in one step.
- Trips and the Studio take a Develop picture's whole edit — its develop, its look (Trips) and its perspective, lens,
  detail, repair, layers and vignette — from a **From Develop** row, and offer an update when it changes in Develop.
- Visits are counted lightly with the author's own Umami, cookie-free: the home page and which tool was opened, never
  a document or a file; a browser that says no (Do Not Track, Global Privacy Control) is never counted.
- A link to Atelier unfurls with its own card in a chat, a feed or a search result, and the site tells crawlers its
  address: a canonical address, a sitemap and a `robots.txt` that allows everyone.
- A legal notice, from the home page's footer: who publishes and hosts Atelier, what stays on your device, which
  requests may leave it and when, how visits are counted — with a switch to stop counting them in this browser — and
  the licence.

### Changed

- Trips: the band's `+` no longer copies the open picture into a new slide; **Duplicate this slide** in ⋯ copies the
  whole slide instead.

- Every slider's orange value line is drawn whole again; it only opens where it would run through the setting's
  name, its reset arrow or its value.
- The home page on a phone opens on the same one-line header as every other screen: the wordmark and a ⋯ with the
  editors, the sources, the theme and GitHub.
- Trips' gallery on a phone drops the masthead too: one header line (the way back to every tool, Trips and its count
  of trips, a ⋯ with New trip, Import and the rest of Atelier).
- The Studio's gallery on a phone drops the masthead too: one header line (the way back to every tool, Studio and its
  count of projects, a ⋯ with New project, Import and the rest of Atelier).
- Develop's gallery on a phone drops the masthead too: one header line (the way back to every tool, Develop and its
  count of rolls, a ⋯ with New roll, Import and the rest of Atelier).
- Trips' overview on a phone drops the masthead too: one header line holds the trip's name over its figures and the jump
  to its longest silence, undo/redo, and a ⋯ with the views, Trip settings and the rest of Atelier. The calendar starts
  a line higher.
- The Studio on a phone gives a clip the screen, as Develop does: no masthead, one header line (back, the project over
  the clip, undo/redo, the save dot, ⋯ with project settings and the rest of Atelier), and the header, the transport and
  the bottom bar float over the stage. A tap on the frame around the picture hides them.
- Trips on a phone gives a piece the screen, as Develop does: no masthead, one header line (back, the piece over its
  day, undo/redo, Export as its glyph, ⋯ with Trip settings and the rest of Atelier), and the header, the band and the
  bottom bar float over the frame's margins. A tap on the paper around the frame hides them; with the Picture or Look
  drawer up they keep their rows.
- Develop: the Auto row no longer wraps onto two or three lines — it is one bar, **Auto** with the names of the
  verbs still on beside it, and a ▾ that opens Tone, Colour, Bands, My own and Pick grey, each a switch on its own line.
- Develop on a phone gives the photograph the screen: no masthead, one header line (back, the roll over the file,
  undo, redo, history, ⋯), and while you browse the header, the band, the verbs and the bottom bar float over the
  picture in frosted paper. A tap on the picture hides them all and another brings them back. With a panel open the
  verbs sit in the panel's head instead of taking a row of their own. The masthead's links (other tools, sources,
  theme, GitHub) and Develop's settings are in the ⋯.
- Develop: the second ⚙ beside A/B is gone — *Apply or reset sections…* is now the last item of the ▾ beside Paste,
  under what ⌘V carries, so the only ⚙ left is Develop's own settings. On a phone the file's name keeps its words and
  its quality chip gives way first.
- Develop: the zoom percentage opens a tidier panel — zoom out, Fit, 1:1 and zoom in, then smooth or pixel-exact drawing past 100 %, as
  icons with the current choice named, a separator, and *Crop to this view* with its shortcut.
- Develop: the gallery lists the rolls kept on a Winnow by a small summary, so it opens without downloading every roll;
  a roll is fetched when you open it.

### Fixed

- On a phone, the Studio's inspector panels no longer slide sideways and cut their left edge after the Develop
  sheet closes.
- On a phone, the Studio's Develop sheet opens over the Grade panel instead of under it.
- On a phone, the Develop sheet's footer gives its message a line of its own above Cancel and Done instead of
  squeezing it into a column one word wide.
- Escape in a menu opened inside a sheet (the Develop sheet's Auto verbs, its file list) closes the menu only; it
  no longer cancels the sheet and its changes with it.
- Winnow thumbnails on a phone no longer go missing at random, in the picker and the Library alike: a tile asks for
  its picture itself when it comes near the screen, treats a request the network dropped as a failure after
  twelve seconds, retries more patiently (a second, three, eight), and one that gave up tries again on a tap, when
  the device comes back online, or when it scrolls back into view.
- Trips: Cancel stops an export at once, whatever the slide in hand was waiting on (a frame, a map tile, the encoder),
  instead of hanging at "Cancelling…"; a slide that stops answering for two minutes is given up and named in the
  closing note while the run moves on; and a second export cannot start over a running one.

- Develop: a roll kept on a Winnow no longer stops saving once it passes the instance's 1 MB document cap. The saved
  copy sheds the finest steps of the making-of histories to fit; this device keeps them all.
- Trips: Virée's vehicle no longer trembles. It stays on the road through each place instead of running past it and
  back, and rounds a hairpin instead of reversing in it. Under a following camera the dashes stay on the ground, the
  place names keep their side, and the map no longer jolts.
- A `.cube` with a damaged row is refused instead of drawing black where that row lands, and a `.cube` written with
  explicit `+` signs is read. Sizes just under a unit read `1.0 MB` rather than `1000 KB`, and a playhead at 0.57 s
  reads `0:00.57`.
- Sources: an instance whose capabilities lack a section no longer breaks the Sources screen, a connection forgotten
  while it was being checked stays forgotten, and checking two instances no longer swaps which one the Library uses.
- Winnow: a clip whose flight log is unreachable comes in without it instead of stopping the whole fetch; a RAW whose
  first head read failed is read again rather than treated as carrying no render for the rest of the visit.
- Develop: an export into a folder whose permission lapsed says so once, instead of reporting 999 files of the same
  name for every picture.
- Trips, Studio and Develop documents kept on a Winnow: a tab closed while saving no longer leaves the document stuck
  on "saving…" for good; an edit made while the instance's copy arrives on opening is kept and offered as a conflict
  instead of vanishing; an edit made during a long save is sent after it; saving resumes when the network comes back;
  and a late save of the previous document no longer marks the open one as changed.
- Develop: moving a roll to another source (Keep on…) keeps its thumbnails, working previews and export marks instead
  of losing them all. Matching exposure onto an untouched picture no longer exports it black.
- Develop: a 16-bit PNG or a resized JPEG of a big picture drawn in bands is no longer smeared.
- Phone sheets in Trips stay at the height you dragged them to when you tap inside them.
- A cancelled H.264 transcode that is retried can be cancelled again; a failed HEIF decoder load no longer keeps its
  memory for the rest of the visit.
- Faster sliders: a develop step no longer re-bakes a look held under 100 % or re-uploads it to the GPU, colour
  grading wheels bake quicker, and downloads and video exports no longer redraw every progress bar hundreds of times a
  second. A RAW exported on a phone is decoded at half size where the whole decode gave no more pixels.
- Studio: a grabbed frame carries the look's grain and halation, as the clip's export does.
- Winnow: a picture whose capture time carries its zone shows and exports the hour where it was taken, not UTC.
- The Winnow picker: in a span of days, filtering by device or type no longer unticks everything.
- Develop: moving the preset book to a Winnow is no longer undone by another open tab, and a capped still export
  sharpens and denoises at the same strength as the stage.

## [1.0.0] - 2026-10-17 — Sepia

The first numbered release: Atelier as it is deployed today.

### Added

- Develop is graded at half size while a slider moves, and whole again once the hand lets go.
- Flight Atlas: an intro before the flights and an outro after them, overlay pieces dragged on the stage, a size for
  every element, a gallery of atlases kept on this device, and an atlas's logs fetched back from Winnow.
- One tab edits a document at a time; another tab shows it read only, with **Edit here**.
- A trip older than the water rule is asked once whether it sails.
- The home page shows the version.

## [0.12.0] - 2026-10-14 — Prussian
<!-- commit: 842fa489647cf8a5e7c073448aa75f9ed336588e -->

### Added

- One Trip settings sheet everywhere, a List view of the trip, the vehicle steered along the road, and a choice of how
  it drives it (the ribbon by default).
- An agent can drive the suite through commands and an MCP bridge: Develop end to end, finding media, Trips, curating
  and batch developing.
- Flight Atlas (experimental): every drone flight on one map, animated; flights and their logs straight from Winnow.
- *My own*: a model of your own editing style, learned on your machine, offered among Develop's Auto verbs.
- The openers' inspector as numbered chapters, and the opener picker as a grid of tiles.

### Changed

- Every slider is one bar across its row, and every small target is grabbed on 44 px under a finger.
- A slide's length is made of parts with an owner: the opener at a pace then a hold, or fixed seconds.

## [0.11.0] - 2026-10-09 — Ochre
<!-- commit: d85ef6f9c774b0e611f940471ff224b80f559814 -->

### Added

- Develop: a settings sheet for the device, everything that can be automatic in one Auto, a swipe to the next picture,
  base tone curves and camera colour profiles for a RAW, and a 16-bit PNG target.
- Map openers: finer OpenStreetMap tiles along the road, a camera that follows, stops that learn their state and can
  be dragged, and grouped nearby places.
- Virée: the trip recap with its counters and summary card, a Renault Trafic and a Zoé, and a fleet of vehicles that
  changes along the road, by boat or ferry on water.
- Vitrine, an opener that shows the vehicle on its own in a place.
- A trip's road from its GPS track or a GPX, a Polarsteps export read in Deduce, and trips, projects, rolls and
  presets cloned from their cards.

### Changed

- Exports keep more of the picture: dithered output, the develop applied per pixel, and the colour a JPEG keeps said
  at its quality.

### Fixed

- Phone layouts no longer move under a finger or leave a ghost band.

## [0.10.0] - 2026-10-03 — Naples
<!-- commit: b3a2080e63e02a25d400cdd2fc4fd1dbfe978e9f -->

### Added

- Develop: clips in a roll, played and switched to the rush; a making-of video replaying a picture's edit steps; the
  roll as a band, a column or a contact sheet; one file choice for the whole roll; masks that can be taken back and
  refined; ⌘C / ⌘V for a whole picture.
- Trips: any slide may hold an opener, a badge, shades and text; a Map view of the overview; places that keep their
  state and codes; a Kadjar and four boats.
- One Winnow picker for the whole suite, and a look picker laid out as a workbench on a desktop.
- The Studio switches a media between its proxy and the capture's files, and takes Trips' shades.

### Changed

- Exports are followed picture by picture, and a press answers under a finger in Develop, Trips and the Studio.

## [0.9.0] - 2026-09-25 — Madder
<!-- commit: 387cca9bc75564d86bba869fcbd0dfb1c28ba7f4 -->

### Added

- Every tool and both lightboxes switch between a capture's files.
- Progress for long work, with a cancel, in one pill.
- Develop: the colour mixer, texture, clarity and dehaze, colour grading, black and white, combined masks, kelvin on a
  RAW, export targets and Lensfun lens profiles.
- Trips: the overview as a calendar of months that works on a phone, a picture's pan and zoom edited as cards, shades
  with a falloff, and the camera credited on the badge.
- A look's strength chosen as it is picked.

### Changed

- The same zoom gestures everywhere.

## [0.8.0] - 2026-09-21 — Lapis
<!-- commit: 4cab4feed11d8d15dde6b30235145d9c89890467 -->

### Added

- The photo editor: a float render core, RAW develop, keystone and lens corrections, adjustment layers and masks,
  subject selection, denoise, sharpen, heal and clone, a loupe, and Ultra HDR JPEG.
- Film simulation, with grain and halation.
- Purchased LUT packs in a private vault, kept on a Winnow.
- A classic crop with borders in Develop, and an export named after the original.
- Deduce a trip's itinerary from where the pictures were, and locate one picture.
- A capture's files under one chip in Develop: the proxy, what the camera delivered and the sensor.

## [0.7.0] - 2026-09-16 — Kermes
<!-- commit: dac5c1800770769974694ac93d55a8fc73f0ea07 -->

### Added

- Trips' openers: Défilé, the Itinerary and Virée, a cartoon Prado driving the trip's map, dressed in a garage.
- Shades over a slide, and collage slides with staggered motion.
- A develop sheet in Trips and the Studio, and Develop, the third editor, with its rolls.
- Undo and redo in the three editors.

## [0.6.0] - 2026-09-12 — Indigo
<!-- commit: 9bb1b164f8e13147fa65ebb5a7034f82db416154 -->

### Added

- Trips and Studio projects kept on a Winnow, a trip seeded from Winnow's timeline, and a piece offered the day's
  pictures from it.
- Trips: the stages on a ruler under the calendar, a trip cover, and a piece editor in four tabs.
- One screen to connect and manage Winnow instances, and a media preview that zooms.
- A shell that works on a phone, and a home-screen icon set.

## [0.5.0] - 2026-09-03 — Gamboge
<!-- commit: e3187e91025a8acbcac765cff5fc976c1e868e11 -->

### Added

- Road Trip: track a journey by day and tell it as decks of slides, with a day badge.
- The Studio takes photos and closes on an outro card.
- Connect a Winnow: browse its media by day or folder, edit on the proxy and deliver from the capture.

## [0.4.0] - 2026-08-22 — Emerald
<!-- commit: 15975d62c22339aa92a76583e41975a9d96b4983 -->

### Added

- The Studio, one editor for grade and overlays: a grade stack, an overlay palette, instruments, an intro, a trim and
  export variants at their own frame rate.
- Space plays and pauses in every tool.

### Removed

- Scopes and Cull, folded into the shared core.

## [0.3.0] - 2026-06-20 — Cobalt
<!-- commit: d9542fc35bc56b5fe7ec15bab0dc2741f2090633 -->

### Added

- Five capture tools: Photo EXIF, Compare A/B, Flight Map, Scopes and Composer, with an MP4 export of the composition.
- An in-browser HEVC to H.264 transcode for clips the browser cannot decode.
- Drone speed and heading derived from the GPS telemetry.

## [0.2.0] - 2026-06-06 — Bistre
<!-- commit: 8e67ddd3d88f576bc91800462d5e82fc8cca2892 -->

### Added

- LUT Studio: real-time colour grading of a video with 3D LUTs.
- Telemetry Overlay: burn the drone's telemetry into an MP4.
- A Triage / Export tool to rate, flag and deliver a shoot.
- A home page and a tool switcher.

## [0.1.0] - 2026-05-31 — Alizarin
<!-- commit: 156d4c3e20fb5ef4a05ac693b47709a78a52e91a -->

### Added

- A DJI flight telemetry viewer: a folder of clips paired with their `.srt` logs, in the Studio Papier look.

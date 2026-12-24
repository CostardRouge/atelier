# Atelier

A local-first **suite of browser tools for your captures** — photo and video,
across devices (DJI, Apple, Sony, …). Everything runs in your browser; files
never leave your machine — no upload, no account, no server.

Today it ships fourteen tools, converging into a few editors:

- **Studio** — the unified editor the suite is converging on. Opens on your
  **projects** (saved compositions with a baked preview); each project keeps
  its overlays, look and layout, remembers which folder its media lives in,
  and reopens in one click. Edit on one stage — overlays, LUT, export —
  **clips and photographs alike**.
- **Trips** — plan and track how a journey gets told. Give a trip its two
  dates and every day of it becomes a cell in a contribution-style grid; the
  holes are the days you have never posted from.
- **Develop** — gather the photographs and clips you mean to develop into a
  **roll**, kept in this browser or on your Winnow; give each its own light,
  colour, look and (a photograph) crop, and export them — from the proxy or the
  original, a clip as an MP4 graded frame by frame.
- **Storytelling** *(work in progress)* — tell a project in a series of short narrated videos. Each
  **post** plays from its own code over a shared charte; its words come from
  your **script**, a file of your own kept in this browser, never in the app;
  add your voice, a music bed and sound effects of your own, and export a
  vertical MP4 whose ending shows the next post's cover.
- **Mosaic** *(work in progress)* — rebuild one picture out of hundreds of
  others from your Winnow, each cell a photo whose colours match, and play
  them as the screen saver that zoomed from picture to picture. Each
  **mosaic** is kept on this device with its pictures' colours, in a gallery
  like the others'.
- **Recap** *(work in progress)* — turn your pictures into recaps to post: a
  month as a calendar of its days, the same day a year, a month and a week ago,
  a week, a grid, a single picture, a photo dump over a carousel, a **Pile**
  — the pictures land one after the other over the title, along a path, then
  leave it alone again, so the film loops —, a **Relay** — each picture fills
  the page and hands it to the next tile by tile, in a wipe, a spiral, a snake
  or one of nine patterns chosen between each two, the last back to the first —,
  a **Peek** — a grid whose tiles blink near the edge to let the next picture
  through, as a carousel of slides that each loop as a video of 8 seconds, or as
  a reel where the tiles end up taking the page —,
  or a **Nest**
  — each picture landing inside the next as the camera pulls back (or dives
  in), on the spot whose colour matches, where you drag it — and turn it, from
  the knob above its outline or *Rotation* (the pull-back then spirals) — or by
  chance, as a rectangle, a circle or a diamond whose edge may fade into the
  picture around it (the shape settles while the camera pulls back). A clip in a Nest plays:
  selected, its slide offers **This clip** — *Whole clip* (stretched into its
  time on screen, the speed said), *Excerpt* (a part dragged on its filmstrip,
  at 0.5×, 1× or 2×) or *Still* (one frame) — and its own *On screen* time.
  *Plays while* says when it moves — as it is *Revealed*, *Held*, *Shrinking*, or
  still running once *Nested* in the next picture, where it loops one level deep —
  and it holds its first or last image the rest of the time, silent
  like every recap clip. *Motion › Frame rate*, on every recap, brings the film down
  to 24, 15, 10 or 5 images a second, and the clips to a rate of their own (the file
  stays at 30 or 60, its images repeated; only a film at 24 is written at 24); *Sort
  by colour* proposes an order in which each picture is close in colour to its
  neighbour — yours beside it, a strength, nothing moved until *Apply*. The recap
  fills itself from your Winnow (or your files) — or takes exactly the pictures
  you tick in the Winnow picker, in the order you ticked them (*Use these N*; a
  dump made *Chosen by me* opens on the picker, then on the folder you used) —
  each picture can be developed
  with Develop's own sheet, and it exports as a Reel with its sound, as PNGs, or
  as a whole carousel.
- **DJI Telemetry** — view DJI drone flight telemetry in sync with the video it
  was captured with.
- **Telemetry Overlay** — place altitude, GPS and exposure readouts anywhere on
  a DJI clip and export an MP4 with the telemetry burned in.
- **Flight Map** — trace a DJI clip's GPS path on a map and scrub the video to
  walk the aircraft along it (the base map is opt-in — see below).
- **Flight Atlas** — draw a set of drone flights on one map
  and animate them together, the way the Perth bus map draws a city's day: a
  faint network of every route, comets for what is in the air, a clock and a
  count in the corner; export it as an MP4 or a PNG. Each **atlas** is kept on
  this device, logs included, in a gallery like Trips', the Studio's and Develop's.
- **Composer** — combine a clip, its flight map and a draggable telemetry
  readout into one framed composition (aspect, layout, LUT), preview it live,
  and export it to MP4.
- **Photo EXIF** — inspect a photo's metadata (camera, lens, the full exposure
  triplet and GPS location) read straight from the file — the photo counterpart
  to Telemetry.
- **Compare A/B** — lay any two photos or clips under a draggable before/after
  divider, with synced playback when both are clips.
- **LUT Studio** — preview and batch-apply `.cube` colour LUTs to your footage in
  real time, with a before/after wipe.

The **home page** lists the seven editors by name. Beside each name is what this
browser last made there: the last projects' previews, the last trip's days, the
last roll's first pictures, an atlas, the series' covers, the last mosaics and
recaps, or a drawing of the tool until something exists. The smaller tools are on
the line of the editor they go with (LUT Studio, Compare A/B and Photo EXIF beside
Develop; Telemetry Overlay and Composer beside the Studio; Flight Map and DJI
Telemetry beside the Flight Atlas). A line opens the tool's gallery, never a
document.

> **The network exceptions.** Everything above runs offline and uploads
> nothing — no file, no photograph, no position ever leaves the machine. Three
> *optional* features can make a request, all off by default and all stated
> where you turn them on:
>
> - The **base map** under a flight path, in the Flight Map, the Composer and
>   the Flight Atlas, under the map Trips' openers pick their stops on, and under a trip's map
>   view (whose own coastline ships with the app): turning it on
>   fetches map tiles from OpenStreetMap, which reveals the viewed area to that
>   tile server. The flight path, the stops, the legs and the towns always draw locally;
>   the choice is never remembered past the tab. The same tiles can also be
>   drawn **into** an Itinerary or a Virée, in Trips or at the head of a recap — in the preview and in the
>   exported file, credited «© OpenStreetMap contributors» as the licence
>   requires — when a piece asks for them and this device has said yes: the
>   yes is kept on the device, never in the trip, so a trip opened elsewhere
>   fetches nothing until that device says yes too. Tiles fetched that way
>   are kept on the device for a month (at most 256 MB, 64 MB on a phone), so
>   a second export asks the server nothing; taking the yes back forgets
>   them, and the background row has a *Forget them* button.
>   Storytelling's maps can be drawn over the same tiles too, when the
>   series asks for them under *Maps* and this device has said yes —
>   credited on the map's frames alone.
> - The **place search** in Trips: looking a stage's place up sends *the words
>   you type* to OpenStreetMap's Nominatim service, and gets a name, a
>   structured address (the county, the state and its code, the country) and
>   coordinates back. Every place can be typed by hand instead, so the
>   feature is a convenience and never a requirement.
> - **Lens profiles** in Develop: looking a lens up fetches the Lensfun
>   database's file for your camera's maker from GitHub
>   (`raw.githubusercontent.com`) — and, only when the lens is not there, the
>   independent lens makers' files for that kind of body. Nothing about your
>   pictures is sent; the request says only which maker's file is wanted. The
>   answer is kept on your device, so each lens is looked up once, and the
>   database itself never ships with the app.
>
> Naming a place from *coordinates* is deliberately **not** one of them: the
> city index Trips names a deduced leg from ships with the app (see "Working
> the itinerary out"), so the position of your photographs is never sent
> anywhere for a name.
>
> A third kind of request exists only once you have connected a **Winnow**
> instance of your own (see "Sources" under the Studio): media is fetched from
> it, a trip or a project can be kept on it, a **LUT pack's looks** are
> fetched from it the first time a picture asks for one, and a roll tells it
> which hand-off it became and which of its media it holds (so Winnow's
> "In Atelier" list links back) — all under your account there. Nothing is
> sent to a server you did not name yourself.
>
> The author's own **storage** works the same way once he signs in with
> **Sésame** on `#/sources` (the passkey sign-in of his apps, by invitation).
> A visitor never sees that sign-in: its *Account* row shows only on a device
> already signed in, or that opened `#/sources?owner` once (remembered until
> *Forget this device as owner*) — the page shows the rest of the world what
> anyone can connect: a Winnow, a Postiz, an agent. Signed in, every gallery then
> offers it beside this browser and your Winnow, a document moves there with
> the gallery's *Keep on* and reopens on any device signed in — the document
> only, never a photo or a clip. Signed out, nothing is asked of it. Opening
> `#/sources` signed in also keeps your **connections** there: the addresses of
> your Winnows and your Postiz, with the account, collaborator and rhythm you
> chose — so another device lists them without typing an address. A token or
> an API key is never sent: each device signs in to a Winnow itself, and signs
> in to the Postiz once. The author's Winnow needs no second sign-in: signed
> in with Sésame, it appears on Sources by itself, and Atelier trades a token
> made for it for Winnow's own session the first time Winnow answers « signed
> out » (`SESAME_RESOURCE` in Winnow;
> `VITE_WINNOW_URL` names another instance at build). Forgetting one stops it from being offered to a new
> device; it does not disconnect the devices that already have it. *Sign out*
> closes Sésame's sign-in too, on its own page, so the next sign-in asks for
> the passkey again; the Winnow session it opened stays Winnow's.
>
> The same holds for a **Postiz** of your own, connected on `#/sources` by
> signing in to it — *Connect Postiz* registers Atelier with that Postiz,
> opens its own page where you allow Atelier, and comes back with an access
> kept in this browser (revoked in Postiz's Settings, dropped by *Forget*); an
> API key pasted instead works the same. A Postiz allows no other site by
> itself: its proxy must answer this site's origin on `/api/oauth/` and
> `/api/public/` (CORS). Only when you press *Schedule* in a recap's
> *Export* tab (or an agent you drive does), Recap sends that Postiz the files
> it just rendered and the posts to schedule on the accounts you ticked
> (Instagram, TikTok, YouTube, Bluesky, Threads, X), and it reads back the
> posts it planned for the gallery's *Planned* section. Postiz then publishes
> through each network's own API. When you search a network's **music** in
> *Publish › Sound*, the search goes through your Postiz, and the covers and
> the track you listen to are loaded straight from that network's servers
> (Meta's, for Instagram): only when you open the picker or press ▶, and
> nothing of a track is kept on your device or put in a file Recap makes.
>
> One more connection never leaves your computer: the **agent bridge** (see
> "Driving Atelier from an agent"). Once you click *Connect* on `#/sources`,
> the tab talks to `127.0.0.1` alone, to a program you started yourself — and
> an agent's export is handed to that program, which writes it into the folder
> you started it with.
>
> And one request that is not about your files at all: **visits are counted**,
> lightly, with [Umami](https://umami.is) on the author's own server
> (`insight.steevepommier.com`) — the home page's view and which tool was
> opened, nothing else: never a document, a route inside a tool, a file name
> or a position, and no cookie. A browser that says no (Do Not Track, Global
> Privacy Control) is never counted, and the switch on the legal notice
> (`#/legal`, from the home page's footer — it says all of this in one place,
> the requests above included) stops counting in this browser, by writing
> Umami's own `localStorage["umami.disabled"]`; only the two deployed hosts are counted
> (a fork or a local build never is), and a build with an empty
> `VITE_UMAMI_WEBSITE_ID` makes no such request at all.

Tools that consume the same kinds of files (photos, videos, DJI clips) share a
single **asset library**: import a folder once and switch tools freely — each
tool sees the subset it can use. A clip with a flight log also shows, over its
thumbnail, the rate the camera **shot** at (`120 FPS`) and a `4× SLOW` marker
when the file was conformed — read from both ends of the `.srt`, a few kilobytes,
never from the video.

The suite is a tiny shell (`src/app/`) plus self-contained tools (`src/tools/*`)
that share a generic core (`src/shared/*`). The masthead nav and the routes both
derive from one **tool registry** (`src/app/tools.tsx`), so adding a tool is a
single registry entry plus its component. Navigation is hash-based
(`#/telemetry`, `#/lut`), which deep-links cleanly on static hosting.

## Studio tool

The destination of the whole suite: one editor instead of eight pages.

**Projects first.** `#/studio/home` is a gallery of saved projects — thumbnail
(baked at save time, so nothing decodes), aspect, duration, element and file
counts. The whole card opens the project; its other verbs (clone, use as
template, move to another source, delete) sit behind a ⋯ menu, with a dashed tile at
the end of the grid that creates a project or takes a dropped settings file.
Creating one goes through a small intro modal (name, destination
aspect, start-from-template, optional media folder). Everything you do in the
editor autosaves to IndexedDB, but **media is never copied**: a project stores
the folder's *handle* plus each file's name/size/mtime. Reopening re-lists the
folder after one permission click and reconciles it — found / changed /
missing — and missing media never blocks editing (a banner offers a re-point).
On browsers without the File System Access API (Firefox, Safari) the handle
can't persist, so reopening falls back to the same banner. A project is also a
template: "Use as template" duplicates its portable half (overlays, look,
guides, settings) with no media binding. **Clone…** is the other copy: the
whole project, trims, developments and clip list included, pointing at the same
footage folder, kept here or on a connected instance. The sheet proposes the
first free name in the chosen place (`Vol du soir` → `Vol du soir (2)`, no
suffix where the name is free), you can type another, and a status line then
offers Open and Undo. On a phone the gallery has no masthead: one header line
holds the way back to every tool, Studio and its count of projects, and a ⋯
with New project, Import and the rest of Atelier.

**On a phone the clip has the screen.** With a clip open there is no
`Atelier / Studio` masthead: one header line holds the way back, the project's
name over the clip (its switcher and its menu of the capture's files), undo,
redo, the save dot and a ⋯ with the project's settings and the rest of
Atelier. The header, the transport and the bottom bar float over the stage in
frosted paper, and **a tap on the dark frame around the picture hides them
all** (a tap on the picture is the overlay's, as ever). The inspector's five
tabs still rise as sheets from the bottom bar.

**Settings travel as a file.** Project settings (the ⚙ chip in the project
bar) has an *Import / export* section: **Export settings** downloads
`<project>.atelier.json` — that same portable half, custom `.cube` text
inlined so a shared grade lands identically — and **Import a file…** replaces
the open project's settings with a file's, behind a confirmation (the media
and the project name stay put). From the gallery, **Import a project file**
creates a *new* project instead, which is what you want for a preset someone
sent you. Nothing bound to a machine is written: no folder handle, no media
list, no thumbnail. An older file is migrated on read; a file from a newer
version of Atelier is refused rather than half-read.

**A house style for new projects.** On the dev server only (`npm run dev`),
project settings end on a **House style** section that writes the open
project's look — overlays, guides, title style, intro, closing card, grade and
export matrix — to `src/shared/projects/house-style.json`. Commit that file and
every new project created *without* a template starts from it, on the deployed
site too (the modal's "Start from" then reads **House style** instead of
**Blank**); **Back to the factory look** deletes it. It never carries the
format (chosen when creating), the capture-time shift, the cadence, the export
file name or the media, never what Trips sent into the project (its hook and
closing card), and never an uploaded LUT. Existing projects, imported project
files, duplicates and the projects Trips creates around a clip are left alone.
It is the Studio twin of Trips' house style, below, and shares its dev-server
writer.

**The editor.** Pick a clip, place overlay elements on the canvas stage (drag
to position, anchors keep edge pinning), grade through a `.cube` LUT, scrub
with the shared transport. The inspector is tabbed (Overlay / Style / Grade /
Info / Export); tools run edge-to-edge so a landscape clip finally gets the
width it needs. The whole suite has a **light and a dark theme**, chosen with
the button in the masthead (a monitor follows the system, a sun and a moon
are yours); the dark one is the same paper at night. **The editor sits in a
darkroom**: while a project is open the
paper gives way to hue-less grey around the picture, because a warm surround
biases the eye's reading of a grade. The galleries and the rest of the suite
keep the paper. Clips **without** an `.srt` are accepted: telemetry fields
read “—”, free text and the grade still work. Stepping to the next clip with
‹ › hands playback over rather than stopping it: if you were watching, the
next one picks up as soon as it is ready.

**Which file is on the stage.** A clip or a photo fetched from a Winnow opens
on its **proxy** — a 720p H.264, a 2048 px WebP: light, quick to scrub,
decodable everywhere. A chip beside the media's name says so (`Proxy ▾`), and
its menu lists the capture's other files with their pixels and weight — the
rush itself behind a clip, the camera's JPEG behind a still, and the render
inside a RAW the instance paired with it — the same list as Develop's — and,
for a photo whose file or original is a camera RAW, its **sensor**: decoded in
your browser by Develop's engine, with the file's lens shading and warp
corrected, drawn on the stage and delivered by the export at up to 4096 px. A
DNG is drawn as its own file asks — the exposure it states, its tone curve (the
default one where it has none), colour following the contrast — which is what
a Mac or Lightroom draw from the same file. A
drone DNG of yours opens on its sensor by itself (its own render is 960 × 540);
a Winnow picture only when you pick it, since its original is downloaded once
for the session. Pick one and it is fetched (the chip shows `↓` and the proxy stays
up meanwhile), kept for the session, and put on the stage at its own
resolution, the playhead and the trim where they were; the chip then names its
type (`MP4`, `JPEG`, `DNG render`). The choice is remembered per media in the
project, so reopening it brings the same file back, and the export delivers
from the file on the stage without fetching it again — *Render from the proxy*
still means the proxy. A rush this browser cannot decode (often HEVC) says so,
with **Back to the proxy** beside the transcode. Picking the proxy again stops
a download still on its way.

**Photographs are edited on the same stage.** A photo is not a second kind of
project: it is a media a project can hold beside its clips, so a rush and a
frame you shot the same afternoon sit under the same ‹ › and share the same
overlays, look and export matrix. What a still does not have, it does not
pretend to have — no transport, no trim, no cadence, no speed, no shutter
button (the export *is* the still); what stays is the A/B wipe, which is how a
grade gets judged. **The exposure readouts come alive**: a photo's EXIF is read
as the one telemetry cue it is worth, so ISO, shutter, aperture, exposure
compensation, focal length, GPS position, altitude and the capture clock/date
draw over a photograph exactly as they draw over a clip — and what a
photograph cannot answer (ground speed, vertical speed, heading, relative
altitude) reads “—” rather than being invented. Timing has nothing to bite on
over one instant, so the deck is drawn **settled**: every element where and how
it comes to rest, no entrances half-played. Export writes JPEGs through the
same variant rows — reframed, capped, overlays in or out
(`IMG_8801-4x5-1080p.jpg`) — with the cadence and speed controls simply gone.
A RAW file is kept in the library with the render its camera wrote inside it
as its cover and its sensor's pixels as its size; one that carries no render
says so in words, pointing at the JPEG or TIFF your developer can produce.
Where a RAW and its sidecar JPEG share a name, the pair is one photo and the
decodable half is the one you see, whichever the folder happened to list first. The row
still names both — `JPEG + DNG`, and a `+DNG` chip on the cover — so a RAW
added beside its JPEG is visibly there, and Develop opens it as the sensor.

**Trim.** The scrub bar carries two handles: everything before the in point
and after the out point greys out, and the playhead can only travel between
them. Whatever you drag, the picture follows it — grab a handle and you watch
the frame you are cutting on, not the one you left the playhead at. The push
works both ways: a handle dragged past the playhead carries it, and the
playhead dragged into a handle carries the handle outwards, so a tight range
widens without letting go. (Clicking in the greyed-out zone only lands on the
nearest kept frame; nothing is re-cut unless you drag through it.) The handles
are grabbed on the rail, the playhead by its head below — two bands, because
the two sit on top of each other constantly and neither must ever become
ungrabbable. The handles never cross (they stop one frame from each other).
Playback stops on the out point; press play there and it replays from the in
point, or turn on the loop (`L`) to loop the range. `I` and `O` cut at the playhead,
`Shift+I` / `Shift+O` put a handle back on the clip's own end, and a focused
handle steps by a frame with ← → (a second with Shift). Cut, the range is
said where the duration was (`0:00.8 → 0:02.2 · 1.4 s`) with a ↺ that gives
the whole clip back.

**The transport is one row**: Play, the time, the trim rail, then a speaker,
the loop, the preview speed, A/B, the capture and ⌨. The speaker plays the
clip's own sound on the stage (`M`; off by default, a choice of this device,
its volume under the speaker on hover); the stage was always silent before.
Every key and gesture is in a sheet behind ⌨, `?` or `H` rather than spelled
under the rail. On a phone the row keeps Play, the time, the rail and the
speaker, and a ⋯ holds the rest.
The range is what exports: every
variant is encoded from the in point, audio included, with the file starting at
zero — the overlays still read the *source* timeline, so telemetry and the
capture clock stay attached to the right frames. Each clip keeps **its own**
range, in the project and across clip switches, which is what lets you cut
several clips of one flight and export them one by one to assemble elsewhere. A
project reopened against different footage of the same name starts from the
whole clip rather than applying someone else's in/out points.

**The grade is a stack.** Add several looks and they apply in order, top to
bottom — each with its own strength (0–300%) and an on/off switch for
instant A/B, reordered with ↑/↓. The stack **bakes into a single LUT**
(each layer resampled through the previous one, the way an NLE flattens a
node graph), so the preview, the stills and every export variant still grade
through one shader pass.

**Film stocks: a look generated from an emulsion, not read from a file.** The
same picker offers six **FILM** stocks beside the vendor LUTs — *Reversal ·
vivid*, *Reversal · neutral*, *Negative · portrait*, *Negative · consumer*,
*Cross-process*, *Monochrome · panchromatic* — named by emulsion class rather
than by a brand, because each is a documented physical shape and not a claim
about someone's film. A stock is a layer like any other (strength, bypass,
order, house style, the `.atelier.json` and `.roadtrip.json` files), and its
cube is generated from a small model of the emulsion: per-channel
characteristic curves in stops (toe, straight line, shoulder — a different
shape per channel is the crossover, cool shadows under warm highlights), the
dye layers' overlap, coupler inhibition (a saturated colour melts toward
neutral instead of clipping — the thing a saturation slider cannot do), a
paper stage for the negatives, and dye saturation. Every stock keeps mid grey
exactly where it was, so picking one never changes exposure. Its dials are
live under the layer — pick a stock, then adjust coupling, rolloff, dye, the
print and the three curves — and the layer says when it has departed from its
stock. **Put it after a conversion LUT**: an emulsion applied to log footage is
nonsense, and the stack's order is yours. Grain and halation are not here yet:
they are spatial, not colour, and they arrive with the photo editor's render
core (`docs/film-simulation.md`).

**Develop: the media's own correction, before the look.** The Grade tab opens
on one settled row — `As shot`, or `+0.7 EV · highlights −40` — and
**Develop…** opens the same sheet Trips uses over the active photo *or clip*:
exposure in stops, brightness, contrast, highlights, shadows, whites, blacks,
temperature, tint, saturation, vibrance, with the grade stack underneath and a
wipe to the untouched frame, which **A/B** in the sheet's header turns on and
off (one choice for every Develop screen, remembered by the browser; turned on,
it opens on the middle). With **A/B** off, the picture at its fitted size
**swipes** to the project's media before or after it, as in the Develop tool —
a drag, a flick, a sideways trackpad sweep, or ← / → — and a page **writes**
this media's numbers first, as Done would; the list's two ends resist. Two
**arrows** on the picture's edges page too, A/B on or off. A clip
opens on the frame under the playhead and
**plays there**: ▶ or Space runs it graded while the sliders move, the bar
under it scrubs, the histogram and Auto read the frame it stops on, and where
it is paused is written nowhere — the Studio's own playhead stays put. The
correction bakes as the **first** stage of the same single LUT, so the stage,
the still export, every video variant and the frame grab all carry it. It is
kept **per media** in the project, keyed like the trims and guarded by the
file's content hash (a develop set on one file is not restored onto a
same-named other), follows a rename with them, and never enters
`.atelier.json` — a template is from no picture. **Copy** and **Paste** in the
sheet's header carry one set of numbers for the session, shared with Trips'
sheet, and **Apply to N other media** writes the same numbers onto every other
photo and clip of the project, each under its own hash, while Done writes the
one in hand. **Presets** are the same personal book as in Trips (below).

**From Develop** works here as in Trips: a roll holding the media with work on
it is named under the correction, and **Use** takes its develop and its
perspective, lens, detail, repair, layers and vignette — drawn over a
photograph by the stage and the still export. The look stays in Develop,
since the Studio's is the whole project's; the edit is kept with the media's
correction, under the same hash.

**Output transform.** Conversion LUTs (D-Log→709, Apple Log→709, S-Log→709)
are authored for a Rec.709 reference display — BT.1886, gamma 2.4, a dark
grading suite. A browser shows roughly gamma 2.2, so those looks arrive
lighter and flatter than intended: the error is ~+59% at code 0.1 and 0% at
both ends, which reads as milky, lifted blacks rather than a brighter image.
Pick **Rec.709 2.4 → sRGB** at the foot of the Grade tab and the grade is
re-encoded for the screen it will actually be watched on. Rec.709 and sRGB
share primaries, so only the curve changes — no gamut conversion is involved.
It defaults to **None**, so nothing you already made re-grades itself, and
`sRGB → Rec.709 2.4` goes the other way for a calibrated TV. It is a
*delivery* stage, always last, baked into the same single LUT. Note this is
tonal, not spatial: it restores contrast, it does not sharpen.

**Interpolation.** A 33³ cube holds 35,937 points; an 8-bit image holds 16.7
million colours, so nearly every pixel is interpolated between lattice points.
**Trilinear** averages all 8 corners of the enclosing cell — including the two
on the far diagonal, which have nothing to do with the colour at hand, so an
asymmetric look can tint greys the LUT leaves neutral. **Tetrahedral** (the
default, as in Resolve) splits the cell into 6 tetrahedra that all share the
neutral axis, and reads the 4 corners that matter. Measured on the shipped
cubes, the grey tint trilinear invents drops from 2.59 to 0.01 code values on
Apple Log→709; off the neutral axis the two can differ by up to 29 codes.
Toggle it in the Grade tab and watch a sky or a gradient — that is where it
shows. It is used by both the bake and the shader, so the preview and the
export never disagree.

**Nothing burns that a slider did not send past the picture's own top.** The
tone sliders — exposure, contrast, highlights, shadows, whites, blacks — used
to clip: contrast +100 made everything above 80 % white, exposure +1 burned
half the picture, and *highlights −100* darkened a sky's three-quarter tones
while leaving its brightest tenth where it was, which read as a burned hole
ringed by the recovery. Since 2026-10-05 the curve works on a luminance scale
that **continues above white** — a logarithm of the stops a RAW's sensor kept
past the displayed white — and ends in a **shoulder**: wherever the sliders
push the displayed white past white, the top of the range is compressed into
it by a smooth cubic that reaches white at zero slope, so a near-white keeps
its order and its detail instead of flattening; a **toe** does the same at
black for a contrast or a blacks slider that used to crush. *Highlights* now
reaches white itself, and on a RAW it is **recovery**: −100 brings the whole
headroom under white with its detail, −50 brings one stop of two. The rolloff
reaches two stops; what is pushed further is a burn, and the clipping view
(**J**) says so. Where a channel still cannot be shown, the pixel keeps its
**hue** whatever happens — a per-channel clip turned a warm highlight yellow,
then white — and trades between its colour and its brightness: a saturated
colour just past white stays its colour and gives up a little brightness, a
colour far past white or close to grey goes to white, and a ramp of one colour
through the clip never darkens on its way there. A picture whose sliders push
nothing past white is bit-identical to before; one with highlights set will
render a touch differently at its top, on purpose.

**A slider step redraws only what it moved.** The stage's render is a chain
of passes — the camera's shading, the repairs, the denoise and defringe, the
develop and the look, the lens and the perspective, the layers, the sharpen,
the vignette — and until 2026-10-06 every step of every slider drew all of it
again, on the stage and on the histogram's small copy. The chain now keeps the
output of the last pass that did not change between two renders and resumes
from there: a drag of the exposure draws the develop and what follows, never
the denoise before it; a sharpen drag draws the sharpen and the vignette; a
blink of a mask draws itself alone. The picture is the same to the bit as a
whole render — the gate holds it so — and the one texture it costs is kept
only for an interactive stage, never for an export or a thumbnail, and never
past a phone's stage size.

**Under the hand, the stage is drawn at half size.** While a pointer is held
(a slider's drag, a pinch, a brush) or a wheel turns, each step grades the
picture at half the stage's size through a second grader and draws it up — a
quarter of the pixels a step — and the moment the hand lets go the stage is
graded whole again. A single change — a click on Auto, a preset, a tap — is
drawn whole at once. The histogram reads at most every 400 ms during a drag
and once the steps stop. The export, the histogram, the thumbnails and the
crop's stage never see a half picture, and a stage under 1200 px stays whole.

**The develop is not in the cube.** A correction's white balance, exposure,
tone curve, luma and channel curves, saturation and vibrance — everything up to
the colour mixer — runs **per pixel**, before the lattice, in the shader and in
every CPU bake alike. It was baked into the cube until 2026-10-05, and
measured: on a RAW with its shadows lifted (+1.5 EV, shadows +80, blacks +30, a
steep curve, a metered gain of ×4) the baked develop was up to 42 codes off the
true maths in dark saturated pixels, 26 on a JPEG through 33³, 9 even for a
mild correction under a conversion look — because the whole displayed picture
below code 8 sits in the FIRST cell of the lattice at that gain, and the tone
stage bends hardest exactly there. The per-pixel head costs a few table reads;
what stays in the cube — the mixer, black and white, the grading wheels, every
look, the output transform — is smooth and interpolates well, and a look under
a develop now keeps its own lattice exactly instead of being resampled.

The stage, element model and
export come from the shared overlay engine (`src/shared/overlay/`) — the same
renderer draws the preview and the export, so what you place is exactly what
burns in. An **A/B** toggle on the transport wipes original against composed
(draggable divider, editor-only), a **camera** button beside it saves the
frame under the playhead as a JPEG with the look and overlays burned in at
source resolution; the **Info** tab reads the clip's facts and the live
telemetry at the playhead; **project settings** (name, format) stay editable
from the project bar, DaVinci-style. Beyond telemetry fields and free text,
the overlay kit holds a heading arrow (with an optional compass ring),
**viewfinder brackets** for the frame's corners, and **clock/date** fields
read out of the flight log.

**The introduction.** A social cut lives or dies on its first second, so the
Overlay tab opens on an **Intro** row: a hook title, a subtitle, a typed-out
question, and an invitation to **turn the phone** for footage you would rather
show in landscape. They are ordinary overlay elements — same fonts, same style
theme, same dragging — placed in a **scene**: one shared window they all live
in, and leave together. Inside it each element carries its own offset, so a
subtitle can land half a second after the title; move the scene and the whole
stagger moves with it — or let the scene **cascade** its elements by where
they sit (top to bottom, from the centre, the largest first, shuffled with a
kept seed), added to each one's own offset. The scene can lay a **veil** over the picture (colour,
strength, fade) so a title reads over any rush, and **shades** of its own —
the same gradients as in Trips, arriving and leaving with the scene over their
own fade — and can **hold the rest of the
deck back** while it plays, fading the telemetry HUD in when it ends — the HUD
"boots up" after the hook.

**Shades over the whole clip.** The Overlay tab's **Shades** are Trips' shades,
with the same controls: up to four gradients, each coming from an edge, a
corner, or in the centre a radial or a band, with its own colour, strength,
reach, **core**, **falloff** and **invert** — a corner darkened under the
readouts, a sky under a title that stays. They sit under every element and
under the intro's veil, for as long as the footage runs, on a photograph as on
a clip; a clean variant leaves them out with the overlays. A band or a radial
is moved with its sliders or by **Place on the picture**: press or drag where
it should sit, on the clip's shades and the intro's alike. They travel in the
project file and the house style like the intro. A Trips shade can follow its
badge; nothing in the Studio is a badge, so that option is not offered here.

Every element, intro or not, can now be given a **window** (appears at, disappears
at — both settable from the playhead) and an **entrance and exit**: fade, slide
in four directions, scale, typewriter or wipe, each with its own duration and
curve. It can **blend** with the footage under it (multiply, screen, overlay,
soft light, difference, luminosity), and a text or a readout can **mask** it —
the picture seen only through the letters, or the letters cut out of it. Windows count from the clip's **in point**, so trimming the head never
eats the intro that plays over it. While you are editing an element that is not
on screen at the playhead, it stays drawn as a ghost so it can still be selected
and dragged. The phone pictogram is drawn into the video like everything else —
an export is a flat file, so the tipping gesture *is* the instruction.

**The outro.** The other end of the piece: a project can close on an **outro
card** — a flat ground carrying lines of text and, if you give it a link, a
locally-encoded QR code — that the export keeps encoding for a few seconds
**after the footage's last frame**. Appended, never laid over the picture: the
footage keeps every one of its frames, the audio simply ends with it and the
card plays silent, which is what an outro is on every platform. The card
recomposes for each variant's frame like every overlay, and it rides only the
variants that carry the overlays — a clean master stays clean. The stage
cannot scrub past the clip, so the Overlay tab's Outro row carries its own
preview, painted by the very renderer the export uses; edit the lines, the
hold, the ground and the QR link there. (Trips fills this slot with the
trip's call to action when it briefs a project — see the bridge below.)

**The instruments.** A **heading tape** — the cockpit ribbon: a slice of the
compass sliding under a fixed sight, ticks dissolving into the image at both
ends, letters on N/E/S/W. Nearly everything is a knob: width, visible span,
which degrees get ticks and which get labels, tick height, edge fade, opacity,
sight colour and mark, where the "247° WSW" reading sits, baseline rule on or
off. With no heading (hovering, or a clip without telemetry) the scale simply
isn't drawn — a tape frozen on an invented bearing would be a lie. Alongside
it, a **battery gauge**: cell, fill, low-charge alarm colour and threshold,
caption placement. Note that DJI's per-frame `.srt` carries **no battery
level** — the Mini 4 Pro included — so the gauge takes an authored value by
default, and can be pointed at a telemetry key for firmware that does write
one. It never invents a level: with nothing to read it draws empty. Speeds
read in **m/s, km/h or mph**.

**Slow motion and time-lapse.** A conformed clip plays at a speed the camera
never shot at: a hundred and twenty frames a second laid down at thirty makes
one second of flight last four seconds of file. Every speed rebuilt from the
log is a distance over a time, so on that clip the ground speed would read a
quarter of the truth — and a hyperlapse would read many times too much. The
studio measures the real cadence from the log's own capture timestamps and
corrects the rates; the **Info** tab states what it found (`120 → 30 fps ·
4× slow motion`), and project settings let you override it by hand for footage
whose log says nothing. Only rates move: a heading is a direction and survives
any conform, and the clock badges keep reading the capture time — which is why
they tick slowly on a ralenti, and that part is true. The container cannot
help here: a conformed file honestly declares the rate it *plays* at, and the
rate it was shot at is written nowhere in the mp4.

**Why the heading stutters, and what to do about it.** The flight log has no
compass and no yaw: the heading is *course over ground*, rebuilt from GPS
fixes about a second apart. So it steps (the GPS is slower than the video),
and it disappears whenever horizontal travel falls below a metre — hovering,
creeping, or yawing on the spot, where the nose turns but the ground track
doesn't. Both heading instruments therefore carry a **smoothing** control: a
window of readings averaged as directions rather than numbers (350° and 10°
average to North, not South), which eases the steps *and* bridges the short
gaps. When the reading really is gone you choose what happens — hold the last
bearing while it fades out (the default), hold it plainly for a set time, or
drop to the no-data state at once. The smoothing is a pure function of the cue
list and the playhead, never an accumulator over rendered frames, so the export
burns in exactly what the preview showed.

**And why they start blank — "value from the start".** Speed, vertical speed
and heading are not read from the log, they are *measured* between two GPS
fixes about a second apart. The clip's first second therefore has nothing
behind it to measure: the readouts, the arrow and the tape sit on `—` exactly
where a social cut begins. Those elements carry a **Value from the start**
switch, on by default, which fills that hole with the same window measured
*forward* — the reading the instrument is about to have, one second early.
It is a real measurement of the coming second, never an extrapolation: an
aircraft that does not move still shows nothing, and a value the look-back can
measure is never covered by the one ahead. Turn the switch off for the strictly
backward-looking reading. It only ever applies to the opening window — a gap in
the middle of a clip belongs to the gap behaviour above, since carrying a
bearing backwards there would announce a turn before it happens.

**Playback speed.** The transport carries a speed picker (0.25× to 4×) that
changes **only what you are watching** — no readout moves with it, and the
export has its own delivered speed. On a conformed clip it also offers
`real (4×)`, which plays a 4× ralenti back at the pace it was flown; that option
follows the clip, so it stays right when you step to another one.

**Keyboard.** `Space` plays and pauses the clip — here and in Grade, Compare,
Composer and the legacy Overlay, all of which share one transport — and
`Delete` (or `Backspace`) removes the selected overlay element. Both stand
down while you're typing in a field, and space is left alone whenever the
focused element already answers to it (a button, a slider, a `<video>` with
its own controls), so it never fires twice.

**Undo and redo.** Two arrows sit at the top of the editor, next to the save
state, and `⌘Z` / `⇧⌘Z` (`Ctrl+Z` / `Ctrl+Y` elsewhere) do the same from the
keyboard. A step covers the composition — the elements, the guides, the style,
the intro and the closing card, the name and the format, the trims, the
develops, the export settings and the grade — and never what you are merely
*looking at*: switching media is not an edit, and neither is the preview speed.
A run of small changes made together (dragging a slider, typing a name) steps
back as one, and inside a text field `⌘Z` stays the browser's own undo of the
letters you are typing. Fifty steps are kept while the project is open; undoing
is itself an edit, so it saves — and syncs — like any other. Trips and Develop
carry the same pair, over the trip and over the roll.

**Finding your way in a long deck.** The element list folds away behind a
header carrying the count, and even open it is capped and scrolls on its own
rather than pushing the style panel off the bottom. Selecting an element —
from the list or by clicking it on the frame — scrolls its settings into
view, and keeps the matching row visible in the list.

**Reading the clock.** Clock, date and timestamp elements each choose how they
read: 24-hour or 12-hour, AM/PM shown or not, seconds and milliseconds on or
off, and a date in ISO, `30/05/2026`, `05/30/2026`, `30 May 2026`,
`May 30, 2026` or `Sat 30 May 2026`. There is deliberately **no timezone
picker**: the flight log records a bare wall-clock reading with no offset and
no zone name — whatever the aircraft's clock said — so converting it would mean
guessing where it came from, and a dropdown would be false precision. What the
project settings offer instead is a **correction**: hours, minutes (the
half- and quarter-hour zones are real) and whole days, applied to the footage
once so every time element moves together and none can contradict another. It
rolls the date across midnight rather than wrapping the hour.

**Adding is a palette, not a dropdown.** Everything you can drop on the frame
sits in a foldable grid — Flight, Camera, Time, Shapes — and each cell
previews *what it will actually add*: the live value at the playhead, in the
project's title style, on a dark stage. No telemetry in the clip? The cell
shows the label alone rather than a made-up number. A cell already on the
frame is marked, never blocked. The starter deck is an offer when the frame is
empty and a confirmed **Reset deck** once it isn't — it can no longer wipe a
layout by surprise.

**The export matrix.** One press of Export can produce several deliverables:
each *variant* picks a frame (source or any destination preset — a landscape
master cover-crops into 9:16 with the overlays recomposed for that frame), a
delivery resolution (short-side 1080p/720p, never upscaled), a **frame rate**
(source, or 24/25/30/48/50/60/120), a **speed** and whether the overlays burn
in. The clip keeps its duration whatever the cadence — below the source rate
frames are dropped, above it they are duplicated, and the panel says so rather
than implying interpolated motion. The **speed** is the other axis: it moves the
duration and leaves the cadence alone (2× delivers half as long at the same
fps), the menu offers the one that puts a conformed clip back at life's pace
(“4× speed — real time” on a 4× ralenti), and the row states what you will get —
`2× speed — 0:01 instead of 0:03`.
At its own speed a clip's AAC sound is copied bit-for-bit, never re-encoded; a
re-timed clip's cannot be (a copied track would drift against the picture), so
it is decoded, re-timed to the new length and encoded, and a re-timed variant
says how in its **Sound** row: *Pitch kept* (the default) stretches it without
changing its pitch — voices and music sound slower or faster, not lower or
higher; very fast (4×) or very slow (0.25×) speeds make it choppy or grainy,
the price of keeping the pitch — while *Tape* lets the pitch move with the
speed, as a tape or a record would: 0.5× an octave lower, 2× an octave higher,
the slow-motion rumble of an engine or the wind, with no artefact, and the file
named `-tape` so it sits beside a *Pitch kept* one. The other sound that cannot be copied is uncompressed PCM — what Sony's XAVC S and XAVC
HS cameras record (16 or 24 bit, 48 kHz): it is encoded to AAC (Opus in a
browser without AAC) and lands on its picture as a copy would, its first two
channels kept when the camera wrote four. Burned-in
telemetry is unaffected — every frame keeps its own reading, so a sped-up clip
still says how fast the aircraft was really flying. Names follow automatically
(`vol-9x16-1080p-30fps-2x-clean.mp4` —
suffixes only where a variant departs from the source), the base name is
editable, and the whole matrix persists with the project (templates carry
it). Variants render sequentially with per-variant progress, each row counting
up while it works and keeping **what it cost** once done — file size, render
time and speed against realtime (`367 KB · 16 s · 0.2× realtime`), with a total
for the run. That is how you tell what a setting costs on *your* machine; the
figures live for the session and clear as soon as the setting that produced
them changes. Files land in the browser's downloads by default, or — on
Chromium — straight into a **destination folder** you pick once, stills
included. The export button is pinned at the bottom of the Export tab —
**Export 3 MP4s** renders every variant, and its menu renders one variant alone
or captures the frame under the playhead — so it is never scrolled out of sight
under a long list of rows. While a run goes on, that bar becomes the run on
every tab — a segment per variant, the one in hand with its stage (fetching the
capture, encoding with its percentage, writing), the time left once a variant has
measured it, and a Cancel that keeps what was written — the rows say which variant
waits, which is in hand and what each finished one cost, and the stage wears a
thin progress line. Switch to another clip meanwhile and the bar goes on
following the run, naming the clip it is for. The output and the variants are locked
while it runs; the overlays, the style and the grade are not, and an edit made
meanwhile is named when the run ends, since the files are as the project was at
the click.

**Title styles.** The Style tab adopts a named look as the project's theme —
*Or ciné* (optical-print gold serif), *Pixel CRT* (terminal red on phosphor),
*Rouge plein cadre* (flat saturated caps), or Neutral — then tweaks it: one
**glow slider** (matte → fluo) drives a four-layer film halation (softened
core, tight bright halo, wide warm-drifting bleed, animated grain — the grain
is phased from the media time, so preview and export are frame-identical),
with each layer hand-tunable in an advanced disclosure. Elements follow the
theme; editing an element's appearance pins just that property as an override
(marked ↺ — one click follows the theme again). Geometry never comes from the
theme: size is a multiplier, positions are untouched, so switching looks never
breaks a layout.

Next phase: the remaining tools become studio panels.

## Trips tool

Editing a clip is one problem; telling a whole journey, months after it
happened, is another. Trips is about the second one. Its route is still
`#/roadtrip` — the name on screen changed, every link ever made still
resolves.

**A trip is its two dates.** Give a trip a name and the days you left and came
back, and everything else derives from that: day 27 of 310 is a
subtraction, not something you record. Dates are handled as plain calendar days
(`YYYY-MM-DD`) and every subtraction runs in UTC, so a trip planned in one
timezone and reviewed in another never disagrees about which day a photo
belongs to — and a daylight-saving change cannot shift a day number. None of it
is fixed at creation: the name is edited by clicking it on the trip's heading,
and the dates and the route are reopened by clicking the line under it — the
same sheet that asked for them, which says before saving what a shorter span
does to the legs it no longer covers (trimmed, or removed when they fall
outside it entirely). Pieces are never moved and never deleted.

**The calendar is the point.** `#/roadtrip` lists the trips as **cards with
their cover** or, one toggle away, as **bands** — the trip you were on first
with a Resume button, then one progress row per trip (a phone always shows the
cards, under one header line — back to every tool, Trips and its count, a ⋯
with New trip, Import and the rest of Atelier — in place of the masthead). A trip opens on every
day of it, as a **calendar of months**: one block per calendar month the trip
touches, seven columns Monday to Sunday, the blocks side by side where the
window is wide enough (three to a row above 1180px, two below, one on a phone)
and a day never narrower than a pointer can aim at. Above the blocks the
whole trip stays in view as a **map** — a contribution-style heatmap, one
column per week, fitted to the width — read and jumped from (one click per
month) and never aimed at; the frame on it is where you have scrolled to.
Under each week a **ribbon** says which leg you were on. A trip of a month or
less skips all that: it is drawn as its own weeks with one week either side to
situate it, and no map — four days do not need a year.
Its job is the **holes**: with thousands of photos and a year's distance,
what you cannot answer from memory is which days you have never told. Empty
cells are drawn like any other, five intensity rungs separate "nothing here"
from "drafted but never sent" from "published once, twice, more", and the
heading carries three figures — days told, published, and the longest
silence, which jumps to its first day when clicked. Hovering a cell raises a
card — the day, its number, what is sitting there and whether any of it went
out — drawn immediately rather than after the browser's own tooltip delay, so
the grid can be swept rather than interrogated. Clicking a day opens it: what
has already come out of it, and three buttons to tell it — **Reel**,
**Carousel**, **Single photo**. Each one is a single click: the piece is
created with the look the trip last gave that kind and **opens straight away**,
where it is named and dressed. The same three verbs also sit under a picture
you are looking at large, in the Library's preview sheet — the moment "this one
is worth a piece" is actually decided — and starting one there brings the
picture across (fetching it from a connected Winnow if that is where it lives)
and composes the new piece over it. A fourth verb sits beside them, **Locate
it**, which reads where that photograph was taken and offers the place to the
leg of its own day (see *Working the itinerary out*, below). Any row in that list opens its piece — the whole
row, not just the thumbnail — and a piece can be **duplicated** on the spot,
carrying its look and its slides but neither its publication nor its Studio
link. **Where you are is in the URL**: `#/roadtrip/australia-d1060760/2025-07-09`
names the trip and the day, so coming back from a piece lands on the day you
were working on rather than on day one of three hundred, a reload keeps its
place, and a day can be linked to. The trip's part is readable but resolves on
an id fragment, so renaming a trip never breaks a link. Each piece in that list carries **a thumbnail of
its own hook**, kept in the browser beside the trip, so a day reopened months
later shows what you left there instead of a file name.

**Or see it as a map.** One switch in the trip bar, **Calendar · Map · List**, turns
the middle of the screen from the months to the **route**; everything around it
stays where it is, so the open day and the open leg carry over, and the choice
is remembered by the browser. Each leg is drawn **once, at its place** — halfway
along its path when it holds several — wearing a **dial of its days**, one tick
a day clockwise from the top on the calendar's own rungs, so the holes are as
visible here as on the grid. A day is never pinned inside a leg: a place has no
dates, and a dot for "the 12th" would claim what the trip does not know. The
legs are joined in the order you lived them, the road solid up to the open leg
and pale after it, and **dotted** where the trip cannot account for its days —
days no leg covers, or a leg whose place was typed without a position. Those are
listed under **Not on the map**, each saying what it lacks and the verb that
fixes it: a place that has a name is looked up in the shipped city index —
offline, in the trip's country, in the state the place names, and taken only
when one town answers or one is clearly nearer the legs around it — and placed
in one click (**Place it**, or **Place all** for every one found; ⌘Z takes it
back); a name the index cannot settle opens the leg on that place's **Fix…**
(the towns of that name, the search, a position by hand); a leg with no place
opens on a new one (**Add a place…**); *Cover…* makes a leg of exactly the days
no leg covers. A grey town name on the map is only the index's label, never one
of your places. Click a
dial to open its leg (the open day moves into it), pick one of its days in the
leg's card, or drag along the year map above to walk the trip a week at a time
while the map follows; the **Pictures** switch puts each told leg's latest hook
on the map instead of its dial. On a phone the leg sits over the foot of the map
with its days in one row and arrows to the leg before and after. The map is
drawn **offline**: the coastline is Natural Earth's world outline shipped with
the app (fetched from this site the first time the map opens, 175 kB) and the
towns come from the same city index as the itinerary's names, read and
sorted in the background so the map never freezes while it arrives; the
OpenStreetMap background is the usual opt-in, off every time. *Natural Earth is
in the public domain; `scripts/gen-coastline.mjs` rebuilds the file.*

**Or read it as a list.** The third choice of that switch, **List**, runs the
trip top to bottom: a header per leg in the order you lived it (its tint, its
dates, how many of its days are told — it stays pinned while you scroll, and a
click opens the leg), a row per day you told with each piece's own hook, title,
kind and whether it went out, and **one dashed row per run of silent days**
("3 days silent") so a quiet week is one line, not seven. Days no leg covers
sit under *In no stage*. A row opens its day in the day panel, like a calendar
cell; the hooks are read only for the rows near the scroll.

**The hook.** Open a piece and you compose its badge over the picture, in the
same darkroom the Studio grades in, with the deck and its transport as one
band under the picture (see *A post is a deck*). The badge is the
number the trip gives it, big, with everything else deliberately subordinate —
"Australia · Day · **27** · of 310 · ◆ Kalbarri · 1 year ago today". It counts
four ways (day of trip, a range of days, the day at a place, how long you
stayed), and closes on an optional line about when. Pick a frame (9:16, 2:3,
3:4, 4:5, 1:1, 4:3, 3:2, 16:9), place the block on a 3×3 grid, size the numeral, and export a
PNG — ready as a Reel's opening frame or a carousel's first slide.

The picture takes every pixel the column can spare — it grows with the window
rather than stopping at a fixed fraction of it — while the transport and the
export button stay put. On a wide screen the badge holds still while its
controls scroll beside it —
the Studio's layout, and the reason is the same: you are watching the picture,
not the panel. On a phone the piece has the screen and nothing scrolls: no
`Atelier / Trips` masthead, one header line (back, the piece's name over its
day, undo, redo, the sync dot, Export as its glyph, and a ⋯ with Trip settings
and the rest of Atelier), and the frame centred on the whole screen with the
header, the band and the bottom bar floating over its margins in frosted
paper. **A tap on the paper around the frame hides them all**, another brings
them back (a tap on the frame itself selects and moves, as ever). The four
tabs are the bottom bar: Content and Export rise as sheets, Picture and Look as
a drawer under the picture, and then the header and the band take their rows
again.

A piece is renamed in place, by typing over its title — the same gesture as a
Studio project's name.

**The picture is whatever is ticked in the Library**, and the two stay in step:
opening a piece points the Library at its picture, and picking another one
there re-points the piece. With a Winnow connected, the Library's instance tab
lists that piece's day by itself — the day is the piece's, so it is never
typed — and one click brings a picture across. Videos work as well as photos: the frame the hook sits
on is chosen by **dragging along a filmstrip of the clip itself**, the way a
phone gallery picks a cover — the thumbnails fill in as they decode, the
preview follows the drag, and the arrows nudge frame by frame.

**Pictures become new slides from the Library.** While a piece is open, every
picture in the Library — a local file or a tile of the Winnow tab — carries a
small **＋**: it adds that picture as a **new slide** (before the closing card)
and leaves the Library open, so a day can be gone through and kept picture by
picture. The ＋ then shows the slide's number, and pressing it again takes
that slide back; a picture already in the piece shows its number in ink. A tap
on the picture itself still puts it on the slide that is open. On a phone the
Library's sheet draws the piece small at its head, growing as you add. Looked
at large (⤢ on a tile, or a click on a Winnow tile), a picture offers **Add as
slide N** and **Add and next**, and `A` does the same: the day can be paged
through with the arrows and kept with one key. On a computer a picture can
also be **dragged into the band under the stage**: as soon as a drag starts,
the gap after every slide opens, and dropping in one inserts the picture
there as a new slide (a Winnow tile is fetched as it lands).

To add **several at once**, press **Select** above the Library's pictures:
each picture tapped then shows the number of the slide it will become, so the
order is read before anything is written. The bar at the foot adds them in one
step — **Add 5 slides** — in the order they were ticked or the order they were
taken, at the end or right after the open slide, and from 2 to 9 pictures as
**one collage** slide instead. A picture already in the piece is not offered
again. One undo takes the whole batch back. On the Winnow tab the bar also
offers **Suggest**: it ticks a few of the day for you — Winnow's picks and
stars first, one frame per burst, rejects left out, spread over the day so a
busy morning does not crowd out the evening — and writes under each tile why
it was chosen («Pick · ★5», «best of 3», «covers 14:20»). − and + ask for one
fewer or one more; you keep, drop or add before anything is written.

The band's **`+` opens the Audition**: the day's pictures — the piece's day on
your Winnow and the Library's own files taken that day — one at a time, each
drawn **as a slide of this piece would show it**, cropped to the piece's frame
and through its look (a chip shows it as shot instead). **Add as slide N**
keeps it and moves on, **Skip** moves on; on a computer `A` (or ↑) keeps, the
arrows move, `⌫` takes back the last one kept, `Esc` closes; on a phone a swipe
up keeps and a swipe sideways moves. A picture already in the piece is shown
with its number, the day's strip under the picture jumps anywhere, and the
piece grows at the foot. Nothing else is on screen, so a day is gone through
with one thumb.

**Stages** are the legs of the trip, each with its own span. They are what lets
a badge name a place, say "3 days in Kalbarri", or count which day of a stop a
picture is — and an optional marker sets the place off from the rest.

They live on a **ruler between the map and the months** — a video editor's
timeline scaled to days. It opens on the **months on screen**: the one you
have scrolled to and its two neighbours, so the legs of a quarter at a time
get the width a pointer can grab (about nine pixels a day on a year-long
trip) while the map above keeps the whole year in view — scroll the calendar
and the ruler follows. When the legs are too many or too short to read,
**zoom the ruler**: scroll the wheel or pinch the trackpad over it (two
fingers on a touch screen), or press − and + beside the legend. The day under
the pointer stays where it is while the window closes in — down to a single
week across, where every leg says its name and every day its date and
weekday — or opens out to as many days as still leave a leg's edge
grabbable; the percentage between − and + goes back to the three months, and
the zoom is kept as the calendar moves on. A sideways swipe or shift-wheel
travels along the trip at that zoom. The window is **marked on the year map**
by a vermilion bar under the weeks it covers, which shrinks as you zoom in and
grows as you zoom out, and its dates are written beside the legend. Each leg is a bar: drag either edge to change when it began or ended,
drag its middle to slide it whole, and every move snaps to a day while a pin
follows the pointer saying the date it would land on and how long the leg
would then be. A run of days no leg covers offers a `+` that adds one over
exactly that run; legs that overlap on a travel day stack in a second row
rather than hiding one another. The months and the ruler are the same calendar
seen twice: each week wears its leg's ribbon in the leg's tint, the day you have
open is a **playhead** — click anywhere on the track to go to that day, or
move it with the arrow keys — and **right-clicking a day** offers the edits
that make sense there, worded with the leg they would touch: start a stage
here (inside a leg, that cuts it in two), end "Perth → Kalbarri" here, extend
it to here. Clicking a bar opens that leg's fields — in a column beside the
calendar above 1180px, with the open day, and beneath the ruler below — and
goes to the day it began; clicking a day a leg covers opens that leg. Nothing
is drag-only — a focused edge, bar or playhead moves with the arrow keys.

**On a phone the same calendar is the whole screen.** Below 820px the grid
this replaced gave a year-long trip a 6px cell — seven times too small for a
finger — so the months stack one to a row, the column scrolling, and a day is
a seventh of the width, ~47px, with nothing to invent; the map above is one
tap per month. The ruler does not fit a phone and leaves it entirely (its job
is done on the calendar itself, below). There is no `Atelier / Trips` masthead above
it either: one header line holds the way back, the trip's name over its
figures and the jump to its longest silence, undo, redo, the sync dot and a ⋯
with the three views, the two ways of drawing a day, Trip settings and the
rest of Atelier.
A tap on a day **selects** it and never opens anything: the **strip** above
the bottom bar re-reads — the date, the leg, and the day's pieces as their own
hook thumbnails, three at most, then `+N`; on a day nothing came out of, the
strip carries **+ Tell it** instead. The strip pulls up into the **day sheet**:
what was told, each row's actions behind one `⋯`, the leg in one row with
*Edit ›*, and the three verbs. The bottom bar the shell draws on every tool
screen carries the overview's own cells beside the library: **Stages** — the
legs as a list, each with its coverage as a small barcode, the open one
unfolding its fields, and the uncovered runs as rows with `+ cover` — and
**Trip**, the dates-and-route sheet. A leg's dates are dragged on the
calendar itself: **Adjust on the calendar** fades every other day, puts a
28px grip on each end, and one cell is one day — 47px against the ruler's
6 — with a tap moving the nearer edge and a stepper per edge under the
calendar as the keyboard's twin; Done writes it, Cancel drops it. A toggle in
the bar swaps the rungs for **pictures**: each told day draws the hook of its
piece in its cell, with a count when it holds several. The choice is
remembered by the browser, and the same toggle sits in the wide screen's bar.
Above 820px the strip, the sheets and Adjust do not apply: the day and the
leg are panels on the screen, and the ruler is what edits a leg.

A stage lists **the places it went through, in the order you lived them**,
as a table: one line per place with its number, its name, its state, its
**country** (the code and the name) and how far it lies from the rest of the
stage. The first is where the leg began and the last is where it ended, so a
start and an end are the list itself rather than two more fields to keep in
step; ↑ and ↓ reorder, a click on a line opens its fields under the table. A
place in **another country than the trip's and more than 500 km from the rest
of its stage** — the Exmouth in Devon that a search for "Exmouth" answers
first — is drawn in orange with a ⚠, and **Fix** offers three ways out: the
other towns of that name from the city index that ships with the app,
nearest first (offline), the search, or the fields by hand. A correction
takes the other town whole and keeps the place's dates. Leave the stage's own
name empty and it writes itself from those two ends — "Perth → Cairns" — and
typing a name over it always wins; clearing that name gives the derived one
back rather than a blank. A place is a *point inside* a stage: the stage is
the dated thing a badge counts inside, so "Uluru on the 12th" inside a
nine-day leg still means splitting the leg — which is what "start a stage
here" on that day does. A place may nonetheless carry **its own two dates**,
the day you reached it and the day you left, as a bonus: nothing is drawn
until you add one (**+ date** under the open place), the deduction writes the
days your pictures say (a dashed chip), and a date outside the stage is kept
and shown in orange, never corrected.

**A place keeps what it knows.** Beside its name and position it holds its
state ("Western Australia"), the state's short code, the county or shire, the
country — every field optional, and a name typed alone is still a complete
place. How a place is **written** is a setting: "Kalbarri, WA", "Kalbarri,
Western Australia", "Kalbarri (WA)" or "Kalbarri" alone, chosen in **Trip
settings → Places** once for the badges and the openers (the name alone by
default, so nothing you composed changes) and once for the lists, the legs,
the calendar and the map (the short code by default); a stage, or a single
place under **More…**, can depart from it, the nearest choice winning. The
**short code** comes from the place's own, else the trip's own table, else
what the search gave, else the **official abbreviation** — shipped for
Australia, the United States and Canada only ("Queensland" reads QLD,
"Texas" TX, "Quebec" QC) —, else the state's initials, said as such because
initials are right for New South Wales and wrong for Queensland. The trip's
table is yours, one line per state, written from a place's editor (**Keep
QLD for Queensland on this trip**) or in Trip settings → Places, where every
state your places name is listed with the code it reads today and where that
code comes from; a place can still prefer the search's code or its own over
the table. The table travels in the backup.

Each place can carry **coordinates**, and there are two ways to get them: type
the name and leave it at that (a place that is only a name is a complete
place), or use the **optional place search**, which sends the words you type to
OpenStreetMap's Nominatim and fills in the name, the position and the
structured address — the county, the state and its code, the country — never
overwriting a field you typed yourself. That search is **off until you turn it
on**, it says exactly what it will send before it sends anything, and it fires
on Enter or the button — never as you type. It asks **inside the trip's
country first** (the country most of its places carry: two more letters,
`countrycodes=au`, leave with the words), with **Search everywhere** beside the
answers for a trip that crosses a border. Places are only ever typed on a
leg: the New trip dialog asks for the name and the two dates and nothing else,
so a trip starts with no leg at all and a day outside every leg names no place
rather than claiming one.

**One Trip settings, wherever you are.** The overview's ⚙, a
piece's ⚙ and a gallery card's ⋯ **Trip settings…** open the same sheet: a rail
of sections — *Name and dates*, *Cover* (its layout and up to three pinned
pieces, beside the card exactly as the gallery will draw it), *Places*, *Deduce*, *Road*, *Vehicle*, *Badge words*, *Closing card*, *New
pieces*, *Backup and start over* — beside one pane. Every change is written at
once and ⌘Z takes it back; the dates alone wait for **Apply the new dates**,
after saying what a shorter span does to the legs (trimmed, dropped) and to the
pieces (kept, off the calendar). Opened from a piece, *New pieces* offers to
save that piece's look for the next pieces of its kind or reset it. On a
phone the sheet is a settings screen: the list of sections first, a section
with a way back and **Done** in its bar — straight on the section when you
tapped one (the dates, the closing card, a card's cover).

**Working the itinerary out, instead of typing it.** Drawing a three-month
trip's legs by hand is some three hundred gestures, most of them archaeology
about where you were on a given day — so the legs can be *deduced* instead,
and a picture can place a single day.

**Deduce** (in Trip settings → *Deduce*, from the overview or a piece; on a
phone, in the Stages sheet too; for any connected Winnow) asks the instance
for **one position per day** over the trip's span — a few kilobytes for a
hundred days; no photograph is fetched and nothing is read from your media. A
halt is a run of consecutive days whose position stays inside a radius of the
run so far, and the window then cuts the halts into stages at a **grain** you
choose with one slider: one stage per region, split at long drives (the
default), one per big halt, or one per halt. Three windows show the same
proposals, and you pass from one to the other by tabs or by a hand-off that
carries the chapter you were looking at: **All stages** (the slider, the stages
as cards with the map beside them), **Against mine** (say what you want first —
fill the gaps, enrich your stages, show everything — and read the proposals
under the stages you already drew), **One by one** (one chapter at a time,
answered in one gesture, keys 1 to 4). The keys are listed behind the ⓘ beside
the tabs, and what was read from the instance is one chip — the days placed and
what to check — that opens the details. Each proposal carries the safe verb for
where it falls — the places a stage of yours lacks, only the days none of your
stages covers, or a new stage where nothing is — and you can change it, split
it, correct its name, dates and places, or name a halt the city index could
not. Its places are the same table as a stage's, measured from the halt's own
pictures, and **Fix** chooses another town of the name, a search's answer or a
name typed — for this trip only, never on the instance. On a computer the
window takes most of the screen and the map takes **half** of it, as tall as
the window. The map **moves**: drag it, pinch it, wheel it or pinch the
trackpad, with ± and a button to frame again; and it **flies** to the stage you
edit (and back to the whole route on Done), to the paquet's chapter and to a
place you just chose — framing everything that stage holds, even a town on
another continent, which is then drawn in orange and tied to the pictures it
should be near. It shows the itinerary as it would be **written**: a stage you
skip, a place you leave out (×) and a position Deduce ignored leave the map and
its frame, so skipping what happened abroad brings the map back to the trip.
A line from one stage into the next is the travel between them, drawn faint
and dotted, and left out when one stage is framed. The thresholds (radius, long drive, big halt, blind days, outliers) sit
under *Fine settings*; moving any of them never asks the instance again. What
the instance could not say is said rather than hidden: days without a position,
a day placed far from the days around it (a drone that kept the GPS of home —
left out by default, keepable), halts nobody can name. Nothing is written
before you review exactly what will be, every stage written carries a mark so
the ⋯ menu can take them all out again, a re-run recognises what is already in
the trip, and no piece is ever created.

**Starting over.** Trip settings → *Backup and start over* offers to
start the legs over when a run went wrong: *Remove what Deduce added* (only the
legs it wrote), *Clear the places* (every leg keeps its dates and name, ready
to be placed again) or *Remove every leg*. A verb appears only when it has
something to do, each asks first with its counts and a backup link, and ⌘Z
takes it back; the pieces, the trip's dates and its state codes are never
touched.

**+ Polarsteps / GPX** (a chip beside what was read, or a drop anywhere on the
window) takes a Polarsteps export — `trip.json`, `locations.json`, either one,
or the unzipped folder; a zip is refused with the reason, and of an export
holding several trips the files covering this one are kept. **GPX** files (a
GPS logger, a car's navigation, Strava…) stand in for `locations.json`: their
timed points are the track, alone or beside a `trip.json`, a file a day read
as one journey. It is read in the
browser, never sent, and forgotten with the window unless you keep its road
(below). Its **track** places each
day on that day's own clock — the time zone of the step you were in, read by
the browser, so a morning frame is never filed on the evening before — and it
wins over the instance wherever it has fixes; the instance fills the days the
track lacks, a step's own position fills a day neither has, and a day the
instance only guessed comes last. Its **steps** are places you named, so a halt
takes the name of the step of its days nearest its centre (the island, the
gorge, the rock) before the city index, which then only names what no step
does and still says which region a halt lies in. A place written that way says
*from Polarsteps*. **Keep the road from Polarsteps** (or *from GPX*), ticked in
Review whenever the export has a track, writes that track onto the trip as its **road**: the
line the openers drive and the kilometres they count, never a place. It is
kept whole (a year is about 55 KB), raw fixes included, and travels in the
backup; writing a new export replaces the fixes and keeps how the trip reads
them. **Trip settings → Road** chooses how it is read, each choice with the kilometres it counts: *Crow
flies* (no road, curves from place to place), *Between stays* (what you did
while staying somewhere — walks, buses, the commute — left out), *Every move*
(all of it, without the GPS's noise) or *Raw* (every fix); a **Detail** slider
apart from them thins the line from every point up to 2 km. How the vehicle
**drives** that line is a second choice, each style keeping its own settings
when you switch: *Point to point* goes straight from fix to fix (every scatter
of the GPS a turn of the wheel); *Driver* aims at the road a **Look ahead**
away and turns no tighter than its **Turn radius** — calm, but it cuts bends
and leaves the road the tiles draw; *Ribbon*, the default, draws the smoothest
line that stays **within** 100 m of every fix (or within the fixes' own
scatter where they spread wider, in a town or round a parked phone), ironing
out wiggles shorter than its **Smoothness** (3 km): no corner anywhere, and
never off the road by more than you set. A lone fix that only a burst of speed
could have reached is taken for the GPS error it is and left out. The line
drawn is the line driven, and the kilometres stay the road's as recorded,
whatever drives it. Every slider answers at once: the line is drawn off the
page (the map's top edge and its chip say *drawing the road…* meanwhile) and
written to the trip when you let go, one ⌘Z each. *Forget the road* takes it off the trip. **Add a GPX…** merges the timed points of one or
more `.gpx` files (a GPS logger, a car's navigation, Strava…) into the road
within the trip's dates, or makes the road from them alone — the same instant
once, the reading kept; a planned route with no times is refused, since it
cannot be put on the trip's clock. Below them, the section's pane is the
**map of the road** as it will be driven, over the line as recorded and, once
zoomed in, the fixes themselves as dots (the crow's straight line between the
places when it reads none), framed on the trip and not on every fix — a track
that began at home no longer puts the whole Earth on screen — with a chip
saying how far the drive passes from the fixes on average and at worst, and
every stretch over 20 km the track skipped (the phone off for a day) drawn
dashed. ⟲ frames the road again. With **✎ Place road points**
on, a click puts a point of road on the nearest stretch, at the time that far
along it, and the road goes through it; a click on one of yours takes it back.
A road point is never a place, and never named. **Virée drives that road**: between two stops the
road joins, the vehicle follows it (round the bay rather than across it) and
the counter, the milestones and the summary card count what it drives; a hop
the road never joins (a flight, a stop off the road) keeps its curve. The
**Itinerary**'s pen draws its hops on the same road, its distance counting
it, and the overview's **Map** draws the road under the stages in place of
the straight strokes between them, each stage's coloured path following it
between its places, its dial on the line.

**Locate it**, under a photograph you are looking at large, is the same
question asked of one picture: it reads the position and the day out of the
file's own EXIF (or, for a picture fetched from a Winnow, the metadata that
instance recorded at ingest), says what it measured, and offers **one** edit —
name the leg of that day, add the place to a leg that already has a route, or
start a leg there when none covers it. A picture dated outside the trip, one
with no position, and one whose position is the `0, 0` a camera writes with no
fix are each said plainly rather than quietly used.

Both name a place from a **city index that ships with the app** — GeoNames'
`cities1000` (135 000 towns), built into `public/geo/cities.json` and fetched
from this site the first time a name is needed, never at start-up (Develop
reads the same index to write a delivered picture's place). So naming a
leg is **not** a third network exception: the alternative, reverse-geocoding,
would send the coordinates of your photographs to someone else's server for a
name, which is a far larger claim on your data than the place search's typed
words. Nothing near enough in the index means the leg arrives with its dates
and no place, rather than a made-up one. *The GeoNames data is used under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the attribution is
carried inside the generated file, and `scripts/gen-gazetteer.mjs` rebuilds
it.*

**The temporal line.** Under the place, in the badge's quietest type, a line
can say how long ago the picture was taken — **beside** the trip's name, never
instead of it: "AUSTRALIA" is what makes a post recognisable in a feed, and a
badge that traded it for "9 months ago" lost the one word the whole strategy
rests on. It is a set of choices rather than one: the
elapsed days, weeks, months, years-and-months, a plain "since 27 Mar 2025", or
the true anniversary. **Anniversary only ever fires on the actual anniversary** —
same month, same day — because a line that announces one on a day that is not
one is a lie the rest of the tool would not tell; on any other day the trip's
name comes back, and the panel says so. **Auto** picks the truest striking line
for the gap on the day it is read. The reference day is itself a field: set it
ahead and the line reads correctly on the day the post goes out, not on the day
you composed it.

**The camera credit.** Under the temporal line, quieter still, a piece can
credit what took the picture — body, lens, focal length, aperture, shutter,
ISO, read from the photograph's own EXIF at every render rather than typed or
stored. It is **off unless a piece asks for it**: a badge is a signature, and
one that grew a sixth line on its own would have changed every piece already
composed. The line is never invented — a picture that records nothing draws
nothing, and the panel says so beside the switch instead of showing a made-up
exposure. A fetched picture still gets it: a Winnow proxy is a re-encode with
no metadata, and the instance's own reading of the capture is merged under the
file's. Like every other piece it can be replaced with free text, which is how
a scan or a film frame gets credited at all.

**The credit is composed, not only switched on.** The Content tab's **Camera**
section picks **which facts** — body, lens, the 35 mm-equivalent and the real
focal length, aperture, shutter, ISO, exposure compensation, a drone's height
above take-off — and **in what order**, each listed with the value this picture
records or "not recorded". It sets them in one of **eight layouts**, each shown
with the picture's own numbers: *Line* (the credit as it always read), *Two
tiers* (what took it in small capitals over the numbers), *Plate* (the numbers
large over their labels), *Ledger* (label and value, row by row), *Caption* (an
italic "Shot on…" over the numbers), *Viewfinder* (the exposure as a camera
shows it, with a −2…+2 meter where the camera was argued with), *Edge bar*
(across the top or bottom edge) and *Margin* (a column down one side). It hangs
**under the badge** and moves with it, or sits in **a cell of its own** on the
3×3 grid, at a size of its own. Columns are set in JetBrains Mono, whose fixed
advance is what keeps them from ever running into each other. A DJI still names
its body `FC8482`: the **Body** field names it once for the whole trip ("DJI
Mini 4 Pro"), and the plate's words — "Shot on", each label — are the trip's,
in *Words*, like the rest of the badge. A piece that never opens the section
keeps exactly the line it drew before.

**Every option shows what it would really say.** The counter modes and the
temporal modes are listed with the line they would draw *for the post in hand* —
"Day · 27 · of 310", "Kalbarri · 3 · of 4", "515 days ago" — or, when a mode has
nothing to count, the reason: "No stage covers 27 Mar 2025", "This piece tells a
single day — give it an end date to count a range". The old fixed examples were
invented values, and three of the four counter modes looked broken because
picking one changed nothing and said nothing.

**The badge can count WITH the car — the trip recap.** Four more counter
modes, offered as such in the Counter section and honoured only under the
Virée opener (anywhere else they say why not): *Days, as the car drives*,
*Kilometres, as the car drives*, *Stops, as the car drives* and *Days + km, as
the car drives*. The number then follows the car at every frame — the day of
the trip (its total the trip's), the distance the vehicle has driven — along
the trip's road wherever it follows it (Trip settings → Road), as the crow
flies between the stops otherwise —, the stops reached, or the day with the distance so far beside its total
(`Day · 54 · of 90 · 1 479 km`, the kilometres in whole units) — with
**odometer digits**: each in a fixed cell, so the badge never shakes when 199
turns 200, rolling like a car's as the next one comes — and a still of
the piece shows the trip told whole. ONE clock drives all of it: each stop is
dated from the document and never invented — a leg's span shared evenly among
its places, a place's own arrival and departure where it keeps them, a stop
of your own put on one of the trip's places, else its picture's day, a picture
stop its pictures' — and a stop nothing dates stays on the road and moves no
counter, which the panel counts. A **Pace** slider, Calendar ↔ Road (65 %
toward the calendar by default), decides how the road time is shared: toward
the calendar the car slows past a place that took days, toward the road it
keeps one speed, and the counter runs either way. The car never stops for a
place's days unless **Wait at the place** is ticked; then it waits out the
long stays, the "surplace" in Melbourne, its days running while it waits.
The drive may take up to a minute, and it takes the length you set however
many places it passes (the panel says when the hops get too short to read); counting with the car adds only the summary card's three
seconds, and a piece whose length you set by hand says, beside the counter,
when that cuts its end. At the end a **summary
card** — the drive's last image and the piece's thumbnail, no reveal after it
— and, on the road, **milestones** every
50 days and 1 000 km (or miles), each a switch. The card has six faces: the
**Trace** (the trip's road drawn big, its places named — a new recap's
default), the **Ticket** (a boarding pass whose barcode is the trip's days,
long where a leg starts, darker where a picture was shot), the **Passport**
(a round stamp for each state crossed and, where a place does not say its state and
the shipped town index cannot tell it, a rectangular one for the place itself — in the road's order), the **Contact sheet** (the road's pictures
and the road), the **Stamp** (days · distance · stops in a box over the map,
on the look's own solid or the map's paper — what a recap saved before keeps) and the **Dashboard** (an odometer and a gauge of
the trip's days) — each picked from a small picture of itself, drawn over
the piece's own road. It wears the **trip's look** — the badge's face, case,
colour and glow — or another look for the card alone; it stands on the trip's
last picture veiled, the look's own solid, or the map's paper (where its
words take the map's ink); it says up to four facts in your order (days,
distance, places, states, photos, the longest stay — a fact the drive cannot
measure is left out), a title and a subtitle (the trip's name and *The recap*
when empty), and names the road's places — none, the ends, **grouped** (one
name for the places within 200 km, the biggest town of the index, the longest
stay or the first place, *Cairns +2*), every place or your list —, a name
that would cover another left out. Its numbers count up as it comes, and its
road draws itself, or it cuts in. **The badge and the card are never on screen
together**: the badge shows *before the drive* (the car waits for it),
*during the drive* (it leaves as the card comes — the default), *at the end*
in the card's place, or *never*. The same card can stand **on a slide of its
own**, with no car: the **Recap card** opener, the end of a carousel or the
piece's thumbnail (the deck exports it as a PNG like any slide), over the
slide's own picture veiled on the Photo ground, the badge hidden on its slide; the badge's words carry a
*Stop* field for the stops' label. The recap's "map over photo" is the map on
a **paper plate** over the picture filling the frame (a Map switch, for the
*Behind* pictures or the picture ground), the picture pushing in slowly while
it shows. While the car stays at a place, a picture shot on a later day of
the stay comes up **on its day**, as the counter turns to it (a switch, on by
default), and a **light tick** marks each day the counter turns, never closer
than a patter. A **Ribbon of days** switch (off by default) puts Défilé's
tape under the map: one tick a day, a long one where a leg starts, its head
standing on the day the badge counts — above the map where the frame has no
room below it. Nothing of a piece whose badge counts something else changes.

**The day is measured, not guessed.** Everything the badge draws is a
subtraction from the day the piece is filed under, so the editor reads the
picture's own date — the camera's `DateTimeOriginal` where there is one, the
file's date otherwise, and it says which — and offers to file the piece under
it. A picture dated outside the trip is called out rather than counted: a photo
from another year will happily read "day 261 of 310", arithmetically correct and
about a day it has nothing to do with. The piece's day and its "through" date
are both editable fields, so a range is one input rather than a mode with
nothing behind it.

**Every word is yours.** The badge is written in English out of the box and
every word — the counter's, the units, the templates — is a field on the trip,
so writing the deck in French is a handful of inputs (there is a one-click
French button) rather than a language setting with two options. On top of that
any single piece — the trip name, the word, the numeral, the total, the place,
the camera — can be replaced with free text per post; clearing the field always gives the
computed value back.

**Each piece can depart from the trip's style**: its casing (as-is, UPPER,
lower), its ink, a panel behind it (fill, corner radius, outline) and an
entrance and exit drawn from the engine's own animation model — fade, slide,
scale, typewriter, wipe, with duration, easing and a stagger delay. An exit
lands on the **end of the slide** — shorten the slide and the exit comes
sooner, never cut, and on a slide too short to let the badge rest it stays; playing the piece from the band under the preview shows the
entrance land and the exit leave. A new piece's first slide is on screen for
**5 s** (the badge settles in 4, the picture holds one more) unless the trip
remembers another length for that kind of piece — and its opener **decides**:
give it one and the slide lasts what the opener needs plus half a second, with
no number to set (see *How long a slide lasts*, below).

**A look you like becomes the starting point.** Trip settings (the ⚙ beside the
way back) → **New pieces** saves
the open piece's look (frame, opener, placement, shades, per-piece styling,
what it counts) for the next piece of that kind in the trip; what a piece says
about one day is never inherited. On the dev server only (`npm run dev`), a
**House style** section goes one step further and writes the whole trip's look
— words, title style, closing card, those saved looks, grade and car — to
`src/shared/roadtrip/house-style.json`. Commit that file and every *new* trip
starts from it, on the deployed site too; delete it (**Back to the factory
look**) and they start from the factory again. Existing trips and imported
backups never change. The name, dates, legs and pieces never travel, nor do the
pictures or stops an opener was given, nor an uploaded LUT (its whole `.cube`
would ride in the bundle; put it in `public/luts/` instead). The endpoint that
writes the file — the Studio's house style uses the same one — exists only
while `vite` serves, and refuses any request that does not come from the dev
server's own page.

**The picture is framed where you want it.** A 3:2 photograph in a 9:16 frame
loses its sides, and the subject is rarely in the middle: drag the picture on
the stage to move it, the wheel, a trackpad pinch or two fingers to zoom it
about the point you aim at, and a slider or
a quarter-turn button to rotate — straightening a horizon included — and two
buttons to **flip** it horizontally or vertically, which mirror what the frame
shows whatever the rotation. The badge keeps first claim on a press, so grab
the picture where no text sits. Under **Fill** (the default) it can never be
zoomed out past covering the frame or dragged off its edge, so a gap only
appears where you asked for one: **Whole** shows the entire picture with
**black bars** where it falls short of the frame, and a drag slides it along
them. The preview, the PNG deck and the burned-in hook clip all draw through
the same transform. Each picture of a carousel is framed on its own.

**A picture can move in its frame.** The **Pan & zoom** section of the Picture
tab shows the move as a row of **cards** — the frames the picture rests on,
**Start**, the stops, **End** — each a thumbnail of what the frame will show.
A still picture is its one card, the composition, with a dashed **Start** before
it: tap it and the picture travels over the slide — a slow push in, a glide
along a landscape too wide for a reel, a tour of three spots — like a camera
over a print. There is no second editor: tap a card, and the drag, the wheel
and the pinch that already frame a picture on the stage reframe **that card**
and no other; a word in the picture's corner says which one it is. **End** is
where the picture comes to rest, which is also what the PNG, the rail and the
grid show, and what a slide opens on. **+ Stop** adds a card after the one
picked — a copy pushed a touch closer, for you to frame — and **Remove** takes
one off (never End). The time between cards is not placed by hand: the glides
share the slide by how far each travels, and **Pause** is how long the view
holds on every card; the seconds are written on the arrows. Scrubbing the band
between two cards shows that instant, and a gesture there does nothing but say
so — a frame is never written in silence. **Play** runs the slide from its
first frame. **Quick move** writes Start and End in one tap over your
composition and plays them — **Pan ← → ↑ ↓** from one edge of the picture to
the other at the zoom you chose, **Push in** (from wider onto your framing, or
closer onto its middle when it is already at its widest) and **Pull out** (from
close on the middle back to your framing); a pan with no room to travel is
greyed out, and the reason is written under the buttons. **Plan a tour…** opens
a map of the whole picture with the window each card shows and a dot where it
looks: tap where the view should go to add a card after the last, drag a dot to
move that card, and pinch, scroll or slide to zoom the picked card — each card
at its own zoom. Both are only ways of writing cards — the row shows whatever
the picture already has, however it was written. The zoom is geometric and a point two
cards share stays still on screen, so a push in lands on what you aimed at. On
a hook with an opener that covers the frame (Défilé, Virée), the move can wait
for the opener to finish. It works on a hook, on every picture of a carousel,
on each cell of a collage and on a clip — the clip's frame is re-framed at
every instant of the export. A slide that moves leaves as a video under Auto,
and a still that starts close in fetches the original where its closest frame
would upscale the proxy, not where it rests. The band marks each card's frame
on its slide.

**A slide can hold several pictures.** The Picture tab's **Layout** section
offers grids, stacks, bentos, insets and scattered prints; the slide's own
picture is always the first cell, and the others are filled from the Library,
which follows whichever cell is selected. Click a cell on the stage to select
it, drag to reframe the picture inside it, the wheel or a pinch to zoom it about
the point under your hand, and hold
(or Alt-drag) onto another cell to swap the two. A picture can also be
**dragged straight onto a cell** — grab any row of the Library, or a tile of
the Winnow tab (it is fetched as it lands). As soon as a drag starts the stage
shows every cell it can go in; the cell under the pointer says whether the
picture will be placed there or replace the one it holds, a drop between two
cells is refused, and the cell confirms when the picture has landed (or says
why it could not). With no layout, a drop anywhere on the picture replaces the
slide's own. Dragging is a mouse gesture; on a phone, use the cell stepper. Every cell keeps its own
framing and develop; an empty cell shows the layout's background in the
export, and a smaller layout keeps the extra pictures rather than dropping
them. The Picture tab's **Motion** section lets the cells **arrive** (one
entrance for all of them, spread by an order — from the centre, row by row,
the biggest first, shuffled with a kept seed — optionally moving the picture
inside its cell rather than the cell) and **leave** against the slide's screen
time; a collage that moves is delivered as a video, one that does not as a
PNG.

**The badge can cascade.** Instead of a delay typed on each piece, the Look
tab's **Cascade** gives the whole badge one entrance and spreads it over the
pieces in an order — top to bottom, the numeral first, shuffled once with a
seed that is kept, so the export lands exactly as the preview did. Every
entrance and exit, on a badge piece or a Studio title, can now travel on more
curves: the four eases, their cubic and exponential cousins, **Back** and
**Spring** (which overshoot before they rest) and **Steps** (which moves in
jumps, like stop-motion).

**The picture can be helped.** A bright sky exactly where the hook sits is the
normal case, so up to four **shades** can be laid over it. One shade is a
direction, picked on a 3×3 grid whose cells show the gradient they draw — from
any of the four edges, a quarter circle from any of the four corners, or, in the
centre, a radial or a band across the middle either way — a reach, a strength
and **its own colour**, and it can be **inverted**: "from the top, reaching
halfway, inverted" is clear at the edge and darkest at mid-frame, which is what a
centred hook on a textured picture needs. *Follow badge* hands part of the shade
to the badge: **Edge** gives it the reach (a top or bottom shade lands on the
block's own edge, a radial centres on it), **Anchor** gives it the place as well
— a badge anchored bottom-left gets its shade in that corner, and takes it along
when it is re-anchored. They stack, so a wash from the left and a corner vignette
can be on at once. The fade itself has a shape: a **core** holds the full
strength over part of the reach before the fade starts — a band at full strength
is then a dark zone, not a dark line — and a **falloff** picks how it clears
(Soft, the classic shape; Linear; Smooth; Held, dark most of the way; Quick). A
band or a free radial can be moved off the middle, with its sliders or by
**placing it on the picture**: while placing, a press or a drag anywhere on the
stage moves the band's line or the radial's centre, and nothing else.
Darkening the picture keeps the typography clean, which a panel behind every
line does not.

The badge is built out of the **same overlay engine the Studio uses**, not a
second rendering system: it is a stack of ordinary text elements, so it
inherits the title-style presets (Neutral, Or ciné, Pixel CRT, Rouge plein
cadre) — through the very same style picker the Studio's Style tab uses — and
the preview is the export at a smaller size. The style and the words belong to
the **trip**, not to the post: a badge that varies per post stops being the
signature that makes a post recognisable in a feed.

**The opener.** The badge is one way to open a piece; the Look tab's first
section picks another from six drawn tiles on two rows, the chosen one's line
said once under them — a tile you cannot feed (a route with no located place)
is greyed, and touching it says why. Switching is never a
loss: the opener you leave keeps everything you gave it — an Itinerary's stops,
Virée's picked pictures, every setting — and switching back finds it exactly as
it was, after a reload too. An opener's settings read as **numbered chapters**:
an index of one line each (*2 · Road — Curved · dashed ahead · trail*, a dot
where it departs from the defaults), one chapter open at a time with its own
Reset and its neighbours at the foot, a search over every row («colour»,
«ahead») and, on the picture, the same numbers pinned where they act — a tap
on «2» over the road opens Road. The choices that change what you see are
drawn as tiles, and on a phone the Look tab is a drawer, so the picture stays
in view while you set it. **Badge** is the plain
one. **Défilé** runs the trip past before landing on the day: a measuring tape
of the whole trip sweeps to the day you are telling, decelerating like a
mechanism coming to rest; every stop flashes a real picture as the head lands on
it, a day nobody told goes dark, and the badge's numeral steps with the head. The
stops are either the days other pieces tell — each flashing the photo that piece
is made from, never its finished hook — or **pictures you pick**: choose a span
(the trip so far, this leg, the last week, or any two dates), see every photo shot
in it from the Library and, when one is connected, your Winnow, all of them
ticked, and untick what does not belong — or add pictures straight from this
computer, which join the Library and stay in the grid whatever day they were
shot on. The sweep shows them in the order they
were shot, several on one day holding the head on that day while they change;
a picture from the instance is fetched only when the sweep draws it, cropped to
the frame and graded with the piece, and never lands in the Library. Its sweep is
yours to shape — five motions (settle, brake, even, wind up, glide), a hold before
it starts, where it starts and how many days it samples — and so is the tape: its
width, its colours, the ticks' height, opacity and spacing, a band behind it
for a bright picture, a fade at both ends, a bar, a dot or a needle for the
head. It **ticks** at every landing, a deeper tick where a leg of the trip
begins and a low seat on today, in a choice of voices (ratchet, woodblock,
typewriter, shutter) with a pitch, a drift along the sweep and a volume — the
same sound the export writes, heard live behind a speaker toggle that is off on
every visit. **Virée** puts a little vehicle on the map: a paper map of
the trip so far (drawn here — no tiles, nothing fetched), the road as a curve
through its stops, and a cartoon vehicle — the trip's own, a Land Cruiser
Prado or a Renault Kadjar with its wheels turning, or a boat a piece borrows for
a day on the water, leaving a wake — a miniature rendered in the browser,
driving from stop to stop. The stops are the
legs' located places, arriving where this day's leg ends; **your own places**,
put on a map with the very editor the Itinerary uses — any place, on a leg or
not, in your order, each able to hold a picture the vehicle halts to show; or the
**pictures you pick** — each one shot with a position in its EXIF is a stop, in
the order they were shot, a run shot at one spot one stop. Your places follow
you from one opener to the other: the stops picked for an Itinerary are the ones
Virée drives when you switch, and back. **Nearby places can be grouped** —
six weeks in Melbourne and fifteen places a few kilometres apart are one
halt: off by default, a distance with three shortcuts (2 km, a
neighbourhood; 10 km, a city; 40 km, a metro area), only places that follow
each other by default (a later return is a second halt) or every visit into
the first, and the group named by the biggest town of the shipped index near
it, its first place or its central one; the halt sits on a real place of the
list, shows every picture of its group, wears `×N`, and the list itself is
never changed — the Itinerary has the same switch, and the big picking map
marks the stops that would merge. At a stop with pictures the car
halts and they pop as **prints** beside it, piled like a stack on the map, or
fill the frame, or take the paper's place behind the road while it halts; a
picture without a position rides with the stop before it, or with the end of
the leg its day belongs to, and anything that fits nowhere is counted in the
panel rather than guessed onto the map. The told days' pictures can ride along
too. When the car arrives the map fades away and leaves the piece's own picture
under the badge, or stays. Everything is yours: the road (curved or straight,
the way ahead dashed, faint or hidden, a trail behind the car, its colours and
width), the pictures (how they show, a beat per picture, whether the prints
stay, their size, a pause at every stop), the car (how big it is drawn and
how steeply the camera looks at it, per piece — the car itself is the trip's,
below), the map (paper or the picture itself, paper and ink colours, lines of
latitude and longitude, a vignette — or, as a third ground, OpenStreetMap's
own map under the road and the car, in the preview and the file, credited
and at a strength that lets the paper show through; when the camera follows
the car, finer tiles are fetched along the road at every zoom the camera
takes — close in, pulled back and in between — before anything is
recorded, and decoded only around the moment being drawn, so a long drive
keeps full detail without holding thousands of pictures in memory (past a
budget of requests, the stillest moments keep the most detail); the preview
shows a softer map for an instant where it has not caught up, and an export
waits for every frame's tiles before it writes it, saying how many a
coarser map had to stand in for; the tiles are kept on the device for a
month, so the next export or reopening fetches nothing it already has —,
where it sits and how big, dots, the stops'
names, a compass rose, a scale bar, the distance so far in km or miles counting
up as it drives, the map on a paper plate over a picture), the motion (the time
on the road, up to a minute, the five motions, a hold
first, a beat at the end, the badge's place following the car), the
**camera** — the whole route from the first frame, or **following the car**
with a real camera: a view width in kilometres, a zoom that **pulls back on
long drives** along the fly-to curve of a web map and comes back as the car
arrives, **north up** or **heading up** (the map turns so the car drives up
the frame, sitting two thirds down with the road ahead; a halt never turns
the map, and it turns no faster than you allow), an establishing shot on the
whole route and a closing one, a centred smoothing and a look-ahead, three
presets (**Calm**, **Navigation**, **Documentary**) and the fine settings
behind a link; the whole track is computed with the plan, so the preview, a
seek and the file see one camera; under it each place's name keeps the right
of its dot and fades as another comes over it rather than jumping from side
to side, and the dashes of the road ahead stay put on the ground as the view
zooms —, the recap (when the
badge's counter follows the drive — see *The badge can count WITH the car*
above — its pace, its summary card and its milestones), and the sound: a tick
at every stop on the same voices, deeper where a leg begins, the seat on
arrival, a shutter click as each print lands, and under a recap a lighter
tick as each day of the trip passes.

**The car is the trip's, and it has a garage.** One car per journey: every
Virée of a trip drives the same one, and it travels in the trip's backup. Four
models: a Toyota Land Cruiser Prado (the J120, the default), a Renault
Kadjar (the 2018–2022 facelift), a Renault Trafic panel van (the long L2,
2019 facelift) and a Renault Zoé (the 2019–2024 phase). The garage dresses
whichever you pick — a
colour from that model's factory range or one of your own, a factory gloss or
a matte coating — and its gear, each a switch. The Prado (Raptor black, matte,
by default) takes a bull bar with two spot lights, a roof basket carrying a
solar panel on the left, an aluminium storage box and three jerry cans across
the rear (water, petrol, water), an awning bag along the side, mud flaps,
window visors, the spare on the tailgate, the door mirrors. The Kadjar (navy
blue, gloss, by default) takes two roof bars across its roof — standing on
their own feet, or on the factory roof rails when you fit those — and its door
mirrors; it is drawn with its own marks: the C of its daytime lights, the
diamond in a chrome-barred grille, black cladding round the arches, a spoiler
over the raked tailgate, two-tone wheels. The Trafic (white, gloss, by default)
is the van as it was photographed: a 430 W solar panel in a frame on the front
of its roof and its big door mirrors, each a switch; a short high bonnet under a raked
windscreen, one flat flank from the sill to the roof with a swage at the belt,
no window behind the cab, barn doors at the back with tall lamps in the
pillars, steel wheels under plastic caps. The Zoé (white, gloss, by default)
is the small electric hatchback as it comes, with its door mirrors as its one
switch: a short bonnet falling to a nose with no grille — a chrome bar and the
big diamond that is its charging hatch —, a windscreen far forward, a roof
arcing down to a steep hatch, the rear handle hidden in a black C pillar,
five-spoke alloys. Picking a model brings that car as
it comes; the one you left keeps what you dressed it in while the garage stays
open. Four boats join them: the **Whitsundays day cruiser**
(a motor catamaran with a shaded upper deck, the ordinary boat out to
Whitehaven), the **Viper** (Airlie Beach's jet boat to the outer reef — six
rows of belted benches, the helm console, two waterjets at the transom), the
**Alison Maree** (the Bremer Bay catamaran that takes you out to the canyon's
orcas — a glass wheelhouse and a big open upper deck) and the **Solar
Whisper** (the Daintree River's silent electric boat to the crocodiles — a long
narrow hull, benches along both edges so every seat has the water, a roof tiled
with solar panels, the croc cam's screen under its front edge, two electric
outboards). Their liveries are guesses you can repaint. A trip can drive a
boat, but a piece usually borrows one: the Virée panel's **Vehicle** row keeps
the trip's vehicle or picks any other model for that piece alone, in a paint of its
own, and a boat leaves a wake that grows as it gets under way and settles when
it halts — long behind the Viper, barely a ripple behind the Solar Whisper.
Two **ferries** carry the car across: the **Spirit of Tasmania** (Bass Strait —
a white hull with the red band and funnel its operator calls its brand) and a
**Mediterranean ferry** of the France–Spain–Morocco crossings (no one ship: a
navy hull under a white superstructure, two funnels side by side, a long open
aft deck). A ship is drawn bigger than the rest. When a piece borrows a ferry,
**Boarding** (on by default) opens on the trip's car at the quay: it drives up
the stern ramp and disappears inside, the ferry crosses like any boat, and the
car drives off over the bow ramp at the far side. The vehicle turns on a turntable while you dress it (drag
to turn it, the arrow keys turn and tilt it; it stands still if your system
asks for less motion), drawn by the very renderer the map uses, so what the
garage shows is what the opener gets. The garage opens from the opener's own
panel («Configure the vehicle…», with Cancel and Done) and lives in the trip's
settings as its Vehicle section, where every switch writes at once. On a wide
screen both show the vehicle beside its choices, which scroll on their own, so a
switch far down the list is seen on the vehicle the moment it flips.
That section holds the trip's **fleet**: the vehicles the journey drives, the
first being the main one (what a stage that names no other drives), each with
**its story** — how it set off, then every change on the way, dated (the Prado
repainted Raptor black at Melbourne, say). Name the place where it happened
and, when the trip knows the day it reached that place, the change takes that
day. Pick a row and the garage beside it dresses that state; a change keeps
its vehicle's model, since another model is another vehicle. A piece shows a
vehicle as it was on the piece's own day, and «Configure the vehicle…» from a
piece dresses the state in effect on that day.

When a piece's **Vehicle** row keeps the trip's own (its default), Virée
**changes vehicle along the road**. A stage can name another vehicle of the
fleet, or a model borrowed for the day (the select beside its place style, in
the stage's card, with its paint beside it for a borrowed model); a place can say how it was reached (its **Reached by**: a
boat to Whitehaven, the Solar Whisper up the Daintree); and under the trip's
**water rule** (Trip settings → Vehicle, «On water, a boat by itself»; on for a
new trip, off for one made before it — such a trip asks once, at the top of
the Map view's Vehicles panel, with a dot on the Map switch pointing there:
*Sail them* or *Not now*) a hop that crosses the sea sails, from
the shore it leaves to the shore it reaches, on the boat the rule names. Its
**Fine settings** hold the two distances the coarse coastline needs: water
narrower than the **bridge** length stays a road, and a stop within the
**shore** distance of a coast counts as ashore. Each vehicle wears its look of
the day, so the Prado drives green until Melbourne and black after; a swap is
marked by a splash and a repaint by a sweep of the new paint. The water is read
on the coastline the app already ships (Natural Earth 1:50m, no network), with
one rule: a hop sails only when it changes land or ends at sea. A curve that
cuts a bay the road went round stays a road, while a strait such as Gibraltar
sails (Africa and Eurasia are one land on that map, so a strait is water whose
two shores lie much further apart round the coast than across it). A river or
a lake is not on that map: a river cruise is set on its place by hand. The
panel lists the piece's own road hop by hop, the same rows as the overview's
band below, read off what the frame draws (its grouped stops, its curve, the
sea its coastline test found), and a tap on a hop that leads to one of the
trip's places changes it there.

All of this can be read and changed in one place: the overview's **Map** view
lists every **hop** from place to place, stage by stage, under the water rule's
switch and boat (a card beside the map on a wide screen, folded to one line
until opened; *Vehicles, hop by hop* on a phone). Each stage folds into one
row — its vehicle, its hops, its kilometres and a strip of its hops — and opens
by itself when it holds the day shown or a hop driven over the sea. Open, it
lists only the hops that differ (at sea, set by hand, not driven); the ones
that simply follow the stage's vehicle fold into one line, *5 hops by Prado*,
that unfolds them. Each row shows the hop's kilometres, a bar of its road and its
sea (blue where it sails, amber where the vehicle drives over the water), the
vehicle that makes it and why: *set here*, *water*, *stage* or *trip*. A tap
opens three choices: one vehicle for the **whole hop**, a **boat for this
crossing** alone (K'gari on the Viper while Bass Strait keeps the Spirit of
Tasmania, with the road on either side unchanged), or **Not driven** for a
flight or a train. Virée then fades the vehicle out after the stop and back in
before the next one, and dashes the trail between them. The band reads the
sea on the straight line between two places, so its kilometres are rough;
the Virée panel's rows follow the piece's drawn road.
When the boat that takes a crossing is a **ferry** (the water rule's boat, or
the one a place was reached by) and the road's vehicle is a car, the car
**boards** it there. It drives to the quay and stops, and the ship docks just
ahead. The car lines up with the stern ramp and drives in. The ship crosses,
and at the far quay the car drives off over the bow ramp and on to the next
stop. Each of the two beats adds under two seconds to the drive. The
**Boarding** switch in the panel's Vehicle group turns this off, and the ferry
then takes over at the shore like any boat. On a wide map, where the strait is
shorter than the drawn ship, the ship holds still mid-strait while the car
drives on at one end and off at the other.

**Itinerary** is the one you compose yourself (and the editor Virée borrows for
your own places) — though, like Virée and the Recap card, it can also take
its stops from the trip's **legs** or the **photos'** own positions, the
editor then showing the list it will draw (edit one and it becomes your own
map): pick the stops on a map — click to drop one where you like, drag it to move it, take
one of the trip's own places with a click, or find it by name through the same
opt-in place lookup the legs use — and the pen travels them in order, bowing
from stop to stop, waiting at each for as long as you ask. The **camera** can
follow the pen too, with the same presets as Virée's (a view width in
kilometres, a pull-back on long hops, an opening and a closing shot on the
whole map, a centred smoothing and a look-ahead), north always up and what it
frames cut at the map's box — and, with the background on, the finer tiles
along the road come with it, at every zoom the camera takes. The small map in
the panel is the very projection the export draws, run backwards, so what you
point at is what goes out. To **find** places, **Pick them on a map…** opens a
big one, drawn over the coastline the app ships (no network): pan, zoom and
pinch it, and every tap on a town or on one of the trip's own places (a hollow
ring) is the next stop, joined to the one before as you go — one, two, three,
as many as the trip holds (there is no cap: a three-digit number simply
shrinks to stay inside its dot). A tap on a **line** adds a stop between its
two ends, on the nearest town; a tap on empty ground does nothing (a switch,
*Snap to towns: off*, drops a stop exactly where you tap instead). A stop you
**drag** does what its landing says, told while you hold it: dropped on
another stop the two **swap** numbers, dropped on a line it is **inserted**
between that line's two stops, dropped anywhere else it **moves** there. The
small map in the panel follows the same three rules. A tap on the number of
the stop already picked in the list lets you **type** its new number, the
others making room. Every one of these is a real step of the map's own
**undo and redo** (the arrows at the foot, ⌘Z and ⇧⌘Z), and a note on the map
offers *Undo* right after a drop. A place can be searched for and added, and a
stop you dropped with no name is offered the nearest town's (never given it). The list beside the map
**reorders by drag and drop** — grab a row by its grip (⠿) and drop it
anywhere; held near the list's top or bottom edge it scrolls, so stop 110 can
go first without letting go — and its ↑ / ↓ arrows still move a stop one place;
the list in the panel drags the same way. That panel list keeps **every stop**
in a box about ten rows tall that scrolls, a picture glyph marking the stops
that hold one, and a click on a stop opens its own **popover**: where it is on
a mini map (click empty ground to move it there, a hollow ring to give it one
of the trip's places), its name with the same place search as the legs, its
**state** — so it is written `Sydney, NSW`, in full, in parentheses or by its
name alone, like every place of the suite, with *Written as* on the opener
choosing for all the stops and a stop able to depart from it —, its latitude
and longitude, its picture, and Earlier / Later. A stop adopted from one of
the trip's places, found by the search, tapped on a town of the big map or named
after the town it offers knows its state and country from the start. For the
others, **Fill from the town index** under either list writes the state of every
named stop the shipped index answers for without doubt — a town of the same name
within 15 km, else a town within 10 km whose neighbours all lie in one state, so a
stop on the Queensland–New South Wales border is left to you and the line says
how many were. A stop dropped by hand with no name knows only where it is. The towns come from the
city index the app ships, so the map needs no network; the OpenStreetMap
background is the optional one above, off until you turn it on. Nothing is
written until **Done** — Cancel or Escape leave the stops as they were. Each stop can carry **one
picture**, and how they are shown is the point of it: **pinned** beside their
own dot as the pen lands (several on screen at once, on paper or bare, with a
stem down to the dot), on a **card** under the map captioned with the stop's
name, **filling the frame** behind the map with a dim so the line survives, or
laid out as a **strip** along the edge with the stops still ahead held back. A
stop that holds no picture draws nothing — never the one before it standing in
— and the panel says so before you export. The map is yours to place (top,
middle or bottom, kept left, centre or right, at a size, on a translucent
plate for a busy picture, over a chart's lat/lon grid if you want one) and to
dress: the line's width and its two colours, the stops still ahead dashed,
faint or hidden, the dots and their size, numbers on them, the names at the
ends, where the pen is, everywhere it has been or on every stop, a north
arrow, and the distance travelled in km or miles counting up with the pen —
the straight-line sum of what it has drawn, never a road distance. **Real
geography** can sit inside the map's box too: switch on its OpenStreetMap
background and the tiles for that region are fetched, laid onto the opener's
own projection (so the stops land on their towns to the pixel) and drawn in
the preview and the exported file, at a strength you choose, with the credit
the licence asks for in the corner. The pen can
be a dot or a little plane, the badge's caption can follow it from stop to
stop, and it ticks at each arrival on the same voices as Défilé. Every opener
runs on the same clock as the badge, in the preview and in the file.

**Vitrine** is the vehicle on its own, with no map: the trip's car (or any car
of the garage) presented in a place, through an entrance, to an ending, in a
look, drawn by the same software renderer as Virée's car. Eleven places —
showroom, city, desert, ferry, lake, beach, car park, mountain road, service
station, bivouac, forest — each with its variants (the ferry's open car deck is
packed with parked cars and vans in lanes, like a real crossing), an hour of
the day (dawn, noon, sunset, night) and weather (dry, rain, mist) outdoors, as
a full scene or a floating diorama. Six entrances: it drives in, assembles
from its exploded parts, drops from the sky, is drawn line by line, appears
under the lights, or comes in stop-motion. Where there is a road the vehicle
**never stops in its lane**: it keeps driving while the scenery scrolls past,
pulls over to the shoulder (indicator on, brake lights), or leaves the road for
a clearing or the sand; a place without a road keeps it still. On the beach it
drives the hard sand at the water's edge, K'gari style, and steers round
driftwood, a rock and a dingo. The look is colour, a blueprint or a riso print;
a **Start from** row gives a dozen finished recipes, and changing one keeps
your vehicle and your words. The **Place line** rewrites the badge's place
(a ferry crossing is whatever route you type — Algeciras → Tanger Med,
Melbourne → Devonport), and the badge comes in once the entrance is over, stays
all along, or never.

*A **Route** opener used to draw the trip's own shape from the legs' located
places; the Itinerary replaced it, and a piece composed with one is converted
into an itinerary of those same places when the trip is next opened.*

**Nothing is keyed by a file name.** A post records the *day* it tells, never a
filename: exports get renamed and re-graded between tools, and a tracking system
built on names goes stale the first time you touch Capture One. A post does
point at a picture, but only as a hint for re-finding it — lose the file and the
post still holds its day and its badge. Trips live in their own IndexedDB
database and autosave as you edit; a refused write (private window, full disk)
is said out loud rather than swallowed. The two arrows at the top of the
overview and of the piece editor — and `⌘Z` / `⇧⌘Z` — step the whole trip back
and forward: a badge moved, a leg resized, a piece added or deleted, the look
you were trying out.

**A post is a deck.** The hook is slide one; add as many pictures after it as
you like, each with its own optional caption, and add the trip's
**call-to-action card** — headline, sentence, link and a **QR code**, edited
once in the trip's own settings and shown by every piece that holds it. A
reel or a single photo is the same model with a deck of one, so a piece can be
re-cut into a carousel without being rebuilt. **Export the piece** writes every slide in the
format the deck says it is — a still as a PNG, what moves as an MP4 — into a
folder you pick (or downloads them one by one where the folder picker is not
available), slide after slide in deck order and named so a file listing is
already in swipe order. The button is pinned at the bottom of the Export tab, and
its menu offers every slide as a still, the open slide as a PNG and the hook as a
video; the header's **Export** does the same as the pinned button from any tab. The
looks are taken when you press it: a look changed while a reel encodes waits for
the next export. While it runs the pinned bar becomes the run, and stays on every
tab — a segment per slide, the slide in hand with its stage (Render or Encode,
then Write) and how far an encode has gone, the time left once one slide has
measured it, and a Cancel that keeps what was written — while the deck band
marks each slide waiting, in hand, ✓ or !. Each file is written the moment it is
made. While it runs, the Export tab and the deck's order are locked — the run
follows them — but every slide stays free to retouch, and the run names what was
edited meanwhile when it ends. The order is
yours, and so is the time: under the picture, at every width, the deck is **one
band** — every slide end to end on the piece's clock, a clip as wide as its cut
and a still as wide as the seconds its inspector gives it, slid under a needle
that never moves. Drag the band (or use the arrow keys on it) and the slide under
the needle is the one open; ▶ or `Space` plays **the whole piece**, slide after
slide, on the stage. The open slide's cell carries a **grip at each end**: drag
one to make a picture hold the screen longer or shorter, or to move a clip's in
or out point — the other end stays put, and the change is written once, when you
let go (the Content tab's *On screen* slider is the same number). `+` opens the
**Audition** (below).

**Every slide moves.** Hold a slide on the band for a moment — a quick drag
still moves through the piece — and carry it where it should go: the band slides
under it at either edge and a bar shows where it will land. `⋯` moves the open
slide to the start, earlier, later or to the end, **duplicates** it (a copy right
after it, with everything on it), removes a picture (a piece keeps at least one),
and adds or removes the trip's card; `⌥←` / `⌥→` on the
band move the open slide. A slide takes everything it holds with it — its
picture, opener, shades, words and badge — so the first slide is simply the one
that opens: it is the piece's cover, and the picture an agent calls slide 1. The
trip's card can sit anywhere too; its words stay the trip's. The **piece's
badge** stays with the slide that carries it: if another picture now opens the
piece, its Content tab says so and offers *Bring the badge here* (its opener
comes too when that slide has none of its own), any other slide's Look tab
offers *Carry the piece's badge here*, and a badge that is not on the first slide
is marked `★` on the band.

**How long a slide lasts.** The Content tab's *Slide* section says it as a sum
— *On screen 6.4 s: Virée 5.9 s + 0.5 s on the picture* — and names who decides
it with one switch, the only thing that changes the owner (switching keeps the
length where it was). On a new slide **the opener decides** (Itinerary, Virée,
Défilé): the slide is the opener at its **Pace** (½×, ¾× or its own 1×), then a
**Hold after** on the picture — so when the opener grows (a ferry crossing, a
stop, the recap's beats) the slide grows with it. A slide can instead be
**Fixed** at a number of **Seconds** — for a reel cut to a beat — and then asks
one question of a longer opener: **speed it up** to end with the slide (the
default), or **cut it**, hatched at the end of its cell. The opener is never run
faster than the time it takes to see a picture or drive a leg (0.35 s on its
shortest beat — a short drive to a ferry's port is one); a fixed length under
that runs it at that pace and cuts the rest, and says so.
The numbers are the suite's sliders: drag them, tap one with a finger, or type a
value — click its number, hold it under a finger, or press Enter. A mouse only
ever drags (Shift for fine steps): a plain click never moves a value.

On the band under the picture the open slide's cell draws its parts — a bright
rail under the opener, a faint one under the hold, the opener's own end dashed
when it is sped up, the stretch where Virée is at sea striped blue with a tick
where the car drives aboard and off (a cut slide draws only what it keeps) —
and its end grip negotiates: past the opener's end it drags the hold, inside it
the pace, resting on the opener's end and stopping at the fastest pace allowed,
the cell saying which (*hold 2.5s*, *68%*, *fastest 35%*). Under a finger an
end is also grabbed just outside its cell, a grip held against the band's edge
slides the band so the slide keeps growing, and an end let go there is brought
back into view. Pressing a grip pauses a playing piece. A clip's cut is its
length, so trimming a clip fixes it. The badge's exit lands on the slide's end,
except on a slide too short to let it rest after its entrance, where it simply
stays.
*Goes out as* says whether the slide leaves as a video or an image and why,
with one verb to deliver the other. A slide may last up to a minute; pieces
made before this rule keep their length to the frame.

**Any slide can hold what the hook holds.** Being first is what makes a slide
the hook; what it *carries* is each slide's own. Open another slide and the
Look tab offers it an **opener** of its own — three legs in one day can be
three itineraries in one carousel, a Virée halfway through is a second reason
to keep swiping — plus its own **shades**, and a **badge**: *Off*, a **chapter
mark** (the piece's badge at about a third of its size, in a corner, its
words rewritable for that slide — `NOON · 12`) or *Full*. The badge keeps the piece's look on
every slide it sits on, so a deck still wears one signature. The Content tab
gives every slide but the trip's card free **Text** lines: type, drag one on
the picture, size it, give it its own ink or the trip's. A line can **blend**
with the picture under it (multiply, screen, overlay, soft light, difference,
luminosity) or **mask** it: *Picture in the letters* lays a wash of your
colour and strength over the frame and lets the photograph show only through
the type; *Letters cut out* takes the letters out of the picture down to a
flat ground. A slide's words sit under its badge, so a mask never hides the
signature. On the band, a cell marks what its slide holds — `◆` an opener,
`#` a badge, `T` words. The stage, the rail, the PNGs, the videos and the
Studio bridge all draw a slide from the one function, so what you see is what
leaves.

**A slide can be a video, and it plays on the stage.** Put a clip on the hook
or on any content slide and it plays when the piece reaches it; **Cut** on the
band opens the Studio's own trim bar in its place, looping the stretch while you
**cut what it delivers** — in and out handles that never cross, `I` / `O` to cut at the playhead, the
picture following whichever handle you drag. A **speed** menu (¼× to 4×) plays
the stretch faster or slower, on the stage and in the file alike: what you
watch is what goes out. The badge is timed by the clip — its entrance lands on
the first frame of the stretch and keeps its own pace whatever the speed — and
pauses settled on the in point, the composition view the band and the PNGs
show. The filmstrip in the Picture tab still chooses the in point by pointing
at the clip itself, and slides the whole stretch along it. A slide stores its
in point, its screen time and its speed; the stretch of the source is derived
from the three, so the bar, the band's length and the export can never
disagree. Exporting burns the badge (or the caption) into the clip through the
**same WebCodecs pipeline the Studio exports with** — cover-cropped into the
post's frame, the shades applied per frame, the clip's own audio copied through
untouched — and a re-timed clip keeps its sound **stretched to match**, its
pitch kept — or, on the slide's **Sound** row under *Speed*, like a tape (the
pitch moving with the speed), as in the Studio. A Défilé's ticks become the track of a photo and
of a clip recorded without sound (most drone footage), and are **mixed into** a
clip's own sound only when its "Mix in" switch is on — off, the clip keeps its
own sound and the export note says the ticks stayed out. It reads MP4 and MOV (what the demuxer handles) and says so plainly for
anything else; the PNG export has no such limit.

The QR code is generated **on your machine** — a ~250-line encoder in
`shared/lib/qr.ts` rather than a call to a web service, because a card that
fetched its own QR would be the one place the suite phoned home. Byte mode,
error-correction level M, versions 1 to 10 (213 characters); a link that does
not fit is refused with a reason rather than drawn as a code that scans to half
a URL.

**A RAW at full quality.** Beside the Develop door of a slide whose picture
is a camera RAW — a file of yours, or a Winnow picture whose original is a RAW
— a small menu chooses what it is read from: its **camera render** (or the
Winnow proxy) or its **sensor**, decoded in your browser by Develop's own
engine, with the file's lens shading and warp corrected. A drone DNG of yours,
whose render is a 960 × 540 picture, goes to its sensor by itself; a Winnow
picture only when you ask, since its original is downloaded once for the
session. The stage, the Develop sheet and every export (video, stills, the
opener) then draw the sensor's picture, at up to 4096 px. A collage's cells
keep their render.

**Develop: a picture's own correction.** On the Picture tab, one settled row
says what has been done to the open slide's picture — `As shot`, or
`+0.7 EV · highlights −40 · vibrance +15` — and **Develop…** opens a sheet
over it: exposure (in stops), brightness, contrast, highlights, shadows,
whites, blacks, temperature, tint, saturation and vibrance, with the trip's
look underneath so a correction and a grade are set in one place. The picture
on the sheet is exactly what the piece will deliver — the correction, then the
look, then the output transform — and a drag across it wipes to the untouched
frame (hold the corner chip to see it whole; **A/B** in the header turns the
wipe off and on). With **A/B** off, the picture at its fitted size **swipes**
to the slide before or after, as in the Develop tool — a drag, a flick, a
sideways trackpad sweep, or ← / → — over the piece's slides that hold a
picture, a collage entered on its first cell; a page **writes** this slide's
numbers first, as Done would, so Cancel only takes back the slide on screen.
Two **arrows** on the picture's edges page too, A/B on or off.
A clip slide **plays** in the sheet — ▶ or Space, a bar to
scrub — so a correction is judged moving; the piece behind the sheet does not
play along. The correction bakes into the
same single LUT the grade already goes through, so the stage, the slide rail,
the PNG deck and the hook clip all pick it up with nothing else to do. It
belongs to **that slide**, like its framing: it is never inherited by the next
picture, and ↺ puts it back to as shot. Every luminance move keeps hue and
keeps a grey grey; only temperature and tint tint. Under the curve, the
**colour mixer** moves eight bands of colour on their own — the hue, the
saturation and the luminance of red, orange, yellow, green, aqua, blue,
purple and magenta — so a blue sky can be darkened or a lawn calmed without
touching a face; a grey is never moved, and a hue shift keeps its light.
**Vignette** is Lightroom's post-crop one — Amount, Midpoint, Roundness,
Feather and Highlights (a bright corner keeps its light) — shaped on the
picture AS CROPPED, so it follows a crop that is moved or turned, and the
file gets exactly the vignette on screen. The mixer's
**B&W** switch — on its header, there whether the section is open or folded (or **V** in the Develop tool) — turns the picture black and white
and the same eight bands into eight lights in grey — a red filter's dark sky
is blue −100 — while the colour mixer is kept for when colour comes back.
Under it, **colour grading** has Lightroom's wheels: a colour and a light for
the shadows, the midtones, the highlights and the whole picture — drag in a
wheel (the angle is the hue, the distance how strongly it tints; the arrow
keys work too), and **Balance** and **Blending** say where the ranges meet
and how far they overlap. A wheel colours without brightening; only the
**Light** slider under it moves the light. On a JPEG or a Winnow proxy
the sheet says so — an 8-bit picture has nothing above white to give back;
developing a RAW is what the next phases are for (`docs/photo-develop.md`).

**From Develop.** When a roll of the Develop tool holds the slide's picture
with work on it, a **From Develop** row under the correction names that roll,
and **Use** takes the picture's whole edit: its develop and its look into the
slide's own fields — where they stay yours to change — and its perspective,
lens, detail, repair, layers with their masks, and post-crop vignette, drawn
by the stage, the rail, the PNG deck and the painted clip. Its crop and border
stay in Develop: the frame is the slide's. It is a **copy** with where it came
from, not a link: a later change in Develop is offered as **Update**, never
pushed, and the ✕ takes the edit off while the correction and the look stay.
It belongs to the file it was made on — a slide given another picture draws
none of it. A picture developed on its **sensor** in Develop is taken
too, when this slide can reach that sensor (the file is the RAW, or the
Winnow picture's original is): the slide then reads its sensor and draws the
develop exactly as Develop renders it; the Develop sheet goes on editing its
numbers over that sensor. Where the sensor is out of reach it is refused, and
the slide draws the camera's own render. Several rolls holding the picture are listed
behind the row's ⋯. The Develop sheet itself shows the correction and the
look; it says so when the picture also carries an edit it does not draw.

**The same light on many pictures.** The sheet's header has **Copy** and
**Paste** — one set of numbers kept for the session, never stored, and the
same clipboard the Studio's sheet reads, so a correction crosses the two tools
in two clicks. **Presets** are your own book, the same list in every Develop
sheet (Trips and the Studio): *Save preset…* keeps the numbers
under a name of your choosing (there is no factory set). Each preset is one row
that says what it does under its name; a click writes a copy of its numbers
onto the open picture, and a dot marks the preset whose numbers are the
picture's. The row's ⋯ updates the preset with the open picture, renames it,
clones it (the first free name, `Dusk (2)`, prefilled and editable) or removes
it — with an Undo in its place for a few seconds, and without touching any
picture it was applied to: a preset is applied, never followed. A name already
in the book is never replaced by a rename or a clone. The book is kept in this
browser, or on a connected Winnow if you pick it there, and then follows you to
another device; a change made on two devices is merged by name, never asked
about. The presets a trip kept before the book existed are brought in once.
**Apply to…** offers what is worth a batch:
*the other slides of this piece* and *the other pictures of this day*, each
verb naming its count; a click writes the same numbers onto each of those
pictures as its own copy, right away, while **Done** still writes the picture
in hand. A whole trip is deliberately not offered: a day is the largest set one
light is likely to hold.

**The Studio and Trips are joined up.** A piece can link the Studio project
its clip is graded in — pick an existing one or create it from the piece — and
the badge is then **sent into that project as an intro scene**. One export from
the Studio carries the grade, the telemetry overlay and the day badge, so there
is nothing left to join afterwards on a phone. Sending is explicit and
repeatable: everything the bridge writes is named `roadtrip:…` and lives in one
scene, so a second send replaces the first and never touches the grade, the
trim, the telemetry elements or your own intro. The piece's **shades** go too,
whole, as the scene's own: the same gradients, arriving and leaving with the
hook. A shade that follows the badge is sent as the shape it draws at that
moment, since nothing in the Studio is a badge to follow. What crosses is the
slide that carries the piece's badge. When the piece **ends on the trip's call
to action**, the send also writes that card into the project's **outro** — the
same card the carousel exports as its last slide, appended here after the
footage of the reel; a card placed earlier in the piece stays in Trips, and the
panel says so — under the same
rules: a resend replaces it, unlinking removes it, and an outro you composed
yourself in the Studio is never overwritten (the panel tells you the card
stayed behind instead). The hook picture's **correction** — its exposure,
tone and colour from the Develop sheet — goes too, onto that media in the
project, so a reel from the Studio wears the correction the badge was composed
over; a resend replaces it, unlinking removes it, and a correction you set on
that media in the Studio is never overwritten. The picture's crop and the
trip's title style stay in Trips, as the panel says.

Currently in place: the trip, its days and stages, the grid, day-keyed posts,
the badge — words, temporal line, per-piece styling, animation and picture
treatments — the deck through to its PNGs, an opener, a badge, shades and
blended or masked text on any slide, clips that play, trim and re-time on any
slide and leave as video, the located places a stage went through, and the
bridge into the Studio.
A portable `.json` export of a trip is the phase that follows.

## Develop tool

The third editor, for photographs — and clips — you mean to **develop** rather
than compose. It opens on your **rolls** — cards grouped by where each is
kept, with the first pictures as a cover and how many are developed — and a
roll is a set of pictures, each keeping its own develop and its own **look**,
applied after its correction.

**Making a roll.** *New roll* asks for a name, where to keep it when a Winnow
can keep rolls too, and whether to start with the photos ticked in the Library
(a folder, or a day on your instance). Inside a roll, **Add** brings pictures in two ways: *A day
on …* opens one day of your Winnow — photographs only, everything the roll
does not have yet ticked, what it has already marked — and adds references
without downloading anything; *N ticked in the Library* adds the photos
ticked there, counting only those the roll does not hold yet. With one way
available it is a single button, and it is gone when there is nothing to add. A roll holds a
*reference* to each picture — its name, size and content hash — never a copy of
the file. A picture that came from your Winnow comes back by itself when the
roll is opened, even after a reload and without passing through the Library:
the picture you open is fetched from the instance, then its two neighbours on
each side, and the band shows the instance's thumbnails meanwhile. It is
only ever asked of an instance you connected, and the roll says so when it is
not signed in (*Sign in*, *Try again*), when the instance no longer has a
picture, or when a picture lives on an instance this browser is not connected
to. A picture from your own disk is found again from the folder it came from:
*Add › A folder on this computer…* remembers the folder for that roll, so the
next visit reads it by itself where the browser still allows it, or after one
click on **Reopen** — and dropping photographs or a folder anywhere on the roll
finds the ones it already holds and adds the others. (Remembering a folder
needs Chrome or Edge; elsewhere a pick or a drop lasts the session.)

**Developing.** A roll opens in its editor: the picture large, the roll as a
**band** of its pictures under it (or a column beside it — see *The band*
below), and beside it the same controls as the Develop sheet in
Trips and the Studio — the histogram, the sliders, your presets, the
before/after wipe and zoom, and the picture's **look** (LUTs, output
transform, grain), applied after its correction. With **A/B** off, the
picture at its fitted size **swipes** like the Winnow lightbox: a finger, a
mouse drag or a sideways trackpad sweep slides the picture before or after
in under the hand, a flick or a quarter of the stage turns to it, a shorter
drag settles back, and the roll's two ends resist; it opens on its cell's
still and sharpens as it decodes. Zoomed, the same drag pans, and with A/B
on it places the divider, as ever. The divider's **before** label is a menu
while the split is open: **As shot** (the default), or **Without** one
section or one slider set on the picture (`Without Colour`,
`Without Vibrance`) — the left side then shows your correction without it,
side by side with the whole of it, and the label turns to the accent so it
is never taken for the original. The choice stays as you page through the
roll, like the line; on a picture where nothing of it is set the left side
is as shot until one is. The Trips and Studio sheets have the same label.
The histogram draws the
three channels apart, so a sky whose red alone has gone is seen; **J** — or
a click on its ◤ / ◥ at either end, with the share clipped beside it — paints on the picture what has gone to
white (red) and to black (blue), and the pixel under the pointer is read
under the strip as the file will hold it (`R 212 · G 180 · B 96`, or
*clipped to white*). The Trips and Studio sheets have the same strip and the
same click. Under the light and the tone, **Presence** opens with Lightroom's three:
**Texture** (local contrast at a small scale — pores, bark, fabric — and a
smoothing below zero), **Clarity** (the same at a large scale, on the
midtones only) and **Dehaze** (the haze read from the darkest channel around
each place, in light, and taken out — or added below zero; a bright sky
darkens with it, as haze removal does). Each looks around the pixel, so its
scale is a share of the picture and the stage shows what the file will get;
they are the Develop tool's, like the Detail tab, and not in the Trips and
Studio sheets. The inspector's sections fold, like Trips' and the Studio's:
click a section's title bar to close or open it; a closed section with
anything set in it keeps a dot beside its name. Levels, the curve, the mixer and
grading start closed. What you fold is remembered while the tab is open — from
one picture to the next, and across a reload — and never written to the roll.
The Crop tab folds the same way (Crop, Borders, Perspective, Lens, and the
Apply-to blocks; Borders starts closed). What a setting does is explained
behind the small **ⓘ** beside its name rather than under it, so the column
holds the controls; what a line says about the picture right now — why it
leaves at this size, the copyright that will be written — stays in the open.
The **Auto** section is one bar: **Auto** (or **⇧A**) runs the steps ticked in Settings ›
Automatic, the bar names the verbs that still hold their answer, and its **▾**
opens every verb on a line of its own, each with its switch. The verbs
write numbers from the picture *as shot*, so pressing one twice gives the
same answer: **Auto tone** places the light with Exposure, Contrast, Whites
and Blacks — luminance only, so no colour moves and no channel is stretched
against another — reads the white point on the brightest channel, and checks
its answer on the picture's own pixels, backing off before more than half a
percent of it would burn or crush; a night whose lamps are already at white
and a snow field whose blacks are already black keep their key, said as
*kept dark* / *kept bright*; **Auto colour** takes half the cast off what is
nearly grey, thirty units at most, and refuses a picture with nothing grey
in it — still the wrong answer on a candle-lit room, which is why it is its
own button, and the **grey picker** of White balance (**W**) asks you for a neutral instead and solves it
whole; **Auto bands** compresses the ends where the picture leans — Shadows
lifted, Highlights pulled down — part of the way, reading the picture as
Auto tone's exposure left it, held back on a picture dark or bright on
purpose, and says when it stops at its own reach. While a verb is lit, the
**Amount** at the top of the ▾ menu doses them all at once — 0 % is the picture
before Auto, 100 % Auto's answer, up to 150 %, held back past 100 % before
anything burns — the bar says it when it is not 100 %, and the last one chosen
is the next click's on this device. Two more live where their sliders
are: **Auto detail** (the Detail tab) sets the noise reduction from the ISO
the file says — nothing under ISO 800 for luminance, each stop above adding
more and holding the sharpen off the strong edges — and the sharpening from
what the picture is developed from: the most on the sensor's own data, less
on the camera's JPEG, none on a proxy, said; the radius and Detail are yours.
On the sensor of a DNG that states its own noise (`NoiseProfile`: DJI's do),
that figure is read in place of the ISO — two cameras at «ISO 100» are not
one noise — and the file's `BaselineSharpness` scales the sharpening; **a DNG
newly put on its sensor opens with Auto detail on** (a Mini 2 at its base ISO:
colour noise 32, sharpen 35, no luminance reduction), as a Mac or Lightroom
apply noise reduction and sharpening to every RAW. One click on the switch
takes it off. A picture already on its sensor is left as it is.
**Auto upright** (the Perspective fold) reads the lines that stand and lie —
a building's edges, a wall's courses — and where they converge writes the
Vertical and Horizontal that make them parallel, with the Zoom that hides
the corners it empties; lines that do not agree on one vanishing point are
refused rather than guessed at. Each is a **switch**: a second click
puts back what its own sliders held before it and leaves the others alone, so
of Auto tone and Auto colour you keep the one that helped. A lit switch still
holds its answer, a dashed one found nothing to change, a half-lit one has
been moved by hand since; ⌘Z lights and dims them by itself. Auto colour and
the grey picker share the white balance — the newer replaces the older, and turning
Auto colour off gives back the balance from before either. The switches are kept
with the picture's develop — in the roll, the recap, the trip or the Studio
project that holds it — so a picture reopened, after a reload too, shows
them as you left them (a develop saved before this shows them off, its
values unchanged). **My own**, listed in that menu once this device holds a model learned
from your rolls (Settings › Learning → *Your model*, the two files
`training/` exports), writes the eleven sliders at once as your hand would
set them on this picture — from the picture as shot, its light and the
camera's facts, the three things the training file carries — as one switch;
the runtime that runs it (ONNX Runtime, about 14 MB) is fetched from this
site the first time it is pressed, and nothing leaves. And one **Auto**,
first in the row, runs your recipe: the steps ticked in Settings › Automatic
(tone, bands and detail until you say otherwise; colour, *my own*, level
and upright when you tick them), in a fixed order, each
through its own switch — so any one can be taken back alone afterwards, and
a second click on Auto takes them all back. With *When a picture opens →
Auto*, an untouched photograph gets it the first time it opens, once per
session; one undo takes it back, and the making-of says which steps were
Auto's. Every setting belongs to the
picture it was made on — the develop, the look, the crop, the masks — so the
next picture keeps its own; **Sync…** is how one look, or one develop, dresses several. There is no Done: what you set is saved on
the roll as you go. **←/→** move along the strip, **↑/↓** go to the nearest picture in the row
above or below when the band is a grid or the contact sheet is up (rows with nothing to
work on are stepped over, and the column is kept while you go on), **\\** held — or the
picture itself pressed and held still — shows it as shot, **Z** goes closer and back, **⌘C** copies everything done to the
picture on screen — no dialog — and **⌘V** pastes it onto the picture on
screen, or onto every picture marked in the band when some are. What a paste
carries is a standing choice, ticked in **Sync…** beside the paste glyph:
**sections** — develop, look, crop, border, perspective, lens, detail,
vignette, repair, layers. A section the copied picture never touched is never
pasted, so a target keeps its own. The keys hold while a slider has the focus
(⌘⇧C is left to the browser: Arc copies the page's URL on it). **Shift-click**
marks a range of the strip and **⌘/Ctrl-click** one picture.

**Sync… is the one door a develop leaves a picture by.** The word beside the
paste glyph (or **⇧⌘V**, or *Sync…* in the selection bar) opens it under the
bar — the whole screen on a phone — as one sentence in three beats. **What**:
the ten sections as ticks, with *Edited here*, *Shared* and *All* to set them
at once and a dot on those this picture has something in. **To**: *All others
shown* (the band's filter counts), *The selection*, *Same light* (the same
golden hour, blue hour, day or night, on the same day) or *Same camera and
lens* — each with the number of pictures it reaches, the last two from what a
connected Winnow knows of each capture. Then the button, under a line saying
exactly what goes and to how many (*Develop · Look → 12 pictures*), and what
the clips among them take. While the door is open the band rings the pictures
that would change; after, each ticks, the line says *synced … · ⌘Z undoes*,
and one undo takes it all back. The door never resets: a ticked section this
picture has nothing in is greyed and skipped, its tick kept for the next
picture. For one section alone, the **⋯** of the Crop, Borders and Look
layers sections has *Sync crop…*, *Sync border…*, *Sync look…*, which open
the door with that one ticked. Look layers' ⋯ also has **Reset look**. It
replaced the ▾ beside Paste, the *Settings of…* sheet and the four *Apply … to…*
sections. **A setting can be switched off without losing it**: the dot
beside a set slider's name is a switch — a click takes that setting off the
picture and greys its bar, which keeps its number, struck through, until a
second click puts it back; moving the bar brings it back at the new value —
in Develop a dot is always that switch, never a mere mark, and Presence and
the Detail tab's sliders switch the same way. The
eye in a section's header (Light, Tone, Colour, White balance, Levels, Curve,
the mixer, Colour grading) does the same for everything set in it. Switching
off is an edit like any other: saved on the roll, taken back by ⌘Z, carried by
⌘C/⌘V, and the export, Trips and the Studio show the picture as you see it;
the correction's summary ends with what is off (`vibrance, curve off`), and a
preset keeps only what is on. A **right-click** on a set slider or on a
section's header — its **⋯**, the menu key or Shift+F10, or under a finger
the dot or the eye **held** — opens its menu: **Reset** (a section's only
reset: Levels, the mixer, the B&W mix — which stays black and white — and
Detail's sections have no link of their own under the sliders), **Hide** / **Show**,
**Show only** (everything else set goes off; while nothing has been switched
since, the same line reads **Show the others again** and puts back exactly
what was there, one Show only at a time), and **Invert hidden** once
something is off. While anything is off, a **pill** over the picture's
bottom-left corner (above the floating verbs on a phone) names it — one chip
per setting (Presence and Detail's included), or the section when all of it is off, a tap putting it back —
with **↩** (back to before the last Show only or Invert, while it stands),
**⇄ Invert** and **Show all**. Trips' and the Studio's Develop sheet have the
same switches, menu and pill. A **layer**'s sliders and curve switch the same
way, with their own menu, and act on that layer alone; what a layer has off
reads on its row in the list (`exposure off`) rather than in the pill, which
speaks for the picture's own correction. **Every glyph answers the hand that presses it, a finger
included**: it goes down a pixel at the touch and stays there a beat after
the lift; a verb that takes time — a paste re-rendering a RAW, an Auto, an
Apply to — keeps it down while it runs, with a hairline along the picture's
edge, then shows ✓ (or – when it could not) and says a word beside the
glyphs. A grey glyph, tapped, says why it is grey. In the band, the picture
⌘V would paste from wears a copy mark, and the pictures a paste or an Apply
to just wrote tick. Under a finger the glyphs take a finger's 34 px whatever
the screen's width — a tablet too. Trips' and the Studio's Develop sheets,
Trips' deck and the Studio's transport answer the same way. A **preset** saved here can carry the picture's look too (tick
*+ look* when naming it): the chip then dresses a picture in both. In the
Trips and Studio sheets, where a look lives elsewhere, the same chip applies
the numbers alone and says so. **⌘Z** undoes across the whole roll, and an
undo that reaches another picture than the one on screen opens that picture,
so what changed is what you see. The develop, the look, the lens and the
detail are ticked to start — what a roll shot with one body shares — and the
ticks are remembered. A picture's file, its RAW base, its title and caption and
whether it leaves are never carried. A cell of the band shows the
picture as it was last seen in the editor — developed and cropped — and its
pill says what is developed.

**The stage under a mouse.** A mouse wheel's notch zooms the picture about the
pointer, at least ×1.15 a notch even where macOS turns a slow notch into a few
pixels, and a trackpad's two fingers move a zoomed picture (the pinch zooms).
The stage tells the two apart by the way the events come — a glide streams,
notches are sparse and quantised — and decides once per movement, so a flick
never turns into a zoom halfway; the first lone notch of a macOS mouse may pan
a few pixels while the stage learns it. Firefox's wheel, which counts in lines,
zooms at the same speed. A mouse whose wheel spins freely, or a Magic Mouse,
streams like a trackpad and cannot be told apart: Develop's settings › Device ›
**Wheel** says what the wheel does on this device — **Auto** (the guess),
**Zoom** (every wheel zooms) or **Scroll** (the wheel moves a zoomed picture).
Whatever it says, **Shift** + wheel moves sideways and **⌘/Ctrl** + wheel zooms.
On a photograph, **Space held** is the hand: a drag moves a zoomed picture
whatever tool is armed — a brush, a subject, the dropper — and letting go
gives the press back to the tool. On a clip Space plays and pauses, and the
middle button is the hand. A **double-click** goes from the fit to 100 % (one
pixel of the picture per pixel of the screen) about the pointer and back —
with no tool armed and off the before/after divider, whose own double-click
still puts it back in the middle. **⌘ =**, **⌘ −**, **⌘ 0** and **⌘ 1** (Ctrl
off a Mac) zoom the picture in, out, to the fit and to 100 % — the page itself
never zooms — and on the Crop tab they zoom the crop's view. **Z** is the
double-click's jump from the keyboard: the fit, then 100 %, then the fit. The Crop tab reads
the hand the same way: two fingers or the middle button move a zoomed view,
a notch and the pinch zoom it, and the **Wheel** preference holds there too.

**Adjust follows a pass over a picture.** Under the histogram and Auto, a
**Start from** line holds where a develop begins: **Preset** — your own book,
its rows opening under the line (a sheet on a phone), a dot when the picture's
numbers are a preset's — and **Look**, which names the picture's look, opens
the gallery, and replaces the look when you pick another; the bar under them
is that look's strength. Then **White balance**, one section: kelvin and tint
on a RAW developed from its sensor, temperature and tint on every other
picture, with the **grey picker** beside them (**W** arms it, Escape puts it
down; on a RAW what it finds reads as an *Offset* under the tint). Then
Light, Tone, and **Presence** — Texture, Clarity, Dehaze, Vibrance and
Saturation, the last two alone on a clip. What a pass reaches for last waits
folded, each band saying what it holds: the colour mixer, the curve, levels,
colour grading, the vignette, the **look's layers** (order, switches, the
output transform) and the camera profile. The Develop sheet of Trips and the
Studio has the same order, its Start from line the preset's alone.

**Every key is on one sheet, read at a glance.** `H` or `?` (the ⌨ in the
stage bar) opens *Keys and gestures*: six groups side by side in the order of
a pass over a roll — Move, Zoom, Compare, Edit, Select and send, Masks and
repair — each key drawn as a key, each row a few words, nothing to scroll.
A group holds at most nine rows; what a button on screen already says is not
repeated there. Off a Mac the ⌘ caps read Ctrl. Under a finger the sheet opens
on **Gestures** — what a hand does on the glass — with the keys one tap away,
for a tablet that has a keyboard. The Studio, Recap and Storytelling say their
own keys on the same sheet.

**On a phone the photograph has the screen.** The gallery of rolls already
trades the masthead for one header line (back to every tool, Develop and its
count, a ⋯ with New roll, Import and the rest of Atelier). With a picture open there is no
`Atelier / Develop` masthead either: one header line holds the back chevron, the
roll's name over the picture's file (its menu of the capture's files), undo,
redo and the history, and a **⋯** with the ways to add pictures, Develop's
settings and what the masthead held (the other editors, every tool, the
sources, the theme, the repository). While you browse, the header, the band
(one short row under its header), the verbs and the bottom bar float over the
picture in frosted paper, and the picture is framed on the whole screen — a
portrait or a landscape fitted to the width falls between them. **A tap on the
picture hides all of it**, and another brings it back (with A/B off and no tool
armed — the same switch as *Focus* in the zoom panel). With a tab open from the
bottom bar the panel rises under the picture and the verbs ride its head
instead of taking a row; the crop stage keeps everything off its corners.

**The band.** The roll's pictures run under the photograph as cells at their
own shapes — a portrait narrow, a panorama wide — one row scrolling sideways
at the band's smallest. Pull the **handle** above it and the band grows into a
grid of two or three rows, justified like a photo site's; pull it down past
its header and it folds to a **rail** (one line: where you are in the roll,
the filter, *Select*, the sheet and the band's ⋯ menu), **B** does the same
from the keyboard and a double-click on the handle too. The ⋯ opens a small
panel of glyphs — a choice applies and closes it — that sets the
rows, lets the band's **height follow the roll** (it takes the room the roll's
typical picture leaves under itself, so stepping to a portrait moves
nothing), makes the thumbnails smaller or larger (**−** / **=**), and says
**where the band sits on this screen**: under the picture, or a **column** at
its left or right — the same cells in one, two or three columns, the handle
on its edge, the rail a thin strip when folded. All of that is remembered
per device in the browser and never written to the roll; a phone keeps the
band under the picture. The band draws only the cells near what you see and
lays itself out from the shape each thumbnail was kept with, so a roll of
hundreds opens on a dozen cells and decodes nothing to measure them; and
**←/→** land on a picture already decoded — the two beside the open one are
decoded ahead in the background, and the last few are kept for the session
(three on a phone, eight on a computer). A
**filter** chip opens a panel of glyphed rows, each with how many pictures it
would show: the roll whole or only the
pictures *edited*, *to export*, *held back*, *ignored* — or by your Winnow's
culling (*picks*, *rejected*, starred), when the roll came from one — and the
switch that hides the ignored ones or shows them dimmed. A cell
is calm: a small pill reads its state (**●** edited, **↑** leaves at export,
**–** held back, **⊘** ignored, its variant number, **▶** a clip, **!** not
reachable), Winnow's mark sits in the other corner, the name is written under
it once the cells are large enough, and nothing on it is a button. What you
DO to a picture is in its **menu** — ⋯ under the pointer, or a right-click
anywhere on the cell: open, send ↔ hold, back to the rule, ignore, a variant,
take it off the roll. For several at once, **Select** (or **S**, a
**Shift / ⌘-click**, or on a phone a **finger held** on a cell) turns the
**selection** on: a click now marks a cell instead of opening it, **⌘A**
marks every picture the band shows, and the band's header becomes a bar of
verbs for the marked pictures — *Send*, *Hold*, *Ignore* / *Bring back*,
*Apply ‹the open picture›'s develop*, and under *More* back to the rule,
Auto on each (the Auto button's steps, every picture measured on its own,
with a bar and a stop), paste settings, a variant of each, take them off the roll. *Done*, **S** or
**Esc** leaves it. The **contact sheet** (**G**, or the ▦ button) lays the
whole roll large over the picture — every name written, the same filter, the
same selection and bar, the cells in four sizes from its ⋯ panel or with
**−** / **=** — to sort and to
act on many; it covers the picture and the band and leaves the inspector, so
the numbers you are about to apply stay in view, and a click on a picture
opens it and closes the sheet (on a phone it is the whole screen).

**The roll's order is yours.** Drag a cell along the band or across the
contact sheet and put it down where it belongs — with a mouse just carry it
(a click still opens), with a finger hold it first, then move; a bar shows
where it will land, the band slides at its edges so a long roll can be
crossed, and **Esc** puts it back. A marked cell carries every marked
picture with it, in their order. **⌥← / ⌥→** move the open picture one
place, and a cell's menu sends one to the start or the end of the roll. The
filter panel's **Order** row sorts the whole roll **by file name**
(naturally: `DJI_0009` before `DJI_0010`), **by date** (oldest first — the
capture time for a picture from your Winnow, the file's own date for one
from a folder) or **turns it round**; a file's variants stay together after
it, and a sort the roll is already in is greyed. A sort or a move rewrites
the roll's one order — the band, ←/→, the sheet and the export's list all
follow it — and **⌘Z** puts it back. **Focus**
(**F**, or the ⤢ button above the picture) puts the band, the inspector and
the page bar away and leaves the photograph alone; **←/→** still step, and
**F**, ⤢ or **Esc** brings everything back.

**Undo, history and snapshots.** Beside **↶ ↷** in the roll's bar sits a
history glyph whose badge counts the steps ↶ can take; it opens the history
(there is no History tab). Its top says what **↶ ↷** step through, a choice
this device keeps: **The roll** (the default) takes the roll's newest step
off whatever picture it touched — a paste onto twelve pictures goes back on
all twelve at once — while **This photo** puts the open photo alone back one
step and leaves the others as they are. Both walk the same record of the
session (200 steps), so switching loses nothing: a photo's own steps back
are steps the roll's ↶ then undoes in order. The photo's ↶ also goes on
back through the photo's own saved history, so it still steps back after a
reload, when the session's record is empty. **⌥⌘Z** / **⌥⇧⌘Z** step the
open photo whichever is chosen. Under it, the **snapshots**: *Photo* keeps
every section of the open picture as it stands (the develop, the crop, the
look, the layers, the repair…) under a name, *All N* keeps every picture of
the roll under one name (◆◆) and puts them all back in one step; a
snapshot's ⋯ renames or removes it. Then the steps: in *This photo*, the
picture's own, newest first — each with what it changed (`+1 EV · contrast
+30`, `from another picture`, `by an agent`) — down to *As shot*, with what
its ↶ undid above them, a redo away; in *The roll*, the session's steps
with the picture each touched, a click undoing or redoing that many. A
click on a photo's step or a snapshot puts it back in one step of its own —
**⌘Z** undoes the click, and nothing of the history is lost by looking back,
unlike Lightroom's, which drops the steps above the one you edit from. The
photo's steps and the snapshots are kept in the roll, so they are still
there after a reload or on another device, where **⌘Z** is not; a variant
made *as edited* takes them along. A picture edited before the history
existed lists its sections in a standard order and says so.

**Into Trips and the Studio.** A picture's work here is taken from the other
side: a Trips slide or a Studio media showing the same file lists this roll
in a **From Develop** row, and **Use** copies the develop, the look (Trips
only — the Studio's look is the project's) and every pass — perspective,
lens, detail, repair, layers, vignette — which their stages and exports then
draw. The crop and the border stay here, and a later change is offered there
as an update rather than pushed (see Trips, «From Develop»).

**Clips.** A roll takes a video the way it takes a photograph: from a folder
or a drop (the clip alone — its `.srt` flight log stays the Studio's), from
the ticked Library, or from your Winnow, where the picker (below) lists
its clips beside its photographs. A clip's cell in the band is a frame a
second in, marked ▶. On the stage it **plays**: a transport under the picture,
**Space** to play and pause, the develop and the look following every frame,
the before/after divider live while it moves. What a clip takes is the
**global** develop and the look — the sliders, curves, levels, mixer, black
and white, grading, presets, LUTs, output transform and grain — and a
**crop**: one zone held still over every frame, drawn on the same Crop tab
as a photograph's (format, straighten, flips, *Sync crop…*), with the
transport under the crop stage so the zone is judged on the frames that
matter. So its inspector has three tabs, **Adjust**, **Crop** and
**Export**: a border, perspective, lens, detail, repair and layers are passes
over one still frame and never land on a clip, whichever door they come from
(a paste of sections, a *Sync…*, a reset — a clip takes
the develop, the look and the crop out of them and nothing else). Clips are
usable in the Library bar when Develop is open, like photographs; they are
no longer greyed out. A clip from your Winnow opens on the
instance's small proxy, and the name above the picture is the same menu it
is for a photograph: pick the **rush** — `DJI_0007.MP4 · 3840 × 2160 ·
1.2 GB` — and it is fetched once, kept for the session, the playhead where it
was, the choice stored on the picture so the roll shows the same file on
another device; pick *Proxy* again and the fetch stops. A clip **exports as
an MP4** under the capture's exact name: every frame developed under its
look, cut to its crop at the clip's own density (a 1:1 out of 1080p is 1080
× 1080, never blown up) and encoded to H.264 at the first target's size (a
ceiling read against the cropped frame, never an upscale), its sound copied
as recorded. The rush is what leaves — the file you chose, else fetched
where the first target's frame asks for more than the proxy's zone holds,
exactly as a photograph's original is — unless *Quick export (previews)*
is on. Quality, borders, HDR, the watermark and the metadata groups are a
photograph's and do not reach a clip; the run says so once. Not built,
deliberately: a crop that moves or a per-frame mask on a clip, and a second
target for one.

**HDR.** A photograph developed on its RAW can leave as an **Ultra HDR
JPEG** — an ordinary JPEG every viewer shows, carrying a small *gain map*
that a phone or a browser on an HDR screen lifts the highlights with. The
map is measured, never invented: the sensor is developed again, the stops
you ask darker, and where the file ran out at white the map holds what the
sensor kept above it; the file is read back and its map checked before the
run calls it Ultra HDR. **Look at it on this screen**, in the Export tab's
HDR section, shows that very file before it is written: the picture as the
stage renders it, twice, wrapped the way the export wraps it and handed to
an image the browser lights where it can — Chrome, Edge and Safari on an
HDR display — with a *Base · HDR* switch and the measured line (how far
above white, how far it read back). On an SDR screen both views look the
same, and the sheet says so rather than pretending; a picture not on its
sensor shows the base and why.

**Display P3.** Every file leaves in sRGB unless the Export tab's **Colour
space** section says *Deliver Display P3* — the wider space a Mac, an iPhone
and an iPad show, with reds, greens and oranges sRGB cannot hold. A P3 file is
made only of a picture that has those colours to keep: one developed **on its
RAW**, whose base menu says *Colour space · Display P3* (a RAW newly put on its
sensor does; a picture developed before the choice existed stays sRGB until
you switch it, so nothing you stored moves), or a **photograph whose file is
Display P3** — an iPhone's JPEG or HEIC — opened untouched or developed in
P3 since (its profile is read from the file; one developed before stays
sRGB). Such a picture is decoded into
P3 — the sensor's colours are clipped at P3's edge instead of sRGB's —,
developed in P3, and written as a JPEG or a 16-bit PNG carrying the Display P3
profile, which a colour-managed viewer draws right and an sRGB screen still
shows. On a Mac, an iPhone or an iPad the stage itself draws such a picture
in P3 (its chip ends in `· P3`); on an sRGB screen it is exactly the sRGB
picture it always was. Every other picture of the run leaves sRGB, as it is, and the run says
how many of each (`2 of 5 left in Display P3`). A look is authored for
Rec.709 and answers in it: at full strength the picture under it is sRGB, at
40 % it keeps the rest of its wide colour. Not in this pass: an Ultra HDR
file stays sRGB, and so does every video. Recap draws and delivers a RAW's
sensor the same way (its own Recap section); Trips and the Studio stay sRGB.

**A 16-bit master.** A target's **Format** is JPEG or **PNG 16-bit**: the
graded picture read off the render chain's own float buffers — never the
8-bit canvas — cut in float to the crop the stage shows, bordered, marked
and written with 16 bits a channel, carrying the same EXIF, XMP packet and
colour profile a JPEG does, as PNG chunks. It is the file to keep or to edit
again: a correction made on it later has sixteen bits of room where a JPEG
has eight. It takes no quality and no screen sharpening (a master is not
sharpened for a screen) and no gain map; a blur border is blurred from the
8-bit render, as the thumbnail is. Several times a JPEG's weight. Not on a
phone — a 48-megapixel picture read back whole is more than a tab holds
there — where the target writes its JPEG and the run says so. The *Master ·
16-bit PNG* preset adds one.

**Layers.** The **Layers** tab (**L**) adds a develop that applies only
somewhere: a *linear* or *radial* gradient, a *shade*, a band of
*brightness*, a *colour* range, a mask *painted* by hand, a *subject* found by
a model from a point you tap, or the *whole picture*. One **+ Layer** opens
a palette of those kinds, grouped by what you do — *Point at it* (subject,
colour, brightness), *Draw it* (linear, radial, shade, painted) and
*Everywhere* — each with its glyph and a line of use (a sheet on a phone).
The same palette changes a layer's kind, from the chip beside **Mask**, and
combines a term into its mask. Each row of the list shows a thumbnail of the
layer's real mask (its terms combined, the subject it takes out cut away),
its name beside its kind (double-click to rename), chips of what it changes
and its opacity as a slim bar; drag its grip, or press **⌥↑ / ⌥↓**, to
reorder, and **⋯** holds Rename, Duplicate, Move up and down, Invert, Change
type… and Delete. The open layer is named in its own head, beside the chip of
its kind, and splits into **Mask · where** and **Adjust · what**, so its
sliders are one tap away. Every Develop slider works inside a layer, and layers add up
from the bottom of the list to the top. A **shade** is the very shape a Trips
shade draws, picked with the same controls: where it comes from on the 3×3
grid (an edge, a quarter circle from a corner, or in the centre a radial and
the two middle bands), its reach, a **core** held at full effect before the
fade, the **falloff** curve, and its own **invert** (clear at the anchor, full
at the far end). Where Trips paints a colour, the layer's develop is what
lands, and its opacity is the strength. A band or a radial can be moved:
**Place on the picture** (or **K**), then press or drag where it should sit. A new Subject layer starts with
**Pick** on (**K**): tap the thing you mean and the model finds it at once —
a ring turns while it thinks, then what the tap added blinks twice — tap
again to add to it, tap a marker to take it off. When the model takes in too
much — the bench the person leans on — switch the picture's **+ Add | −
Remove** to Remove, or hold **⌥** for one tap, and tap the part you do not
want: the model finds that object as well and it is taken **out** of the
subject, its region blinking in ink, its pin an ink disc with a `−`. Under
the points, **Refine what it found** works on the model's answer, which is
how SURE it is pixel by pixel: **Tolerance** moves the cut (higher takes in
what it was less sure of, lower keeps the core; 50 % is the model's own
answer), **only what touches my + points** drops a region the model returned
nowhere near your taps, and **Grow / Shrink** moves the edge by up to 24
pixels of the 1024 px picture the model is shown. **Edge** is made last: *As
found*, *Soft* (feathered), or *Snap to edges*, which pulls an edge the model
drew a few pixels off onto the picture's own (a guided filter over what the
model was shown) — it refines an edge, and cannot bring back a part the model
left out. A removed region is cut at the same tolerance and taken out after
the rest, and no knob asks the model again.
The mask view is
one glyph in the picture's bar, beside **A/B** (and **O**): *Hidden*, its
*Outline* or a red *Fill*. Hidden, its outline still shows by itself while you
pick or paint; Outline or Fill keep it shown, on the Layers tab only. Any layer
can take a subject **out** of itself (*Except › The subject*): darken the
whole picture except the person, and the person's own layer alone decides
them. The model (17 MB) is served from this site and loads the first time a
subject is asked for, in a worker of its own so the page stays live while it
thinks — the stage's hairline, the masthead and the Subject line say so while
it loads; an export segments the same points on the picture it delivers. With
a brush or a pick armed the primary button is the tool's, so on the Develop
stage the **middle button** drags a zoomed picture, and a trackpad's **two
fingers** move it too (the pinch zooms, as does a mouse wheel's notch).

**Combining masks.** A layer's mask can be combined with up to four more,
the way Lightroom does it, and the mask reads as a **recipe** of them — a
tile per term with its own small map, the operator between two (a click on it
cycles **+**, **−**, **∩**) — and the recipe's **+** opens the palette with
**Add**, **Subtract** or **Intersect** at its head, then the kind. *Add* takes in the new shape too, *Subtract*
takes it out (a sky minus the mountain you paint over), *Intersect* keeps only
where both are (the shadows, but only inside an ellipse). The parts apply in
order, each with its own invert. The list at the top of the mask panel opens
one at a time: its sliders show below it, and Paint or Pick act on it. A
**colour range** is picked by tapping the picture. Every pixel near that
colour is in the mask, wherever it is. Tap again to add up to five colours,
tap a marker to remove one, and **Refine** widens or narrows the range. The
colour is read from the picture as the layer sees it (the layers below it,
not its own change) and stored, so the mask does not move when a slider
does. A subject is not offered as a part: a Subject layer can carry parts of
its own, and *Except* takes a subject out of any other layer.

**Cropping.** The **Crop** tab (**C**; **A** goes back to Adjust) shows the
whole developed picture, still, with the part you keep drawn over it and the
rest darkened. Drag inside the zone to move it, on the picture to draw a new
one, or one of its eight handles to move that edge or corner — the opposite
one stays where it was. A **format** holds its shape (*Free*, the picture's
*Original*, or one of the suite's aspects; **X** swaps portrait and
landscape, Shift holds the shape in Free); a double-click takes the largest
zone of it, and the arrow keys nudge the zone once the stage has been touched.
**Straighten** turns the picture *under* the zone, which shrinks just enough
to keep clear of the corners and grows back to what you drew when you
straighten back; **Level** corrects the angle from a line you draw along the
horizon, and **Auto** finds that line by itself — the strongest straight edge
within 15° of level, a horizon or a wall, read off the picture as shot — or
says that the picture holds none it can trust and turns nothing; **⇧L** runs
Auto level from any tab. Once a picture is straightened, **Same angle on…**
under the slider writes that angle alone onto the pictures selected in the band
(or the rest of the roll), each keeping its own crop. **Crop to
subject** draws the zone around the subject — what your Subject layers point
at, else what the model finds at the centre of the picture, and the line says
which — with room around it, in the format chosen, slid inside the picture
rather than shrunk; a speck and a subject that is the whole picture are
refused with the reason. Both are **switches** like the Adjust tab's Auto
row: a second click puts back the crop from before that verb — so Auto level,
then Crop to subject, then the crop turned off gives back the levelled
picture. The quarter
turns take the zone with the picture, and the two flips
mirror what the frame shows. A pinch, the wheel or the ± pill looks closer at
the picture without touching the crop. The crop belongs to the picture, is
saved as you go, and is never inherited by the next one.

**Lens profiles.** The **Lens** section of the Crop tab corrects distortion,
fringing and vignetting by eye, and — once you allow it — from a **measured
profile** out of [Lensfun](https://lensfun.github.io/), the open database of
lens calibrations (CC BY-SA 3.0). The lens a picture's EXIF names is looked up
the first time it is met and the answer is kept on your device (see "The
network exceptions" above). A picture developed from its **sensor** gets the
profile by itself; a camera's own JPEG, or the render inside a RAW, is only
*offered* it (**Apply to this render**), because the body has often corrected
it already and correcting it twice bends it the other way. The profile is
worked out for the picture's own focal length and aperture, the way Lensfun
itself interpolates, and stored on the picture, so the export, another device
and a `.roll.json` draw exactly what you saw. It is calibration, not an edit: it
is not copied to another picture, not cleared by Reset, and the sliders correct
what it leaves. A DNG that carries its own lens correction keeps it, and the
profile stands aside.

**Crop to the view.** Zoomed in on the Adjust stage, a small **crop** pill
appears in its top-right corner (or **⇧C**, or *Crop to this view* in the %
menu): what the screen shows becomes the crop, the view goes back to the fit,
and the picture on screen does not move — so the part you were studying never
has to be found again on the Crop tab. It keeps the angle and the flips
already set, leaves a border out, is one undo, and a view closer than a crop
may go (8×) is grown to the smallest crop about where you were looking.

**Borders.** Under the crop, **Borders** puts a canvas round it: a **file**
format the bars reach (*Free* is the crop plus its margins; 4:5, 9:16, 1:1… for
a post), a **fill** — black, white, paper, vermilion, any colour, or **Blur**,
the picture itself softened behind it, made on your machine — and two
**margins**, left·right and top·bottom, as a share of the crop's short side so
they look the same at any size (linked unless you unlink them). A small
preview above it shows the file exactly as the export will write it, with its
size. *Sync crop…* and *Sync border…*, in each section's ⋯, are separate: one border
can go on a whole roll whose crops each differ.

**Repairing.** The **Detail** tab (**D**) starts with **Repair**: a patch
replaces a disc of the picture with another disc's pixels, feathered at its
edge — **Heal** matches the borrowed texture to the spot's own surroundings,
**Clone** copies it as it is. With Repair on, a tap places a patch that
borrows from beside itself; a drag from the spot points at where to borrow
from, at any distance, the source turning round the spot as your hand does.
Every ring on the picture stays alive afterwards: drag a solid ring to move
its patch and **click it to take the patch off** (the cursor shows a −), drag
its dashed ring to change where it borrows from and click that one to edit
the patch — **Size**, **Feather** and Heal / Clone then apply to it, and
**⌫** takes it off too. **Find spots** looks over the picture for the marks a
sensor leaves: it draws the photograph as a **map** of what falls below its
surroundings, where a mark a screen hides at the fit reads as a bright disc,
and *proposes* the small round ones as dotted rings at the **sensitivity** you
set — a texture, a wire or the corner of a roof is left alone. Tap a proposed
ring to heal it, or **Heal all**; a proposal is never a patch until you take
it. Patches are numbers on the roll, never pixels: they follow the crop, the
thumbnail and the full-size export. Under Repair, the same tab holds
**Noise**, **Fringing** and **Sharpen**, judged honestly under the loupe.
Sharpen has Lightroom's four: **Amount**, **Radius**, **Detail** (how much of
a strong edge is sharpened — held back low, where a halo is born, while fine
texture keeps its gain; 100 is the plain unsharp mask, and a picture
sharpened before the slider existed reads 100 so it does not change) and
**Masking** (sharpen only where the picture changes steeply, so a sky's noise
and a cheek are left alone). **Show the mask** paints the picture white where
it is sharpened and black where it is not, on the Detail tab only; it never
reaches a thumbnail or an export.

**Which file.** A chip above the photograph says what it is developed from
(`JPEG · 8-bit`, `RAW · camera render · 960 × 540`…) and opens the
capture's files in three groups: *Quick* (the proxy your Winnow made), *The
camera's file* (its JPEG, or the render written inside a RAW) and *The
sensor*. Each file shows its megapixels, its size, its bits and how far it
falls short of the capture's biggest picture (`960 × 540 · 8.4× short`).
Under the sensor, one control picks how much of the camera's own calibration
to apply (*Gain*, *Gain map*, *+ Warp*, read from the DNG and offered only
where the file carries it — a grid of gains, a radial vignette correction as a
Mavic Pro or a Mini 2 writes one, or both). A file that is not here is fetched from its
instance and held for the session, its weight said before the click (`↓ 72
MB`); a DNG
beside a JPEG in a folder is the sensor with no fetch at all. The choice is
saved on the picture, so another device shows the same one, and the export
follows it. **For the whole roll**, a switch at the top of the same menu turns
*This picture* into *Whole roll* — *Fast preview*, *Camera render* or *RAW*
— and choosing a file
on one picture offers *Use Camera render for the whole roll* right beside its
name (also asked when the roll is created). Every picture with no choice of
its own then opens on that file, the ones added later too: the roll holds one
choice, not a copy per picture, and one ⌘Z takes it back. A picture you chose
by hand keeps its own file and wears `≠` in the filmstrip. The camera's file
is taken only where it has more pixels than the proxy — the 960 × 540 render
inside a DJI DNG is not, so that picture stays on its proxy and its menu says
why — and a picture whose numbers were set on the render is never moved onto
its sensor by the roll. Each file is fetched when its picture opens, never the
whole roll at once; a clip never follows. **On a phone or a tablet** the sensor is decoded to what the
device can hold — 2560 px on the stage, 4096 px in an export, and the export
says when a picture left under its sensor's pixels — the decoder is let go
between pictures, and a picture you come back to is not decoded twice; the
loupe, which decodes the file whole on a computer, says *as close as this
device goes* instead — for every picture, not only a RAW. A big sensor is
decoded in **tiles**: LibRaw is asked for one band of the sensor at a time,
and pays its own buffers for that band alone, so a 36-megapixel sensor on a
phone never grows the decoder's heap past its first 256 MB — each tile costs
the file read again, cheap for a DNG, a moment for a compressed ARW, and
lands bit for bit where the whole decode would put it (a computer cuts only
past 24 megapixels). The sensor's white is white, whatever the picture
holds: the decoder no longer scales a frame by its own brightest pixel, so a
RAW metered before 2026-09-25 may open a touch dark under its stored
exposure — *Meter the exposure again*, in the rung menu, measures it anew.
**The sensor's base curve.** Decoded from its sensor, a RAW is linear light,
only encoded for the screen and brought to its metered exposure — Capture
One's *Linear Response* — which is why it looks flatter than the camera's own
render of the same capture: that render carries the camera's tone curve. A
picture on its sensor can carry a **base curve** too: one monotone curve on
brightness (a grey stays grey, no colour turns), applied after the metered
gain and the exposure and before every tone slider, so highlights, shadows,
contrast and the roll-off at white all act on what it hands over, and a
RAW's headroom above white is still there to bring back. *Standard* (a
moderate S, close to a camera's JPEG), *High contrast* and *Lifted shadows*
are curves designed here — Capture One's own are unpublished and nothing
here claims to be them — and *Linear* is the sensor as it was, to the bit.
The curve is a choice about the numbers, so a preset and a paste carry it,
but it acts only on a RAW's sensor: on a JPEG or a camera render it would
apply the camera's curve twice, and waits there unused. A picture stored
before the curve existed reads as *Linear* and does not change. It is chosen
in the file's menu, under *The sensor*: **Base curve** — *File* (a DNG),
*Auto*, *Profile* (only where the file carries one), *Standard*, *Contrast*,
*Shadows*, *Linear* — with the chosen curve said in
one line under it (*our curve: a moderate S…*); picking one while the
picture is on a render takes it to its sensor. **Auto** is the camera's own
curve, MEASURED on the render the file itself carries: the sensor as the
stage decoded it and the camera's render of the same capture are read on a
grid, pixel for pixel (the render's few percent of crop or magnification
found by itself), and the render's brightness as a function of the
sensor's is the camera's curve. It is measured once and kept on the
picture, so the export applies exactly what you saw; where the render is a
thumbnail (under 640 px), frames another shape, or does not follow one curve
(a camera's local tone mapping), Auto says why and the picture takes
*Standard*. **Profile** is the tone curve a DNG's own colour profile carries
(an Adobe *Camera Matching* profile, an iPhone ProRAW): read from the file,
kept on the picture like Auto's, and applied the same way, on brightness —
where Adobe applies it per channel. **File** is what a DNG asks for as a
whole: the exposure its tags state and its tone curve — its profile's, or
the default one every DNG reader shares — as one curve applied per channel,
the hue kept, in place of the metered exposure (which is kept, and comes
back with any other curve). It is what a Mac, Lightroom or darktable open
the same file on, and it is what **a DNG newly put on its sensor opens on**,
with all the calibration its file carries (gain map, vignette, warp) rather
than the first rung — the export always left from the top one. Another RAW
still opens on Auto. A roll set to *RAW* from now on opens its DNGs the same
way; a picture already developed, and a roll already set to RAW, stay
exactly as they were.

**Your own camera profile.** Under *Camera profile*, a RAW on its sensor can
be developed with a `.dcp` you load from your own install (Adobe's *Adobe
Standard* or *Camera Matching* profiles, or one you made from a colour
chart): its matrices, hue/saturation map, look table and curve replace the
file's own for that picture. The file is kept on this device only, under a
fingerprint of its bytes; the picture stores that fingerprint and the
profile's name, never the profile, so a roll kept on a Winnow carries none of
it. Atelier ships no profile and downloads none. Opened on a device that does
not hold it, the picture keeps the profile's colour matrix and says the rest
is missing until the same `.dcp` is loaded there. A picture you put on its sensor opens on *File* when it is a DNG, on *Auto*
otherwise; one the roll's *RAW* choice puts there opens on *File* too for a DNG
— on a roll set to RAW since that opening exists — and on *Standard*
otherwise (nothing is measured for a picture nobody opened), and a picture
keeps the curve it already carries. A preset or a paste carries *Auto* or
*File* as a choice, and it is measured or read again on the picture it lands
on.
A RAW is always
shown from the render its camera wrote inside it, never from the browser's own
decode of the whole file (Safari has one, and on an iPhone it was what closed
the tab on a zoom). **Every photograph is decoded at the size it is used**,
never whole and shrunk afterwards: its size is read from the file's header and
the browser is asked for exactly the pixels a stage, a filmstrip cell or an
export needs. A phone's stage works to 2560 × 1440 (a computer's to 4K), and a
phone exports a big JPEG at 4096 px on the long edge, like a RAW, and says so
in the run's summary; a computer still exports every pixel. A Studio export
of a photograph decodes only what its largest variant draws: a 1080 × 1350
post from a 48-megapixel still is decoded at 1800 px — often the picture
already on the stage — instead of the whole file, which on a computer took an
export of that post from thirteen seconds to under one. A browser cannot
ask a phone how much memory a tab may take, so the rule is coarse: iPhone,
iPad and Android count as phones, and *Device class* in Develop's settings
(below) overrides it. On a phone a big picture — a
full-size export, anything past 12 megapixels — is also graded in **bands**:
the graphics card holds a slice of the picture at a time rather than two full
copies of it, which on a 48-megapixel still is a few hundred megabytes instead
of three quarters of a gigabyte — with exactly the same pixels (a film stock's
halation still needs the whole picture at once). A computer draws it whole: it
has the memory, and the one Mac measured drew the loupe's bands striped. The
rule is a preference of this browser, **Big pictures** in Develop's settings
and under the Look panel's Interpolation — *Auto* (bands on a phone, whole on a computer, and it says
which this one is), *Whole*, *In bands* — and the loupe redraws the moment it
changes, so a striped loupe is one click from a whole one.

**Smooth skies stay smooth.** Between its steps the graphics card works in
half-floats, so a RAW or a picture with a layer, a warp or detail carries
more than 8 bits right up to the screen and the file — which are 8-bit, and
where a plain rounding would cut a pushed sky into flat steps a whole code
apart. That last rounding is **dithered**: a noise under half a code, the same
on the three channels and drawn per 2 × 2 pixels so a JPEG keeps it, turns
each step back into the gradient it was (measured on a ramp of 8 codes: half
a code of error at every step undithered, a fifth of that dithered, still a
fifth after a JPEG at 0.92). An 8-bit picture with no more than its global
develop and look is left exactly as it was — its steps are the file's own —,
a full-size file keeps the dither, and on a computer a smaller target (Web,
Feed) is resized from the picture's floating-point render and rounded **once**,
at its own size — dithered at 90 % and above, rounded plainly below, where a
JPEG measurably erases the dither and leaves only its noise (a phone, short of
memory for the float picture, still resizes the 8-bit render). *Dither the last rounding* in Develop's settings
turns it **Off** on this device: the rounding is then plain, as it was before. **A graphics card that cannot compute in
half-floats** (rare, on an old or a software GPU) falls back to 8 bits between
steps rather than failing, and says so: the chip above the photograph ends in
`· 8-bit GPU`, and the picture's notes say what it costs — a highlight a step
pushes above white is clipped before the next step can bring it back.

**Develop's settings** (the ⚙ in a roll's bar, the ⋯ on a phone) gather what belongs to this
device rather than to a roll, and never travel with it, a preset or a paste:
*Encoder* — which code writes a JPEG and, measured, the colour it keeps at
85, 92, 99 and 100 % (the Export tab's *Encoder* line opens it) —,
*Rendering* — the dither, the look interpolation, Big pictures, how a
picture past 1:1 is drawn —, *Device* — the device class (applied on reload)
and where the subject model runs —, *Network* — whether lens profiles are
fetched from Lensfun —, *Automatic* — which steps the one Auto runs, and
whether a picture gets it as it opens —, and *Learning* — whether each
photograph is kept AS SHOT beside its develop (a 256 px picture, its light
and its camera's facts, a few kilobytes on this device, pruned with the
picture, never a position or a word; kept until you say no, and Off drops
them), the *Training file*: every pair of every roll written into one
JSON file on your click, the records normalised, for a trainer outside the
browser to learn your hand from — nothing leaves by itself —, and *Your
model*: the `develop-net.onnx` and its `develop-net.json` that trainer
exports, loaded together and kept on this device only (never on a roll,
never shipped), answering as *My own* in the Auto row. A change reaches
the picture open behind the sheet at once.

**HEIC, HEIF, HIF and JPEG XL open in every browser.** Safari reads them
itself; Chrome and Firefox refuse them, so Atelier ships its own decoders —
libheif for an iPhone's `.HEIC` or a Sony or Canon `.HIF`, jxl-oxide for a
`.jxl` — served from this site like the RAW decoder and loaded only the first
time such a file is met (about 2 MB each, nothing at page load). A picture is
recognised by its bytes, not its name, and opens upright with its rotation
applied, in Develop, Trips, the Studio, the Library's covers and its
lightbox; a HEIF or JPEG XL original can deliver an export too. A small
view of a HEIF — a Library cover, a filmstrip cell — is decoded from the
thumbnail the file carries of itself (an iPhone writes one of about 320 px),
in milliseconds instead of the whole picture. Two limits: for anything
bigger these decoders cannot scale while they decode, so the whole picture
exists once, briefly, before it is shrunk to the size asked for; and a HEIF's colour
profile (an iPhone's Display P3) is not applied, so its colours land a touch
flatter than in Safari. TIFF is still not read.

**ProRAW in JPEG XL.** An iPhone ProRAW saved with JPEG XL compression is a
DNG the RAW decoder cannot read, so Atelier develops it itself: its sensor
data is already demosaiced, its tiles are decoded by the JPEG XL decoder on
several threads at once, and the camera's own colour matrix and white balance
are applied exactly as the RAW decoder would — measured against it on a twin
file, the two agree to a fraction of a code. A zoomed-in view decodes only
the tiles under it. Two honest limits: Apple's own local tone map is not
applied, so a ProRAW looks flatter here than in Photos (the develop is where
you give it its contrast), and it has not yet been tried on a real iPhone
file.

**White balance in kelvin.** On the sensor, the Adjust tab starts with
**White balance**: Lightroom's presets (*As shot*, *Daylight*, *Cloudy*,
*Shade*, *Tungsten*, *Fluorescent*, *Flash*), a **Temperature** in kelvin and a
**Tint**. The camera's own reading is *As shot*, read back through its own
colour matrix, and every value becomes the multipliers the camera would have
used under that light — so a picture shot under tungsten and set to Tungsten
is what the camera saw, and Daylight turns it warm. It exists only on a RAW: a
JPEG has no as-shot white to measure from, and its Temperature and Tint stay
the relative nudge they always were (they also work on top of a kelvin
balance). A white balance belongs to its picture, like the RAW's measured
exposure: copy, paste, presets and *Apply to* leave it where it is.

**Camera colour.** A picture put on its sensor is developed in its camera's
colour the way the DNG specification describes it: a DNG's two calibrations
(usually tungsten and daylight) blended for the light the picture was taken
under, its forward matrix where it has one, and the white adapted in XYZ —
LibRaw alone takes the daylight matrix whatever the light, which is a few to
nearly twenty ΔE off on saturated colours under tungsten. It acts on the camera's own
colour before anything is clipped to the screen's range — the decoder hands
it over unconverted and the conversion is Atelier's. It is resolved once,
with the measured exposure, and stored on the picture (the facts say *camera
colour A + D65*); a picture already on its sensor before it existed keeps its
colour. Where the DNG carries a hue/saturation map (an Adobe or Apple
profile), that map is applied too, right after the matrix, blended for the
same light (*camera colour A + D65 · hue/sat*), and so is a profile's look
table, read at the picture's own exposure (*· look*); the exposure and white
balance sliders act after it. The kelvin white balance reads and sets the light through the same
calibrations.

**Which pictures leave.** Every picture says whether it leaves: by default the
ones you **edited** do, and you decide otherwise per picture — send one you did
not touch, hold back one you did. The **Pictures** table in the Export tab
lists the roll one row per picture (the whole row is the click, with what the
picture would leave from and at what size), filtered by *Edited*, *Leaving* or
*Held*, and a box at its head ticks or unticks every row shown at once — a
filter first makes it a batch (every *Picks*, every *Edited*); a picture's
menu on its cell in the band does the same without leaving the photograph,
and the band's selection bar does it for several at once. **P** sends or holds the picture on the stage, **U**
puts it back on the rule, on every tab (the mask's keys are **K** for Pick and
**O** for its view). A picture you do not want to work on at all can be
**ignored** (**M**, or its cell's menu): it never
leaves, **←/→** step over it, "apply to the other pictures" leaves it alone,
the band dims it or, from its filter, hides it, and a click still opens it. None of this is a
rating — culling stays Winnow's. Once a picture has been exported, its row
says when (`✓ 14:32`), and says **changed** if you edited it since — its
develop, look, crop, geometry, repairs, layers or words; a new export size or
quality does not count. The *Changed* filter lists the pictures that leave and
were never exported or changed since, the status line counts them, and
**Export N new or changed** delivers just those. The record is kept on this
device beside the roll, not in it, so an export is never an undo step and an
undo never forgets one.

The export buttons stay pinned at the bottom of the Export tab, whatever is
scrolled above them: **Export N pictures** (the ones that leave) is the main
button, and the menu beside it offers this picture, the band's selection
and the new or changed ones. While an export runs, that bar becomes the run
and stays on whichever tab you are working in: a segment per picture (green
when written, red when it could not be), the picture in hand with its stage —
*Fetch*, *Develop*, *Write* — and what it is doing in words, the time left once
a first picture has measured it, and **Cancel**, which stops at the next
picture and keeps what was written. The band is the queue at the same
time: a picture still to go is veiled, the one in hand turns, a written one
shows ✓ and one that could not leave shows !, and a hairline along the band's
top fills as the run goes.

An export works from the roll **as it was when you pressed the button**. While
it runs, the Export tab is locked and dimmed under a line that says so — its
settings, and which pictures leave (the **P** / **U** / **M** keys and the
band's menus answer that they are locked too), would only apply to the next export.
Developing, cropping and every other edit stay free: a picture you change
while the roll leaves is named when the run ends, its row says **changed**,
and **Export new or changed** sends it again.

**Variants.** One frame, developed two ways — cropped square and 4:5, or in
colour and in black and white — is two **variants** of it, Lightroom's virtual
copies and Capture One's variants. **⌘'** (or **Add → a variant of … as
edited**) makes a copy of the picture on the stage with everything done to
it; **Add → … as shot** starts one bare, keeping only what belongs to the
file (the RAW base, the lens profile). Each variant is a picture of its own
on the roll — its develop, crop, look, title and whether it leaves — and the
strip numbers it (`DJI_0101.JPG · 2`); the file is fetched and previewed once
for all of them. A variant leaves into a sub-folder named after it,
`Variant 2/DJI_0101.jpg`, so every delivered file keeps the capture's exact
name (`Web/Variant 2/…` for a second target). Adding the same file to the roll
twice is still refused: a variant is made from a picture already there.

**Adding what you culled in Winnow.** *Add ▾ → A day on your Winnow…* opens
the **Winnow picker**, the same one as the Library's *browse all*: a **day**,
walked with the Library's own stepper and its month (a bar per day, or the
weeks), a **span** of days listed as one scope and grouped by day (your leg,
the last 7 or 30 days, this month, this year, or two dates), or a **folder**
as Winnow ingested it. Every tile wears Winnow's word —
the pick or reject flag, the stars, a label, a *Gallery* chip when a final
already links to it — and a rail of filters narrows the list: Incoming ·
Gallery · All, the verdict, a star floor, photos or clips, clips **with or
without a flight log** (a DJI `.srt`, marked `SRT` on the tile), the extension,
the body, Winnow's tags, *no final yet*, *not on the roll*, each with its count.
The grid's ⋯ shows it as a grid of thumbnails or as a **Logbook** — one line
per media, read like a pilot's logbook: take-off time, place, length, body,
file —, orders it by capture time or by stars, sets the tiles small, medium or
large, and folds the rail away on a wide screen (all remembered on this
device). **Read tracks** fetches the shown clips' flight logs (a small text
download each, once per session) and draws each flight's own track where its
thumbnail was, with its distance and highest point. A
**culled day opens with its picks ticked**, so taking what you kept is one
click on *Add N to the roll*; an unculled day ticks everything the roll lacks
but the rejects. The bar ticks among what is shown — **All**, **None**,
**Invert**, **⚑ Picks**, **★5**, **★4+**, or `A` `N` `I` `P` `5` `4` `3`, ⇧ to
add rather than replace, ⇧-click for a range — and counts a ticked picture a
filter hides rather than dropping it. A burst shows its cover and every frame
you picked or starred in it, and unfolds under the cover. **Space** looks at a
tile large, **Enter** ticks it there. What the roll holds is drawn *on the
roll* and cannot be ticked twice; adding takes references, and a picture's
bytes are fetched when you open it. The filters are remembered per instance,
shared with *browse all*.

**Winnow's culling, where you edit.** A picture that came from a Winnow
instance wears what you decided about it there — a flag for a **pick** or a
**reject**, its **stars**, and a colour dot if it has a label — on its
filmstrip cell and on its row in the Pictures table. The status line counts
the picks and rejects and **filters the strip** on them: *picks*, *not
rejected*, or *★★★ and up*. A filtered picture leaves the strip (the one on
the stage stays), **←/→** step over it, and "apply to the other pictures"
writes only to the ones still shown, so *show picks* then *Sync…* to *All others
shown* develops your picks alike. The Pictures table has a *Picks* filter
too. It is **read-only**: nothing here writes to Winnow, and nothing of it is
kept in the roll — it is asked again when you come back to the tab, so a pick
made in Winnow meanwhile shows up, and **Refresh** asks at once. A picture
from this computer has no culling to show, and only *show all* or *not
rejected* keep it in the strip.

**What a file says.** A delivered JPEG carries the original's EXIF (below), and
the **Metadata** section of the Export tab adds what is yours. Every file is
**signed** — `Software` in its EXIF and `xmp:CreatorTool` in its XMP say
*Atelier*, even a picture nothing else is known about; it is also how the suite
recognises its own exports beside the originals, so it is not a switch. Give a
**creator** once and every file carries it as `Artist` / `dc:creator`, with a
**copyright** line (`© {year} {creator}. All rights reserved.` by default,
`{year}` being the year the picture was TAKEN) as `Copyright` / `dc:rights`,
over whatever the camera wrote. Both are kept with your presets, so another
device signs the same way; nothing is written until a name is given. Each
picture also takes its own **title** and **caption** there (`dc:title`,
`dc:description`, and the caption as EXIF `ImageDescription`, which Lightroom
and Capture One show as the caption) — the picture's alone, carried by no
preset, paste or "apply to". **What leaves** is chosen for the whole roll, in
groups — camera and lens, exposure, capture time, GPS position, maker notes and
serials, title and caption, creator and copyright, and a **place name** — with
three presets: *All* (the default, GPS included), *Share online* (no position,
no serials, the town kept) and *Minimal* (your rights and the signature
alone). The place is the town and country the picture's own GPS falls in,
named from the same offline city index as a trip's legs (below) — nothing is
sent anywhere — written as XMP `photoshop:City` / `photoshop:Country` even when
the position itself stays home; a town is named within 30 km, farther out only
the country, and the run says which pictures got no town. While every group of the
capture is kept the camera's EXIF block is copied whole; leaving one out
rebuilds it from the fields Atelier reads, and the panel says the maker notes
stay behind. The file holds ONE XMP packet — an Ultra HDR export folds these
into its own — and says its colour space: every export carries a small ICC
profile — sRGB, or Display P3 for a file delivered wide — so a colour-managed
reader (Lightroom, a print lab, a wide-gamut screen) reads the colours as they
were meant instead of guessing.

**Exporting.** The **Export** tab writes JPEGs — this picture, the marked
ones, or every picture that leaves — into a folder you choose (downloaded one
by one where the browser has no folder picker). Each is decoded at its own size,
developed under its own look and cropped as the stage showed it — a crop
leaves at the picture's own density, so a small zone makes a small file, never
one blown up to fill its aspect; the **Size** is a ceiling and never upscales
— a long edge, a short edge (a feed that wants 1080 px across), an area in
megapixels, or a share of the picture. One run can write up to four
**targets**: the full picture for the archive and a 2048 px set for the web,
say, each with its own size, quality and **screen sharpening** (applied to
the file after its resize, since a picture brought down to 2048 px is softer
than it was). Each picture is rendered once and cut to every target. The
first target writes into the folder you choose, each other one into a folder
inside it named after the target, and every file keeps its picture's name —
`DJI_0101.jpg` and `Web/DJI_0101.jpg` are the same photograph (a download,
where there is no folder picker, becomes `Web-DJI_0101.jpg`). A new target
starts from a preset — Full size, Max · quality 100, Web · 2048 px, Feed ·
1080 px across, Mail · 2 MP, Half · 50 %. Under a JPEG target's quality, the
panel says how much of the **colour** this browser's encoder keeps at it —
measured by writing a small picture and reading its header, never assumed:
Chrome keeps a quarter of it (4:2:0) below 100 % and all of it (4:4:4) at
100 %, and that halved colour is what draws blocks along a saturated edge and
in a smooth sky. **Max** sets 100 %, a file of Lightroom's weight at its own
100. A target can carry a **watermark**: a line such as
`© {year} {creator}` (the name set under Metadata, the year the picture was
taken, `{title}` its own title) in a corner or along the bottom, sized as a
share of the file's short side and drawn after the sharpening; its style is
the roll's, and each target switches it on, so the web copy is signed and the
archive left clean. A line that names its author before a name is set is not
drawn, and the run says so. Each picture leaves from the file you chose above the
photograph — its RAW when you developed it on the sensor, the camera's own
JPEG when you picked it, else where it opened, and there the full-size
original is fetched only where the proxy could not fill the frame asked for.
The panel says the whole run before a byte moves (`4 pictures · 1 from the
sensor · 1 from the file chosen · 69 MB to fetch`, one line per picture behind
*picture by picture*), and a *From file* line says, for the picture in hand,
exactly what will be written (`Proxy 2000 px → 1080 · ×1.85 to spare`,
`DJI_0101.JPG 6048 px → 1920 · ×3.15 to spare`). One switch, **Quick export
(previews)**, delivers everything for this run from what is already here — a RAW base is
set aside and the run says so — and is never remembered on the roll. A RAW
original is reached only through the render inside it, measured first. Fetched
originals are kept for the session only, up to a ceiling sized from your
device (a quarter of its memory, between 256 MB and 1 GB; 192 MB on a phone
or a tablet); past it the ones you used least recently are let go and fetched
again when a picture needs them.
After a run whose
pictures came from an instance, **Send N files to …** uploads them home into
that Winnow's finals, each linked to its own capture — the same panel the
Studio uses, and the same rule: only what you just rendered, only to the
instance it came from, never automatically.

**Making-of.** Every write to a picture is also a step of its **journal** —
what changed and the values it left, kept on the picture with the roll, undone
and redone with the edit, coalesced like the undo (a slider drag is one step),
never copied by an apply-to and never counted as an edit. The Export tab's
**Making-of** row (or **Making-of video…** in the export menu) opens that
journal as a short video for a feed: a hook (the finished picture, then the
file as shot and a tease — or the inverse, or the two flashing), then a chapter
per tool in the order you worked, each the picture going from before to after
under a caption that says the difference (`+0.7 EV · highlights −40`, `Crop
4:5 · straighten −2.0°`, `Heal ×3`, `Sky · −0.6 EV`, `Portra 400 · 80 %`), the
camera zooming to where the tool worked (a heal's spot, a mask's box — read in
the step itself, never guessed), the crop's zone growing over the picture, a
heal's rings and a mask's fill drawn, then a before/after at the end (a wipe,
a split or a flicker) with the camera plate and your credit. The sheet plays
it exactly as the file will be, over the picture's own bytes — the sensor's
when you developed it on the RAW — and holds the roll's choices as pills:
9:16, 4:5, 1:1 or 16:9; 10, 15, 30 or 60 s (a longer video keeps more chapters,
the lightest fold into the next); the hook, the reveal, the camera; an
optional **beat** that lands every cut on a half-note grid so a track laid on
the file in the socials app finds its downbeats on them (the file carries no
music); a **sound** — none by default, or one of the openers' tick kits: a tick
where each chapter starts, a deeper one at the tease, the seat at the reveal,
rendered here and encoded to AAC like a hook's ticks; the ground round the
picture; and five switches — captions, the step counter, the tools drawn, the
plate, the credit. The **hook** and the **reveal** take the same choices: a
figure (cut, fade, wipe, split or flicker), which picture comes first, a length,
and a back-and-forth that compares the two three or five times before landing.
The **tease** ("How?") stays for as long as you set, or stays on screen as the
video's title. The **ending** holds the finished picture after the reveal (up
to 8 s, still, pushing in, pulling out or drifting), can **loop** — its last
half-second fades into the first frame so a feed's autoplay replays it with no
seam — and can carry an **end line**, a call to action in the accent, typed or
picked from ready-made ones. The clock is a hairline, story-style bars along
the top, or nothing. A **Style** section dresses every word of the video at once:
the font (VT323 by default, JetBrains Mono, Space Grotesk, Instrument Serif, Georgia), a
size from 70 to 150 %, bold, capitals, a box, a shadow or nothing behind the
words, the box's corners (square to pill) and opacity, and three colours — the
words, the box or shadow, and the accent of the tease. A long line wraps on its
facts and steps down in size rather than leaving the frame. Each chapter's caption can be
rewritten (an emptied one gets the computed line back) and any chapter folded
away — its change still happens, it rides the next one; the order is never
reordered. A picture edited before the journal existed has its steps told in a
standard order and the sheet says so. **Export the making-of** asks for the
folder at the click, grades every state once, encodes at 30 fps (H.264 — a
browser that cannot encode it is told before the click) and writes
`DJI_0101-making-of.mp4` beside your other exports: a suffix, since a video is
not a rendition of the picture and `DJI_0101.mp4` would be paired with its
capture as one. The run shows on the same bar and masthead pill as a roll's
export, with a Cancel; the file lands in the Library like any clip, so it can be
a Trips slide or a Studio rush with nothing more to build. Grain is frozen in
it — every state is graded once, like a painted hook clip.

**From a picture.** Under any picture you are looking at large — in the
Library's preview sheet, or a day on your Winnow — a **Develop** button adds
it to the open roll and opens it there (a picture already on the roll is
opened, never added twice); from the rolls gallery the same button starts a
new roll from it. That sheet also shows the capture's other files as chips —
*Proxy*, the camera's JPEG, the render inside its DNG or ARW — fetched only
when you click one and kept for the session; looking writes nothing, and
pressing **Develop** while one is on screen opens the roll on that file.

**Keeping it.** A roll saves as you go — with the same undo and redo as the
Studio and Trips, over the whole roll — and one kept on a Winnow saves there
after a few seconds of quiet, with the same status pill as a trip; the gallery
moves, deletes and exports it (`.roll.json`, a backup — importing always makes a
new roll). **Clone…** in a roll's ⋯ menu makes a copy of the whole roll — every
picture with its develop, crop, look and delivery — kept here or on a connected
instance: the sheet proposes the first free name in the chosen place (`Désert` →
`Désert (2)`, no suffix where the name is free), you can type another, and a
status line then offers Open and Undo. The clone points at the same files and
takes its own copy of the thumbnails, working previews and remembered folders.
Thumbnails are baked here from the Library's files and never leave the
browser.

**Working previews.** A roll with pictures from your own disk can keep a
**working preview** of each — a 2048 px copy, stored in this browser only —
so it opens and can be developed and cropped while the files themselves are
away (on a phone, where a folder cannot be remembered, it is the only way).
It is off until you ask for it on that roll (*Keep them*, with the weight said
first), the strip and the chip say when a picture is shown from its preview,
an export made from one says so, and *Stop keeping them* deletes them.
Pictures from your Winnow never get one: the instance is where they live.

## Storytelling tool

*Work in progress* — the home page and the tool menu say so with a badge. It
works end to end; your photographs in the blocks and agent commands come next,
and the script's format may still change.

A series of narrated vertical videos (1080 × 1920), the first being *Le tri
d'Australie*. A post is **code**: `src/tools/storytelling/posts.ts` lists, for
each post, the blocks it plays, how long each lasts and when its caption
speaks; the blocks, the captions, the HUD, the grain and the cover are drawn on
a canvas by `src/shared/story/` — the series' **charte** (palette, Geist,
motion), the same for every post. A new post starts as a copy of the one before
it and may grow blocks of its own.

- **Getting started.** A series needs four things IN THIS BROWSER — each browser
  and each address keeps its own, so what a local Atelier holds is not on
  atelier.steeve.website: a script (*New series* starts one with no file, or
  load yours), your Winnow connected (Sources) and chosen, your trip (open it
  from your Winnow in Trips, or import its `.roadtrip.json`) and chosen, and a
  first *Count*. The map of subjects lists the four with the gesture that fixes
  each until they are done; *Check the connection* says when your Winnow does
  not allow this app's address yet (its `CORS_ALLOWED_ORIGINS`).

- **The charte.** *Charte & look* sets the series' six colours (ground, ink,
  accent, muted, soft, deep — a whole palette in one click: linen, night,
  kraft, white paper, sea — then any colour alone), its four faces (titles,
  text, numbers, hand) among the twelve shipped, and the title and light
  weights. Every block is drawn in them; *Back to the charte « lin »* forgets
  it all.
- **The Studio.** A post opens like Flight Atlas or Trips: panels around a
  stage that never scrolls away. Wide, three columns: the list on the left — the
  series' *Charte & look*, *Script* and *Sources*, the post's *Hook*, *Sound &
  effects* and *Export & archive*, then the post's **scenes** in order, each
  with the **objects** it draws (its caption, its parts) and what sits over
  every scene (the hook, the HUD); the stage in the middle; the inspector on
  the right, showing what is selected. Select an object and set it: shown or
  hidden, moved across and down, its size, rotation and opacity; when it draws
  text, its font (one of the charte's roles or any of the shipped faces), its
  weight, size, letter spacing, colour (a charte colour or any), case and
  outline; a shadow; a delay. *Every post* keeps the setting for that object in
  the whole series, *This post* for this post alone, over the series. A
  scene also takes its length and its caption's window in this post. Every
  setting is kept in your script; with none, a post draws exactly as its code.
  Under the stage, the **timeline** lays the post on one clock: a row of
  scenes, the hook, the captions, the HUD, then the parts of the selected
  scene. On the **stage**, a click selects the object under it and outlines
  it; drag the selected object to move it (on a phone, tap to select, then
  drag). A bar selects its object and moves the playhead into it; a click on
  an empty stretch moves the playhead there; drag a scene's right edge to
  change its length, a caption's edges to time its window — this post's own.
  Every change is undone with ↶ beside the post's name or ⌘Z / Ctrl+Z, and
  redone with ↷ or ⇧⌘Z; the edits of one object within a moment are one step.
  With an object selected, the arrows nudge it a pixel (ten with ⇧) and Escape
  lets it go. **Space** plays and pauses (unless a text field has the key); ← and → on
  the scrubber step a tenth of a second (a second with ⇧). *Guides* beside
  Play draws the safe area of TikTok, Instagram Reels or YouTube Shorts — where
  their buttons and captions cover the video — and a grid over the preview,
  never into the export (remembered on this device). Narrower, the list moves
  into the inspector as a tab. On a phone the Studio is the suite's other
  editors': one header line (the post, ↶ ↷, and the series' panels behind ⋯),
  the stage over the screen, and the bottom bar — *Objects* opens the list as
  a sheet, the selected object's settings and the *Timeline* open as drawers
  that leave the picture in sight.
- **Words where they are drawn.** Select any object that draws words and its
  inspector opens on *Content*: what it says, where the words come from, and
  the field to type them — the hook's lines, a caption, the post's number and
  title, the closing card's name, account and ask, and every block's own
  words: a counter's number (or a counted `{fact}`), unit, label and line
  under; the gear's devices, the wrong and right names, the season's posts
  (one a line, their fields separated by « · »); the folders' path, columns
  and note; the clocks' places and hours; the transfer's card and files.
  Typed in a scene, they are this post's; emptied, the block draws its own
  again.
- **Your pictures inside the blocks.** Once counted, the blocks draw your own
  pictures where they drew colour tiles: the gear block shows, for each
  device, a picture it took (the cover of its busiest day of the trip, chosen
  when you Count — its silhouette becomes a badge in the corner; `photos:
  false` in the block keeps the silhouettes), the app's grid and a burst's
  frames show the wall's pictures, and the folders of pictures show one of
  them as their icon. They are the pictures this browser already keeps for
  the wall: nothing more is fetched while you play or export. The
  before/after block shows a picture you DEVELOPED: Count finds, over the
  trip's days, your Gallery finals whose original your Winnow knows, and the
  block shows the original, then wipes the final in (*Which developed
  picture* in its Content picks one; with none, its words as before). A
  larger copy of those few pictures is kept in this browser.
- **Trips' openers as map scenes.** Select a map scene (in the list, or its
  scene on the timeline): *Map scene · drawn as* draws it as the series' map,
  as Trips' *Itinerary* (the trip's places joined, in the charte's ink) or as
  *Virée* (a little 3D vehicle driving the trip's road from place to place),
  on the series' trip — its legs, road, vehicles and look — and *Leg* says
  which leg the scene tells. The opener plays at its own pace, sped up only to
  end within the scene; the caption stays. Without the trip in this browser
  the series' map is drawn.
- **Captions laid like the hook.** *Captions* (under Charte & look, and in a
  caption's own inspector) sets every caption of the series: how wide a line
  runs (*Column*), what a long one does — *Shrink to fit* its *Lines* (three
  by default; it never goes under 60 % of its size) or *Grow upward* as it
  used to — and whose buttons it stays clear of: every short-video app,
  Reels, TikTok, Shorts, or none. The edge holds wherever you drag the
  caption: dragged too low, its last line stops above the platform's band.
- **Before you export.** *Export & archive* first checks the post as it
  stands and lists what would come out wrong in the file: a fact not counted
  (`{media.total}` would be drawn with its braces), the map's tiles or the
  wall's pictures not on this device, a face the browser did not load, words
  that run under the buttons of the platform you publish on (TikTok, Reels or
  Shorts — the same choice as the stage's guides), a hook shrunk to keep its
  lines. Each line opens what fixes it — a panel, or the object selected at
  the moment it is in the way. Nothing stops the export: it is your call.
- **Measured on this device.** Every export (or cancel) leaves one line under
  Export: how long the video plays and how long it took (× real time), the
  H.264 profile and the sound's codec (AAC, or Opus where the browser has no
  AAC encoder), the file's size, the memory the page held at its fullest
  (Chromium only) and the device — *Copy* to send them. A cancelled export
  writes no file, and the Archive panel never sends the files of an earlier
  one. The first real episode's checklist is `docs/storytelling-first-episode.md`.
- **The script is yours, not the app's.** The words said, the numbers, the
  places and the trip the maps draw are in a `.story.json` file you keep (its
  `kind` is `atelier.story-script`, version 1). *Load script…* reads it and
  keeps it in this browser until *Forget*; without one, every post still plays,
  its captions as placeholders. As you work, the browser keeps the script's
  last ten **versions** (Script › *Versions on this device*): the newest one
  follows your edits for three minutes, then a new one opens; loading a file
  or restoring a version always keeps the script it replaces first, so a
  wrong file loaded is one *Restore* away. *Forget* clears them with the
  script.
- **The script on your Winnow.** Under Script, *Keep on <your Winnow>* keeps
  the series there, like a trip: from then on every edit is saved there once
  you pause, and when the page comes back into view a newer copy saved from
  another device is taken (the one it replaces stays a version). On a new
  browser — your phone, the published site — *Series kept on <your Winnow>…*
  (under Script, or in *Getting started*) opens it as it is. If both devices
  changed it, nothing is overwritten: *Keep mine* or *Take theirs*. *Keep only
  here* stops following the copy there. It needs a Winnow that keeps series
  (its next version).
- **Sources.** Name where the series' data comes from: a trip of Trips in this
  browser, whose road and towns will draw the map, and a connected Winnow,
  whose counts and pictures will fill the numbers and the wall. They are saved
  in your script; the trip and the pictures stay on this device. With a trip
  chosen, the maps follow its road — the GPS track imported in Trips, read in
  the trip's own mode — and name the towns where a stage starts or ends; without
  one, they join the stops written in the script. Untick a stage to leave it
  out of the route, its towns and the counted days (a trip that begins in Bali,
  told from Australia). *Names* chooses which points are named (where stages
  start and end, where they start, every place) and *Says* what each says, on
  two lines: the place, the town it is in or near, the state or its code, the
  country, the stage, the day of the trip, the date or the kilometres so far, a
  place written as in Trips (« Perth, WA »); which points carry their name (all,
  those passed, the current one, the first and last, none); a line the point
  before said can be left out; and a stop of your own list can be renamed by
  hand. The maps are drawn
  over the coastline that ships with Atelier, over no land at all, or over
  OpenStreetMap's tiles (*Charte & look* › *Maps*, or the *Map* chip on the
  stage while a map shows) — the tiles only once this device says yes, toned
  like Flight Atlas's ground and credited on the map's frames alone; a
  route and its stops always move with their map. *Days* → *Choose…*
  sets exactly which days are counted: a first and last day, and days left out
  one by one on a calendar that shows each day's media when the Winnow is
  connected. *Count* asks the Winnow how
  many media the trip's days hold — a RAW + JPEG pair counting once, as Winnow
  counts it — and keeps the numbers in your script with the date they were
  counted, so a post exports the same tomorrow; *Count again* replaces them and
  says what changed. Write one in braces anywhere in the script — `{media.total}`,
  `{media.photo}`, `{media.video}`, `{days}` (days with media), `{trip.days}`;
  each camera's media, `{gear.ilce7cm2}` (its name squeezed to letters and
  digits, listed under Sources once counted); `{geo.days.located}` and
  `{geo.days.unlocated}`; the trip's own `{trip.km}`, `{trip.stages}` and
  `{trip.places}` — and the post reads « 98 412 »; a block setting that is only `{media.total}`
  gets the number itself, so a counter can run up to it. Counting also picks the
  wall's pictures: each day's cover on the Winnow, one a day in order (thinned
  evenly past the wall's 180 tiles). Small squares of them are kept in this
  browser, so the wall draws — and exports — without asking the Winnow again;
  *Forget* on the script clears them. *Per day…* shows the wall's
  picture for each counted day: click one to hide it, or *Other* to pick
  another picture of that day; the choice is kept in your script and the next
  counting respects it. *Choose in Winnow…* opens the same picker as Develop's
  *Add a day* on the counted days, with nothing ticked: filter by camera (the
  drone, a phone), photos or clips, extension (leave out `.png` and its
  screenshots), Winnow's picks and stars, then tick *All* or *⚑ Picks* and
  *Put N on the wall* — the wall then draws from those pictures, in day order,
  rather than one a day (up to 2 000 kept in your script, thinned evenly);
  *One a day* goes back. *By rules* chooses the wall by what to leave out,
  how to spread it and what to prefer (your Winnow ♥ first, then picks, stars…);
*Correct the wall…* shows it in the
  order it is laid: ✕ takes a picture off (one fewer, the pictures after it
  close up), ⇄ offers the next best for its place, nearest in time first,
  and a picture dragged onto another swaps with it, onto its edge moves
  before or after it. The first correction freezes the wall in your order,
  which every Count keeps until *Let the rules choose again*. Counting also finds the days with media
  but no position: a map with holes (`map-holes`) that the script leaves without
  `gaps` draws them where the road was driven on those days. A season recap the
  script does not spell out lists the season's posts, their titles and cover
  lines.
- **Hook.** *Add a hook* (in the Hook section) and the post opens on it instead
  of its title: one or two lines over the first block's picture, typed letter by letter
  (each key a click) or rising, word by word or fading in, a line landing as a
  sticker with one impact, then fading, erasing, flying off or cut. Its timing,
  place and ink are under *Timing, place and ink*; each of its three sounds
  (the keys, the impact, the exit) is a built-in sound or a file of your own,
  held for the visit like the voice. Variants A, B, C… keep several hooks for
  one post; the one selected plays and exports, so each can be exported and
  tested. *Promise* says what the post pays off, beside the hook. The wall
  under a hook shows its picture only. The words are kept in your script.
  *Badge · the series* draws every hook as Trips' badge: a header (the
  series' name and the post's number), the first line as the big text, the
  second popping in, then the place (the map's first and last stop), why now
  (« il y a un an ») and the camera — in Trips' title styles (Or ciné, Pixel
  CRT, Rouge plein cadre, Neutral, every dial of Trips' Look tab) or the
  series' charte, stacked bottom left, centred, split top and bottom or on a
  band. *This post's badge pieces* rewrites any piece for one post; each piece
  is an object of the Studio. *Export style…* writes the look as a
  `.badge.json` that Trips, the Studio and Flight Atlas read too, and *Use a
  trip's badge…* takes a trip's own. *As before* keeps the typed lines and the
  sticker.
- **Look.** The Look section sets the series' wall and texture, the same in
  every post: its columns, square pictures or a number of rows, the gap
  between pictures, their corners, a share of pictures twice as big, the order
  the days are laid in (along the rows, down the columns, out from the centre
  — the first day where the camera starts — or shuffled) and how close the
  camera ends; *Groups* lays the pictures in one band of rows per stage of the
  trip or per month, each named on its first picture (*Name each group*); then
  the grain and the vignette. *Count* chooses one picture per
  place of the wall; after changing the grid, *Count again* gives each place
  its own. *Back to the charte's look* forgets it all.
- **The living wall.** Under Look, *Motion* sets the wall moving, lane by
  lane — its rows or its columns: *Marquee* (every row slides), *Metro*
  (neighbours go opposite ways), *Waterfall* (columns falling), *Shuffle
  board* (two pictures swap places), *Flip board* (each picture turns over to
  the next), *Calm* (a slow drift), or still. Each lane is a chip a click
  turns to the next mode, so a wall can mix them (« Your own »); *Speed* sets
  them all. *Smart* holds the first picture while the camera lands on it,
  moves a stage's band as one, slows while your voice speaks, steps on your
  music's beats (found on this device, from your file) and settles on whole
  pictures as the number arrives. *More pictures* lets a turning lane bring in
  pictures from off the frame — counting then keeps up to three a place, still
  spread over every day. *For* sets it for every post or this post alone. The
  export draws exactly what plays; the cover stays still.
- **Language.** *Language* (in the Script section) says whether the series is
  told in English or French: its counted numbers (98,412 or 98 412), the days
  on the map (Sep 3 or 03 sept.) and the few words the blocks write themselves
  (NEXT EPISODE, BEFORE / AFTER, MIDNIGHT…) follow it. Your own words stay as
  your script writes them.
- **Sound.** Add a voice-over and a music bed from files on this device; they
  play with the stage, each at its start time and level, and are mixed into the
  export's sound track — AAC, or Opus in a browser that cannot encode AAC (the
  music fades in and out).
- **Effects.** Place sound effects at moments of the post (*Add an effect* puts
  one at the playhead): each is a file of your own — a click, a whoosh you
  like — or one of the suite's built-in synthesised sounds, with its time and
  level.
- **The map of subjects.** `#/storytelling` opens on the series as a map: every
  subject you mean to tell, filed by pillar (from your script's `topics`),
  against every channel (`channels`) — Instagram, TikTok, LinkedIn… Each
  crossing is a state (idea, in progress, ready, published, not for that
  channel), one click from the next; the posts wear their cover and open on
  their stage; *Still to do* keeps only what has work left. The states live in
  your script: *Save script* downloads it back with them, to keep with your
  notes.
- **Continuity.** Each post knows the one before and after it: the ending names
  the next post and shows its cover, and the panel opens either in one click.
- **Export.** *Export video* writes an H.264 MP4 at 30 frames a second in this
  browser; *Export cover* a PNG of the post's cover.
- **Archive.** After an export, the video and its cover can be sent to a Winnow
  you connected — the one running on this computer, or your server's with an app
  token (see "Sources — connecting a Winnow") — where they are imported into its
  Incoming like any upload, filed by the instance's own rule (camera, date).

Work on a post's blocks happens in the code, with `npm run dev`: the stage
reloads on every save.

## Mosaic tool

*Work in progress* — the home page and the tool menu say so with a badge. What
exists: mosaics, their gallery and their file, the door to a Winnow's
pictures with the measuring of their colours, the stage, the animated
modes, the exports, a mosaic kept on a Winnow and the commands an agent
drives it with (`docs/mosaic.md`).

The photo-mosaic screen saver macOS once had, over your own pictures: one
picture rebuilt out of hundreds of others, each cell a photo whose colours
match that spot, then played — the camera dives into a cell until that photo
fills the screen and becomes the next picture, or pulls back until the photo
on screen turns out to be one cell of a larger one.

**Mosaics.** `/mosaic` opens a gallery of mosaics, as cards whose cover is the
mosaic's own poster; the whole card opens it, and its **⋯** renames it, exports
it as a `.mosaic.json` file and deletes it. A mosaic keeps its title, its list
of pictures (by reference to one connected Winnow), the **colours measured of
each** — a 6 × 6 grid of mean colours, 108 bytes a picture, measured once —
its target picture and every setting; every change is saved as you go, on this
device. The file carries all of that, so a mosaic imported on another device
remeasures nothing; importing a file always makes new mosaics. Beside the
documents, the device keeps a small 160 × 90 tile of each picture a mosaic
draws, taken from the instance's thumbnail, so a mosaic plays without asking
the instance again; the tiles and colours of pictures no mosaic uses any more
are forgotten when the last one is deleted. The gallery says what is kept,
whether the browser promised to keep it, and offers **Back up everything**.

**Kept on a Winnow.** A mosaic made here lives on this device; its **⋯**
*Keep on <instance>…* moves it to a connected Winnow whose document bucket
keeps mosaics, and *Keep on this device only…* brings it back. Kept there, it
is saved on this device as you go and sent to the instance once you pause,
like a trip or a roll, with the same dot in the bar saying where it stands
and what to do on a conflict. What travels is the document — its pictures by
reference with their measured colours, the target and its frame, the
settings and the chain — so a mosaic opened on another device measures
nothing again; that device cuts its small tiles from the instance's
thumbnails as it draws them, and the poster is drawn once it is opened
there. The gallery lists it from a summary until it is opened, so a
library of thousands of pictures costs a few hundred bytes to list. An
instance whose bucket does not keep mosaics yet is said once in the
gallery and never written to.

**Pictures.** *From <instance>* opens the shared Winnow picker on a span of
days — the mosaic's own, else the last one used there — with photos and clips
(a clip counts as the still of its poster) and everything but the rejects
ticked: hundreds or thousands are the point. *Add N to the mosaic* adds
references only; the colours are measured right after, off the main thread, a
few pictures at a time, as one task in the masthead with its Cancel — what
was measured is kept, and a mosaic reopened with pictures still unmeasured
resumes by itself. A picture whose thumbnail cannot be read is skipped and
counted; *Measure again* tries it once more. A mosaic's pictures come from
ONE instance: with another connected, the band says where they come from
instead of offering the door.

**The stage.** One picture of the library is the **target**, rebuilt out of
all the others: the stage is cut into cells the shape of the frame, each
cell's colours are read off the target (its Winnow proxy; a clip's poster)
and the picture whose measured colours are nearest takes the cell — never
the same picture as the one to its left or above, unless you allow it. The
dials beside it: the **cell** width on this screen (a bigger screen gets
more cells, not bigger ones), what is **compared** (the mean colour, the
quarters, nine zones), the **distance** (OKLab, which weighs the shadows the
way the eye does, or RGB), the **tint** — a veil of each cell's own colour
over its picture, what lets the target read from afar —, a **ghost** of the
target to check the reading, and the cell lines. The mosaic is painted once;
a small one is matched on the spot, a big one in the background, the
previous mosaic staying on screen meanwhile. Click a cell to make its
picture the target, or *Draw a target*; the ‹ › pair in the bar (or ← →
on the stage) walks back and forward over the targets visited, each with
the part of it that was framed. The gallery card's cover is the
mosaic as the stage last painted it.

**The target and its frame.** The inspector opens on the **target**, as
wide as it: the picture rebuilt, with a frame on it — the part the mosaic
rebuilds, the rest dimmed and never read. Drag the frame to move it, its
sides and corners to resize it (never under 48 px); *Whole picture* gives
the largest frame back and disappears once it is whole; a press
on the picture outside the frame, or *Choose…*, opens a grid of the
mosaic's pictures to pick another target (a new target is framed whole).
**Shape** is the frame's, never the picture's: *Own* (the picture's own
proportions, the default), 16:9, 3:2, 4:3, square, 4:5 or 9:16 pose a frame
of that shape on the picture at the same centre, the stage takes the
frame's shape in the room it has, and nothing is ever stretched; each
picture is compared on the part a cell of that shape shows of it, and drawn
so. While a mode plays, the card follows the picture whose mosaic is on
screen — whole, with no frame, marked *on screen* and its number — and
when the run stops that picture is the target, framed again.

**Zooming is framing.** While nothing plays, whatever the mode, the
wheel, a pinch or a drag zoom the stage, and with **Auto-frame on zoom**
(the switch in the Target section, on by default) the moment the hand
rests what is in view becomes the part rebuilt: the frame on the target's card follows, and the mosaic is rebuilt
for that part with as many cells as before — a zoom is more detail, never
bigger cells. Zooming out stops at the whole picture; `Z` returns to it; ↶
in the bar (⌘Z) takes any edit back, a zoom included. Switched off, a
zoom only *looks*: *Frame this* on the stage writes it and `Z` drops it.
Either way a drag moves the view — with Auto-frame it slides the frame
across the whole picture, the part outside the mosaic showing dimmed, and
the mosaic is rebuilt where it stops — and a click on a cell, at any zoom,
makes its picture the target; a cell under the pointer is outlined.
With Auto-frame off, a close look shows the photographs themselves: the
cells in view load your Winnow's thumbnail once they outgrow their small
tile, then its proxy deeper in — only those in view, once each — and the
veil of the target's colour fades as you zoom in, gone at ×3.5 (*Sharp
photos on zoom* and *Veil fades on zoom*, both on by default, are this
device's switches in the Target section; the mosaic and its exports keep
their tint).

**As it lands.** A big mosaic is matched in lots, each painted the moment
its answer lands — from the cell you clicked outward by default, else row
by row, in a spiral, at random, or all at once — and each cell fades,
appears or flips into place; a hairline along the stage's bottom edge says
how far the matching has come while the word says *matching…*. The
**Performance** section at the inspector's foot is this device's, not the
mosaic's: how many workers (auto is every core but one), where the colours
are measured (a pool, one worker, this thread), the size of a lot, the
propagation, whether each lot is shown as it lands or the whole at once,
the cell animation and its length, how many tiles stay in memory, how many
scenes a chain prepares ahead, and whether motion follows the system. Under
them, the last matching's measure: its lots, the time a lot took, where it
ran, the frames per second drawn.

**On a phone.** The editor takes the whole screen: one header line holds
the way back, the title over the picture count, the ‹ › and ↶ ↷ pairs and
a ⋯ with *Choose the target…*, *Draw a target*, *Add from …*, *Measure*
and *Full screen* where the browser allows it; under the stage come the
chain's band and a one-row transport (Still, the mode, Play — the mode's
drawer a sheet from the bottom). The
settings are the five tabs of the bar floating at the bottom — Target,
Cells, Motion, Export and Device (the Performance section) — each opening a drawer under the stage, which
stays in sight: the mosaic keeps the size it was built for and is shown a
little smaller while a drawer is up, so opening one rebuilds nothing.

**The modes.** Under the stage, *Still* holds the mosaic to frame and
tune it; beside it, one button names the mode Play plays and opens a drawer
of tiles, each a small preview of its motion painted from the mosaic on the
stage, in three families — *Travel* (into a cell and out of one: Mosaics,
Chain, Pull back, Steer), *Transform* (the mosaic turns into another where
it stands: Reveal, Wave) and *Watch* (Drift, Slideshow); *Custom…* at its
foot opens the Motion section. Play from Still plays the mode on the
button. *Mosaics*,
the default of a new mosaic, goes from mosaic to mosaic: the camera dives
into a cell and lands on the next picture's mosaic, held a moment while the
camera drifts over it, and the photo itself never appears. *Pull back*
plays once what the screen saver did — the picture pulls back and turns out
to be one cell of another, which then appears whole. *Chain* never ends:
*Dive in* dissolves the picture into its cells and dives into one until its
picture fills the screen and becomes the next; *Pull out* is the pull-back
repeated; *Both* alternates. *Reveal* flips the cells one by one into the
real picture from a point; *Drift* wanders over the mosaic at mid zoom,
then fades to the next. *Wave* lands the next mosaic's cells on this one,
from the aimed cell outward, with no zoom and no photo: the mosaic turns
into another without moving. *Slideshow* cuts to a new mosaic every six
seconds, at a steady beat. *Steer* holds each mosaic four seconds: click a
cell meanwhile and the chain goes there next — a click on any held mosaic
does that in every mode. Every mode is a recipe of one step, and the
**Motion** section of the inspector opens its parts: the departure (a dive,
a pull back, both in turn, a wave, a fade, a cut), the arrival (the next
mosaic, its photo, or its cells revealed — to the photo, to the mosaic, or
there and back), when a growing cell sharpens over its tile (early, late,
never), which cell a dive aims at (the chain's picture, the best match, any
one), the move and hold lengths, a cadence that beats whatever the parts
take, and a drift while the mosaic is held. A part set by hand makes the
mode *Custom*; choosing a mode again puts its recipe back.
Each step prepares the next picture while it plays, so a chain of thousands
never asks you to wait; the picks come from the mosaic's own seed, so Play
twice shows the same chain. Play and Stop on Space, Escape stops; whatever
is on screen when a run stops is the target now.

**The chain's band.** In *Chain* and *Pull back*, a band under the stage
shows the chain as a file of pictures: the one on screen first, then the
ten to come — drawn from the seed in grey, picked by you in white — and the
band refills itself as the chain advances, so it never runs dry. Press a
picture to replace it with one of the mosaic's, its × removes it, **+** adds
one at the end, the arrow shuffles the drawn ones (your picks stay), and
*Draw the next ones* switched off lets the chain end at the last picture you
picked. A picture you pick for a dive is placed in the cell of the current
mosaic it resembles most. The chain is part of the mosaic: reopened, or
imported from its file, it plays the same. The band's pictures are the
tiles this device already keeps, the next scenes are built while the
current one plays (how many, in *Performance*), and the two pictures past
them are fetched ahead, so a slow instance shows in the band before it
shows on the stage: a step whose picture is not ready yet holds the one on
screen, the *next* tile carries a sliding hairline meanwhile, and the
Performance section says how long a step takes to be ready and how often
the chain had to hold. *Screen* takes the stage
to the whole screen — a Mac left open on Atelier is the screen saver.
*Speed* is in the dials.

**The inspector** is one block beside the stage: its five parts — Target,
Cells, Motion, Export, Performance — are tabs pinned on one row at its top
(the same five a phone's bottom bar opens as drawers), a part's settings
scroll under them, and what Export writes is a button pinned at its foot.

**Export.** The Export tab writes the mosaic out at a size named by its
short side — 720p, 1080p, 1440p or 4K — in the stage's shape. *More cells*
keeps a cell's width in the file's pixels, so a bigger file holds more
pictures; *As on screen* keeps the stage's cells, each drawn bigger, up to
a tile's own 160 px. The foot of the inspector says the file's size and its
cells over ONE button — *Save film* while a mode plays, *Save image* in
Still — with the other behind ▾; while a file is being written that foot is
its progress and its Cancel, whatever tab is open. *Save image* writes the
target's mosaic as a PNG. *Save film* writes
the mode's motion as an MP4 (H.264, 30 frames a second, no sound): the
opening, then the number of **steps** asked (a pull-back plays once), drawn
by the stage's own painter from the mosaic's seed and its chain's band, so
the film shows what Play shows — the foot says how long it lasts. It needs
a mode under the stage, and a browser that encodes video (WebCodecs); the
image saves everywhere. Either also shows as a task in the masthead, and
downloads under the mosaic's name, its size and the moment.

**Keys.** `Space` plays and stops, `Escape` stops, `Z` fits the view then
gives the whole picture back, the arrows pan a kept zoom or walk the targets
visited. A slider you just dragged keeps only its own arrows, and a button
you just clicked keeps none of them.

**For an agent.** Connected through the agent bridge (`#/agents`), an
agent drives a mosaic with the same gestures: `mosaic.list`, `.create`,
`.open` and `.keep` (where it is kept) from the gallery; in the editor
`mosaic.get` (what it holds and how it is set), `.add` (Winnow pictures by
id, or a day, a span, a folder, a person, narrowed like `winnow.assets` —
rejects left out as the picker does), `.measure`, `.target`, `.frame`,
`.set` (the dials and the title), `.motion` (the mode and the step's
parts), `.stage`, `.play`, `.stop`, `.snapshot` (the stage as a picture)
and `.export` (the PNG or the film into the downloads), and `.undo` /
`.redo`. Every write is one step of the mosaic's undo, saved and synced
like a gesture; a value out of range is refused with its range, never
clamped.

## Recap tool

*Work in progress* — the home page and the tool menu say so with a badge. What
exists: the templates below, their gallery and their file, the editor, the
exports and keeping a recap on a Winnow (`docs/recap.md`).

**The gallery** has three sections you open and close, remembered on this
device: **Suggestions** (closed, one line with its small posters), **Your
recaps** and **New recap** (closed once you have a recap; *+ New* opens it).
Suggestions follow **your series**, whatever today's date: after the recap you
made last of each kind about a month — a month calendar, a dump of a whole
month — the next month is **ready** in the same dress (July 2025 made, August
2025 suggested, then September once August exists), and a week likewise. A
period already made is never suggested, nor one that has not ended; and when
a trip of Trips kept on this device covers the series, it stops after the
trip's last day. The month or week that just ended still comes when you made
the one before, and from 1 December the year's Wrapped. *Make it* makes it in
the same dress and opens it, filling itself from your Winnow; *Not this
month* skips it for the next one. Nothing is saved until you make it. With
nothing to suggest the section stays, and says why in one line.

**Templates.** *New recap* is a **catalogue**: each card is the template drawn
by the real painter over colour fields, and plays its entrance when you hover
or focus it. A click opens a window in two halves: on one side the template
plays its **whole film**, titled with what you choose, on the other you say what
the recap is about. *Month calendar*, *Week* and *On this day* keep the span their
name says; the others take a **period** by **Day, Week, Month, Year or Longer**.
Press a day, a week, a month or a year, drag across several (or Shift-click the
last one); *Longer* takes two dates, or the first month then the last. The
calendar's title is two lists, the month and the year, and your choice follows
them. With a Winnow connected each shows how many files it holds. Under the
calendar, **shortcuts**: the latest ones, the busiest, everything, your last trip
kept in Trips. The window opens on what you used last for that template, and the
inspector's *Period* is the same calendar. The templates:

- **Month calendar** — one picture a day for a month, under its weekdays (the
  trend: a calendar over a looping video);
- **On this day** — the same day a year, a month and a week ago and today (the
  steps back are yours to choose, up to ten years);
- **Week** — seven bands, one picture a day; in the Reel each day takes the
  stage in turn once all are on — *Accordion* (it opens wide, the default),
  *Spotlight* (it fills the screen), *Wave*, *Slide-through* or *Focus* (the
  others dim) —, each picture drifting inside its band (*Pan inside*), on the
  beat when the cuts are;
- **Bento grid** — the best of a period, in four, nine, a bento or one and two;
- **Single picture** — one picture with its day and its camera's line;
- **Photo dump** — the best of a period over a carousel: a cover, then pages
  whose density changes, never past Instagram's twenty slides;
- **The Sheets** — a period laid on ONE long sheet as wide as the carousel, cut
  into slides: in rows (the default), a collage of prints, a film strip or a
  timeline. Pictures cross the cuts so people swipe — never one with a face,
  and one at most per cut. The slides are counted from the pictures (about five
  a slide) or set; the Reel is a camera travelling along the sheet, pausing on
  each slide or in one continuous shot. Each arrangement has its own settings
  — how many rows and a big top row; a collage's density, tilt, size spread and
  border; one or two film strips, their frame shape and edge print; a
  timeline's true or even spacing, its sides, sizes by stars and marked days —
  and any slide after the cover can take a layout of its own: *Hero* (one
  picture edge to edge), *Pair*, or *Breather* (a pause with a line of yours),
  the sheet stopping at its edges and resuming after it;
- **Wrapped** — a year (this one so far, by default) or any period in numbers,
  a slide each: how many pictures, the busiest day, the camera you used most,
  the place you came back to most (as your Winnow names it), the hour you shoot
  most (as bars), your best picture edge to edge, then the rest in a grid. Each
  stat shows the best picture of what it counts — pin another like on any
  place; a stat with nothing to say (no camera named, no place) leaves its
  slide out;
- **One second a day** — a period (last month by default) as a film of one
  second per day, the video twin of the month calendar: a clip plays its
  middle second, a Live Photo plays its motion, a still slowly pushes in, the
  day in a corner; a day with nothing is skipped. *Each day lasts* (in
  *Layout*) sets the second, from half a second to three.

**The rule fills, you correct.** Every place of a template is a **slot** — a day,
a step back, a place of the grid — and the rule fills it from the recap's pool.
*Pictures › The rule* sets it, in the same place for every template: what it
draws from, what it leaves out (screenshots, all but the best of a burst,
look-alikes, each with how many it took out) and what it prefers, in your order
— by default your ♥, then your picks, your stars, the edited ones, those with
people, the sharpest. A day's equals are settled by a photo over a clip, then
the one nearest the middle of the day; a day with nothing but left-out pictures
stays empty, and one you marked ♥ or picked is never taken for a screenshot. A
recap made before the rule filled the days keeps its own order until you press
*Use this rule for them too*. Click a cell on the stage and the inspector shows
the recap's **days** under it: a month of them, each shaded by how many shots it
holds, opened on that cell's day, then the open day's photos — all of them, the
best first, 24 at a time, narrowed to your ♥ or your picks. A tap pins one there
(open another day in the month and its place is the one in hand), *Empty* leaves it empty, *Give it back
to the rule* undoes both. A photo already shown says where (*calendar*, *slide
4*), and **+** adds a photo to the highlights. The tab follows the slide on the
stage: on a carousel slide it lists **that slide's pictures** instead of the
calendar's places, holds one of them (*Slide 3 · 2 of 4*), and the same days
offer its replacements — a tap puts a photo in its place (one already on another
slide trades places with it), **+** adds a photo right after it; a photo on the
calendar never joins the highlights, the same picture twice reading as a mistake. A click in the empty
space around the page (or Escape) lets go of what is in hand, so the stage can be
looked at with nothing selected; showing another slide then selects nothing by
itself, and the month and its days stay open to browse. *Choose one…* opens your Winnow for that place: any
picture — even one from another day, then marked *chosen by hand* — lands
there, so an empty day can be filled and developed. Drag a picture onto another cell to swap them; drag
the heading to move it. The **filter** keeps only some devices — *your iPhone,
your Sony, your drone*, named once per device — or only photos or only clips.

**Pictures.** With a Winnow connected, a new recap **fills itself** from the
days it is about (references only: a picture is fetched when a cell shows it). Past 5,000 files —
a year, often — it reads your picks and stars first, then a sample spread over
the period, says so, and the numbers it writes count what was read;
*Pick…* opens the shared Winnow picker, and *Add files…* reads photos and clips
from this device — never uploaded. The copy a cell draws (a JPEG of at most
2048 px) is kept on this device, so a recap reopens and exports without its
files; the legal notice says so. **Develop** on a picture opens Develop's own
sheet: its correction is the picture's, the look the whole recap's. *Apply
to N other pictures*, in the sheet, writes the same correction onto the other
photographs the recap shows, and a preset's ⋯ offers *Apply to all N
pictures* — that preset on every one of them in one gesture. The sheet
**moves on** to the photograph before or after without closing — the two
arrows on the picture's edges, ← / →, or a swipe with A/B off — across the
photographs the recap shows, in its places' order and counted beside the name
(*3 / 16*); moving on writes the picture you leave, as Done would, and the
stage behind follows.

**A RAW at full quality.** A camera RAW (a DJI `.DNG`, a Sony `.ARW`…) is
read either from the **camera render** inside it — or, from a Winnow, its
proxy — or from its **sensor**, decoded in your browser by the same engine
as Develop, with the file's own lens shading and warp corrected. The
picture's name in its card is the menu that chooses (*Render · Sensor ▾*);
after a choice, a line offers the same for every RAW of the recap. Inside
Develop's sheet the chip beside the name says what the picture is read from
(*proxy · 8-bit*, *RAW · sensor · 8-bit*) and is the same menu: a choice
there is written at once, the sheet stays open and your sliders stay. By
default (*auto*) a RAW file of yours goes to its sensor when its camera
render is under half its size — a drone DNG, whose render is 960 × 540 of a
36-megapixel sensor — and stays on its render otherwise (a Sony ARW carries a
full-size one). A RAW on your Winnow stays on its proxy until you choose its
sensor, since that means downloading the whole original (about 74 MB for a
drone DNG), once for the session. The sensor's copy is kept like any other,
decoded once per picture and device; on a phone it is decoded at 2560 px at
most. A DNG's sensor is drawn as its file asks (the exposure it states, its
tone curve) and with the noise reduction and sharpening its tags ask for,
so it sits where the camera's own picture does; a copy kept under an earlier
reading is made again. Under the two rows of that menu —
on the card and in Develop's sheet alike — a **Base curve** group chooses the
tone curve the sensor is drawn with, the Develop tool's own choice: *The
file's own* (a DNG's opening), *Standard* (another RAW's), *High contrast*,
*Lifted shadows* or *Linear*, each drawn as the same word is in Develop, at
the gain Develop meters. A curve picked while the picture is on its render
puts it on its sensor; the sheet's chip says a chosen one (*RAW · sensor ·
linear · 8-bit*), each curve's copy is kept so going back costs nothing, and
*Apply to N other pictures* carries a chosen curve to the other RAWs with the
numbers. An export with *Originals* reads a RAW on its sensor again at the
density of the page that enlarges it (4096 px at most), and never takes a
RAW's small camera render in place of the copy already on the stage.

**Display P3.** On a Mac, an iPhone or an iPad a picture on its sensor is read
in **Display P3** and the stage draws it so: the reds, greens and oranges a
develop pushes past sRGB stay on screen (its copy is kept apart from the sRGB
one, which an sRGB screen keeps reading as it always did). What leaves does
not depend on the screen that made it: the **film is sRGB** (Rec.709) from
any device, and so are the stills and the carousel unless the Export
section's **Display P3** switch — offered when a picture is on its sensor —
asks for PNGs painted wide and tagged Display P3. A look answers in sRGB, as
in Develop; a photograph shown from its render (a proxy, a phone's JPEG) is
drawn as before.

**The inspector.** Six tabs — *Pictures*, *Text* (heading, subheading and a call
to action, with words counted for you: `{period}`, `{month}`, `{count}`, `{days}`,
`{videos}`…), *Layout* (9:16, 4:5 or 1:1; what each cell says — its date, how
many shots that day, the camera's line — which settings it says, for every
cell or one picture, on one line, stacked or packed to fit, never past its cell —,
the device, a word per day — for the **first slide**, the **slides after it** or
**this slide** alone, a chip above the cells naming whom you set and following
the stage: a month's calendar can lose its day numbers while its highlights keep
theirs. The date reads *10*, *Mon 10*, *10 Nov*, *Mon 10 Nov* or *Monday 10
November 2025* (the long two refused by a calendar's small cells), in a corner or
**under the picture**, where a full date has room; the highlights' dates have
their own text style in *Text*. On *This slide* what it does not set shows its
highlights' value greyed, ↺ gives one back, and its layout is chosen there; a
clip's badge, today ringed and how an empty day reads stay where they belong), *Background* (paper, ink, a
colour, a blurred picture — the best photograph of the recap's days unless you
choose another among them, or force one from the whole pool — or a **looping video** under a veil —
chosen from a drawer of thumbnails with their lengths, the recap's own days
first and Live Photos marked with a mauve dot and offered as short loops; the
loop is a band on the clip's filmstrip, its two handles setting where it starts
and ends and the band itself dragged whole, and its speed is yours), *Motion* (the heading's entrance; the
cells in order, at random, as a wave, by columns or as a spiral, each fading,
sliding, popping, dropping, developing like a Polaroid or flickering; clips
playing in turn, zoomed, together or as posters) and *Export*.

**Framing.** The background and every picture can be framed: a point of the
picture kept in the middle and a zoom, never a crop, so a change of format or of
cell keeps what you framed. In the *Background* tab the whole clip or picture is
shown with the page's shape on it — drag it, pull a corner to zoom; a cell's
picture has its zoom in *Pictures*. Or **double-click** the background or a cell
on the stage: drag moves it, the wheel or a pinch zooms it about the point
under your hand (a mouse's notch at least ×1.15, as in Develop), and the rest of a
cell's picture shows faintly around it. **Enter** or *Done* keeps the framing;
**Escape** gives the picture back as it was. While it frames, the arrows move
the picture (a bigger step with Shift), `+` and `−` zoom, `[` and `]` turn it
and `0` centres it. **Straighten** turns a picture or the background by up to
45° — it grows just enough that no corner goes empty (↺ ↻ on the stage, or
Shift + wheel). A picture keeps its framing wherever it goes.

**Keys.** `Space` plays and pauses, `←` `→` turn the pages, `Enter` frames the
place or the background in hand, `Delete` empties the place in hand, `Escape`
lets go of the selection, and `H` or `?` opens the sheet that lists them all
(the ⌨ beside the transport). A field, a slider or a select keeps the keys it
uses.

**Places.** In *Layout › Places*, a picture can say the town it was taken in
— as your Winnow named it from its GPS — in a small glass pill with a red map
pin, in the cell's corner you choose. It is off until you turn it on, then
shows only where the place changes from the picture before (a route you read
at a glance); *Every cell* and *First of each* are the other two choices. A
cell's own words move up over it; a cell too small for the town shows the pin
alone. On a month or a week, **Runs of days** (off until you turn it on) draws
a red line under the days spent in one place, with the pin and its words —
*Albany · 8–14*. In any text, `{place}` is the place you came back to most,
the same pin before it (*Pin before {place}* takes it away), and `{places}`
the route: *Esperance → Albany → Perth*. A place is **written** as Trips writes
one — *Albany*, *Albany, WA*, *Albany, Western Australia* or *Albany (WA)*, the
state's official code where one is known — and the **country** follows it
never, on the first pill and again after a border, or always; `{place}` follows
the writing too. In *Pictures*, a picture's card says **its place** and where it
comes from (*Winnow*, *by hand*, *none*): give it one of the recap's places, one
of the trip of Trips covering its days, or type one — to correct Winnow or to
place a picture with no GPS — and, once given, the same place for that day's
other photos that have none. ↺ gives Winnow's back. A place given by hand is
what the pill, the runs, `{place}` and the caption's tags say.

**Carousels.** Every recap is a carousel: a strip under the stage shows each
slide in its order — click one to see it, drag it to move it (the video
follows), drop a picture from the stage onto it. A slide whose picture is
still on its way (a RAW being fetched and read from its sensor takes a while)
wears a turning ring; each picture is also kept small on the device, which is
what the strip draws from and what the stage shows first on a later visit. After its first slide a recap
holds nothing, its **highlights** (the best of its days the first slide does
not show, in the photo dump's rhythm — a month's default) or, for a month, a
slide per **week**. Where your Winnow has **favourites (♥)**, they come first —
before a pick or five stars — everywhere a recap chooses the best, and
*The rule* can draw from *Favourites* only (fewer places rather than others),
*Auto* (your ♥ when they fill the places, else your picks, else everything) or
*Everything*. In *Pictures*, ✕ **removes** a picture — the carousel
holds one fewer, nothing comes in — and ⇄ **replaces** it with one you choose
among the next best (nearest in time, never a look-alike of what stays); your
first correction freezes the selection until *Let the rule choose again*.
How many pictures it holds is set at the head of that list (and in *Layout*),
frozen or not: more adds the next best, each at its moment, your order kept;
fewer puts the least liked on the bench. Pictures you add by hand — the
picker's *Add to the recap*, your files — join the carousel at their moment.
Every template also lists its own places in *Pictures* (*The places*: a
calendar's days in weeks, a week's seven days, the steps back, Wrapped's
stats…): drag a picture onto another place to swap them, onto an empty one to
move it there — as on the stage.
Drag a picture onto another in that list (by its ⠿ grip on a touch screen), or
on the stage, and the two **swap** places; in the list, drop it on a picture's
left or right edge (a red bar shows where) to **insert** it before or after
instead — the order is yours from then on. The
rule draws from your Winnow **picks** when they fill the carousel (or always,
or never), and leaves out screenshots, all but the best of a **burst** (its ×n
lets you choose the frame) and **look-alikes** — the same conditions as
Storytelling's wall, in the same panel. In *Layout › Cells*, a slide keeps the rhythm (*Auto*)
or takes the layout you set (*This slide*), and the first slide's title can repeat on the
others (*Highlights*) — small with the slide's number and, if you ask, its days
(*NOVEMBER · 3 – 8 NOV · 2/4*), or as big as on the first. The carousel
export writes the slides in that order, a clip as its own video slide.

**The inspector.** Recap's settings are a panel of their own beside the stage
(a drawer under it on a phone): its six tabs stay on one row at the top, the
sections scroll under them with their titles kept in view, and a section folds
to one line that still says what it is set to. In the *Export* tab what you
SET scrolls (Length, Quality, Export, Publish) and what you TRIGGER is pinned
at the panel's foot: one button, the other deliveries behind ▾, and — with a
Postiz connected — a *Save · Publish* switch that says where the recap goes
(Publish first, then your last choice for that recap). While an export runs,
the foot becomes its progress bar, on every tab.

**Publishing.** Once your own **Postiz** is connected on `#/sources`, the
*Export* tab's foot has a *Publish* side, and under it the tab shows *Where ·
When · Words*: the recap is rendered ONCE, sent to your Postiz and scheduled
on every account you tick in **Where** — Instagram, TikTok, YouTube, Bluesky,
Threads, X — each chip saying what that network receives: the film as a
**Reel** (a **Trial Reel** on Instagram, shown to non-followers first, if you
like, shared with your followers when it works or by hand), a Short or a
video; a **carousel** cut to what the network holds (its slides as JPEG, a
clip as a video slide; 10 on Instagram, the first four pictures on Bluesky and
X, none on YouTube — said on the chip); a **story** on Instagram only. Each
file leaves once, and each network is scheduled on its own: one that refuses
never holds the others back, and the note says which, why and what to do.
The accounts ticked are those of your last send of that template. *When* says the slot it goes out
in, in big type — the next free one of your rhythm — and *Change* opens your
rhythm as a small grid, its slots as columns and this week and the next two as
rows (a slot already taken in Postiz hatched, one gone dashed, the chosen one
red), with *Another time…*, *Now* and *Draft* (left in Postiz) under it; past
your ceiling, or a second post the same day, the card says so and lets you;
*Instagram first, the others 2 h later* staggers the networks, and a send to
several of them counts once in your rhythm. The **caption** is a template of Recap's words —
`{heading}`, `{at}` (« — Albany »), `{route}`, `{tags}` (hashtags from the
places), `{place}`, `{month}`… — filled when it is sent; *As it will read*
shows it. **Words** has a tab per account ticked, showing what THAT network
gets: the same words cut to its length (Bluesky 300, X 280, Threads 500) at a
sentence with two hashtags kept, a dot on the tab until you have read them;
type there and they become that network's own, and *The shared words* gives
the cut back. YouTube and TikTok get a **title** — the heading, until you
write one. Sending approves the words; an agent can write them, and they wait
for your approval. **Sound** says what a published Reel sounds like: the
recap's own sound everywhere, or *Network music* — a track of the network's
own library where your account has one through Postiz (Instagram with the
Facebook Business connector, TikTok Business), the other networks keeping the
recap's sound; a list says what each account will hear. *Choose* opens the
library — what is trending, or a search — where every track **plays before
you pick it**; the chosen one shows its waveform and its tempo (« suits your
cuts » when the film's cuts fall on its beat), two sliders set the track's
volume and the film's own under it, and *With the film* plays the recap on
the stage with the track over it. Which excerpt of the track plays is the
network's choice: its API takes a track, never a moment — a Trial Reel shows
it. What is **published** is capped at what every network takes, whatever
*Quality* says — 30 frames a second, *High* at most (16 Mb/s at 1080 × 1920,
AAC 128 kb/s): a heavier film could be refused on its bitrate once a network
laid its music over it; a file saved to your device keeps your setting. Above
the verb, one line says the file that will leave, or what is worth a look
first (words shortened for a network and not read yet, a network that would
get no sound). The recap keeps what it sent and shows its state in Postiz;
once a post is out, add its location in Instagram (the API cannot). The
gallery's **Planned** section is one week as a strip of seven days — what went
out, what will, what failed, and your rhythm's free slots — each post a small
picture of what it sent (kept on this device when it was sent; the recap's
poster for an older one, your account's for a post made in Postiz) with its
time, kind and state over it, a failed one ringed in red; the strip scrolls
sideways on a phone, today first; ‹ › move a week, and *Open Postiz* opens your
Postiz for the whole calendar. A recap sent to several networks is ONE tile,
its networks' marks stacked on it, the one that failed ringed, and it counts
once in the week. A tile opens a small card: its time, each network's state
(with a link once it is out), a failure's reason and what to do about it, and
its verbs — *Open recap*, *Take back* (deleted in Postiz before it goes out),
*Send again* (the recap on Export › Publish, only what failed ticked), *View
on* the network, *Open in Postiz*, *Delete*. Only what Atelier sent is drawn:
every post Atelier sends carries the tag **Atelier** in Postiz — create a tag
of that name once in your Postiz for it to stick (its API cannot make one) —
and a post a recap of this device sent shows even without it. Posts of your
other apps on the same Postiz (your Sketchbook) are hidden, a quiet line under
the week counting them, yet they still take their slots: the free slots, the
next one and the week's ceiling are about your whole account.

**Openers.** In *Motion*, a recap's Reel can start with one of Trips' openers
before its own first page: **Défilé** — its pictures flick by, faster and
faster (*Settle*, *Brake*, *Even*, *Wind up* or *Glide*), over a tape of its
days, with a tick at each picture — or **Badge** — one picture full screen,
slowly pushed in, with its day, its place (as your Winnow names it) and its
camera; the best picture unless you choose one, its big line yours to write.

Four more are **Trips' own openers, with every one of their settings**: **Virée**
(a vehicle driving from picture to picture), **Itinerary** (a map, the stops lit
one by one, the pictures pinned), **Vitrine** (the vehicle on its own, in a place)
and the **Trip card** (the road, its days and its distance on one card, over the
recap's best picture — Trips calls it the Recap card). Their panel is the one
Trips shows, as numbered chapters — stops, road, pictures, vehicle, map, motion,
camera, sound — and what each was given is kept apart, so switching loses
nothing. They start where a recap wants them (eight stops and short halts for a
Virée, twelve for an Itinerary) and every start is yours to change. The six
openers are tiles; the section's switch turns the opener off.

The **trip** they drive is chosen in a small drawer that rises in the inspector
and leaves the stage in view: your trips on this device as cards — their cover,
else their road traced; the ones covering the recap's days first — and a tile
that takes a `.roadtrip.json` (drop it on the drawer, or choose it). A click
copies the trip **into the recap**: its legs, places, road and vehicles, never
its pieces. The recap then reopens without the trip, on another device or from
your Winnow, and what you change from here — the vehicle in the garage, how a
hop is made — changes the recap's copy, never the trip in Trips; a trip changed
in Trips since is marked on its card, and a click takes it again. A file
imported here is not added to Trips. **With no trip**, the recap's pictures
that carry a position are the road, as the crow flies, and the default vehicle
drives it. The stops are the recap's located pictures, evenly thinned, until you
choose your own (*Change pictures…*, or a map of your own). A map ground from
OpenStreetMap is fetched only where this device allows it, as in Trips.

A Badge, a Virée or an Itinerary can also be the carousel's first slide. The opener's seconds count in the
film's length; *Play the opener* plays the film from its first second.

**Your style.** *Keep as my style* (in *Layout*) keeps a recap's look — its
format, words and their styles, background, cells, motion, look, length and
quality, never its pictures or days — on this device, and every new recap of
the same template starts from it; *Forget* goes back to the template's own.

**Sound.** One file of yours, looped under the film, with its volume and fades;
the film can last whole loops so the music ends on its own seam. Its beat is
found on your device when you add it (♩ 120): **Cuts on the beat** (in
*Motion*) then lands every page change, the opener's cut and each picture's
entrance on a beat — on half beats when they come faster — and ends the film
on a whole bar. Heard in the
video export only — a still or a carousel takes its music in the app you post
from.

**Quality.** The video's quality — *Standard*, *High* or *Maximum* (about 8,
16 or 28 Mb/s for a 1080 × 1920 Reel, variable) —, 30 or 60 frames a second,
one pass or **two** (the film measured first, then encoded at the one quality
that lands on its size; only where the browser's encoder has a constant-quality
mode, greyed otherwise), and whether the film is painted from the light copies
the stage uses or from the **originals** — every clip, the looping background
first, and every picture a copy would have to enlarge (a full-page photograph,
a zoomed cell) — fetched for that export only. An original your browser cannot
play (an iPhone HEVC `.MOV`) can be **converted** by the suite's ffmpeg, in your
browser: only the part the film shows — the background's loop — at the size it
is shown, kept on this device for the next export (*Convert what this browser
cannot play*; ffmpeg's ~31 MB is fetched the first time, as for *Transcode to
H.264*). The tab says the file's rough
size before you press; while it runs a bar under the button says what it is
doing (opening the clips, the sound, each pass and frame), its speed and the
time left.

**Exports.** Everything is painted by the stage's own painter, so the file is
what you saw: the **video** (an MP4 of the recap playing, its clips in step and
its sound under it), the **stills** (each page as a PNG), and the **carousel**
(the pages, then one MP4 slide per clip, numbered as the cells' `▶ n` badges
say). A recap is a `.recap.json` file too — a backup, and how it reaches another
machine — and can be kept on a Winnow whose bucket lists the `recap` kind.

**For an agent.** Through the agent bridge (`#/agents`), an agent drives a
recap with the same gestures: `recap.list`, `.create` (a template and the day
or period it is about), `.open` and `.keep` from the gallery; in the editor
`recap.get` (every slot with what it shows, every setting), `.fill` (from the
connected Winnow), `.pin`, `.empty`, `.swap`, `.caption` and `.frame` on a slot, `.set`
(any setting, deep-merged; an unknown key or a value out of range is refused,
never clamped), `.snapshot` (a page as a picture), `.export` (the video, the
stills or the carousel into the downloads; `delivery` in `.set` chooses its
quality, frame rate, passes and clips), and `.undo` / `.redo`. Every write
is one step of the recap's undo, saved and synced like a gesture.

The whole posting routine can be driven too, so an agent prepares the posts
and you only validate them: `recap.suggestions` and `.makeSuggestion` (the
recaps ready to make), `.calendar` (your rhythm, its free and taken slots, and
what goes out week by week, from your Postiz), `.facts` (what a caption is
written from: the period, the places in order and how long each was stayed
in, the cameras, the best pictures with their day and place, the caption's
words filled), `.postCaption` (the caption's template — writing it takes your
approval back), `.approve` (only once you said yes), `.schedule` (render,
send to your Postiz and schedule — as a Reel, a Trial Reel, a carousel or a
story, in the next free slot, at a time, now or as a draft; refused while the
caption is not approved) and `.unschedule`. The pictures themselves too:
`.pool` lists every picture a recap holds — not only those it shows — by
day, place, ♥, pick, stars, kind, camera, shown or not, with the key the
other commands take; `.add` brings pictures of your Winnow in by id (found
with `winnow.search` — « a beach at sunset » —, `winnow.near`, `winnow.assets`),
whatever day they were taken; `.choose` makes the carousel exactly the
pictures given, in that order.

## Telemetry tool

When a DJI drone records, the memory card holds both the video (`.mp4`) and a
same-named `.srt` file. That `.srt` is **not** subtitle text — it's per-frame
flight telemetry (altitude, GPS, camera settings) encoded in the SubRip format.
The tool plays the video and shows the telemetry for the currently displayed
frame, synchronized frame-by-frame.

The `.srt` records *where* the aircraft was, not how fast it was moving, so the
tool reconstructs the missing motion from successive GPS fixes: **ground speed**
(horizontal), **vertical speed** (climb/descent) and **heading** (course over
ground, with a compass point). These appear alongside the raw fields in the
Flight panel and the live gallery readout, and can be burned in with the
Telemetry Overlay tool. Those rates are computed per second of *capture*, not
per second of file, so a slow-motion or time-lapse clip reads true — see
"Slow motion and time-lapse" above.

### Usage

1. Open the app (the Telemetry tool is the default).
2. Give it your footage — two ways in, your choice:
   - **Just the files**: a single `.mp4` and its `.srt`. Click the drop zone (or
     "Choose files") and select them.
   - **A whole folder** from your DJI memory card ("choose a folder").
   - Or **drag** either onto the drop zone. Videos are paired with their `.srt`
     siblings automatically.
3. Browse the gallery — each card plays its video inline **with its telemetry
   running live**: an altitude badge on the frame plus a readout (altitude, GPS,
   exposure) that follows playback. No click required to see the data.
4. Click **"Open full view"** on a card for the dedicated single-clip page: the
   large video plus the full Flight and Camera panels, synced to the displayed
   frame.

### Completing incomplete pairs

Loose files are welcome too — a `.mp4` with no `.srt`, or an `.srt` with no
video. Both appear in the gallery:

- A video with no telemetry shows an **"Add telemetry"** action.
- A telemetry file with no video shows an **"Add video"** action (its readout is
  already visible — the `.srt` is readable on its own).

The same actions appear in the full view. When you manually attach a file whose
name doesn't match the card (e.g. you pick `DJI_0099.SRT` for a `DJI_0001`
video), it is **attached anyway** — no friction — but a small, reversible
"names don't match" warning appears so an honest mistake doesn't go unnoticed.
Click **Remove** to undo.

### Choosing files — access paths

All converge on the same client-side pipeline; nothing is ever uploaded.

| Path | When | Browser support |
| --- | --- | --- |
| Individual file picker (`<input multiple>`) | one clip + its `.srt` | all |
| Native directory picker (`showDirectoryPicker`) | a folder, preferred | Chromium |
| `<input webkitdirectory>` folder dialog | a folder, fallback | Firefox, Safari, all |
| Drag-and-drop a folder or files | UX convenience | all |

Listing a folder is **instant even for dozens of multi-GB videos**: a `File` is
a lazy reference to the file on disk, so no video bytes are read just to list
them. The small `.srt` text files are read lazily (per card, as it scrolls into
view) to build the telemetry summary.

## LUT Studio tool

Add a collection of clips, pick a `.cube` look, and preview the grade in real
time on a WebGL canvas — with a Lightroom/Capture One-style before/after wipe.
Batch-export graded copies (H.264 via WebCodecs). The built-in LUTs live in
`public/luts/` and are discovered at build time, grouped by sub-folder
(apple/dji/sony/classic). See [`public/luts/README.md`](./public/luts/README.md)
to add your own — just drop a `.cube` in, no code to edit.

### Choosing a look

Every panel that grades — the Studio's Grade tab, a Trips piece, the Develop
workbench — offers the same two ways in: a native list grouped by family, and
a **gallery** that shows each look *on a photograph* before you pick it, since
reading a name off a dropdown tells you nothing about a LUT.

**Where the tool has your picture open, the gallery shows it.** On a desktop
the picture takes a column of its own at the left, as tall as the dialog — a
portrait frame gets the whole height, a landscape one half the width — with
the look you are aiming at drawn on *that* photograph, and its name, its
strength and an A/B wipe in a card under it; the wipe reads before on the
left, after on the right, the way Lightroom and Capture One put it, and a drag
across the picture moves the divider. The looks are a panel at the right: the
filter, what the tiles are shown on (their reference frames, or your picture),
the families, the grid, and the verb pinned in the footer. So the gesture
there is aim, then take: the first click shows the look on your picture, and
the look is yours on the second click, on "Use this look", or on Enter — the
arrow keys walk the tiles. Where no picture is open there is nothing to aim at
and a click is the choice, as it always was. On a phone the picture is a band
over the grid and the verb sits in the thumb's reach.

It costs one lattice — the look under your eye — and that is the point: the
grid keeps its cheap pre-baked tiles, which is also what makes two looks
comparable, since every tile is the same subject. The picture shows the look
*alone*, without the correction you have set on the picture. And it says the
one thing only your own photograph can reveal: aim a conversion look at a
picture that is not log footage and it tells you so, rather than leaving you
to read the over-contrast as a broken look.

The tiles are baked once, ahead of time, and shipped — so opening the gallery
fetches and parses no `.cube` at all. Each look is shown on the reference its
kind asks for: a **conversion look** (D-Log, S-Log3, Apple Log…) on a log
frame, because a conversion LUT read on an ordinary picture comes out
over-contrasted and looks broken through no fault of its own; everything else
on an ordinary photograph. Both references are in `public/reference/`. If you
want *every tile* on your own picture too — not just the band above them —
"Tiles on my picture too" or "Preview on a photo…" puts them all on a live
bake. That one is offered rather than assumed, because it reads a lattice per
look and the band already answers the usual question for one.

A **★** in a tile's corner builds a Favourites row at the top of the rail, and
the same shortlist becomes the first group of "Add a look". It is kept in this
browser, never in a trip or a project file — your shortlist is yours and does
not travel with a document you share.

### Your own looks — the vault

A `.cube` you bought or made goes into a **vault**: a private library this
browser keeps in IndexedDB, holding each look's lattice as compact binary
rather than text.

- **"Upload .cube…"** puts a single look there, under *My looks*.
- **"Packs…"** in the gallery imports a whole purchased **pack** — pick its
  folder and Atelier reads the author's own tree (category, camera), cleans
  the names, lets you rename and hide what you do not shoot, and bakes each
  look's thumbnail once. The pack appears in the rail under its own name, with
  the author and where it came from behind an ⓘ.

Two things about this are deliberate, and both are about *keeping the looks
yours*:

- **A document stores a reference, never a lattice.** A trip, project or roll
  that uses one of your looks records which look it is — about a hundred bytes
  — and the lattice stays in the vault. So a `.roadtrip.json` you send someone
  does not carry the looks you paid for, and a trip does not grow by several
  megabytes per look. Graded exports are unaffected: the picture you deliver is
  the whole point of a licence.
- **Nothing of a pack is ever published.** Its files are not in this
  repository, not in the deployed site, and not in anything you export. A look
  is never resampled either — 65³ stays 65³, exactly as its author made it.

If you have connected a Winnow, a pack can be **kept on it** so your other
devices have it too: the small index goes into your document bucket, the
lattices into your own file store, and a device downloads a look the first
time a picture actually asks for it — then never again. A device that does not
hold a look says so on the layer, in its place, rather than quietly grading
the picture as if no look had been chosen.

**What it all weighs, and dropping what you will never use.** A pack of 65³
looks is about 1.6 MB apiece — forty-odd megabytes for twenty-five, most of
them for cameras you may not own. So "Packs…" says what every row costs: the
vault's total, each pack's, each category's and each look's, measured in this
browser and worked out for the instance the pack is kept on. Beside that,
there are two different verbs and the difference matters:

- **unticking** a category or a look puts it away. It leaves the pickers, its
  bytes stay, and a grade already wearing it still renders.
- **forgetting** a look (the bin at the end of its row) gives the bytes back,
  here and on the instance. A grade wearing it then says the look is gone,
  the way it does for a look this device never had; importing the folder again
  brings it back. A look whose lattice another look also uses is dropped from
  the pack without freeing anything, and the screen says so rather than
  claiming a megabyte came back.

### Sources — connecting a Winnow

The library's files usually come from a folder on this machine. They can also
come from a **[Winnow](https://github.com/CostardRouge/winnow)** instance — the
maintainer's self-hosted triage app, which indexes every capture on a NAS,
builds a proxy for each one and knows a DJI clip's `.srt` flight log as a
sidecar. Open `#/connect`, or the "or connect a Winnow" link under the drop
zone, confirm the instance's address, and it becomes a source with **its own
tab in the Library**, beside `Local` — the two never mix. The instance's tab
is a *view*, not a pile: it lists what the instance holds for **the day the
active tool has open** (a trip piece's day, or the day selected in the
trip overview; a date field when nothing is open), and re-asks when that day
changes, so nothing accumulates and nothing needs clearing. One click on a
tile fetches that picture into the library as an ordinary file — the
**proxy** (an H.264 clip or a WebP photo, fast and decodable everywhere) — and
makes it the active one; a tile already fetched is marked and only
re-activates. Each tile also wears what you decided in Winnow — a flag for a
pick or a reject, its stars. "Browse all" opens the **Winnow picker** where the
tab is looking — its day and its half — to tick many at once: by day (the
same stepper and month), by **span** (several days as one list, grouped by
day — a whole trip or a whole year at once, loaded in parts as you look, with
a strip of the months to jump to any of them; the type, the flight log and
the body ticked in the rail are asked of the instance itself, so a year of
one drone's flights loads only those clips; past 20 000 media it says where
it stopped) or by **folder**: a navigator over your folder tree, rebuilt from
Winnow's paths, with a filter that takes any words of a name, a month or a body
(`nov 26`, `dji`), the five folders you opened last, and three views — Columns
with a preview of the folder at the end, a List that unfolds, Icons with each
folder's covers — each folder with a small ring of how much of it is sorted in
Winnow (a phone gets it as a sheet, one level per screen). In time order, a
busy day is cut into **moments** where it pauses — each under a heading with
its hours, its place and its count, whose box ticks the whole moment. Every tile wears
Winnow's verdict, a rail
of filters with their counts (Incoming · Gallery · All, verdict, stars, type,
flight log, extension, body, tags, no final yet, not in the library), tick verbs over what
is shown (*Picks*, *★5*, *★4+*, All, None, Invert, and their keys), **Space**
to look at a tile large. The rail's **Subject** narrows any scope by what is
in the frame, asked of the instance itself: the **people** its face analysis
grouped (several at once, or *All of them in the frame*), **words** —
*Describe* what is in the picture (*a dog*, *a parrot*, *a sunset over the
sea*) and the image index Winnow keeps lists the library's closest, whatever
day is open (its ranking knows no day; the rail's filters and a place still
narrow it, a person cannot; Winnow's default index reads **English** — *dog*,
not *chien* — and the field says so); a description reaches **Precise** (the
200 closest) or **Broad** (everything still close to the best match, up to
3 000, read page after page from a Winnow that pages its search) — Mosaic opens
on Broad, every other tool on Precise, and the switch under the field changes it
for one search; or *In text*, the words in the file's path
and in the text Winnow read in the picture — and a **place** by Winnow's own
names (country, region, city, point of interest). The ⋯ panel's third view is
a **Map**: every row with a position as a dot where it was taken, on the
shipped coastline (map tiles the usual opt-in); hold ⇧ and drag, or switch
*Draw a box* on and drag with a finger, and every picture inside the box is
ticked; a click on a dot ticks or unticks it; rows with no position are
counted beside the map. Nothing is ticked when it opens — an add downloads —
and the files come as **proxies**, or as **originals** with their weight shown
first, or — **Logs only** — as each DJI clip's `.srt` flight log alone, a few
hundred kilobytes of text instead of a video (what Flight Atlas reads; a clip
with no log is skipped and the bar says how many; a log the Winnow lists but
cannot read on its disk is skipped too, marked *not on disk* in the Logbook
and named after the add, which keeps the rest; a clip whose folder was moved
carries an old, dead log beside the live one, and the live one is taken). A Cancel stops the download
and keeps what landed. A DJI clip brings its flight log along either way, and a
clip whose log came alone can still be added later and joins it.

**Signing in.** On the same site as the instance (`atelier.example.org` beside
`winnow.example.org`) Atelier uses Winnow's own sign-in: its cookie travels and
nothing is stored here. On **another site** — Atelier running on your computer
(`npm run dev`, `http://localhost:5173`) beside your Winnow on its server — that
cookie cannot reach this page, so the connect form asks for an **app token**,
minted on the instance's *Users › App tokens*. It is kept in this browser with
the connection until you forget the source, sent as `Authorization: Bearer` on
every call and as `access_token` on the four byte routes a picture or a video
loads by URL. The instance must also list this page's origin in its
`CORS_ALLOWED_ORIGINS` (add `http://localhost:5173` for a local Atelier).

**Everything on one machine.** Winnow runs locally too: its development stack
(`docker compose -f docker-compose.yml -f docker-compose.dev.yml up`, in the
Winnow repository) serves `http://localhost:3000` and already allows a local
Atelier's origin. Connect `http://localhost:3000` here — same site, its sign-in
works — and the whole video workflow runs on your computer: pick from the
local Winnow, edit, export, then send the export to a Winnow (the local one,
or your server's with a token) to archive it.

When the Winnow serves its **timeline** (media grouped into legs by place and
date), a trip can be seeded from it: the legs become the trip's stages — span, places, order — and nothing
else; no post is created, so the grid of days still to tell stays yours. Re-run
it later and it proposes what the timeline gained, renamed or lost, one tick
per leg, never a sync. A Winnow can link straight into either screen
(`#/roadtrip/new?source=<host>`); the link is a proposal you confirm.

After a Studio export of a clip or photo that came from a Winnow, one button
**sends the finals back** to that instance — the files you just rendered, into
its finals root, linked to the capture they were cut from — so its lineage
records that the capture has been told. It says what will leave and how heavy
it is, refuses before a byte moves when the account is read-only or a file is
over the instance's upload limit, and is never automatic.

A connected Winnow that declares a **document bucket** can also *keep a Road
Trip or a Studio project* — the other thing Atelier writes to a server, beside
the finals. Pick "Save to
winnow.example" when creating or importing a trip and it saves there as you
edit: locally at once, to the instance after a few seconds of quiet, when the
tab hides, when you leave the trip, or on "Save now". Open the trip gallery on
another device signed in to the same Winnow and the trip is there; opening it
pulls the latest copy. A status pill always says where the trip stands —
saved, saving, offline and kept here, sign in to keep saving, or refused
because another device changed it since (then you choose: keep mine, or take
theirs). The trip document holds place names, dates and the text of your
badges, and only your own account can read it back; the hook thumbnails never
travel and are re-drawn locally. A trip can be moved between this browser and
an instance from its card; the `.roadtrip.json` file remains the offline way
to cross. **Clone…** in a card's ⋯ menu makes a copy of the whole trip, kept
here or on a connected instance: the sheet proposes the first free name in
the chosen place (`Maroc` → `Maroc (2)`, no suffix where the name is free),
you can type another, and the line under the field says what will be saved.
The copy keeps everything but the pictures themselves (found again by their
hash) and the links to Studio projects; its cover thumbnails are copied on
this device, and the status line that follows offers Open and Undo. A Studio project kept on an instance works the same way from the
project gallery and the project bar; its media folder never travels — only
the list of clips does, so on another device the project opens and asks you
to point it at the footage.

A connected Winnow can also **keep your LUT vault** (see "Your own looks"
under LUT Studio), which is the third thing Atelier writes to a server: a
pack's index into the same document bucket, its lattices into your own file
store, keyed by the file's hash so a look is stored once and never
re-uploaded. A device fetches a look the first time a picture asks for it and
caches it, which is what lets a phone grade offline afterwards.

Plainly, what this changes about the promise above: Atelier holds no account
and talks only to a server you named yourself, signed in with that server's own
session — nothing runs at boot, and no credential is stored here. It **fetches**
from it; **uploads to it** only on that one button, only what you just
rendered; and, if you ask it to, **keeps a document** — a trip, a project, a
LUT pack — on it, under your account there. Your media never leaves machines
you own, and neither do the looks you paid for. It works when Atelier
and the Winnow share a site (e.g. `atelier.example` and `winnow.example`) and
the Winnow lists Atelier's origin in its `CORS_ALLOWED_ORIGINS`; a foreign
instance would need a credential of its own, which is not built. The timeline
and the write-back are built against Winnow's forthcoming API and will be
re-checked when it lands; the trip bucket is the patch under
`docs/winnow-patches/` until it does.

### Open in Atelier — a hand-off from Winnow

Winnow's **Open in Atelier…** (a frame, a selection, a folder — all of it, its
picks or its ♥ —, a calendar day) opens a new tab on
`#/handoff?source=<instance>&id=<hand-off>`. The link names the instance and
the hand-off and nothing else: an instance this browser has not been allowed
to read goes through **Allow** on `#/sources` first and comes back, and a
hand-off that is not your account's is refused there. Nothing is built on
arrival — the screen shows what came (the folder or the day, the counts, a
contact strip) and asks where it goes, each as a new document (named after
the folder or the day, kept on the instance when it takes that kind, or in this
browser) or added to one already started — the one you chose in Winnow with
*Add to «…»* is pre-selected, fetched from the instance when this browser has
never opened it:

- **Develop** — a roll of these pictures; the roll fetches each one when it is
  opened, and an addition is one undo step. A video joins the roll as a clip
  (graded and cropped as a whole). When stills and videos came together, the
  screen asks where the videos go: **clips on the roll** (the default) or **a
  Studio project** of their own under the same name — one confirmation makes
  both, and a closing screen opens either. The project's clips are fetched into
  this tab's Library, so open it before closing the tab.
- While it runs, the screen says each step — reading the media 400 at a time,
  saving, fetching proxies — over a bar, and the masthead's activity pill shows
  it too.
- **Studio** — the proxies are fetched into the Library first (a frame whose
  proxy will not come is skipped and counted; none at all and nothing is
  made), then the project opens on them.
- **Trips** — a trip is days, so a new trip spans the days the frames were shot
  (the local day Winnow keeps), and adding stretches a trip to cover them; it
  opens on the first of those days, where the Library's Winnow tab shows that
  day's pictures.

What travels is chosen in Winnow — a folder through its culling (the verdict, a
star floor, only the ♥, photos or clips), and only what an existing document
does not have yet — and the screen says what stayed there and why (*Left in
Winnow: 46 already in «Noosa edits» · 534 outside Picks*).

Once the document exists, Atelier tells Winnow which one it became, and
Winnow's **In Atelier** band on the folder links straight back to it — both of
them after a split. A roll filled from
Atelier's own Winnow picker is reported the same way when it is saved, so the
band also lists the rolls you started here.

### Two tabs, one document

A trip, a Studio project or a Develop roll is edited by **one tab at a time**
in a browser. The first tab to open it edits it; any other tab shows it read
only under a band — *Open in another tab — read only here* — refreshed each
time the editing tab saves (at once if it is on screen, otherwise when you come
back to it). **Edit here** hands the document over: the editing tab writes what
it still holds, turns read only, and this one takes it. A tab that does not
answer within a second and a half has the document taken, and its last unsaved
edits are dropped rather than written over yours. Closing the editing tab, or
leaving the document, lets a waiting tab take it by itself. The preset book is
not opened like a document: every tab reads the stored book before writing it
and shows the others' changes as they land, so two tabs never drop each other's
presets. Between devices nothing changes: a document kept on a Winnow is still
guarded by its revision (the sync pill). Browsers without Web Locks keep the old
behaviour.

### Online

Deployed via GitHub Pages at [`atelier.steeve.website`](https://atelier.steeve.website/).

> Base path: `vite.config.ts` derives the Pages base path from the repository
> name (via `GITHUB_REPOSITORY` in CI, falling back to `atelier` locally), so a
> repo rename can't 404 the assets. The deploy workflow overrides it with
> `BASE_PATH=/` because the custom domain serves the site from the root — the
> domain itself lives in the repository's Pages settings, not in a `CNAME` file.

### Icons and the home screen

Add Atelier to a phone's home screen and you get the mark — a paper frame
on ink with its vermilion dot — not a screenshot of whatever page you were on. That takes a
real PNG: iOS reads `apple-touch-icon` and nothing else, in Safari and in
Chrome for iOS alike, since both are WebKit. Android's launcher reads the
manifest's 192/512 pair, plus a maskable pair so its own shape mask never clips
the drawing. Both phones get the light frame on a dark tile, where the browser
tab keeps ink on paper: iOS darkens a light icon by itself when its icon style
is Dark, and an ink frame disappeared into it. An icon already on a home screen
keeps the old drawing until it is removed and added again — export the
documents kept in the app first, iOS may delete them with it.

The three SVG sources live in `public/icons/` (rounded tile, full-bleed Apple
square and maskable, both inverted); `node scripts/gen-icons.mjs` rasterises the seven
PNGs beside them, and the output is committed — a static host cannot make them
on the fly. Change the mark in the sources, re-run it, commit both halves.
Tapping that icon opens Atelier **as its own app** — no address bar, and the
status bar takes the paper colour instead of staying system white
(`display: "standalone"` in the manifest, `apple-mobile-web-app-capable` and
the `default` status-bar style in `index.html`, since iOS reads no manifest for
this). The trade-off is worth knowing before you install it: **iOS gives a
home-screen app a storage container of its own**, so the trips and projects you
saved in Safari are not in it. Carry one over with a `.roadtrip.json` or
`.atelier.json` export, or keep it on a Winnow and sign in there. Android has
no such split — the installed app and the browser share one origin.

**A tool screen behaves like an app screen, not a web page.** The masthead and
the section bar at the bottom stay where they are, only the lists between them
scroll, and the page underneath cannot be dragged or bounced: the shell locks
the document (`data-shell="fixed"` on `<html>`) for as long as a tool is open
and hands the scroll back on Home and `#/sources`, which are reading pages. The
viewport is declared `viewport-fit=cover`, which is what lets the app pay for a
notch and a home indicator itself. Pinch-zoom is untouched.

### Local development

```bash
npm install
npm run dev        # start the dev server
npm test           # run the unit tests
npm run typecheck  # type-check without emitting
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

Learning the maintainer's editing style (a local Python workspace, never part of the site): see [`training/README.md`](training/README.md).

### Driving Atelier from an agent (MCP)

Every agent-facing verb of the suite is a **command** with a stable id and
checked parameters — `app.status`, `app.navigate`, `develop.set`,
`develop.snapshot`… — registered by the screen that can do it while it is
open (`src/shared/commands/`). A command goes through the very path a gesture
goes through: an agent's edit is saved, undoable with ⌘Z like yours, and
marked in the picture's journal as an agent's, so a making-of says *by an
agent* and the training file can leave it out of what a model learns of your
taste. A value outside a slider's range is refused with the range, never
clamped.

From the browser's console: `await atelier.run('app.status')`, and
`atelier.commands()` for the list.

From **Claude Desktop, Claude Code or any MCP app**, through the bridge — a
small Node program with no dependency. Atelier has no server, so the bridge is
what reaches into your tab, and the site serves it itself. **The setup guide
is in the app**: [`#/agents`](https://atelier.steeve.website/#/agents) (or
*Sources → Agents → Set up Claude in three steps*) — pick your app, and:

- **Claude Desktop**: download *atelier.mcpb* and open it — Claude Desktop
  shows an install window. No terminal.
- **Claude Code**: download the bridge, then one line, copyable from the page
  (`claude mcp add atelier -- node ~/Downloads/atelier-mcp.mjs`) — or the
  one-liner that does both:

  ```bash
  curl -fsSo ~/atelier-mcp.mjs https://atelier.steeve.website/atelier-mcp.mjs && claude mcp add atelier -- node ~/atelier-mcp.mjs
  ```

- **Any other MCP app** (Cursor, Windsurf, VS Code…): the JSON block the page
  fills in with your file's path.

The bridge has its **own number** — v1, v2, v3… — which moves only when the
bridge itself changes (a new command in the tab needs no new bridge). The
extension is saved as `atelier-v4.mcpb` today, Claude Desktop sees it as
version `4.0.0` and offers *Update* over an older one, `node atelier-mcp.mjs
--version` prints it, the guide and the *Agents* row on `#/sources` say which
bridge is running and whether a newer one is out, and `atelier_status` tells
the agent too. A test fails CI when the bridge changes without its number.

Claude Desktop and Claude Code can run at the same time: each starts its own
bridge, the first one holds the tab and the other goes through it, and when the
first quits the other takes over. (From a clone, `node scripts/atelier-mcp.mjs`
runs the source itself, on Node ≥ 22.18.)

Then press *Connect* on that page (or under **Agents** on `#/sources`). The masthead shows an **Agent** pill for as
long as the tab is connected; *Disconnect* there ends it. The choice belongs to
that tab alone: a reload keeps it, a new tab does not, and a second tab that
connects takes the bridge over from the first. The bridge listens on
`127.0.0.1:7981` (`--port N` to change it), answers only pages from your own
machine and the deployed site (`ATELIER_ORIGINS` adds others), and offers
four tools: `atelier_status`, `atelier_commands` (what the current screen
offers, with each command's parameters — `family: "develop"` for one family),
`atelier_run`, and `atelier_batch`, which runs several commands in order in
one call and stops at the first refusal.

Before it acts, an agent can **find** what to work on, from any screen: the
connected Winnow's days (`winnow.calendar`), folders (`winnow.folders`), a
day's media with their EXIF, position and your culling (`winnow.assets`, by
verdict, stars, colour label or tag), and a **contact sheet** of their
thumbnails labelled by id (`winnow.sheet`) to choose by eye. The Library is
reachable too: what it holds (`library.assets`), Winnow media fetched into it
(`library.addFromWinnow`), and the verbs the open tool offers on a picture —
Trips' Reel, Carousel and Photo on a day, Develop's new roll — run as their
buttons run (`library.actions`, `library.runAction`). Atelier still never
writes a verdict or a star: culling is Winnow's.

And by **who is in the picture**: `winnow.people` lists the people Winnow's
face analysis grouped (named first), `winnow.peopleSheet` shows their faces on
one image labelled by id and name, `winnow.faces` says who is in one medium,
and `winnow.assets`, `winnow.sheet` and `develop.addFromWinnow` take
`people` (ids) or `who` (names, a unique part of one is enough — "Lucie"),
`together: true` for the photos where they are all in frame, and `faces:
none | any | solo | group` — "every photo of Lucie and Lucas together", "the
landscapes of that day, no one in them". Naming, merging and hiding people
stays in Winnow, whose own MCP writes them.

And by **what the picture shows, when and with what**: `winnow.search` ranks
media by a description in plain words — "sunset over the sea", "a koala in a
tree" — through the image index Winnow keeps (CLIP; it says so when the
instance has none, or has indexed only part of the library), closest first.
Every listing, the search included, also narrows by the **local hour** it was
taken at (`time: morning | midday | afternoon | evening | night`, or
`hourFrom` / `hourTo`), by the **light** — `golden`, `blue`, `day`, `night`,
from the sun's height where and when it was taken, so only for media with a
position — and by **gear** (`drone`, `phone`, `action`, `camera`). `words`
looks for each word, as a part of a word, in the file's path and in the
**text Winnow's OCR read inside the picture** (a sign, a menu, a plate);
`withText: true` keeps only the frames where some was read, `false` those
with none, and every row carries what was read. Each row
says its local time, light and gear when they can be told; a frame whose
time zone nobody knows has no hour, rather than the server's.

And by **how** and **where**: the frame's shape (`orientation`), the focal
length, the aperture, the ISO, the exposure time (`shutterMin` — long
exposures), a drone's height (`altitudeMin`), and a place — `near: "Cairns"`
resolved offline through the shipped town index, or `nearLat` / `nearLon`
with `nearKm` — which `winnow.near` searches a whole library for, the days
Winnow positions near the place found first. And by **colour** (`colour:
blue`, `warm`, `cool`, `neutral`, `mono`), measured on the thumbnails.

The **body**, the **lens** and the **place** are Winnow's own names, filtered
by Winnow: `camera`, `lens`, `country`, `region`, `city` and `place` (a point
of interest) take the agent's words — `camera: "ilce 7cm2"`, `city: "paris"`,
case, accents and punctuation aside — resolve them against the names the
instance holds, and ask the server for the exact one. Each is a scope of its
own, so "every frame of the A7C II" or "everything from Paris" needs no day;
the answer says which names were taken. `winnow.names {kind}` lists them with
their counts, which is how an agent turns "my Sony A7C II" into Winnow's
`SONY ILCE-7CM2`.

The images Atelier **draws** for an agent — the contact sheet behind
`winnow.sheet`, `winnow.peopleSheet`, `develop.contactSheet` and
`develop.compare`, the sum-up card behind `winnow.statsSheet` — are drawn in
the tab, from the suite's own paper and ink, so no photograph leaves as a file.
`#/agents` keeps a bench of them under **What Claude can show you**: every
case, the ordinary ones and the edges (one picture, a full page, long names,
broken thumbnails, a year with no position, nothing dated), drawn from made-up
pictures by the same code the commands call, at each width, on paper or at
night, with the command an agent would send and a Save button. And while an
agent is connected, the **Agent** pill in the top bar opens **What Claude
saw**: every picture this tab sent it during the session — the real ones, on
your own photographs — with the command that asked for it. Kept in memory
only, gone with the tab.

What a thumbnail says is one primitive every sorting command reads
(`winnow.analyse`: sharpness, exposure, colour, a hash — a sample, never the
file): `winnow.duplicates` groups a listing's bursts and near-twins and
marks the one to keep (Winnow's own pick or stars first, else the sharpest);
`winnow.misses` flags blur, dark, bright, clipped and crushed frames with the
number behind each. Both are proposals to look at (`winnow.sheet {ids}`) and
act on in Winnow — Atelier still writes no verdict.

**Curating**: `curate.story` picks the N frames that tell a day or a span
without repeating themselves — the strongest first, then the frame adding
the most novelty in time, look, light, gear, people, colour and shape, with
a bonus for a stretch of the span nobody tells yet — in shooting order,
each with its reason in words; `curate.cover` is the same for one frame;
`curate.order` gives a deck's order by time, by a colour walk or by focal
length. **In time**: `winnow.onThisDay` (the same day across the years),
`winnow.firsts` (the first frame in each country, with each gear or body,
or of each person), `winnow.flights` (the drone's `.srt` logs read: seconds,
kilometres, the highest point). **The sum-up**: `winnow.stats` counts a year
or a span — by gear, body, lens, focal band, local hour, light, weekday,
country, verdict and stars, plus the people most photographed — and
`winnow.statsSheet` draws the same numbers as one shareable card.

A session in Develop looks like: `app.navigate` to `/develop/home`,
`app.waitFor` `develop.rolls`, `develop.openRoll`, `develop.pictures`,
`develop.controls`, `develop.set` with `{"values": {"exposure": 0.5}}`, then
`develop.snapshot`, which hands the model the picture as it would be
delivered (or as shot, with `before: true`).

Everything a picture holds can be written: the sliders (`develop.set`), the
tone curves (`develop.curve`), levels, the colour mixer, black and white and
the grading wheels; the crop, its format, a straighten, quarter turns and
flips (`develop.crop`, read back by `develop.getCrop`); perspective, lens,
detail and the post-crop vignette; the Auto row's verbs (`develop.auto`,
`develop.cropToSubject`); and the roll itself — one picture's settings onto
others (`develop.applyTo`), which pictures leave (`develop.deliver`), a title
and a caption (`develop.words`); the look — built-in LUTs and film stocks,
their strength and order, the output transform (`develop.addLook` and its
siblings) — and your preset book (`develop.presets`, `develop.applyPreset`,
`develop.savePreset`, `develop.deletePreset`). Your purchased looks, masks and
layers stay with you.

To check its own work an agent has more than the picture: `develop.measure`
answers the histogram as numbers (mean, percentiles, each channel's mean, the
share clipped to white or crushed to black), and `develop.contactSheet` shows
the whole roll on one image, numbered, with what each picture carries.
`develop.compare` puts the picture as shot and as delivered side by side on
one image (or any two pictures of the roll), and `develop.explain` tells what
was done to a picture, in order, from its journal — each step with who made
it and the difference it made.

In batch: `develop.match` makes a series wear one reference picture's
settings, with each picture's exposure offset so its median brightness lands
on the reference's (measured on the as-shot records the roll keeps, ±2 EV at
most and said when the gap was wider); `develop.applyRules` gives pictures a
preset or slider values by rule — the facets every listing reads (light,
time, gear, camera, orientation…) → a preset — judged on the Winnow row each
file came from; `develop.autoAll` runs the Auto verbs on many pictures in
turn (`planned: true` for the steps the Auto button runs); `develop.deliveryPreset` sets the export targets for a use in one word
(`instagram`, `x`, `web`, `archive`, `print`).

Looks are **dosed**, never left at 100 %: a creative look lands at 40 % —
in the look picker too, until you move its slider — and a log-to-Rec.709
conversion lands whole. `develop.measure` reads the picture's saturation
beside its light (mean and 95th-percentile chroma, the vivid share, colour
pushed against the gamut's wall), and `develop.fitLook` measures the picture
with the look off and at rising strengths, then sets the strongest whose
colour stays within limits of the look-off picture, saying why it stopped.
Your purchased packs are open to the agent by name — `develop.looks` lists
them, `develop.addLook {pack, look}` adds one — and their files never leave
the vault.

**Trips** is driven the same way, from the trip to the delivered files:
`trips.list`, `trips.create` (a name and two days), `trips.open`, `trips.get`
(its legs and pieces), `trips.newPiece` (a reel, a carousel or a photo on a
day), then on the open piece `trips.setPictures` (Library media in swipe order
— the first under the badge, the others as slides; `library.addFromWinnow`
brings Winnow's in first), `trips.setOpener` (the badge, Défilé, Virée, the
Itinerary, the card or Vitrine, with their options; `trips.openers` lists
them), `trips.badge` (its words and what it counts), `trips.develop` (a
slide's picture corrected), `trips.pieceSettings` (title, shape, closing
card), `trips.snapshot` (a slide rendered exactly as the export renders it),
`trips.exportPlan` and `trips.export`, which hands the files to the bridge
like Develop's. Every write is one step of the trip's own undo
(`trips.undo`).

And from the trip's own knowledge: `trips.facts` answers what the trip knows
of a day for a caption written from facts — its number, its leg and places,
the vehicle, the kilometres its road holds, sunrise and sunset over the place
(on the zone Winnow's frames carry for that day, else the longitude's, said
which), and the day's frames by gear and light; `trips.gaps` and
`trips.publishing` say which days nobody tells, which of them hold media,
what is published, what waits and the day to tell next; `trips.storyPiece`
goes from a span to a piece in one call (the story's picks fetched and set in
order); `trips.recap` starts a reel over a whole leg opening with Virée; and
`trips.deduce` runs the Deduce window by command — the proposals first,
written only with `apply: true`.

A roll can be made and filled end to end: `develop.newRoll`, then
`develop.addFromWinnow` — chosen media by id, or a day, a span or a folder of
the connected Winnow, narrowed by its own culling (only the picks, at least
three stars, photographs only) — or `develop.addFromLibrary` for files the
Library already holds. It can be renamed, cloned and deleted
(`develop.renameRoll`, `develop.cloneRoll`, `develop.deleteRoll` — the last
asks for the roll's exact name, since it cannot be undone), pictures taken off
it (`develop.removePictures`) or given a variant (`develop.variant`), and told
which file every picture opens on (`develop.opensOn`). And it can leave:
`develop.exportSettings` reads or writes the roll's targets, sizes, formats,
metadata, watermark and HDR, `develop.border` puts pictures on a border,
`develop.identity` signs the files, `develop.exportPlan` says what each picture
would deliver, and `develop.export` renders through the roll's own export (all
of it, the ones that leave, or only those changed since the last export) and
hands the files to the bridge, which writes them into its
output folder — `~/Pictures/Atelier` unless started with `--out DIR` — under
the capture's own name, numbered `-1`, `-2` rather than ever overwriting a
file. An export by hand still asks for a folder; only the bridge can take one
without a click, because you chose its folder when you started it.

## Photo EXIF tool

The photo counterpart to Telemetry: select photos in the library and read their
embedded metadata — camera body, lens, the exposure triplet (shutter, aperture,
ISO), exposure bias, focal length, and GPS location (with a one-click
OpenStreetMap link, opened only when *you* click it). The gallery shows a
camera/exposure line per photo; the full view lays out Camera, Exposure, Image
and Location panels beside a large preview.

EXIF is read straight from the bytes by a small **dependency-free parser**
(`exif-parser.ts`): it walks the JPEG `APP1` segment, or — since DNG and most
camera RAW begin with a TIFF header — the TIFF IFDs directly, so **RAW files
report their settings even when the browser can't decode a preview**. Only the
first 256 KB of each file is read, lazily as a card scrolls into view, and every
offset is bounds-checked so a truncated read just drops the fields it can't
reach. The parser and the value formatters are pure and unit-tested, including a
hand-built TIFF fixture and the GPS DMS-to-decimal conversion.

## Flight Map tool

Plots a DJI clip's GPS track on a map and moves a marker along it as the video
plays or scrubs — the spatial counterpart to the Telemetry tool, reading the
**same parsed cues**. The marker is driven by the very same `useActiveCue` hook
the Telemetry panels use, so it stays frame-accurate.

The path always draws **offline**: MapLibre renders the track line on a plain
backdrop with no tiles, so nothing leaves the machine. A **"Load map
background"** toggle adds an OpenStreetMap raster layer on demand — one of the
suite's optional network requests (see "The network exceptions" above),
surfaced explicitly because it reveals the viewed area to the tile server.

MapLibre is a heavier dependency, so it's **dynamically imported** (JS *and*
CSS): it stays out of the main bundle and downloads only when you open this
tool. The cue-to-track extraction (filtering null-island fixes, bounds, line
coordinates) is pure and unit-tested; the map glue lives in `use-flight-map.ts`.

## The signature

What Recap, Mosaic and Flight Atlas write can say where it was made: *Made
with Atelier · Recap*. It is one line at the foot of each **Export**, just
above the button that writes the file — `✓ Signed · Made with Atelier · Recap ›`.
The **tick** turns it on or off for that recap, mosaic or atlas; the line
opens a small panel (beside the stage it hangs over the line; on a phone it
opens inside the drawer, above the line, so the picture stays in sight):

- **Face** — a quiet *line*, the *sticker* (a small label, slightly turned),
  a round *stamp*, or the frame's own *corner*. Each is drawn by the suite at
  the file's size, from the app's mark: no image is pasted on.
- **Words** — *Made with Atelier*, with the tool's name after it, or with the
  site's address too.
- **Corner** — one of five places. On a 9:16 page the mark stays clear of
  where Instagram draws its own buttons and caption. **Or drag it on the
  stage**: the mark goes wherever you drop it (the arrows nudge it once it
  has the focus, a bigger step with Shift), and the file wears it there. In a
  recap each slide keeps its own place — drag it on one slide and the others
  stay where they were. Picking a corner again puts every mark back in it.
- **Slides** (a recap with several) — the last slide, every slide, or the
  first and the last.

The face and the words are **one choice for every tool**, kept on this device:
set them in a recap and tomorrow's mosaic wears the same. Whether a document
is signed, and its corner, are **the document's**: they are saved with it and
travel in its file. A new document is signed.

**A still, a poster and a carousel slide** wear the face in their corner, and
the stage shows it where the file will wear it (Recap while paused, Mosaic
while stopped, Flight Atlas while *Export* is the layer open). **A video
wears nothing over its pictures**: it closes on a 1.2 second **end card** of
its own — the mark's corners close in, its dot lands, the words rise — on
paper after a light film, near-black after a dark one. The export's line says
the added length. An agent's export and a post sent through your Postiz are
signed the same way.

This is the tool's signature, not yours: Develop's own watermark — your name
on your photograph — is a separate setting of Develop's exports and is
untouched. Trips, the Studio, Storytelling and Develop's rolls are not signed
yet.

## Flight Atlas tool

A set of DJI flights — clips with their `.srt`, or loose `.srt` logs — drawn
together on one map and animated. Only the **GPS track** of each log is read
(four fixes a second, timed by the log's own wall clock, so a time-lapse or a
slow-motion clip runs at its real pace); of a clip beside it, only the few
kilobytes of metadata that may name the aircraft.

**Atlases.** `/atlas` opens a gallery of atlases, as cards whose cover is the
atlas's own poster, grouped by where they are kept; the whole card opens it,
and its **⋯** renames it, clones it (the same sheet as a trip's: the name
prefilled with the first free one), exports it as an `.atlas.json` file, and
deletes it. *New atlas* starts one with the flights ticked in the Library, if
any. An atlas keeps its name, every setting — the look, the timing, the
camera, the overlay, the intro and the outro, its title, place, zone,
spotlight picks and drone names included — its flights and the ones it hides;
every change is saved as you go. The text of each log is kept **on this
device** with it (once, shared by every atlas that draws it), so an atlas
reopens from the gallery with no Library, no files and no instance. The
presets and the makers' logos are kept on the device too, for every atlas.
On the first visit, the settings remembered by the page before atlases
existed, and the flights ticked in the Library, become the first atlas.

What a browser's storage cannot promise, the gallery says: whether the browser
agreed not to clear the site's data on its own (*Keep it durable* asks it), how
much is in use, and **Back up everything** — every atlas, its logs, the presets
and the logos in one `.atlas.json` file, the one copy that survives a cleared
browser or a private window. Importing such a file always makes new atlases
(each log is checked against the fingerprint its flight carries before it is
kept); its presets and logos join the device's where it has none of that name.
One tab edits an atlas at a time; another shows it read only. With a Winnow
connected that keeps atlases, **Keep on <instance>…** in the ⋯ keeps it there
too, so it opens on another device: only the atlas travels, never a log's text,
and there the flights that came from that Winnow fetch their logs back by
themselves (each one checked against its fingerprint); a log added from a
folder is asked for.

In the editor, *Add .srt files* / *A folder* add logs to the open atlas, a
button adds the ones ticked in the Library, and with a Winnow connected, **From
<instance>** opens the Winnow picker set for flights: a span of days, only the
clips that carry a log, the Logbook with every flight's track drawn,
everything ticked — and *Add N flights* brings each clip's `.srt` alone, never
its video. *Remove N hidden* takes the hidden flights out of the atlas. When an
atlas's logs are not on the device (an atlas file exported without them),
*Find them in a folder* keeps the texts that match and nothing else.

The panel shows **one layer at a time** — the things the picture shows, as
chips at its top: *Intro*, *Map*, *Flights*, *Timing*, *Camera*, *Title*,
*Statistics*, *Clock*, *Sticker*, *Outro*. **Click a thing on the picture** — a word
of the overlay, a flight's line, the map itself — and the panel opens its
layer, the thing outlined while it is selected. **Drag a piece of the
overlay** — the title, the dates, the statistics, the clock, the spotlight
card, the sticker, the credits — to move it: let go near one of its six spots and it goes
back to that spot, anywhere else and it stays where you put it (its *Where*
row then says so, and a spot picked there puts it back). A drag anywhere else
still moves the map.
What the picture does not show sits at the panel's foot: the flight list
(*N flights*), *Export* and *Presets*. Each section opens on its essentials;
the rest folds behind **N more**, remembered in this browser.

- **Intro and Outro.** A few seconds added before the first flight and after
  the last landing — the flights keep their own length, the video is that much
  longer, and the scrubber shows both as named bands at its ends. The intro is
  a **title card** (the place, *N flights · the dates*, the drone sticker, on
  black, the map's colour or the dimmed map, handed over by a fade, through
  black or a cut), a **map reveal** (the title over the veiled map, lifting as
  the flights start), a **world dive** (the whole world filling the picture —
  or a continent, a country or a region above the flights, as you choose —, a
  pin, the camera diving onto the place) or nothing. The outro is a **summary** (the map
  darkened, the totals you tick — flights, distance, airtime, highest by
  default, any of the eight statistics — counting up at a size you set, in a
  row that goes on to a second line when too wide or a grid of 2, 3 or 4
  columns, the sticker, a last line), a **pull back** (the camera stepping back over
  every route, the title at the top), a **fade out**, or nothing. The title
  and the second line write themselves from the flights until you type your
  own; a preset keeps how they play, never their words. The title takes
  several lines (Enter starts one) and a **size**, and one too wide for the
  frame either goes on to more lines or gets smaller until it fits on one —
  it never leaves the frame; the outro's title follows, and the second line,
  the outro's last line and the dive's pin have their own size.
- **The flight list** (the foot's *N flights*). Take-offs within 4 km of each other form a *place*, named
  offline from the shipped city index; a place chip shows or hides its
  flights (double-click: that place alone); hovering a flight singles it out.
  **Drones**: the aircraft each clip's MP4 metadata names (QuickTime `©mdl`,
  an `ilst`, Apple's `keys`; a DJI camera code such as `FC8482` becomes
  *DJI Mini 4 Pro*) — renamable, and a name for the flights whose file says
  nothing. Nothing is guessed from the flight itself.
- **Map.** It opens on **Ground** — what the flights are drawn over, as
  three pictures in the look's own colours: *Plain* (the ground's colour),
  *Coastline* (the shipped coastline, offline) or *Streets* (OpenStreetMap
  tiles toned *night*, *grey*, *sepia* or *natural*, with a dim, credited in
  every frame they appear in; see "The network exceptions"; off every time the
  atlas opens). The **map glyph beside Play** is the same Streets switch, one
  click from the picture. Then looks (Transit, Aurora, Ember, Neon, Papier,
  Blueprint, Golden hour, Ink, plus *Surprise me*) and the map's details
  (how the land is drawn, its colour and the coast's width, a grid — its
  colour on the same row, how strongly it shows, its spacing and its line or
  dot size —, vignette, ground colour, place names and their size).
- **Flights.** Trails (tail, width, afterglow; taper, fade, ghost network,
  smoothing), drones (size, pulse, take-off and landing ripples and their
  size; pulse rate, halo, altitude drawn as height with a ground shadow — sized
  too — and a thread) and colour
  (one, per flight, place, altitude, speed, date or hour, nine palettes; glow,
  additive light).
- **Timing.** *Together*, *Cascade*, *Relay*, *Day clock* (every flight on one
  day at the hour it was flown, slowed against the clock) or *Calendar* (in
  the order flown, the idle between flights cut to a cap while the clock
  races through it); total length, stagger, overlap, *equalize*, seeded
  jitter, order, a tempo curve, a hold. Seven motion presets.
- **Camera.** What the frame shows: the **world**, every **flight**, one
  **place**, a **zone** (drawn as a rectangle on the map, or taken from the
  view on screen), a camera that **follows** what is in the air (pulling out to
  travel between places), or **free** (drag and zoom). Drift, bearing and tilt
  on top. **Spotlight** (optional): now and then the camera dives on one
  flight — at random, from the flights you star, the longest still flying or
  the one that goes farthest — follows it at a chosen closeness while the
  others fade, and comes back; on a place or a zone, only the flights it shows
  are followed.
- **Title, Statistics, Clock, Sticker** — the words over the map. Every word
  wears the **Studio's and Trips' title styles** (the same presets and panel:
  font, case, colour, legibility, glow — under *Title*) plus an accent.
  Pieces, each in one of six spots (corners, top, bottom): a title and
  subtitle; **statistics** — flights, distance, airtime, highest, average
  height (time-weighted), average and top speed, places — as a column or a
  row, counted *as it flies* (odometer digits that roll) or as totals, in km/m
  or mi/ft; the **date range**; the **drone sticker** — the drone that flew,
  written the way its maker does (each drone renamed right there under
  *Names*, the same rows as the flight list's): «**DJI MINI 5** PRO» in Montserrat, the
  model's body heavy and its trailing qualifier (Pro, Plus, Cine…) light, or
  the maker's **logo** followed by the model in light. Every drone shown, or
  those in the air; an ink that picks white or black against the ground by
  itself (or the text colour, the accent, white, black); no backing, a shadow
  or a plate; its size; the maker written in front of a bare model (DJI by
  default); and, name by name, which words are light (a tap on a word). The
  logo is **yours to import** — an SVG (one copied out of a web page, with
  no namespace or no size, included), or a PNG or JPEG whose plain background
  — white, any one colour, or the grey checkerboard image sites bake in — is
  taken out (a switch keeps it), from your own files, kept on this device
  only and never in a preset — drawn in the ink or as the file is; Atelier ships no maker's logo, and without one the
  maker is written in the heavy weight; a **card** for the drone in the spotlight (its name, day, aircraft,
  live height, speed and distance); a clock, the count of what is flying, the
  activity curve and the credits — under the clock by default, or in a spot
  of their own (*Credits at*), and dragged on their own like every piece. Every piece takes a **size** of its own beside where it sits —
  the title, the dates, the statistics, the clock, the count, the curve, the
  spotlight card, the credits, the sticker — on top of the overall *Text size*.
- **Export** (the foot). Ratio (16:9, 9:16, 1:1, 4:5, 3:2), resolution (720 to 4K), frame
  rate (30/60), the **social apps' zones** — *Ignore*, or *Keep clear*: every
  word moves out of where Reels, TikTok and Shorts draw their own interface
  over a 9:16 video (a feed's crop or a player's bar for the other ratios;
  rounded from their guides), a piece dragged by hand stops at their edge, and
  the zones show hatched on the stage while *Export* is open, never in the
  file —, and a **mount**: a border, a deeper band under the map for the
  text, rounded corners, its colour, and whether the text sits on the map or
  across the whole frame. The preview is letterboxed to it. The preview is drawn by the export's own painter. What it
  writes is ONE button pinned at the inspector's foot while *Export* is open — *Export the video* (an MP4, H.264, no
  sound), with *Save this frame* (the frame on screen as a PNG) and *Save a poster* (every route drawn whole) behind
  ▾ — under a line that says the file's size, rate, length and flights; while a file is written that foot is its
  progress and its Cancel, whatever layer is shown. A section's title stays in sight while its rows scroll.
- **Keys.** `Space` plays and pauses, `←` `→` step a second (five with Shift), `Home` goes back to the start.
- **Presets.** Every dial under a name of your own: a chip applies its preset
  and stays lit while the dials match it, *Save* keeps the dials on screen (or
  *Replace*s a preset of the same name), × removes one. A preset keeps how the
  atlas draws — look, trails, motion, camera, overlay, format — and never what
  names one set of flights: the title and subtitle, the place or zone framed,
  the drones picked for the spotlight and the names given to the drones stay
  as they are on screen.

The dials and the presets are remembered in this browser; nothing here is a
document. While the camera holds still the coastline is drawn once and kept,
not traced again every frame — it was half of what a frame cost.

## Composer tool

Brings the suite's pieces together: a DJI clip, its **flight map**, and a
**draggable telemetry readout**, composited into one framed video. Pick the
output **aspect** (16:9, 9:16, 1:1, 4:5) and **resolution**, a **layout** (video
and map side-by-side, stacked, or one inset over the other), per-pane
**object-fit** (cover/contain), and a **LUT** for the footage; drag the readout
anywhere; then **play/pause** to preview the whole assembly in real time.

The map can **fit the whole track** or **follow the aircraft** (centred, panning
with it as the clip plays), with a zoom-offset slider on top of the auto-fit.
Like the Flight Map's, it draws **offline** on a plain backdrop until you press
**"Load map background"**, which adds the same OpenStreetMap tiles (revealing
the viewed area to the tile server); an export burns in whichever of the two
the preview shows.
The readout is fully configurable — which fields show, label prefixes, text and
background colour/opacity, corner radius, font and size — and can be toggled off.

It's a single `<canvas>` compositor: each frame draws the (LUT-graded) video and
the map's WebGL canvas into their computed panes, then the readout on top. The
map runs as a non-interactive MapLibre instance with `preserveDrawingBuffer` so
its canvas can be composited, and its marker is a GL layer (a DOM marker
wouldn't be captured). The pane/object-fit geometry (`compose-layout.ts`) and the
readout model (`overlay.ts`) are pure and unit-tested.

**MP4 export** reuses the shared WebCodecs pipeline (`exportProcessedVideo`) with
an `outputSize` set to the composition frame, and a processor that draws each
decoded frame's composite exactly as the preview does — the same
`compose-layout`, `draw-readout` and frame-grader. Since that per-frame draw is
synchronous, the map can't be re-rendered per frame: instead a full-resolution
export map is built once, framed to the whole track, rendered, and **snapshotted**;
each frame draws that snapshot and places the aircraft marker via `map.project()`.
Audio is copied through untouched. HEVC that the browser can't decode surfaces a
clear message (no seek fallback yet).

## Compare A/B tool

The LUT before/after wipe, generalised to **two different files**. Pick any two
photos or clips from the library and drag a divider across the stage — A on the
left, B on the right. Where the LUT wipe runs one source through a shader split,
this layers two media and clips the top one with a `clip-path` inset, so it
compares two distinct grades, two takes, or a retouch against its original.

When both sides are clips, a single transport drives them together: play/pause
and scrub seek both, and a light drift-correction keeps the follower locked to
the leader, so two exports of the same shot line up frame-for-frame. Only the
two compared files are ever decoded; nothing uploads. The wipe maths and the
A/B pair reconciliation (keeping a valid pair as the selection changes) are
pure and unit-tested.

## HEVC / H.265 footage

Recent DJI drones often record in **HEVC / H.265**, which not every browser
decodes natively (Chrome's support is inconsistent depending on the OS; Safari
handles it best). When a clip can't be decoded it shows as a black frame with a
**"playback unavailable"** placeholder, and any export that relies on decoding it
would fail.

**The fix is built in.** A **"Transcode to H.264"** button appears on every clip
the browser can't decode — in the gallery, LUT Studio and Telemetry Overlay. It
runs a real ffmpeg, compiled to WebAssembly, **entirely on your machine**
(nothing uploads) and rewrites the clip to H.264. Once it finishes, that clip
plays, grades and exports everywhere like any other. The ~31 MB ffmpeg core is
fetched once, on first use, from a CDN and then cached by the browser;
transcoding is CPU-bound and slower than real time, so it's opt-in per clip.

Notes:

- **Telemetry never needed this** — the `.srt` is plain text, so the summary and
  the synced view work even before (or without) a transcode.
- The alternatives still apply: open the clip in Safari (the most reliable HEVC
  decoder), or transcode on the command line, e.g.
  `ffmpeg -i in.mp4 -c:v libx264 out.mp4`.
- A future native app (Tauri) will bundle ffmpeg for guaranteed decoding and
  real thumbnails without the in-browser download.

## Architecture

The suite is organised so that **`shared/` never imports `tools/`**: generic
building blocks know nothing about any specific tool, and each tool is
self-contained. Pure logic lives in `*/lib`-style modules — **dependency-free,
DOM-free** — so it's reusable as-is (Node, a worker, a future native app). The
**only** brick that changes for a native shell is `shared/sources/file-sources.ts`.

```
src/
├── app/                        # the shell + tool wiring
│   ├── App.tsx                 # masthead + active tool + footer, all from the registry
│   ├── tools.tsx               # the tool registry (nav + routes derive from it)
│   ├── ErrorBoundary.tsx       # a tool crash shows a recoverable panel, not a blank app
│   ├── Home.tsx · ToolSwitcher.tsx · AssetSidebar.tsx
│   ├── use-hash-route.ts       # minimal hash router (useSyncExternalStore)
│   └── site.ts                 # site-wide constants (repo URL)
├── shared/                     # generic, tool-agnostic — never imports tools/
│   ├── lib/                    # pure: format, cube-parser, use-in-viewport (+ tests)
│   ├── library/                # the shared asset library: group files into assets
│   │                           #   (incl. DJI video↔SRT pairing), capability-match per tool
│   ├── telemetry/              # SRT parser, motion, cadence, cue lookup, flight-path extraction
│   ├── exif/                   # dependency-free JPEG/TIFF EXIF reader, plus exif-cue:
│   │                           #   a photograph read as the one telemetry cue it is worth,
│   │                           #   and camera-facts (a credit's facts, picked à la carte)
│   ├── overlay/                # the overlay engine: element model, canvas stage,
│   │                           #   draw/measure/hit-test, fonts, guides, burn-in export,
│   │                           #   animation + scenes (the intro layer, pure), still-frame
│   │                           #   (a deck settled for a still), camera-plate (a credit's
│   │                           #   eight layouts as text elements), and the
│   │                           #   ElementList/ElementPanel/Timing/Scene/Guides editors
│   ├── lut/                    # WebGL2 LUT renderer, frame grader, picker, built-ins
│   ├── map/track-map.ts        # the one MapLibre track-map: style, line layer, OSM tiles
│   ├── media/                  # metadata, transcode, WebCodecs export, transport/object-URL
│   │                           #   hooks, export-path decision, download/naming,
│   │                           #   photo-frame (decode a still, render one variant of it)
│   ├── projects/               # studio project documents: types, media reconciliation,
│   │                           #   IndexedDB store (handles + thumbnails persist; media never)
│   │                           #   + project-file (the portable half as .atelier.json)
│   └── sources/                # file-sources (read, incl. persistable directory handles)
│                               #   + write-files (export to folder)
├── tools/
│   ├── studio/                 # the unified editor: project gallery + creation modal +
│   │                           #   autosaving editor (stage, tabbed inspector, export)
│   ├── telemetry/              # DJI flight-log viewer (the original tool)
│   │   └── TelemetryTool.tsx · DetailView.tsx · Gallery.tsx · VideoCard.tsx
│   ├── overlay/                # the Telemetry Overlay page (engine lives in shared/overlay)
│   ├── exif/                   # read photo EXIF (camera, lens, exposure, GPS)
│   │   ├── exif-format.ts      # pure value formatters (shutter, f-stop, GPS…)
│   │   ├── use-exif.ts         # lazily read + parse a file's leading bytes
│   │   └── ExifTool.tsx · Gallery.tsx · PhotoCard.tsx · DetailView.tsx
│   ├── compare/                # A/B before/after wipe over two media
│   │   ├── compare.ts          # pure: clamp, clip-path inset, pair reconcile
│   │   └── CompareTool.tsx     # layered stage + divider + synced transport
│   ├── map/                    # GPS flight path on a map (MapLibre)
│   │   ├── use-flight-map.ts   # lazily-imported MapLibre map + marker + tiles
│   │   └── MapTool.tsx         # clip switcher + map stage + synced video
│   ├── composer/               # video + map + telemetry → one composition
│   │   ├── compose-layout.ts   # pure: pane rects, object-fit, output size
│   │   ├── use-composer-map.ts # MapLibre map for compositing (GL marker)
│   │   └── ComposerTool.tsx    # canvas compositor + live preview
│   └── lut/                    # colour grading (generic, multi-device LUTs)
│       ├── LutStudio.tsx
│       ├── export-video.ts · batch-export.ts · clip.ts
│       └── use-lut-preview.ts
├── index.css
└── main.tsx
```

Adding a tool: create `src/tools/<tool>/<Tool>.tsx`, then add one entry to
`TOOLS` in `src/app/tools.tsx`. The nav, the route, and the optional full-height
frame all follow from that entry.

### Notable implementation details (Telemetry)

- **Parsing the double-bracket field.** Most fields are one bracket each
  (`[iso: 100]`), but altitude packs two pairs into one bracket
  (`[rel_alt: 35.200 abs_alt: 80.196]`). Rather than assume "one bracket = one
  field", the parser extracts the inner content of *all* brackets, joins it, and
  sweeps with a global `key: value` regex — handling both shapes uniformly.
  This is covered by an anti-regression test.
- **Reconstructed motion (speed & heading).** Raw telemetry has position but no
  velocity, so `motion.ts` differences each cue against the most recent one at
  least ~1 s older (a binary-search look-back), giving ground speed (haversine
  distance ÷ time), signed vertical speed, and a course-over-ground heading.
  The window matters: GPS only refreshes a few times a second, so differencing
  adjacent 60 fps frames would flicker `0 → 45 → 0`; the window spans several
  fixes for a stable readout. Heading is suppressed while hovering (movement
  below the GPS-noise floor), where "direction of travel" is meaningless. The
  cues of the opening window — the ones with no past to difference against —
  also carry the *same window measured forward*, kept in a separate field so it
  can fill a hole but never cover a real measurement (see "value from the
  start" above). Pure and unit-tested, so the same values feed the panels, the
  gallery and the overlay export.
- **Frame-accurate sync, shared once.** The `useActiveCue` hook uses
  `video.requestVideoFrameCallback()` and reads `metadata.mediaTime` (the exact
  presentation time of the displayed frame), falling back to the `timeupdate`
  event + `video.currentTime` on browsers that don't support it. Both the gallery
  cards and the detail player use this one hook — the live readout is identical
  everywhere.
- **Efficient cue lookup.** A 5-minute 60 fps clip is ~18 000 cues, so lookups
  use binary search (last cue with `start <= t`), never a linear scan.
- **No memory leaks.** Object URLs created for the video are revoked when the
  file changes or the component unmounts — never 50 URLs held open at once.
- **Lazy gallery, live telemetry.** Each card uses an `IntersectionObserver`;
  the video object URL, duration, and SRT parse only happen once the card scrolls
  into view.
- **Pairing is pure and tested.** `pairFiles` groups by base name
  case-insensitively and keeps any group that has a video *or* an SRT. Junk
  (`.LRF`, `.THM`, hidden files) is ignored.

### Other telemetry formats

Only the modern DJI "bracket" format is supported today. Older models (Mavic,
etc.) use a different layout (`GPS(...)`, `BAROMETER:...`). The parser keeps
format detection explicit so additional formats can be plugged in later without
rewriting the entry point.

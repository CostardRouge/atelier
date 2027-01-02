<div align="center">

<a href="https://atelier.steeve.website/"><img src="public/icons/icon-192.png" width="88" alt=""></a>

# Atelier

**A darkroom, an edit suite and a travel journal for your photos and videos, in your browser.**<br>
Grade your pictures, put your drone's data on its footage, tell a trip and make films to post. Your files never leave your computer.

[**Open Atelier**](https://atelier.steeve.website/) · [**What you can do**](#what-you-can-do) · [**Full guide**](GUIDE.md) · [**Run it yourself**](#run-it-yourself)

<a href="https://atelier.steeve.website/#/develop"><img src=".github/readme/demo.webp" width="100%" alt="Recording of Develop: a film look is chosen for a flat drone photograph, two sliders warm and brighten it, then a divider wipes between before and after"></a>

</div>

## How does it work?

You come home with a card full of photos and clips from a drone, a camera and a phone.
Sorting out what to show usually takes several programs, and often an account and an upload.

**Atelier puts those tools on one web page.** It opens the files where they are. There is nothing to install, no account to create
and nothing to upload.

<table>
  <tr>
    <td width="33%"><img src=".github/readme/step-open.webp" alt="A contact sheet of fourteen photographs from a trip"></td>
    <td width="33%"><img src=".github/readme/step-edit.webp" alt="The look picker: a drone photograph beside the film looks to try on it"></td>
    <td width="33%"><img src=".github/readme/step-export.webp" alt="The export panel: folder, size, format and quality"></td>
  </tr>
  <tr>
    <td valign="top"><b>1. Open.</b> Choose a folder of photos and videos.</td>
    <td valign="top"><b>2. Edit.</b> Try a look, move the sliders, see it at once.</td>
    <td valign="top"><b>3. Export.</b> Save pictures or videos, ready to post.</td>
  </tr>
</table>

## What you can do

### Turn a month of pictures into a film

**Recap** arranges your photos and clips and animates them: a calendar of the month, pictures nested in one another, tiles that hand
over to the next. Export a vertical video, or a carousel.

<a href="https://atelier.steeve.website/#/recap"><img src=".github/readme/recap.webp" width="100%" alt="Three vertical films made by Recap, playing side by side"></a>

### Tell a trip, day by day

**Trips** gives every day of a journey its square. You see what you have already told, and the days you never posted
from. Then you turn a day into a reel, a carousel or a photo.

<table>
  <tr>
    <td width="50%"><img src=".github/readme/trip-calendar.webp" alt="A trip's calendar: the days already told show their picture, the others are empty"></td>
    <td width="50%"><img src=".github/readme/trip-map.webp" alt="The same trip on a map of Australia's east coast, in three stages"></td>
  </tr>
</table>

### Show what your drone knew

A DJI drone writes its altitude, speed and position beside each video. **Studio** reads them, and you place them on the
picture where you like. Titles, colours and the final cut are done in the same place.

<a href="https://atelier.steeve.website/#/studio"><img src=".github/readme/studio.webp" width="100%" alt="The Studio: a clip of a rocky coast with its altitude, speed, heading and coordinates written over it"></a>

### Watch all your flights at once

**Flight Atlas** draws your flights on one map and plays them together, as a video or a still.

<a href="https://atelier.steeve.website/#/atlas"><img src=".github/readme/atlas.webp" width="100%" alt="Ninety drone flights drawn as glowing trails over one bay, with a clock and a count of the drones in the air"></a>

### And also

- **Develop RAW files**, with masks, crops, film looks and your own `.cube` LUTs.
- **Rebuild a picture out of hundreds of others** with Mosaic, or **narrate a series** of short videos with Storytelling.
- **Use one small tool at a time**: [compare two pictures](https://atelier.steeve.website/#/compare),
  [read a photo's settings](https://atelier.steeve.website/#/exif), [follow a flight on a map](https://atelier.steeve.website/#/map) or
  [apply a LUT to many clips](https://atelier.steeve.website/#/lut).
- **Let Claude drive it**: connect an AI assistant to the tab you have open ([how](GUIDE.md#driving-atelier-from-an-agent-mcp)).

Recap, Mosaic and Storytelling are still marked *work in progress*. [All fourteen tools](GUIDE.md#the-tools-at-a-glance) are in the guide.

## Your files stay yours

Photos and videos are read and processed by your browser. What you make is kept there too, so export a copy of what
matters to you.

A few options do use the network, such as a map background or a server of your own, and only when you turn them on. The site
counts visits, without cookies, and you can [switch that off](https://atelier.steeve.website/#/legal).
[Every request it can make](GUIDE.md#the-network-exceptions).

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or later.

```bash
git clone https://github.com/CostardRouge/atelier.git
cd atelier
npm install
npm run dev
```

Then open the address it prints. There is no server to set up and nothing to configure.

## Go further

- [**Guide**](GUIDE.md): every tool and option, in detail
- [**Driving it from Claude**](GUIDE.md#driving-atelier-from-an-agent-mcp): the bridge and its commands
- [**Changelog**](CHANGELOG.md): what each release brings
- [**Contributing**](CONTRIBUTING.md): the code, the checks, how the site is built
- [**Issues**](https://github.com/CostardRouge/atelier/issues): a question or a bug

## Credits

The pictures show the real app. The photographs are by [Steeve Pommier](https://steevepommier.com/photo); the trip and the
flights were invented for them. Maps use [Natural Earth](https://www.naturalearthdata.com)'s coastlines and
[GeoNames](https://www.geonames.org)' towns.

[MIT license](LICENSE).

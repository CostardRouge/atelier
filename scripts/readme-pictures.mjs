/**
 * Draws the README's pictures (`.github/readme/`) from the app itself.
 *
 *   npm run dev                                                  (in one shell)
 *   PHOTOS=<folder> node scripts/readme-pictures.mjs [demo] [recap] [atlas] [shots]
 *
 * Run by hand when the interface has changed, look at the result, commit the files. Everything is drawn when no
 * name is given. GitHub plays no video file of a repository inside a README, hence the animated WebPs.
 *
 * PHOTOS is a folder holding the photographs named in `PHOTOS_USED`, the author's own, published on
 * steevepommier.com/photo: they are not kept in this repository. The two drone pictures are (`public/reference/`).
 * The trip and the flights are invented here, and seeded into the dev server's IndexedDB through its own modules,
 * like `check-perf.mjs` does. Nothing is fetched from outside: every other host is refused.
 *
 * Needs ffmpeg, cwebp and img2webp, and Playwright (the project's own or the machine's), with its Chromium or the
 * browser PW_CHROMIUM points to. BASE overrides the dev server's address.
 */
import { execFile, execSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    const root = execSync('npm root -g').toString().trim();
    return createRequire(join(root, 'noop.js'))('playwright');
  }
}
const { chromium } = await loadPlaywright();

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, '.github/readme');
const BASE = process.env.BASE ?? 'http://localhost:5173/atelier/';
const PHOTOS = process.env.PHOTOS;
if (!PHOTOS) throw new Error('PHOTOS must name the folder of photographs (see the head of this file)');

/** No one recognisable, no number plate. */
const PHOTOS_USED = [
  '31660167f648', '2be260659c79', 'c068af0846ba', '20ff9341020f', '5c858bf94134', '29d208eeed42', 'e2319b929200',
  '3eba82318cd0', '21088ba1cc1a', '17e14f9827f0', '0150584a9c70', '3a5d3be00bd1', '2933ffde8f24', '2b5b296a3152',
  '0d823b76cf1b', '4d59336b8281', '56aa2dc9813d', '401d5a22f930', '3aa35d8068ac', '3f04a4753302', 'aecd11280d21',
  '47ff9c11e7b3', '81a1e4aded23', 'dfd27b1d842f', 'c2ee62316846', '3284425835dc', '148b5471650d', 'f5514b5aa545',
];

/** The invented trip: a month up the east coast of Australia. */
const PLACES = [
  ['Sydney', 'NSW', -33.8688, 151.2093],
  ['Port Macquarie', 'NSW', -31.4333, 152.9],
  ['Byron Bay', 'NSW', -28.6474, 153.602],
  ['Gold Coast', 'QLD', -28.0167, 153.4],
  ['Brisbane', 'QLD', -27.4698, 153.0251],
  ['Noosa Heads', 'QLD', -26.394, 153.09],
  ['Hervey Bay', 'QLD', -25.29, 152.84],
  ['Airlie Beach', 'QLD', -20.2675, 148.7169],
  ['Cairns', 'QLD', -16.9186, 145.7781],
];

/** Seeds the page's stores: a roll, a trip with its posts, two recaps, an atlas. Returns their routes. */
async function seed(page) {
  const files = {};
  for (const id of PHOTOS_USED) files[id] = (await readFile(join(PHOTOS, `${id}.webp`))).toString('base64');
  return page.evaluate(
    async ({ files, places }) => {
      const B = new URL('src/', document.baseURI).pathname;
      const at = (path) => import(`${B}${path}`);
      const jpeg = async (blob, crop = []) => {
        const bmp = await createImageBitmap(blob, ...crop);
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        c.getContext('2d').drawImage(bmp, 0, 0);
        return { blob: await c.convertToBlob({ type: 'image/jpeg', quality: 0.94 }), w: bmp.width, h: bmp.height };
      };
      const photos = [];
      for (const [id, b64] of Object.entries(files)) {
        photos.push({ id, ...(await jpeg(await (await fetch(`data:image/webp;base64,${b64}`)).blob())) });
      }

      // --- a roll: the two drone pictures, then photographs
      const rt = await at('shared/develop/roll-types.ts');
      const rs = await at('shared/develop/roll-store.ts');
      const dr = await at('shared/develop/develop-route.ts');
      const roll = rt.createRollDoc('Coast, first light');
      const reference = async (name, crop) => jpeg(await (await fetch(new URL(`reference/${name}`, document.baseURI))).blob(), crop);
      const rollPictures = [
        ['DJI_0412.jpg', await reference('reference-dlogm.jpg', [0, 330, 900, 483])],
        ['DJI_0418.jpg', await reference('reference-rec709.jpg')],
        ...photos.slice(0, 12).map((p, i) => [`DSC0${4210 + i * 7}.jpg`, p]),
      ];
      for (const [i, [name, p]] of rollPictures.entries()) {
        const picture = rt.createRollPicture({ name, size: p.blob.size, lastModified: 1791000000000 + i * 60000 });
        roll.pictures.push(picture);
        await rs.putRollPreview(picture.id, roll.id, p.blob);
      }
      await rs.putRoll(roll);

      // --- a trip
      const tt = await at('shared/roadtrip/trip-types.ts');
      const ts = await at('shared/roadtrip/trip-store.ts');
      const tr = await at('shared/roadtrip/trip-route.ts');
      const trip = tt.createTripDoc('Up the east coast', '2026-10-01', '2026-10-28');
      const stage = (name, state, from, to, list) =>
        tt.createTripStage(name, 'Australia', from, to, list.map(([n, s, lat, lon]) => tt.createTripPlace(n, s, { lat, lon })));
      trip.stages = [
        stage('New South Wales', 'NSW', '2026-10-01', '2026-10-09', places.slice(0, 3)),
        stage('South Queensland', 'QLD', '2026-10-10', '2026-10-19', places.slice(3, 7)),
        stage('The reef', 'QLD', '2026-10-20', '2026-10-28', places.slice(7)),
      ];
      const told = [1, 2, 3, 5, 6, 8, 9, 10, 12, 13, 14, 16, 18, 19, 21, 22, 24, 25];
      for (const [i, d] of told.entries()) {
        const post = tt.createTripPost(['reel', 'carousel', 'photo'][i % 3], `2026-10-${String(d).padStart(2, '0')}`, `Day ${d}`);
        trip.posts.push(post);
        await ts.putThumb(post.id, photos[i].blob);
      }
      await ts.putTrip(trip);

      // --- recaps: the month as a calendar, and a nested pull-back
      const rd = await at('shared/recap/recap-doc.ts');
      const cs = await at('tools/recap/recap-store.ts');
      const pictures = photos.map((p, i) => {
        const [place, region, lat, lon] = places[Math.floor((i / photos.length) * places.length)];
        return {
          key: `l:${p.id}`, origin: 'local', name: `DSC0${4210 + i * 7}.jpg`, kind: 'photo',
          day: `2026-10-${String(i + 1).padStart(2, '0')}`, minute: 600 + i * 7, width: p.w, height: p.h,
          device: 'ILCE-7CM2', focal: 35, lat, lon, place, region, country: 'Australia',
        };
      });
      for (const [i, p] of photos.entries()) await cs.putPrint(pictures[i].key, p.blob);
      const recaps = {};
      for (const template of ['month', 'nest', 'relay', 'pile']) {
        let doc = rd.createRecapDoc(template, 'local', { title: 'October', anchor: '2026-10-01' });
        doc = rd.withPictures(doc, pictures);
        if (doc.carousel.byHand) {
          const chosen = pictures.slice(0, 8).map((p) => p.key);
          doc = rd.withRecap(doc, { range: { from: '2026-10-01', to: '2026-10-31' }, count: chosen.length, carousel: { ...doc.carousel, chosen } });
        }
        await cs.putRecap(doc);
        recaps[template] = `#/recap/october-${doc.id.slice(0, 8)}`;
      }

      // --- an atlas: invented flights round Byron Bay
      const ad = await at('tools/atlas/atlas-doc.ts');
      const as = await at('tools/atlas/atlas-store.ts');
      const ai = await at('tools/atlas/atlas-ingest.ts');
      let s = 11;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const two = (n, w = 2) => String(n).padStart(w, '0');
      const stamp = (ms) => new Date(ms).toISOString().replace('T', ' ').replace('Z', '');
      const clock = (sec) => `${two(Math.floor(sec / 3600))}:${two(Math.floor(sec / 60) % 60)}:${two(Math.floor(sec) % 60)},000`;
      const logs = [];
      for (let f = 0; f < 90; f++) {
        // Take-offs along the beach, north to south; each flight goes out over the sea or the hills and comes back.
        const t = rnd();
        const lat0 = -28.625 - t * 0.075;
        const lon0 = 153.595 - t * t * 0.03 + (t < 0.25 ? 0.03 * (1 - t * 4) : 0);
        const away = rnd() * Math.PI * 2;
        const reach = 0.006 + rnd() * 0.014;
        const wide = 0.25 + rnd() * 0.7;
        const wobble = rnd() * 6;
        const secs = 150 + Math.floor(rnd() * 200);
        const start = Date.UTC(2026, 9, 7 + (f % 3), 5 + Math.floor(rnd() * 13), Math.floor(rnd() * 60));
        let text = '';
        for (let i = 0; i <= secs; i++) {
          const a = (i / secs) * Math.PI * 2;
          const out = (1 - Math.cos(a)) / 2;
          const side = Math.sin(a) * wide * (1 + 0.25 * Math.sin(a * 3 + wobble));
          const dx = (Math.cos(away) * out - Math.sin(away) * side * 0.5) * reach;
          const dy = (Math.sin(away) * out + Math.cos(away) * side * 0.5) * reach;
          text += `${i + 1}\n${clock(i)} --> ${clock(i + 1)}\n<font size="28">FrameCnt: ${i + 1}, DiffTime: 1000ms\n${stamp(start + i * 1000)}\n[iso: 100] [shutter: 1/500.0] [fnum: 1.7] [ev: 0] [focal_len: 24.00] [latitude: ${(lat0 + dy).toFixed(6)}] [longitude: ${(lon0 + dx).toFixed(6)}] [rel_alt: ${(out * 90 + 10).toFixed(3)} abs_alt: ${(out * 90 + 20).toFixed(3)}] [ct: 5300] </font>\n\n`;
        }
        logs.push({ file: new File([text], `DJI_${two(f + 101, 4)}.SRT`) });
      }
      const { refs } = await ai.ingestLogs(logs);
      const look = (await at('tools/atlas/atlas-settings.ts')).LOOK_PRESETS.find((l) => l.id === 'aurora');
      let dials = look.apply(ad.createAtlasDoc('x', 'local').settings);
      dials = {
        ...dials,
        choreo: { ...dials.choreo, length: 14 },
        trail: { ...dials.trail, width: 3.4, ghost: 0.5, afterglow: 0.6 },
        map: { ...dials.map, land: 'off' },
        hud: { ...dials.hud, title: 'Byron Bay', subtitle: '90 flights, 3 days', dates: false },
      };
      const atlas = ad.withFlights(ad.createAtlasDoc('Three days in Byron Bay', 'local', dials), refs);
      await as.putAtlas(atlas);

      return {
        roll: `#${dr.developPath(dr.rollRef(roll), roll.pictures[0].id)}`,
        roll2: `#${dr.developPath(dr.rollRef(roll), roll.pictures[1].id)}`,
        trip: `#/roadtrip/${tr.tripRef(trip)}`,
        recaps,
        atlas: `#/atlas/${tr.tripRef(atlas)}`,
      };
    },
    { files, places: PLACES },
  );
}

const go = async (page, route, ms = 2500) => {
  await page.goto(new URL(route, BASE).href);
  await page.waitForTimeout(ms);
};

/** Records `act` as the page shows it; returns numbered JPEGs at `fps`, the last image shown at each tick. */
async function record(page, work, name, fps, act) {
  const shots = [];
  const session = await page.context().newCDPSession(page);
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    shots.push({ at: metadata.timestamp, data });
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await session.send('Page.startScreencast', { format: 'jpeg', quality: 92 });
  await act();
  // A page at rest sends no frame: the film runs to the end of the act, not to the last one received.
  const end = Date.now() / 1000;
  await session.send('Page.stopScreencast');
  const start = shots[0].at;
  const count = Math.floor((end - start) * fps);
  let current = 0;
  for (let i = 0; i < count; i++) {
    while (current + 1 < shots.length && shots[current + 1].at <= start + i / fps) current++;
    await writeFile(join(work, `${name}-${String(i + 1).padStart(4, '0')}.jpg`), Buffer.from(shots[current].data, 'base64'));
  }
  console.log(`${name}: ${shots.length} frames received, ${count} kept`);
  return { pattern: join(work, `${name}-%04d.jpg`), count };
}

/** Frames through an ffmpeg graph into a looping WebP. */
async function animate(work, name, inputs, graph, count, fps, quality) {
  const pattern = join(work, `${name}-out-%04d.png`);
  await run('ffmpeg', ['-v', 'error', ...inputs.flatMap((i) => ['-framerate', String(fps), '-i', i]), '-filter_complex', graph, '-frames:v', String(count), pattern]);
  const frames = Array.from({ length: count }, (_, i) => pattern.replace('%04d', String(i + 1).padStart(4, '0')));
  await run('img2webp', ['-loop', '0', '-kmin', '9', '-kmax', '18', '-lossy', '-q', String(quality), '-m', '4', '-d', String(Math.round(1000 / fps)), ...frames, '-o', join(OUT, `${name}.webp`)], { maxBuffer: 1 << 26 });
}

/** The biggest canvas of the page: the stage, whatever the tool. */
const stageBox = (page) =>
  page.evaluate(() => {
    const boxes = [...document.querySelectorAll('canvas')].map((c) => c.getBoundingClientRect()).filter((b) => b.width > 100);
    const b = boxes.sort((m, n) => n.width * n.height - m.width * m.height)[0];
    return { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) };
  });

/** The crop of a recording to a box of the page, whatever the density the browser records at. */
const cropTo = (b) => `crop=${b.width}*iw/1280:${b.height}*ih/800:${b.x}*iw/1280:${b.y}*ih/800`;

/** Develop, on a flat drone picture: a film look, two sliders, then before and after. */
async function demo(context, work, routes) {
  const page = await context.newPage();
  await go(page, routes.roll, 3000);
  // A headless page shows no pointer: draw one that follows the mouse.
  await page.evaluate(() => {
    const dot = document.createElement('div');
    dot.style.cssText =
      'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px;border-radius:50%;background:#fffc;border:2px solid #1b1813;z-index:2147483647;pointer-events:none;transform:translate(700px,420px)';
    document.documentElement.append(dot);
    addEventListener('pointermove', (e) => (dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`), true);
    addEventListener('pointerdown', () => (dot.style.background = '#d9442a'), true);
    addEventListener('pointerup', () => (dot.style.background = '#fffc'), true);
  });
  let at = [700, 420];
  const glide = async (x, y, ms) => {
    const [fromX, fromY] = at;
    const started = Date.now();
    for (let t = 0; t < 1; ) {
      t = Math.min(1, (Date.now() - started) / ms);
      const eased = t * t * (3 - 2 * t);
      await page.mouse.move(fromX + (x - fromX) * eased, fromY + (y - fromY) * eased);
      await page.waitForTimeout(16);
    }
    at = [x, y];
  };
  const press = async () => {
    await page.mouse.down();
    await page.waitForTimeout(110);
    await page.mouse.up();
  };
  const click = async (locator) => {
    const b = await locator.boundingBox();
    await glide(b.x + b.width / 2, b.y + b.height / 2, 480);
    await press();
  };
  const drag = async (name, from, to, ms) => {
    const b = await page.getByRole('slider', { name, exact: true }).first().boundingBox();
    await glide(b.x + b.width * from, b.y + b.height / 2, 420);
    await page.mouse.down();
    await glide(b.x + b.width * to, b.y + b.height / 2, ms);
    await page.mouse.up();
  };
  const film = await record(page, work, 'demo', 12, async () => {
    await page.waitForTimeout(500);
    await click(page.locator('button', { hasText: /^Look\s*None/i }).first());
    await page.waitForTimeout(900);
    await click(page.getByRole('button', { name: 'Negative · portrait', exact: true }));
    await page.waitForTimeout(700);
    await click(page.getByRole('button', { name: 'Reversal · vivid', exact: true }));
    await page.waitForTimeout(900);
    await click(page.getByRole('button', { name: /Use this look/ }));
    await page.waitForTimeout(600);
    await drag(/strength$/, 0.13, 0.3, 800);
    await drag('Temperature', 0.5, 0.6, 700);
    await drag('Exposure', 0.5, 0.55, 700);
    await page.waitForTimeout(400);
    // The divider waits at the picture's left edge. The app draws the "before" side from the first release on, so
    // a short pull brings it out and a second one wipes. Held low, where the pointer leaves its handle in sight.
    const b = await stageBox(page);
    const y = b.y + b.height * 0.72;
    const wipe = async (to, ms) => {
      const grip = await page.locator('[data-wipe-handle]').first().boundingBox();
      if (Math.abs(at[0] - grip.x - grip.width / 2) > 2) await glide(grip.x + grip.width / 2, y, 500);
      await page.mouse.down();
      for (const x of to) await glide(b.x + b.width * x, y, ms);
      await page.mouse.up();
    };
    await wipe([0.12], 260);
    await page.waitForTimeout(120);
    await wipe([0.82, 0.46], 1300);
    await page.waitForTimeout(1300);
  });
  await page.close();
  await animate(work, 'demo', [film.pattern], 'scale=1120:-2:flags=lanczos', film.count, 12, 66);
}

/** Three recaps playing side by side. */
async function recap(context, work, routes) {
  const fps = 12;
  const seconds = 7;
  const films = [];
  for (const name of ['month', 'nest', 'pile']) {
    const page = await context.newPage();
    await go(page, routes.recaps[name], 3000);
    const zones = page.getByRole('button', { name: 'Safe zones' });
    if ((await zones.getAttribute('aria-pressed')) !== 'false') await zones.click();
    const box = await stageBox(page);
    await page.mouse.move(5, 795);
    const film = await record(page, work, name, fps, async () => {
      await page.getByRole('button', { name: /^Play/ }).first().click();
      await page.waitForTimeout(seconds * 1000 + 400);
    });
    films.push({ ...film, box });
    await page.close();
  }
  const [w, h, gap] = [330, 586, 24];
  // Transparent between the three, so they sit on GitHub's light and dark pages alike.
  const tiles = films.map(
    ({ box }, i) =>
      `[${i}]${cropTo(box)},scale=${w}:${h}:flags=lanczos,setsar=1,format=rgba,pad=${w + gap}:${h}:${gap / 2}:0:color=black@0[t${i}]`,
  );
  const graph = `${tiles.join(';')};[t0][t1][t2]hstack=3`;
  await animate(work, 'recap', films.map((f) => f.pattern), graph, Math.min(seconds * fps, ...films.map((f) => f.count)), fps, 60);
}

/** The atlas's film: ninety flights over one bay. */
async function atlas(context, work, routes) {
  const fps = 12;
  const page = await context.newPage();
  await go(page, routes.atlas, 2500);
  // Inside the ring the editor draws round its stage.
  const stage = await stageBox(page);
  const box = { x: stage.x + 14, y: stage.y + 11, width: stage.width - 28, height: stage.height - 22 };
  const film = await record(page, work, 'atlas', fps, async () => page.waitForTimeout(12500));
  await page.close();
  await animate(work, 'atlas', [film.pattern], `${cropTo(box)},scale=960:-2:flags=lanczos`, film.count, fps, 72);
}

/** The stills, at twice their size. */
async function shots(context, work, routes) {
  const save = async (page, name, clip, width, quality = 84) => {
    const png = join(work, `${name}.png`);
    await page.screenshot({ path: png, clip });
    await run('cwebp', ['-quiet', '-q', String(quality), '-resize', String(width), '0', png, '-o', join(OUT, `${name}.webp`)]);
  };
  const open = async (route, ms) => {
    const page = await context.newPage();
    await go(page, route, ms);
    return page;
  };
  const press = (page, name) => page.getByRole('button', { name, exact: true }).first().click();

  const gather = async () => {
    const page = await open(routes.roll2);
    await page.getByRole('button', { name: 'Sheet' }).first().click();
    await page.mouse.move(640, 790);
    await page.waitForTimeout(1500);
    await save(page, 'step-open', { x: 72, y: 104, width: 840, height: 630 }, 800);
    await page.close();
  };
  const tune = async () => {
    const page = await open(routes.roll2);
    await page.locator('button', { hasText: /^Look\s*None/i }).first().click();
    await page.waitForTimeout(700);
    await press(page, 'Reversal · vivid');
    await page.waitForTimeout(1200);
    await save(page, 'step-edit', { x: 13, y: 10, width: 1000, height: 750 }, 800);
    await page.close();
  };
  const deliver = async () => {
    const page = await open(routes.roll2);
    await press(page, 'Export');
    await page.waitForTimeout(1000);
    await save(page, 'step-export', { x: 560, y: 110, width: 720, height: 540 }, 800);
    await page.close();
  };
  const trips = async () => {
    const page = await open(routes.trip);
    await press(page, 'Pictures');
    await page.waitForTimeout(1200);
    await save(page, 'trip-calendar', { x: 64, y: 64, width: 836, height: 736 }, 1100);
    await press(page, 'Map');
    await page.waitForTimeout(3000);
    await save(page, 'trip-map', { x: 64, y: 64, width: 836, height: 736 }, 1100);
  };
  const studio = async () => {
    const files = await flight(work);
    const page = await context.newPage();
    page.on('filechooser', (f) => f.setFiles(files));
    await go(page, '#/studio/home', 1200);
    await press(page, 'Add…');
    await page.getByText('Add files', { exact: true }).last().click();
    await page.waitForTimeout(2500);
    await press(page, 'New project');
    await page.getByRole('textbox').last().fill('Over the cliffs');
    await page.getByText('16:9', { exact: true }).click();
    await press(page, 'Create project');
    await page.waitForTimeout(2000);
    await press(page, 'Collapse asset library');
    await page.keyboard.press('Space');
    await page.waitForTimeout(3000);
    await page.keyboard.press('Space');
    await page.waitForTimeout(800);
    await save(page, 'studio', { x: 64, y: 64, width: 1216, height: 736 }, 1600);
  };
  // One tab edits a roll at a time: its three stills follow one another.
  const roll = async () => {
    await gather();
    await tune();
    await deliver();
  };
  await Promise.all([roll(), trips(), studio()]);
}

/** A DJI clip and its log, made from the drone picture: a slow push in, and a flight invented to go with it. */
async function flight(work) {
  const clip = join(work, 'DJI_0418.MP4');
  const log = join(work, 'DJI_0418.SRT');
  const seconds = 8;
  await run('ffmpeg', [
    '-v', 'error', '-y', '-loop', '1', '-i', join(ROOT, 'public/reference/reference-rec709.jpg'),
    '-vf', `scale=3200:-1,zoompan=z='1.05+on/240*0.18':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=240:s=1600x900:fps=30`,
    '-frames:v', String(seconds * 30), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', clip,
  ]);
  const at = (s) => `00:00:0${Math.floor(s)},${String(Math.floor((s % 1) * 1000)).padStart(3, '0')}`;
  let text = '';
  for (let i = 0; i < seconds * 30; i++) {
    const s = i / 30;
    const stamp = new Date(Date.UTC(2026, 4, 30, 9, 49, 34) + s * 1000).toISOString().replace('T', ' ').replace('Z', '');
    text += `${i + 1}\n${at(s)} --> ${at(s + 1 / 30)}\n<font size="28">FrameCnt: ${i + 1}, DiffTime: 33ms\n${stamp}\n[iso: 100] [shutter: 1/500.0] [fnum: 1.7] [ev: 0] [focal_len: 24.00] [latitude: ${(16.248 + s * 0.00006).toFixed(6)}] [longitude: ${(-61.179 + s * 0.00009).toFixed(6)}] [rel_alt: ${(48 + s * 1.6).toFixed(3)} abs_alt: ${(61 + s * 1.6).toFixed(3)}] [ct: 5300] </font>\n\n`;
  }
  await writeFile(log, text);
  return [clip, log];
}

const asked = process.argv.slice(2);
const wanted = (name) => asked.length === 0 || asked.includes(name);
const work = await mkdtemp(join(tmpdir(), 'readme-pictures-'));
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : { channel: 'chromium' }),
  args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
});
/** A fresh visitor, the demo library in its stores. */
async function visitor(deviceScaleFactor) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor, colorScheme: 'light' });
  context.setDefaultTimeout(10_000);
  await context.route((url) => /^http/.test(url.protocol) && url.origin !== new URL(BASE).origin, (r) => r.abort());
  const page = await context.newPage();
  await go(page, '#/', 1000);
  const routes = await seed(page);
  await page.close();
  return { context, routes };
}
try {
  // The recordings one after the other, so that each has the GPU to itself.
  if (['demo', 'recap', 'atlas'].some(wanted)) {
    const { context, routes } = await visitor(1);
    if (wanted('demo')) await demo(context, work, routes);
    if (wanted('recap')) await recap(context, work, routes);
    if (wanted('atlas')) await atlas(context, work, routes);
    await context.close();
  }
  if (wanted('shots')) {
    const { context, routes } = await visitor(2);
    await shots(context, work, routes);
  }
} finally {
  await browser.close();
  await rm(work, { recursive: true, force: true });
}

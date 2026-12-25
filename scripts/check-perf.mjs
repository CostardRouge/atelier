/**
 * Does an instrument stay light while it PLAYS and while it is EDITED?
 *
 * The gate `docs/memory/performance.md` is measured by. Nothing in `npm test`
 * can see this class of defect: vitest runs in node, and an editor that
 * re-renders its whole inspector on every frame of its transport, or a panel
 * that scans the 130 000-town index per stop, passes every spec and crawls on
 * a phone (2026-11-10, his report on Recap's Trip card: a click took seconds).
 *
 * Each scenario seeds its own document into the dev server's IndexedDB
 * (synthetic pictures and trips — the repository is public, nothing of his),
 * opens the editor and measures, in headless Chromium:
 * - while PLAYING: frame times (p50/p95, frames over 50 ms), long tasks, the
 *   script time per second, React commits per second and how many of them
 *   re-rendered the editor's ROOT (`rootRenders`: the number that must stay
 *   near zero — only the stage and the transport follow the playhead);
 * - while EDITING: the latency of a click, from the press to the next frame;
 * - the JS heap after a garbage collection.
 * Develop's scenarios (`develop-*`, pass D of `docs/develop-pass-2026-12.md`) seed a roll of
 * synthetic stills kept as its working previews and measure a GESTURE instead of a transport: the
 * renders of the editor and of the workbench per pointer move, the frames the GPU drew, the WebGL
 * contexts made (`getContext` is wrapped), a lost context given back, and IndexedDB's opens and puts.
 * A scenario over its budget fails the run (exit 1).
 *
 * Usage: `npm run dev` in one shell, then
 *   node scripts/check-perf.mjs [scenario…]
 * BASE overrides the dev server's address; THROTTLE=4 slows the CPU four
 * times (a phone or a tablet, roughly) — the budgets are written for it.
 */
import { execSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Playwright is not a dependency of the site: the project's own, else the machine's global one.
async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    const root = execSync('npm root -g').toString().trim();
    return createRequire(join(root, 'noop.js'))('playwright');
  }
}
const { chromium } = await loadPlaywright();

const BASE = process.env.BASE ?? 'http://localhost:5173/atelier/';
const THROTTLE = Number(process.env.THROTTLE ?? 1);
const only = process.argv.slice(2);

// ---- what the page records ---------------------------------------------------------

/** Installed before the app loads: rAF frames, long tasks, React commits and root renders. */
function instrument() {
  const w = window;
  w.__perf = { commits: 0, roots: 0, long: [], frames: [], stop: true, tracked: [], draws: 0, drewFrame: false, paints: 0, contexts: 0, puts: [], opens: 0 };
  // When the page itself heard the last key: Playwright's press reaches it ~800 ms after the harness
  // asked at ×4, which a step's paint measured from the harness's clock counted as the editor's.
  w.addEventListener(
    'keydown',
    () => {
      w.__perf.keyAt = performance.now();
      w.__perf.keyDrawn = null;
    },
    true,
  );
  // React's DevTools hook: every commit, and whether the editor's root rendered in it.
  w.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    renderers: new Map(),
    supportsFiber: true,
    isDisabled: false,
    inject() {
      return 1;
    },
    onCommitFiberRoot(_id, root) {
      const p = w.__perf;
      p.commits++;
      for (const t of p.tracked) track(t, root);
      // The editor's root component (`rootName`) rendered in this commit when its
      // CURRENT fiber carries a new hooks list: a render rebuilds the list, a
      // bail-out keeps it. The fiber is found once by a walk, then kept.
      if (!p.rootName) return;
      const isCurrent = (f) => {
        let top = f;
        while (top.return) top = top.return;
        return top.stateNode?.current === top;
      };
      let fiber = p.fiber && (isCurrent(p.fiber) ? p.fiber : p.fiber.alternate && isCurrent(p.fiber.alternate) ? p.fiber.alternate : null);
      if (!fiber) {
        const stack = [root.current];
        while (stack.length && !fiber) {
          const f = stack.pop();
          const name = typeof f.type === 'function' ? f.type.displayName || f.type.name : null;
          if (name === p.rootName) fiber = f;
          if (f.sibling) stack.push(f.sibling);
          if (f.child) stack.push(f.child);
        }
        p.fiber = fiber;
        p.seen = fiber?.memoizedState;
        return;
      }
      if (fiber.memoizedState !== p.seen) {
        p.seen = fiber.memoizedState;
        p.roots++;
      }
    },
    onCommitFiberUnmount() {},
    onPostCommitFiberRoot() {},
    onScheduleFiberRoot() {},
    checkDCE() {},
  };
  // Other components counted the same way (`track` names them): how often each RENDERED.
  function track(t, root) {
    const isCurrent = (f) => {
      let top = f;
      while (top.return) top = top.return;
      return top.stateNode?.current === top;
    };
    let fiber = t.fiber && (isCurrent(t.fiber) ? t.fiber : t.fiber.alternate && isCurrent(t.fiber.alternate) ? t.fiber.alternate : null);
    if (!fiber) {
      const stack = [root.current];
      while (stack.length && !fiber) {
        const f = stack.pop();
        // The component's OWN fiber, the one holding its hooks: a memo's outer fiber (whose props
        // change with its host's every render) is skipped for the function inside it.
        const name = typeof f.type === 'function' ? f.type.name : typeof f.type === 'object' && f.type ? f.type.render?.name : null;
        if (name === t.name) fiber = f;
        if (f.sibling) stack.push(f.sibling);
        if (f.child) stack.push(f.child);
      }
      t.fiber = fiber;
      t.seen = fiber?.memoizedState;
      t.props = fiber?.memoizedProps;
      return;
    }
    // A render rebuilds the hooks list; a component with no hooks shows it by its props.
    if (fiber.memoizedState !== t.seen || (fiber.memoizedState == null && fiber.memoizedProps !== t.props)) {
      t.seen = fiber.memoizedState;
      t.props = fiber.memoizedProps;
      t.renders++;
    }
  }
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) w.__perf.long.push(e.duration);
  }).observe({ type: 'longtask' });
  // The GPU's side: every draw call, the frames that drew, and each WebGL context MADE
  // (a canvas asked twice answers its first context: counted once, and its kind kept on it).
  for (const C of [w.WebGL2RenderingContext, w.WebGLRenderingContext]) {
    if (!C) continue;
    for (const fn of ['drawArrays', 'drawElements']) {
      const orig = C.prototype[fn];
      C.prototype[fn] = function (...args) {
        const p = w.__perf;
        p.draws++;
        p.drewFrame = true;
        p.lastDraw = performance.now();
        // The first stage-sized draw after a key: the picture shown (the histogram's 160 px and the
        // hand's warm-up at rest, 700 ms later, are not what a step waits for).
        if (p.keyAt && p.keyDrawn == null && this.drawingBufferWidth * this.drawingBufferHeight >= 250000) p.keyDrawn = p.lastDraw;
        // Which contexts drew lately, weakly held: the stage's is the biggest of them.
        if (!this.__drawRef) {
          this.__drawRef = new WeakRef(this);
          (p.drawn ??= []).push(this.__drawRef);
        }
        this.__drewAt = p.lastDraw;
        return orig.apply(this, args);
      };
    }
  }
  for (const C of [w.HTMLCanvasElement, w.OffscreenCanvas]) {
    if (!C) continue;
    const orig = C.prototype.getContext;
    C.prototype.getContext = function (kind, ...rest) {
      const had = this.__ctxKind;
      const ctx = orig.call(this, kind, ...rest);
      if (ctx && !had) {
        this.__ctxKind = kind;
        if (/webgl/.test(kind)) w.__perf.contexts++;
        // Page canvases weakly held: what a GC leaves of those no longer in the page still holds pixels.
        else if (C === w.HTMLCanvasElement) (w.__perf.canvases ??= []).push(new WeakRef(this));
      }
      return ctx;
    };
  }
  // IndexedDB: each open, and how long a put holds the thread (it clones the value there).
  const open = w.IDBFactory.prototype.open;
  w.IDBFactory.prototype.open = function (...args) {
    w.__perf.opens++;
    return open.apply(this, args);
  };
  const put = w.IDBObjectStore.prototype.put;
  w.IDBObjectStore.prototype.put = function (...args) {
    const t0 = performance.now();
    try {
      return put.apply(this, args);
    } finally {
      w.__perf.puts.push({ store: this.name, ms: performance.now() - t0, at: t0 });
      w.__perf.lastPut = t0;
    }
  };
}

async function startWindow(page, rootName, tracked = []) {
  await page.evaluate(
    ({ name, tracked }) => {
      const p = window.__perf;
      Object.assign(p, { commits: 0, roots: 0, long: [], frames: [], stop: false, rootName: name, draws: 0, paints: 0, contexts: 0, puts: [], opens: 0 });
      // A tracked component keeps its fiber across windows; only its count restarts.
      p.tracked = tracked.map((n) => Object.assign(p.tracked.find((t) => t.name === n) ?? { name: n }, { renders: 0 }));
      const loop = (t) => {
        p.frames.push(t);
        if (p.drewFrame) p.paints++;
        p.drewFrame = false;
        if (!p.stop) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
    { name: rootName, tracked },
  );
}

async function endWindow(page) {
  return page.evaluate(() => {
    const p = window.__perf;
    p.stop = true;
    const d = p.frames
      .slice(1)
      .map((t, i) => t - p.frames[i])
      .sort((a, b) => a - b);
    return {
      commits: p.commits,
      roots: p.roots,
      renders: Object.fromEntries(p.tracked.map((t) => [t.name, t.renders])),
      draws: p.draws,
      paints: p.paints,
      contexts: p.contexts,
      opens: p.opens,
      puts: Object.fromEntries([...new Set(p.puts.map((x) => x.store))].map((st) => [st, `${p.puts.filter((x) => x.store === st).length}× ≤${Math.max(...p.puts.filter((x) => x.store === st).map((x) => x.ms)).toFixed(1)} ms`])),
      longMaxMs: Math.round(Math.max(0, ...p.long)),
      longN: p.long.length,
      longMs: Math.round(p.long.reduce((a, b) => a + b, 0)),
      p50: +(d[Math.floor(d.length / 2)] ?? 0).toFixed(1),
      p95: +(d[Math.floor(d.length * 0.95)] ?? 0).toFixed(1),
      over50: d.filter((x) => x > 50).length,
    };
  });
}

async function metrics(cdp) {
  return Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
}

/** Measure `act` for `ms`: frames, long tasks, script time, commits and root renders. */
async function measure(page, cdp, rootName, ms, act, tracked = []) {
  await cdp.send('HeapProfiler.collectGarbage');
  const m0 = await metrics(cdp);
  await startWindow(page, rootName, tracked);
  const t0 = Date.now();
  await act?.();
  await page.waitForTimeout(ms);
  const s = await endWindow(page);
  // The window is what it really lasted: an act that drives a gesture takes its own time.
  const sec = (Date.now() - t0) / 1000;
  await cdp.send('HeapProfiler.collectGarbage');
  const m1 = await metrics(cdp);
  return {
    ...s,
    commitsPerS: Math.round(s.commits / sec),
    rootRendersPerS: +(s.roots / sec).toFixed(1),
    scriptMsPerS: Math.round(((m1.ScriptDuration - m0.ScriptDuration) * 1000) / sec),
    heapMB: +(m1.JSHeapUsedSize / 1048576).toFixed(1),
  };
}

/** Type `text` into `field` a key at a time: the time from each keydown to the next painted frame. */
async function typeLatency(page, field, text) {
  await field.click();
  const out = [];
  for (const ch of text) {
    await page.evaluate(() => {
      document.addEventListener('keydown', () => (window.__t0 = performance.now()), { once: true, capture: true });
    });
    await page.keyboard.type(ch);
    out.push(await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => setTimeout(() => res(Math.round(performance.now() - window.__t0)), 0)))));
  }
  return out;
}

/** Click each target in turn, the time from the press to the next painted frame. */
async function clickLatency(page, targets) {
  const out = [];
  for (const target of targets) {
    await target.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      document.addEventListener('pointerdown', () => (window.__t0 = performance.now()), { once: true, capture: true });
    });
    await target.click();
    out.push(await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => setTimeout(() => res(Math.round(performance.now() - window.__t0)), 0)))));
  }
  return out;
}

// ---- the seeds: synthetic, written through the dev server's own modules -------------

const PLACES = [
  ['Perth', -31.95, 115.86], ['Mandurah', -32.53, 115.72], ['Bunbury', -33.33, 115.64], ['Busselton', -33.65, 115.35],
  ['Margaret River', -33.95, 115.07], ['Augusta', -34.31, 115.16], ['Walpole', -34.98, 116.73], ['Denmark', -34.96, 117.35],
  ['Albany', -35.02, 117.88], ['Bremer Bay', -34.39, 119.38], ['Hopetoun', -33.95, 120.13], ['Esperance', -33.86, 121.89],
];

/** A twelve-place trip of two legs over October 2026; `post` adds a Reel whose opener is `post.hook`. */
async function seedTrip(page, post) {
  return page.evaluate(
    async ({ places, post }) => {
      const B = new URL('src/', document.baseURI).pathname;
      const tt = await import(`${B}shared/roadtrip/trip-types.ts`);
      const ts = await import(`${B}shared/roadtrip/trip-store.ts`);
      const trip = tt.createTripDoc('West coast', '2026-10-01', '2026-10-28');
      trip.stages = [
        tt.createTripStage('South west', 'Western Australia', '2026-10-01', '2026-10-14', places.slice(0, 6).map(([n, lat, lon]) => tt.createTripPlace(n, 'WA', { lat, lon }))),
        tt.createTripStage('South coast', 'Western Australia', '2026-10-15', '2026-10-28', places.slice(6).map(([n, lat, lon]) => tt.createTripPlace(n, 'WA', { lat, lon }))),
      ];
      if (post) {
        const p = tt.createTripPost('reel', '2026-10-27', 'Perf');
        p.slides[0].hook = [{ id: post.hook, options: {} }];
        // More slides each carrying an opener: what an edit of the piece prepares again.
        for (let i = 0; i < (post.more ?? 0); i++) {
          const s = tt.createPostSlide(null);
          s.hook = [{ id: post.hook, options: {} }];
          p.slides.push(s);
        }
        trip.posts = [p];
      }
      await ts.putTrip(trip);
      return { trip, postId: trip.posts[0]?.id ?? null };
    },
    { places: PLACES, post },
  );
}

/** A month recap over October 2026 (or another template over the month): `n` located pictures, their prints kept, its opener `opener`. */
async function seedRecap(page, n, opener, background = null, template = 'month') {
  return page.evaluate(
    async ({ places, n, opener, background, template }) => {
      const B = new URL('src/', document.baseURI).pathname;
      const rd = await import(`${B}shared/recap/recap-doc.ts`);
      const rs = await import(`${B}tools/recap/recap-store.ts`);
      const ro = await import(`${B}shared/recap/recap-opener.ts`);
      const rot = await import(`${B}shared/recap/recap-opener-trip.ts`);
      const ts = await import(`${B}shared/roadtrip/trip-store.ts`);
      const trip = (await ts.listTrips()).find((t) => t.name === 'West coast');
      let doc = rd.createRecapDoc(template, 'local', { title: 'October', anchor: '2026-10-01' });
      const pics = [];
      for (let i = 0; i < n; i++) {
        const [place, lat, lon] = places[Math.floor((i / n) * places.length)];
        const day = `2026-10-${String(1 + (i % 28)).padStart(2, '0')}`;
        pics.push({ key: `p:${i}`, origin: 'local', name: `IMG_${i}.jpg`, kind: 'photo', day, minute: 600 + i * 7, width: 1500, height: 1000, device: 'ILCE-7M4', focal: 35, lat: lat + i * 0.001, lon: lon + i * 0.001, place, region: 'Western Australia', country: 'Australia' });
        const c = new OffscreenCanvas(1500, 1000);
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 1500, 1000);
        grad.addColorStop(0, `hsl(${(i * 37) % 360} 50% 55%)`);
        grad.addColorStop(1, `hsl(${(i * 37 + 120) % 360} 40% 25%)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, 1500, 1000);
        await rs.putPrint(`p:${i}`, await c.convertToBlob({ type: 'image/jpeg', quality: 0.85 }));
      }
      doc = rd.withPictures(doc, pics);
      doc = rd.withRecap(doc, { opener: { ...ro.readOpener({ kind: opener }), ...(trip ? { tripCopy: rot.openerTripFrom(trip) } : {}) } });
      if (background) doc = rd.withRecap(doc, { background: { ...doc.background, ...background } });
      // A list chosen by hand (a Nest): every picture, in their order.
      if (doc.carousel.byHand) doc = rd.withRecap(doc, { range: { from: '2026-10-01', to: '2026-10-31' }, count: n, carousel: { ...doc.carousel, chosen: pics.map((p) => p.key) } });
      await rs.putRecap(doc);
      return { id: doc.id };
    },
    { places: PLACES, n, opener, background, template },
  );
}

/**
 * A Develop roll of `n` synthetic stills (`w`×`h` JPEGs, a gradient and a few hundred blocks so a
 * decode and a blur have something to chew), their bytes kept as the roll's WORKING PREVIEWS — the
 * files a roll develops from while the originals are away, so nothing has to be dropped by hand;
 * `thumbs` stores each cell's thumbnail too (a roll seen before), else the band bakes them as it
 * opens. Seeded at full CPU speed, whatever the run's throttle.
 */
async function seedRoll(page, cdp, { n, w, h, thumbs }) {
  if (THROTTLE > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const out = await page.evaluate(
    async ({ n, w, h, thumbs }) => {
      const B = new URL('src/', document.baseURI).pathname;
      const rt = await import(`${B}shared/develop/roll-types.ts`);
      const rs = await import(`${B}shared/develop/roll-store.ts`);
      const dr = await import(`${B}shared/develop/develop-route.ts`);
      const dv = await import(`${B}shared/develop/develop.ts`);
      const doc = rt.createRollDoc(`Perf ${n}`);
      const draw = (c, i) => {
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, c.width, c.height);
        grad.addColorStop(0, `hsl(${(i * 37) % 360} 50% 55%)`);
        grad.addColorStop(1, `hsl(${(i * 37 + 120) % 360} 40% 25%)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, c.width, c.height);
        let seed = i + 1;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let k = 0; k < 300; k++) {
          g.fillStyle = `hsl(${Math.floor(rnd() * 360)} 40% ${Math.floor(20 + rnd() * 60)}%)`;
          g.fillRect(rnd() * c.width, rnd() * c.height, 4 + rnd() * c.width * 0.05, 4 + rnd() * c.height * 0.05);
        }
      };
      for (let i = 0; i < n; i++) {
        const c = new OffscreenCanvas(w, h);
        draw(c, i);
        const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
        const p = rt.createRollPicture({ name: `IMG_${String(i).padStart(4, '0')}.jpg`, size: blob.size, lastModified: 1760000000000 + i * 1000 });
        // A worked roll: every picture developed, so the stage grades on the GPU (an untouched one is drawn in 2D).
        p.develop = { ...dv.DEFAULT_DEVELOP, exposure: 0.2 + (i % 5) * 0.05, contrast: 10, saturation: 5 };
        doc.pictures.push(p);
        await rs.putRollPreview(p.id, doc.id, blob);
        if (thumbs) {
          const t = new OffscreenCanvas(240, Math.round((240 * h) / w));
          draw(t, i);
          await rs.putRollThumb(p.id, await t.convertToBlob({ type: 'image/jpeg', quality: 0.8 }), Date.now(), w / h);
        }
      }
      await rs.putRoll(doc);
      return { ref: dr.rollRef(doc), ids: doc.pictures.map((p) => p.id) };
    },
    { n, w, h, thumbs },
  );
  if (THROTTLE > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  return out;
}

/** Wait until the GPU has drawn nothing for `quiet` ms (the stage has settled), at most `max`. */
async function settle(page, quiet = 600, max = 20000) {
  return page.evaluate(
    ({ quiet, max }) =>
      new Promise((res) => {
        const t0 = performance.now();
        const tick = () => {
          const now = performance.now();
          const last = window.__perf.lastDraw ?? 0;
          if ((now - last > quiet && now - t0 > quiet) || now - t0 > max) res(Math.round(last - t0));
          else setTimeout(tick, 50);
        };
        tick();
      }),
    { quiet, max },
  );
}

/**
 * Open a seeded roll on its first picture and wait for the stage to settle — and for the roll's
 * background work to end (each picture as shot is baked once, the first time a roll opens: a
 * measure taken while it runs measures it too).
 */
async function openRoll(page, { ref, ids }, at = 0) {
  await page.goto(new URL(`#/develop/${ref}/${ids[at]}`, BASE).href);
  await page.waitForTimeout(1500);
  await settle(page, 800);
  await page.evaluate(
    () =>
      new Promise((res) => {
        const t0 = performance.now();
        const tick = () => (performance.now() - (window.__perf.lastPut ?? 0) > 1500 || performance.now() - t0 > 60000 ? res() : setTimeout(tick, 100));
        tick();
      }),
  );
}

/** The stage's box: the largest canvas on screen. */
async function stageBox(page) {
  return page.evaluate(() => {
    let best = null;
    for (const c of document.querySelectorAll('canvas')) {
      const r = c.getBoundingClientRect();
      if (r.width * r.height > (best ? best.width * best.height : 0)) best = { x: r.x, y: r.y, width: r.width, height: r.height };
    }
    return best;
  });
}

/** Drag the mouse from `x0,y` swinging ±`amp` px around it for `ms`, a move every frame or so; the moves sent. */
async function swing(page, x0, y, amp, ms, period = 1600) {
  await page.mouse.move(x0, y);
  await page.mouse.down();
  const t0 = Date.now();
  let moves = 0;
  while (Date.now() - t0 < ms) {
    const t = Date.now() - t0;
    await page.mouse.move(x0 + amp * Math.sin((2 * Math.PI * t) / period), y);
    moves++;
    await page.waitForTimeout(16);
  }
  await page.mouse.up();
  return moves;
}

/** The picture the stage shows (the largest canvas on screen), as the average of its pixels: 0 is black, or lost. */
async function stageLevel(page) {
  return page.evaluate(() => {
    let best = null;
    for (const c of document.querySelectorAll('canvas')) {
      const r = c.getBoundingClientRect();
      if (c.width && (!best || r.width * r.height > best.r.width * best.r.height)) best = { c, r };
    }
    if (!best) return 0;
    const probe = document.createElement('canvas');
    probe.width = probe.height = 8;
    const g = probe.getContext('2d');
    g.drawImage(best.c, 0, 0, 8, 8);
    const d = g.getImageData(0, 0, 8, 8).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
    return Math.round(sum / (d.length / 4) / 3);
  });
}

/** A digest of what the stage shows (its largest canvas, read at 48 px): equal digests, the same picture. */
async function stageDigest(page) {
  return page.evaluate(() => {
    let best = null;
    for (const c of document.querySelectorAll('canvas')) {
      const r = c.getBoundingClientRect();
      if (c.width && (!best || r.width * r.height > best.r.width * best.r.height)) best = { c, r };
    }
    if (!best) return null;
    const probe = document.createElement('canvas');
    probe.width = probe.height = 48;
    const g = probe.getContext('2d');
    g.drawImage(best.c, 0, 0, 48, 48);
    let h = 2166136261;
    for (const v of g.getImageData(0, 0, 48, 48).data) h = Math.imul(h ^ v, 16777619) >>> 0;
    return h.toString(16);
  });
}

/** Leave the keyboard to the editor: nothing focused that would take an arrow. */
async function blur(page) {
  await page.evaluate(() => document.activeElement?.blur?.());
}

// ---- the scenarios ------------------------------------------------------------------

/**
 * Budgets, at THROTTLE=4 (a phone, roughly). Playing: the editor's root
 * re-renders at most twice a second (a page turned, a slide changed — never
 * per frame), frames p95 under 70 ms, under 400 ms of long tasks in the
 * window. Editing: a click painted within 400 ms. At THROTTLE=1 a quarter of
 * each time.
 */
const k = Math.max(1, THROTTLE) / 4;
const BUDGET = { rootRendersPerS: 2, p95: 70 * Math.max(k, 0.25), longMs: 400 * k, click: 400 * Math.max(k, 0.25) };

/**
 * A DJI-shaped clip and its SRT (one cue a frame, a moving fix), made once per run with ffmpeg — null where
 * ffmpeg is not on the machine (the scenarios that need it then say so and are skipped).
 */
let media;
function mediaPair() {
  if (media !== undefined) return media;
  media = null;
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
  } catch {
    return media;
  }
  const dir = mkdtempSync(join(tmpdir(), 'check-perf-'));
  const mp4 = join(dir, 'DJI_0001.MP4');
  execSync(`ffmpeg -loglevel error -y -f lavfi -i testsrc2=size=1280x720:rate=30 -t 8 -c:v libx264 -pix_fmt yuv420p ${mp4}`);
  const ts = (t) => `00:00:${String(Math.floor(t)).padStart(2, '0')},${String(Math.round((t % 1) * 1000) % 1000).padStart(3, '0')}`;
  const cues = Array.from({ length: 240 }, (_, i) => {
    const lat = (16.05687 + i * 0.00005).toFixed(6);
    const lon = (-61.748979 + i * 0.00004).toFixed(6);
    return `${i + 1}\n${ts(i / 30)} --> ${ts((i + 1) / 30)}\n<font size="28">FrameCnt: ${i + 1}, DiffTime: 33ms\n2026-05-30 05:49:34.609\n[iso: 100] [shutter: 1/500.0] [fnum: 1.7] [ev: 0] [color_md: dlog_m] [focal_len: 24.00] [latitude: ${lat}] [longitude: ${lon}] [rel_alt: ${(35 + i * 0.05).toFixed(3)} abs_alt: 80.196] [ct: 5300] </font>\n`;
  });
  const srt = join(dir, 'DJI_0001.SRT');
  writeFileSync(srt, cues.join('\n'));
  media = [mp4, srt];
  return media;
}

/** Hand the pair to the Library through «Add… › Add files». */
async function addMedia(page, files) {
  await page.getByRole('button', { name: /^Add/ }).first().click();
  await page.waitForTimeout(300);
  const chooser = page.waitForEvent('filechooser');
  await page.getByText('Add files').first().click();
  await (await chooser).setFiles(files);
  await page.waitForTimeout(3000);
}

/** A telemetry instrument playing its clip: `route`, the editor's root component, how to start it. */
function clipScenario(route, root) {
  return async (page, cdp) => {
    const files = mediaPair();
    if (!files) return { skipped: 'ffmpeg is not on this machine' };
    await page.goto(new URL(`#/${route}`, BASE).href);
    await page.waitForTimeout(2000);
    await addMedia(page, files);
    await page.getByText('DJI_0001').first().click().catch(() => undefined);
    await page.waitForTimeout(2500);
    const play = await measure(page, cdp, root, 4000, async () => {
      await page.locator('video').first().evaluate((v) => v.play()).catch(() => undefined);
    });
    return { play };
  };
}

const DEV = ['RollEditor', 'PictureWorkbench'];
/**
 * Develop's ceilings at THROTTLE=4, from the baseline of 2026-12-06 (`docs/develop-pass-2026-12.md`,
 * pass D): what holds today, so a change that makes it worse fails; each pass of D tightens its own.
 * A scenario hands back `checks` — [what, measured, ceiling], or [what, measured, floor, 'min'] —
 * and the run compares them.
 */
const DEV_BUDGET = {
  /**
   * Renders of the editor and of the workbench per pointer move of a slider drag: the draft is the
   * workbench's own since D2 (1.2 and 2.2 before at ×4, 1.9 and 3.9 at ×1), and the picture follows
   * the bar — at least one GPU paint for every two moves (18 paints for 65 moves before).
   */
  editorPerMove: 0.2,
  /** 2.06 at ×4 until D3: an equal reset from an effect rendered it a second time per step. */
  workbenchPerMove: 1.5,
  paintsPerMove: 0.5,
  /**
   * Renders of the workbench per move of the A/B divider or a pinch: their steps are placed without
   * React since D4 (1.0 per move before, the editor's too for the divider) — a detent caught, or the
   * hand resting, is a render.
   */
  gesturePerMove: 0.4,
  p95: 70 * Math.max(k, 0.25),
  longMs: 400 * k,
  /**
   * A ← / → step, from the page's keydown to the stage's first draw of the new picture. Timed from
   * the harness's clock to the LAST draw until D7, it read ~860 ms at ×4: ~800 of them were
   * Playwright's press reaching the page, and the last draw was the hand's warm-up at rest.
   */
  stepPaint: 200 * k,
  /** WebGL contexts made by ten steps: none since D7, the graders parked for the next picture (30 before). */
  contextsPer10: 4,
  /**
   * Renders of the editor per second while a cold roll's band fills: thumbnails land in batches and a
   * baked as-shot pair renders nothing since D6 (17 before, ~4 after, at ×4).
   */
  openRendersPerS: 8,
  /** Renders of the workbench while the band scrolls: none since D3 (as many as the editor's, ~18, before). */
  scrollWorkbench: 2,
  /** The longest task while a cold roll of 300 opens, and when a roll of 300 is saved. */
  openTask: 400 * k,
  saveTask: 150 * k,
};
const dragChecks = (w) => [
  ['frame p95 (ms)', w.p95, DEV_BUDGET.p95],
  ['long tasks (ms)', w.longMs, DEV_BUDGET.longMs],
];
/** A gesture's renders per pointer move, from a window's counts. */
const perMove = (w, moves) => Object.fromEntries(Object.entries(w.renders).map(([k, v]) => [k, +(v / Math.max(1, moves)).toFixed(2)]));

const SCENARIOS = {
  /**
   * Develop, a roll of 30 stills of 2400×1600: a 4 s mouse drag of Exposure. Counted: the editor's
   * and the workbench's renders per pointer move, the frames, the long tasks, the frames the GPU drew.
   */
  async 'develop-drag'(page, cdp) {
    const roll = await seedRoll(page, cdp, { n: 30, w: 2400, h: 1600, thumbs: true });
    await openRoll(page, roll);
    // What the stage shows as the roll opens: a change to how the cube is made must leave it equal.
    const opened = await stageDigest(page);
    const bar = await page.getByRole('slider', { name: 'Exposure' }).boundingBox();
    let moves = 0;
    const drag = await measure(page, cdp, 'RollEditor', 300, async () => {
      moves = await swing(page, bar.x + bar.width / 2, bar.y + bar.height / 2, bar.width * 0.3, 4000);
    }, DEV);
    const per = perMove(drag, moves);
    return {
      stage: opened,
      drag: { ...drag, moves, perMove: per },
      checks: [
        ...dragChecks(drag),
        ['editor renders per move', per.RollEditor, DEV_BUDGET.editorPerMove],
        ['workbench renders per move', per.PictureWorkbench, DEV_BUDGET.workbenchPerMove],
        ['GPU paints per move', +(drag.paints / Math.max(1, moves)).toFixed(2), DEV_BUDGET.paintsPerMove, 'min'],
      ],
    };
  },
  /** Develop, the same roll: the A/B divider dragged across the picture for 4 s. */
  async 'develop-wipe'(page, cdp) {
    const roll = await seedRoll(page, cdp, { n: 30, w: 2400, h: 1600, thumbs: true });
    await openRoll(page, roll);
    const box = await stageBox(page);
    let moves = 0;
    const drag = await measure(page, cdp, 'RollEditor', 300, async () => {
      moves = await swing(page, box.x + box.width / 2, box.y + box.height / 2, box.width * 0.35, 4000);
    }, DEV);
    const per = perMove(drag, moves);
    return {
      drag: { ...drag, moves, perMove: per },
      checks: [
        ...dragChecks(drag),
        ['editor renders per move', per.RollEditor, DEV_BUDGET.editorPerMove],
        ['workbench renders per move', per.PictureWorkbench, DEV_BUDGET.gesturePerMove],
      ],
    };
  },
  /** Develop, the same roll: a trackpad pinch (a ctrl-wheel) in and out for 2 s, then a pan of the zoomed picture for 2 s. */
  async 'develop-pinch'(page, cdp) {
    const roll = await seedRoll(page, cdp, { n: 30, w: 2400, h: 1600, thumbs: true });
    await openRoll(page, roll);
    const box = await stageBox(page);
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    let moves = 0;
    const drag = await measure(page, cdp, 'RollEditor', 300, async () => {
      const t0 = Date.now();
      while (Date.now() - t0 < 2000) {
        const out = Math.floor((Date.now() - t0) / 500) % 2 === 1;
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: cx, y: cy, deltaX: 0, deltaY: out ? 6 : -8, modifiers: 2 });
        moves++;
        await page.waitForTimeout(16);
      }
      moves += await swing(page, cx, cy, box.width * 0.2, 2000);
    }, DEV);
    const per = perMove(drag, moves);
    return {
      drag: { ...drag, moves, perMove: per },
      checks: [...dragChecks(drag), ['workbench renders per move', per.PictureWorkbench, DEV_BUDGET.gesturePerMove]],
    };
  },
  /**
   * Develop, the same roll: ten → steps, each timed from the key to the stage's last draw, the WebGL
   * contexts each one made; then fifty more and the heap after a GC; then the stage's context LOST
   * (`loseContext`), given back, and whether the picture comes back.
   */
  async 'develop-switch'(page, cdp) {
    const roll = await seedRoll(page, cdp, { n: 30, w: 2400, h: 1600, thumbs: true });
    await openRoll(page, roll);
    await blur(page);
    const steps = [];
    for (let i = 0; i < 10; i++) {
      const c0 = await page.evaluate(() => window.__perf.contexts);
      await page.keyboard.press('ArrowRight');
      await settle(page, 600, 8000);
      const [drawn, key, c1] = await page.evaluate(() => [window.__perf.keyDrawn, window.__perf.keyAt, window.__perf.contexts]);
      steps.push({ paintMs: Math.round(drawn - key), contexts: c1 - c0 });
    }
    for (let i = 0; i < 50; i++) {
      await page.keyboard.press(i % 20 < 10 ? 'ArrowLeft' : 'ArrowRight');
      await page.waitForTimeout(150);
    }
    await settle(page, 800);
    await cdp.send('HeapProfiler.collectGarbage');
    const heapMB = +((await metrics(cdp)).JSHeapUsedSize / 1048576).toFixed(1);
    // The 2D canvases a GC left that are out of the page — their backing stores are not in the JS heap.
    const detached = await page.evaluate(() => {
      const left = (window.__perf.canvases ?? []).map((r) => r.deref()).filter((c) => c && !c.isConnected && c.width * c.height > 0);
      return { n: left.length, mp: +(left.reduce((a, c) => a + c.width * c.height, 0) / 1e6).toFixed(1) };
    });
    // A lost context, as iOS takes one back: lost, then given back.
    const before = await stageLevel(page);
    const lost = await page.evaluate(async () => {
      // The stage's grader draws off screen: of the contexts that drew in the last seconds, the biggest.
      const recent = (window.__perf.drawn ?? [])
        .map((r) => r.deref())
        .filter((gl) => gl && !gl.isContextLost() && performance.now() - gl.__drewAt < 10000)
        .sort((a, b) => b.drawingBufferWidth * b.drawingBufferHeight - a.drawingBufferWidth * a.drawingBufferHeight);
      const ext = recent[0]?.getExtension('WEBGL_lose_context');
      if (!ext) return false;
      const size = `${recent[0].drawingBufferWidth}×${recent[0].drawingBufferHeight}`;
      ext.loseContext();
      await new Promise((r) => setTimeout(r, 300));
      ext.restoreContext();
      return size;
    });
    // Nothing touched: the stage must come back by itself (pass D, D5).
    await settle(page, 800, 6000);
    const afterLoss = await stageLevel(page);
    // The stage holds its last grade as a 2D copy: only a new paint shows whether the GPU came back.
    // Exposure one step up and back down — the same picture, painted again.
    const d0 = await page.evaluate(() => window.__perf.draws);
    const t0 = await page.evaluate(() => performance.now());
    await page.getByRole('slider', { name: 'Exposure' }).focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(400);
    await page.keyboard.press('ArrowLeft');
    await blur(page);
    await settle(page, 800, 6000);
    const recoverMs = Math.round((await page.evaluate(() => window.__perf.lastDraw)) - t0);
    const after = await stageLevel(page);
    const drawsAfterRestore = (await page.evaluate(() => window.__perf.draws)) - d0;
    // And once more after a step: does the next picture draw?
    await page.keyboard.press('ArrowRight');
    await settle(page, 600, 8000);
    const afterStep = await stageLevel(page);
    const contexts = steps.reduce((a, s) => a + s.contexts, 0);
    const paint = steps.map((s) => s.paintMs).sort((a, b) => a - b);
    return {
      checks: [
        ['step paint (ms)', paint[paint.length - 1], DEV_BUDGET.stepPaint],
        ['contexts per 10 steps', contexts, DEV_BUDGET.contextsPer10],
        // 1 when the stage shows its picture again after a lost context, with nothing touched and after a step.
        ['stage back after a lost context', +(before > 0 && Math.abs(afterLoss - before) <= 2 && Math.abs(after - before) <= 2), 1, 'min'],
      ],
      switch: {
        paintP50: paint[Math.floor(paint.length / 2)],
        paintMax: paint[paint.length - 1],
        contextsPer10: contexts,
        heapMB,
        detached2d: detached,
        lost: { forced: lost, levelBefore: before, levelAfterLoss: afterLoss, levelAfterRestore: after, levelAfterStep: afterStep, drawsAfterRestore, recoverMs, recovered: before > 0 && Math.abs(after - before) <= 2 && drawsAfterRestore > 0 },
      },
    };
  },
  /**
   * Develop, a roll of 300 pictures OPENED COLD (no thumbnail kept yet: the band bakes them while
   * this window runs — the editor's renders counted), then the band scrolled for 4 s.
   */
  async 'develop-band'(page, cdp) {
    const roll = await seedRoll(page, cdp, { n: 300, w: 900, h: 600, thumbs: false });
    let open;
    open = await measure(page, cdp, 'RollEditor', 6000, async () => {
      await page.goto(new URL(`#/develop/${roll.ref}/${roll.ids[0]}`, BASE).href);
    }, DEV);
    await settle(page, 800);
    const band = await page.evaluate(() => {
      const cell = [...document.querySelectorAll('button')].find((b) => /^IMG_\d+\.jpg/.test(b.getAttribute('aria-label') || b.textContent?.trim() || ''));
      if (!cell) return { x: 0, y: 0, missing: [...document.querySelectorAll('button')].slice(-20).map((b) => b.getAttribute('aria-label') || b.textContent?.trim()).join(' | ') };
      let el = cell;
      while (el && !(el.scrollWidth > el.clientWidth + 4 || el.scrollHeight > el.clientHeight + 4)) el = el.parentElement;
      const r = (el ?? cell).getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    if (band.missing) throw new Error(`no band cell: ${band.missing}`);
    await page.mouse.move(band.x, band.y);
    const scroll = await measure(page, cdp, 'RollEditor', 300, async () => {
      const t0 = Date.now();
      while (Date.now() - t0 < 4000) {
        const back = Math.floor((Date.now() - t0) / 2000) % 2 === 1;
        await page.mouse.wheel(back ? -90 : 90, back ? -90 : 90);
        await page.waitForTimeout(32);
      }
    }, DEV);
    return {
      open,
      scroll,
      checks: [
        ['longest task while opening (ms)', open.longMaxMs, DEV_BUDGET.openTask],
        ['editor renders/s while opening', open.rootRendersPerS, DEV_BUDGET.openRendersPerS],
        ['scroll frame p95 (ms)', scroll.p95, DEV_BUDGET.p95],
        ['workbench renders while scrolling', scroll.renders.PictureWorkbench, DEV_BUDGET.scrollWorkbench],
      ],
    };
  },
  /** Develop, a roll of 300 pictures: one step of Exposure, then the window in which the roll is saved. */
  async 'develop-save'(page, cdp) {
    // Each picture as shot is baked on a roll's first visit, 300 of them here: not what this measures.
    await page.evaluate(() => localStorage.setItem('atelier.develop.shots', '0'));
    const roll = await seedRoll(page, cdp, { n: 300, w: 900, h: 600, thumbs: true });
    await openRoll(page, roll);
    await page.getByRole('slider', { name: 'Exposure' }).focus();
    // At rest first: nothing moves, nothing should render.
    const rest = await measure(page, cdp, 'RollEditor', 3000, null, DEV);
    const save = await measure(page, cdp, 'RollEditor', 3000, async () => {
      await page.keyboard.press('ArrowRight');
    }, DEV);
    return { rest, save, checks: [['longest task while saving (ms)', save.longMaxMs, DEV_BUDGET.saveTask]] };
  },
  /**
   * Develop, a picture's MAKING-OF preview playing for 4 s (its edit steps replayed through the export's
   * own painter): renders of the sheet and of the workbench that holds it.
   */
  async 'develop-makingof'(page, cdp) {
    const roll = await seedRoll(page, cdp, { n: 3, w: 1600, h: 1067, thumbs: true });
    await openRoll(page, roll);
    // A few edit steps for the making-of to replay, each sealed apart.
    for (const name of ['Exposure', 'Contrast', 'Saturation']) {
      await page.getByRole('slider', { name, exact: true }).first().focus();
      for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
      await blur(page);
      await settle(page, 1500, 8000);
    }
    // The Export tab's making-of row.
    await page.locator('button').filter({ hasText: /^Export$/ }).first().click();
    await page.getByRole('button', { name: 'Making-of…' }).click();
    await page.getByLabel('Making-of preview').waitFor();
    // The states rendered, the preview playing on its own; the root's budget is the transport's (≤ 2/s).
    await page.getByRole('button', { name: 'Pause' }).waitFor({ timeout: 60000 });
    await settle(page, 300, 2000);
    // Does it still PLAY: the scrubber's position and the canvas, read twice.
    const look = () =>
      page.evaluate(() => {
        const c = document.querySelector('canvas[aria-label="Making-of preview"]');
        const g = document.createElement('canvas');
        g.width = 24;
        g.height = 24;
        const x = g.getContext('2d');
        x.drawImage(c, 0, 0, 24, 24);
        const d = x.getImageData(0, 0, 24, 24).data;
        let h = 2166136261;
        for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619);
        return { at: +document.querySelector('input[data-playhead]').value, canvas: (h >>> 0).toString(16) };
      });
    const first = await look();
    const play = await measure(page, cdp, 'TimelapseSheet', 4000, null, ['TimelapseSheet', 'PictureWorkbench']);
    const then = await look();
    const moved = +(first.at !== then.at && first.canvas !== then.canvas);
    return { play, preview: { first, then }, checks: [['the preview moves (scrubber and canvas)', moved, 1, 'min']] };
  },
  /** Composer playing a 1280×720 clip with its telemetry: the composite, the map's marker, the readout. */
  'composer-play': clipScenario('composer', 'ComposerTool'),
  /** Flight Map playing the same clip: the marker and the live readout follow it. */
  'map-play': clipScenario('map', 'MapTool'),
  /** Recap, a month with its Trip card opener, the card's chapter open: the 2026-11-10 report. */
  async 'recap-trip-card'(page, cdp) {
    await seedTrip(page, null);
    const { id } = await seedRecap(page, 28, 'card');
    await page.goto(new URL(`#/recap/october-${id.slice(0, 8)}`, BASE).href);
    await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Motion', exact: true }).click();
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: /Card/ }).filter({ hasText: 'Trace' }).first().click();
    await page.waitForTimeout(1500);
    const play = await measure(page, cdp, 'RecapEditor', 4000, () => page.locator('button', { hasText: /Play the opener/ }).first().click());
    await page.keyboard.press('Space').catch(() => undefined);
    await page.waitForTimeout(500);
    const faces = page.getByRole('group', { name: 'The card’s face' });
    const clicks = await clickLatency(page, ['Passport', 'Trace', 'Ticket', 'Trace'].map((n) => faces.getByRole('button', { name: n })));
    return { play, clicks };
  },
  /** Recap, the whole film playing with a Badge opener, the Pictures tab in view. */
  async 'recap-film'(page, cdp) {
    const { id } = await seedRecap(page, 28, 'badge');
    await page.goto(new URL(`#/recap/october-${id.slice(0, 8)}`, BASE).href);
    await page.waitForTimeout(3000);
    const play = await measure(page, cdp, 'RecapEditor', 4000, () => page.keyboard.press('Space'));
    await page.keyboard.press('Space');
    await page.waitForTimeout(400);
    const tabs = ['Text', 'Layout', 'Motion', 'Pictures'].map((n) => page.getByRole('button', { name: n, exact: true }));
    const clicks = await clickLatency(page, tabs);
    return { play, clicks };
  },
  /** Recap, the film playing over a blurred picture of the period (the ground every page is drawn on). */
  async 'recap-blur'(page, cdp) {
    const { id } = await seedRecap(page, 28, 'none', { kind: 'blur', blur: 40, veil: 0.2 });
    await page.goto(new URL(`#/recap/october-${id.slice(0, 8)}`, BASE).href);
    await page.waitForTimeout(3000);
    const play = await measure(page, cdp, 'RecapEditor', 4000, () => page.keyboard.press('Space'));
    await page.keyboard.press('Space');
    return { play };
  },
  /** Recap, a Nest of eight pictures playing: the chain under the camera, the magnified one softened, the move blurred. */
  async 'recap-nest'(page, cdp) {
    const { id } = await seedRecap(page, 8, 'none', null, 'nest');
    await page.goto(new URL(`#/recap/october-${id.slice(0, 8)}`, BASE).href);
    await page.waitForTimeout(3000);
    const play = await measure(page, cdp, 'RecapEditor', 4000, () => page.keyboard.press('Space'));
    await page.keyboard.press('Space');
    return { play };
  },
  /** Recap, a Pile of forty-three pictures playing: up to forty-three of them on one page. */
  async 'recap-pile'(page, cdp) {
    const { id } = await seedRecap(page, 43, 'none', null, 'pile');
    await page.goto(new URL(`#/recap/october-${id.slice(0, 8)}`, BASE).href);
    // Its small copies are baked once, the first time it opens: a measure taken while they run measures them too.
    await page.waitForTimeout(3500);
    await page.evaluate(
      () =>
        new Promise((res) => {
          const t0 = performance.now();
          const tick = () => (performance.now() - (window.__perf.lastPut ?? 0) > 1500 || performance.now() - t0 > 30000 ? res() : setTimeout(tick, 100));
          tick();
        }),
    );
    // It rests on the whole pile: played from there, then round its seam.
    const play = await measure(page, cdp, 'RecapEditor', 4000, () => page.keyboard.press('Space'));
    await page.keyboard.press('Space');
    return { play };
  },
  /** Recap, a Relay of eight pictures playing whole with its Motion tab open: the tiles on the stage, the track following, a pattern previewed. */
  async 'recap-relay'(page, cdp) {
    const { id } = await seedRecap(page, 8, 'none', null, 'relay');
    await page.goto(new URL(`#/recap/october-${id.slice(0, 8)}`, BASE).href);
    await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Motion', exact: true }).click();
    await page.waitForTimeout(1500);
    const play = await measure(page, cdp, 'RecapEditor', 4000, () => page.keyboard.press('Space'));
    await page.keyboard.press('Space');
    await page.waitForTimeout(400);
    // Taking a transition starts it: the stage, the track and the nine previews change at once.
    const clicks = await clickLatency(page, [3, 1, 6, 4].map((i) => page.locator(`[data-joint="${i}"]`)));
    return { play, clicks };
  },
  /** Recap, a Peek of eight pictures: a carousel slide looping with its Motion tab open, then the reel's tiles taking the page; the slides clicked in turn. */
  async 'recap-peek'(page, cdp) {
    const { id } = await seedRecap(page, 8, 'none', null, 'peek');
    await page.goto(new URL(`#/recap/october-${id.slice(0, 8)}`, BASE).href);
    await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Motion', exact: true }).click();
    await page.waitForTimeout(1500);
    const play = await measure(page, cdp, 'RecapEditor', 4000, () => page.keyboard.press('Space'));
    await page.keyboard.press('Space');
    await page.waitForTimeout(400);
    const clicks = await clickLatency(page, [3, 1, 6, 4].map((i) => page.locator('[data-slide-key]').nth(i)));
    await page.getByRole('button', { name: 'Layout', exact: true }).click();
    await page.getByRole('button', { name: 'Reel', exact: true }).click();
    await page.waitForTimeout(1500);
    const reel = await measure(page, cdp, 'RecapEditor', 5000, () => page.keyboard.press('Space'));
    return { play, clicks, reel, checks: [['the reel’s frame p95', reel.p95, BUDGET.p95], ['the reel’s long tasks', reel.longMs, BUDGET.longMs]] };
  },
  /** Trips, a Reel whose opener is a Virée over the twelve places, playing. */
  async 'trips-viree'(page, cdp) {
    const { trip, postId } = await seedTrip(page, { hook: 'drive' });
    await page.goto(new URL(`#/roadtrip/west-coast-${trip.id.slice(0, 8)}/2026-10-27/${postId}`, BASE).href);
    await page.waitForTimeout(4000);
    const play = await measure(page, cdp, 'PostEditor', 4000, () => page.keyboard.press('Space'));
    await page.keyboard.press('Space');
    await page.waitForTimeout(400);
    return { play };
  },
  /** Trips, EDITING a Reel of four slides that each open on a Virée: a key typed in the piece's title. */
  async 'trips-edit'(page, cdp) {
    const { trip, postId } = await seedTrip(page, { hook: 'drive', more: 3 });
    await page.goto(new URL(`#/roadtrip/west-coast-${trip.id.slice(0, 8)}/2026-10-27/${postId}`, BASE).href);
    await page.waitForTimeout(5000);
    await page.getByRole('button', { name: 'Content', exact: true }).first().click();
    await page.waitForTimeout(1500);
    const clicks = await typeLatency(page, page.getByRole('textbox', { name: 'What this piece shows' }), ' sunset');
    return { clicks };
  },
  /** Trips, the same four-Virée Reel: six steps of the first Virée's «Driving length» slider (each prepares the openers again). */
  async 'trips-opener-step'(page, cdp) {
    void cdp;
    const { trip, postId } = await seedTrip(page, { hook: 'drive', more: 3 });
    await page.goto(new URL(`#/roadtrip/west-coast-${trip.id.slice(0, 8)}/2026-10-27/${postId}`, BASE).href);
    await page.waitForTimeout(5000);
    await page.getByRole('button', { name: 'Look', exact: true }).first().click();
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: /^6 Motion/ }).first().click();
    await page.waitForTimeout(1200);
    await page.getByRole('slider', { name: 'Driving length' }).focus();
    const clicks = [];
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => document.addEventListener('keydown', () => (window.__t0 = performance.now()), { once: true, capture: true }));
      await page.keyboard.press('ArrowRight');
      clicks.push(await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => setTimeout(() => res(Math.round(performance.now() - window.__t0)), 0)))));
      await page.waitForTimeout(150);
    }
    return { clicks };
  },
  /** Trips, the same Reel playing with its Look tab open: Virée's chapters pinned on the stage. */
  async 'trips-viree-look'(page, cdp) {
    const { trip, postId } = await seedTrip(page, { hook: 'drive' });
    await page.goto(new URL(`#/roadtrip/west-coast-${trip.id.slice(0, 8)}/2026-10-27/${postId}`, BASE).href);
    await page.waitForTimeout(4000);
    await page.getByRole('button', { name: 'Look', exact: true }).first().click();
    await page.waitForTimeout(1500);
    const play = await measure(page, cdp, 'PostEditor', 4000, () => page.keyboard.press('Space'));
    await page.keyboard.press('Space');
    await page.waitForTimeout(400);
    return { play };
  },
};

// ---- the run ------------------------------------------------------------------------

const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] });
let failed = false;
for (const [name, run] of Object.entries(SCENARIOS)) {
  if (only.length && !only.includes(name)) continue;
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(instrument);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.goto(new URL('#/recap/home', BASE).href);
  await page.waitForTimeout(1500);
  if (THROTTLE > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  let result;
  try {
    result = await run(page, cdp);
  } catch (err) {
    console.log(`✗ ${name}: ${String(err).split('\n')[0]}`);
    failed = true;
    await context.close();
    continue;
  }
  if (result.skipped) {
    console.log(`– ${name}: skipped (${result.skipped})`);
    await context.close();
    continue;
  }
  const over = [];
  if (result.play) {
    if (result.play.rootRendersPerS > BUDGET.rootRendersPerS) over.push(`the editor re-renders ${result.play.rootRendersPerS}/s while playing (≤ ${BUDGET.rootRendersPerS})`);
    if (result.play.p95 > BUDGET.p95) over.push(`frame p95 ${result.play.p95} ms (≤ ${BUDGET.p95})`);
    if (result.play.longMs > BUDGET.longMs) over.push(`${result.play.longMs} ms of long tasks (≤ ${BUDGET.longMs})`);
  }
  if (result.clicks && Math.max(...result.clicks) > BUDGET.click) over.push(`a click took ${Math.max(...result.clicks)} ms (≤ ${BUDGET.click})`);
  for (const [what, value, limit, min] of result.checks ?? []) {
    if (min ? !(value >= limit) : !(value <= limit)) over.push(`${what} ${value} (${min ? '≥' : '≤'} ${Math.round(limit * 10) / 10})`);
  }
  if (errors.length) over.push(`page errors: ${errors.slice(0, 2).join(' | ')}`);
  console.log(`${over.length ? '✗' : '✓'} ${name}${THROTTLE > 1 ? ` (CPU ×${THROTTLE})` : ''}`);
  if (result.play) console.log(`    playing: ${JSON.stringify(result.play)}`);
  if (result.clicks) console.log(`    clicks (ms): ${result.clicks.join(', ')}`);
  for (const [key, value] of Object.entries(result)) if (key !== 'play' && key !== 'clicks' && key !== 'checks') console.log(`    ${key}: ${JSON.stringify(value)}`);
  for (const o of over) console.log(`    over budget: ${o}`);
  if (over.length) failed = true;
  await context.close();
}
await browser.close();
process.exit(failed ? 1 : 0);

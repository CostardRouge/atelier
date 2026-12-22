import { lazy, type ComponentType } from 'react';
import type { AssetKind } from '../shared/library/assets';
import type { DoorFacts } from '../shared/lib/door-facts';

/**
 * Every tool is its own chunk, loaded the first time its route is opened.
 *
 * The registry used to import all ten components statically, so the whole
 * suite — the Develop workbench, the Trips editor, the Studio, the render
 * graph and everything they reach — travelled in ONE 1.9 MB script that the
 * home page and every instrument paid for before painting a thing. A
 * `lazy()` per tool lets Rollup cut the bundle at the one seam the suite
 * already has: nothing under `src/tools/<a>/` imports `src/tools/<b>/`, and
 * nothing in the shell imports a tool except this file. Shared modules that
 * two tools both reach are hoisted into common chunks by the bundler, so a
 * second tool on the same visit downloads only what it alone needs.
 *
 * The shell draws the wait (`App.tsx`, a `Suspense` around the tool) and
 * `main.tsx` handles the one failure this creates: a chunk name that no
 * longer exists after a deploy. Each loader is also the tool's `preload`,
 * so a menu can fetch the chunk on hover, before the click.
 */
const LOAD = {
  atlas: () => import('../tools/atlas/AtlasTool'),
  compare: () => import('../tools/compare/CompareTool'),
  composer: () => import('../tools/composer/ComposerTool'),
  develop: () => import('../tools/develop/DevelopTool'),
  exif: () => import('../tools/exif/ExifTool'),
  lut: () => import('../tools/lut/LutStudio'),
  map: () => import('../tools/map/MapTool'),
  mosaic: () => import('../tools/mosaic/MosaicTool'),
  recap: () => import('../tools/recap/RecapTool'),
  overlay: () => import('../tools/overlay/OverlayStudio'),
  roadtrip: () => import('../tools/roadtrip/RoadTripTool'),
  storytelling: () => import('../tools/storytelling/StorytellingTool'),
  studio: () => import('../tools/studio/StudioTool'),
  telemetry: () => import('../tools/telemetry/TelemetryTool'),
};
const AtlasTool = lazy(LOAD.atlas);
const CompareTool = lazy(LOAD.compare);
const ComposerTool = lazy(LOAD.composer);
const DevelopTool = lazy(LOAD.develop);
const ExifTool = lazy(LOAD.exif);
const LutStudio = lazy(LOAD.lut);
const MapTool = lazy(LOAD.map);
const MosaicTool = lazy(LOAD.mosaic);
const RecapTool = lazy(LOAD.recap);
const OverlayStudio = lazy(LOAD.overlay);
const RoadTripTool = lazy(LOAD.roadtrip);
const StorytellingTool = lazy(LOAD.storytelling);
const StudioTool = lazy(LOAD.studio);
const TelemetryTool = lazy(LOAD.telemetry);

/**
 * The tool registry — the single source of truth for the suite. The masthead
 * nav and the router both derive from this list, so adding a tool is one entry
 * here plus its component. Each tool is self-contained (owns its own state).
 */
export interface Tool {
  /** Stable id, also used for the active-nav highlight. */
  id: string;
  /** Route path (the hash without `#`), e.g. `/lut`. */
  path: string;
  /** Nav label. */
  label: string;
  /** What the tool does, in a few words: its line on the home page. */
  subtitle: string;
  /**
   * Where the switcher files it, and whether the home page gives it a row.
   * An `editor` is a tool in its own right — documents of its own and a
   * gallery to open them from (the Studio, Trips, Develop, Flight Atlas,
   * Storytelling); an `instrument` is one of the standalone pages kept until
   * the Studio absorbs it. The list will grow — that is why the switcher is a
   * menu and not a row of segments.
   */
  group: 'editor' | 'instrument';
  /**
   * The instruments the home page lists on this editor's row, by id, in that
   * order. Every instrument is on exactly one row (`tools.test.ts`), or it
   * would be missing from the page.
   */
  instruments?: readonly string[];
  /**
   * What the home page's row says and shows of the documents held here, null
   * while there is none. Behind an `import()`, always: a document's model
   * must never reach the shell's first-paint chunk (`documents-read.ts`).
   */
  last?: () => Promise<DoorFacts | null>;
  /**
   * A tool still being built says so wherever it is offered (the home page's
   * row, the switcher): `note` is the one sentence of what is missing,
   * shown on hover. Absent = finished enough to be offered plainly.
   */
  wip?: { note: string };
  /** The pitch in full; the switcher shows its first clause. */
  blurb?: string;
  /** The tool's root component. */
  Component: ComponentType;
  /**
   * Fetch the tool's chunk ahead of a click (the switcher does it on hover
   * and focus), so the route's `Suspense` fallback is rarely seen. The same
   * loader `Component` was made from, so it resolves to the same module.
   */
  preload: () => Promise<unknown>;
  /**
   * Asset kinds this tool consumes. Every tool reads from the global asset
   * library: the shell shows the library sidebar and the tool takes its
   * selection from there, filtered to these kinds.
   */
  accepts: AssetKind[];
}

export const TOOLS: Tool[] = [
  {
    id: 'studio',
    group: 'editor',
    path: '/studio',
    label: 'Studio',
    subtitle: 'Overlays, text and a LUT on one clip or photo',
    instruments: ['overlay', 'composer'],
    last: () => import('./documents-read').then((m) => m.studioDoor()),
    blurb:
      'One place to edit a clip or a photo: overlay telemetry and text, grade through a LUT, and export the result — the editor the whole suite is converging on.',
    Component: StudioTool,
    preload: LOAD.studio,
    accepts: ['video+telemetry', 'video', 'photo'],
  },
  {
    id: 'roadtrip',
    group: 'editor',
    path: '/roadtrip',
    label: 'Trips',
    subtitle: 'Every photo filed under its day of the journey',
    last: () => import('./documents-read').then((m) => m.tripsDoor()),
    blurb:
      'Give a trip its dates and every photo knows which day it belongs to — a grid of the whole journey shows what you have told and what you never have.',
    Component: RoadTripTool,
    preload: LOAD.roadtrip,
    accepts: ['photo', 'video+telemetry', 'video'],
  },
  {
    id: 'develop',
    group: 'editor',
    path: '/develop',
    label: 'Develop',
    subtitle: 'Light and colour, picture by picture',
    instruments: ['lut', 'compare', 'exif'],
    last: () => import('./documents-read').then((m) => m.developDoor()),
    blurb:
      'Gather the photographs and clips you mean to develop into a roll — from a folder or a day on your Winnow — and give each its own light and colour, under one look for the roll.',
    Component: DevelopTool,
    preload: LOAD.develop,
    accepts: ['photo', 'video+telemetry', 'video'],
  },
  {
    id: 'atlas',
    group: 'editor',
    path: '/atlas',
    label: 'Flight Atlas',
    subtitle: 'All your drone flights on one map, moving',
    instruments: ['map', 'telemetry'],
    last: () => import('../tools/atlas/atlas-door').then((m) => m.atlasDoor()),
    blurb:
      'Draw a set of drone flights on one map and animate them together — staggered, in relay, on the hour flown or day by day — with trails, glows and a clock. Each atlas is kept on this device, logs included. Only the GPS track of each log is read.',
    Component: AtlasTool,
    preload: LOAD.atlas,
    accepts: ['video+telemetry', 'telemetry'],
  },
  {
    id: 'storytelling',
    group: 'editor',
    path: '/storytelling',
    label: 'Storytelling',
    subtitle: 'A series of short narrated videos',
    last: () => import('../tools/storytelling/story-door').then((m) => m.storyDoor()),
    blurb:
      'Tell a project in short narrated videos: each post plays from its own code with your script, voice and music, then exports as a vertical MP4 that knows the post before and after it.',
    Component: StorytellingTool,
    preload: LOAD.storytelling,
    wip: {
      note: 'It works end to end, and it is still being built: your photographs in the blocks and agent commands come next, and its script format may still change.',
    },
    accepts: [],
  },
  {
    id: 'mosaic',
    group: 'editor',
    path: '/mosaic',
    label: 'Mosaic',
    subtitle: 'One picture rebuilt out of all the others',
    last: () => import('../tools/mosaic/mosaic-door').then((m) => m.mosaicDoor()),
    blurb:
      'Rebuild one picture out of hundreds of others from your Winnow — each cell a photo whose colours match — and play them as the screen saver that zoomed from picture to picture. Each mosaic is kept on this device with its pictures’ colours.',
    Component: MosaicTool,
    preload: LOAD.mosaic,
    wip: {
      note: 'Its mosaics, their gallery, their file, the door to a Winnow’s pictures, the stage and the animated modes exist; the exports and keeping a mosaic on a Winnow come next.',
    },
    accepts: [],
  },
  {
    id: 'recap',
    group: 'editor',
    path: '/recap',
    label: 'Recap',
    subtitle: 'A month, a week or a day, ready to post',
    last: () => import('../tools/recap/recap-door').then((m) => m.recapDoor()),
    blurb:
      'Turn your pictures into recaps to post: a month as a calendar, the same day a year ago, a week, a grid or a photo dump, filled from your Winnow or your files, each picture developed, over a looping video and a sound if you like.',
    Component: RecapTool,
    preload: LOAD.recap,
    wip: {
      note: 'Its six templates, the editor, the exports and keeping a recap on a Winnow exist; more templates (a year, one second a day, the sheets) come next.',
    },
    accepts: [],
  },
  {
    id: 'telemetry',
    group: 'instrument',
    path: '/telemetry',
    label: 'DJI Telemetry',
    subtitle: 'A clip with its flight log in sync',
    blurb:
      'Play any DJI clip with its flight log in sync — altitude, GPS, ISO and shutter move with the frame.',
    Component: TelemetryTool,
    preload: LOAD.telemetry,
    accepts: ['video+telemetry', 'telemetry', 'video'],
  },
  {
    id: 'overlay',
    group: 'instrument',
    path: '/overlay',
    label: 'Telemetry Overlay',
    subtitle: 'Readouts burned into the clip',
    blurb:
      'Place altitude, GPS and exposure readouts anywhere on your DJI clip, then export an MP4 with the telemetry burned in.',
    Component: OverlayStudio,
    preload: LOAD.overlay,
    accepts: ['video+telemetry'],
  },
  {
    id: 'map',
    group: 'instrument',
    path: '/map',
    label: 'Flight Map',
    subtitle: 'One flight traced on a map',
    blurb:
      'Trace a DJI clip’s GPS path on a map and scrub the video to walk the aircraft along it. Draws offline; the map background is opt-in.',
    Component: MapTool,
    preload: LOAD.map,
    accepts: ['video+telemetry', 'telemetry'],
  },
  {
    id: 'composer',
    group: 'instrument',
    path: '/composer',
    label: 'Composer',
    subtitle: 'Clip, map and readout in one frame',
    blurb:
      'Compose a DJI clip with its flight map and a draggable telemetry readout into one frame — pick the aspect, layout and a LUT, and preview the assembly.',
    Component: ComposerTool,
    preload: LOAD.composer,
    accepts: ['video+telemetry'],
  },
  {
    id: 'exif',
    group: 'instrument',
    path: '/exif',
    label: 'Photo EXIF',
    subtitle: 'Camera, lens, exposure and place',
    blurb:
      'Inspect any photo’s metadata — camera, lens, the full exposure triplet and GPS location — read straight from the file, even RAW.',
    Component: ExifTool,
    preload: LOAD.exif,
    accepts: ['photo'],
  },
  {
    id: 'compare',
    group: 'instrument',
    path: '/compare',
    label: 'Compare A/B',
    subtitle: 'Two pictures under one divider',
    blurb:
      'Lay any two photos or clips side by side under a draggable divider — two grades, two takes, before and after — with synced playback for clips.',
    Component: CompareTool,
    preload: LOAD.compare,
    accepts: ['photo', 'video'],
  },
  {
    id: 'lut',
    group: 'instrument',
    path: '/lut',
    label: 'LUT Studio',
    subtitle: 'Try a .cube, grade a batch',
    blurb:
      'Preview .cube LUTs on your footage with a before/after wipe, then batch-export the graded clips.',
    Component: LutStudio,
    preload: LOAD.lut,
    accepts: ['video'],
  },
];

/** Route path of the home page (the empty hash). */
export const HOME_PATH = '/';

/**
 * Resolve a route to its tool. A tool owns its sub-routes too (`/studio/home`
 * belongs to `/studio`) — the tool component reads the hash itself to pick the
 * sub-view, so the shell stays a two-level router.
 */
export function toolForPath(path: string): Tool | undefined {
  return TOOLS.find((t) => t.path === path || path.startsWith(`${t.path}/`));
}

/**
 * Where a Winnow hand-off can land (`HandoffScreen.tsx`): one entry per wired
 * tool, each saying how to list its documents, how to make a new one, how to
 * add to one, and the route that reopens it — what the claim sends back.
 *
 * - **Develop**: a roll of REFS (`rowMediaRef`); the roll fetches each picture
 *   when it is opened. Added to an open roll through Develop's own edit funnel
 *   (`roll-handoff.ts`'s intent), never by writing the stored roll.
 * - **Studio**: the media are FETCHED into the shared Library (proxies, as the
 *   Library's Winnow tab does) and a project opened on them. A project
 *   records no refs without a folder — it would greet itself with "N media not
 *   in this folder" (`StudioLink.tsx`'s rule) — so adding to a project writes
 *   nothing to it: the Library holds the media and the project is opened.
 * - **Trips**: a trip is DAYS, and a day's pictures come from the instance by
 *   date — so a new trip spans the handed-off days, and adding stretches an
 *   existing trip to cover them (written behind the editor with its sync
 *   record marked edited, the machine's own off-line path, so it is pushed
 *   on the next open).
 *
 * Every write goes where the person chose, after their confirmation.
 */

import type { WinnowClient, WinnowAssetRow } from '../shared/sources/winnow/client';
import { DOCS_APP } from '../shared/sources/winnow/client';
import { materialize, rowMediaRef } from '../shared/sources/winnow/materialize';
import {
  coverSpan,
  handoffDays,
  handoffTarget,
  splitByKind,
  type HandoffTool,
  type WinnowHandoff,
} from '../shared/sources/winnow/handoff';
import { getWinnowConnection } from '../shared/sources/winnow/store';
import { remoteFor, type RemoteSource } from '../shared/sources/doc-remote';
import { newSyncRecord, reduceSync, reopenRecord } from '../shared/sources/doc-sync';
import { DEFAULT_SOURCE_ID } from '../shared/sources/source';
import { addPictures, createRollDoc } from '../shared/develop/roll-types';
import { listRolls, putRoll } from '../shared/develop/roll-store';
import { ROLL_DOC_KIND, fetchRemoteRoll, mirrorRoll, pushRoll } from '../shared/develop/roll-remote';
import { developPath, rollRef } from '../shared/develop/develop-route';
import { leaveRollHandoff } from '../shared/develop/roll-handoff';
import { createProjectDoc } from '../shared/projects/project-types';
import { getProject, listProjects, putProject } from '../shared/projects/project-store';
import {
  PROJECT_DOC_KIND,
  fromWireDoc as projectFromWire,
  mirrorProject,
  pushProject,
} from '../shared/projects/project-remote';
import { applyProjectHouseStyle } from '../shared/projects/house-style';
import { bundledProjectHouseStyle } from '../shared/projects/house-style-bundle';
import { ASPECT_PRESETS } from '../shared/projects/aspect-presets';
import { DEFAULT_GUIDES } from '../shared/overlay/guides';
import { defaultElementsPreset } from '../shared/overlay/overlay-types';
import { createTripDoc } from '../shared/roadtrip/trip-types';
import {
  getSyncRecord as getTripRecord,
  listTrips,
  putSyncRecord as putTripRecord,
  putTrip,
} from '../shared/roadtrip/trip-store';
import { TRIP_DOC_KIND, fromWireDoc as tripFromWire, mirrorTrip, pushTrip } from '../shared/roadtrip/trip-remote';
import { roadtripPath, tripRef } from '../shared/roadtrip/trip-route';
import { navigate } from './use-hash-route';

export type WiredTool = Exclude<HandoffTool, 'ask'>;

/** A document a hand-off can be added to, as the screen lists it. */
export interface TargetDoc {
  id: string;
  name: string;
  /** A short fact for the menu: "12 pictures", "14 – 21 Mar". */
  detail: string;
  updatedAt: number;
}

/** What the screen hands a destination. */
export interface LandingInput {
  handoff: WinnowHandoff;
  client: WinnowClient;
  /** The instance's host — the source id its refs carry. */
  source: string;
  /** Asks the instance for the rows behind the ids, in order. */
  rows: () => Promise<WinnowAssetRow[]>;
  /** The shared Library's door (the Studio's media land there). */
  addFiles: (files: File[]) => void;
  /** What the run is doing now, and its share done where it is known (null sweeps). */
  progress: (text: string, ratio?: number | null) => void;
}

/** What a destination answers once the document exists: the claim's pointer. */
export interface Landed {
  id: string;
  name: string;
  route: string;
  /** Run after the claim: where the person goes. */
  open: () => void;
  /** The tool claims the hand-off itself, once the media are in (Develop's add). */
  claimsItself?: boolean;
}

export interface Destination {
  tool: WiredTool;
  /** The claim's `kind`, and the document bucket's. */
  kind: string;
  /** The tool's name, as the run says it ("Opening Develop…"). */
  label: string;
  noun: string;
  /** The instance this kind may be kept on, or null. */
  keptOn: (source: string) => RemoteSource | null;
  list: () => Promise<TargetDoc[]>;
  /** Fetch and mirror a document kept on the instance but never opened here. False when it is not there. */
  mirror: (remote: RemoteSource, id: string) => Promise<boolean>;
  make: (input: LandingInput, name: string, keepOn: string) => Promise<Landed>;
  addTo: (input: LandingInput, id: string) => Promise<Landed>;
  /** The primary verb. */
  verb: (target: TargetDoc | null, count: number) => string;
}

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtDay = (iso: string) => DAY.format(new Date(`${iso}T00:00:00Z`));
const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

/** A remote copy pushed first, so a refusal there leaves nothing here (the galleries' rule). */
async function pushFirst<D>(
  input: LandingInput,
  remote: RemoteSource | null,
  doc: D,
  push: (r: RemoteSource, d: D) => Promise<{ status: string; error: string | null }>,
): Promise<void> {
  if (!remote) return;
  input.progress(`Saving it on ${remote.label}…`, null);
  const rec = await push(remote, doc);
  if (rec.status !== 'synced') {
    throw new Error(`Could not save to ${remote.label}${rec.error ? `: ${rec.error}` : ''} — nothing was made.`);
  }
}

const develop: Destination = {
  tool: 'develop',
  kind: 'roll',
  label: 'Develop',
  noun: 'roll',
  keptOn: (source) => remoteFor(source, ROLL_DOC_KIND),
  async list() {
    return (await listRolls()).map((r) => ({
      id: r.id,
      name: r.name || 'Untitled roll',
      detail: plural(r.pictures.length, 'picture', 'pictures'),
      updatedAt: r.updatedAt,
    }));
  },
  async mirror(remote, id) {
    try {
      const { doc, etag } = await fetchRemoteRoll(remote, id);
      await mirrorRoll(remote.sourceId, doc, etag);
      return true;
    } catch {
      return false;
    }
  },
  async make(input, name, keepOn) {
    const refs = (await input.rows()).map((row) => rowMediaRef(input.source, row));
    if (refs.length === 0) throw new Error(`None of these media is on ${input.source} any more.`);
    const doc = addPictures(createRollDoc(name, keepOn), refs);
    await pushFirst(input, keepOn !== DEFAULT_SOURCE_ID ? this.keptOn(keepOn) : null, doc, (r, d) => pushRoll(r, d, null));
    if (!(await putRoll(doc))) throw new Error('This browser refused to store the roll.');
    const route = developPath(rollRef(doc));
    return { id: doc.id, name: doc.name, route, open: () => navigate(route) };
  },
  async addTo(input, id) {
    const roll = (await listRolls()).find((r) => r.id === id);
    if (!roll) throw new Error('That roll is not in this browser any more.');
    const refs = (await input.rows()).map((row) => rowMediaRef(input.source, row));
    const route = developPath(rollRef(roll));
    // Added by the open roll's own funnel (saved, pushed, undoable); the
    // claim is made there too, once the pictures are on the roll.
    leaveRollHandoff({ rollId: roll.id, refs, source: input.source, handoffId: input.handoff.id });
    return { id: roll.id, name: roll.name, route, open: () => navigate(route), claimsItself: true };
  },
  verb: (target, count) => (target ? `Add ${count.toLocaleString('en-GB')} to «${target.name}»` : 'Make the roll'),
};

/**
 * Every frame's proxy into the shared Library, as the Library's Winnow tab
 * brings one. A frame whose proxy will not come is skipped and counted, never
 * the end of the run; none at all is a refusal, BEFORE anything is made.
 */
async function fetchIntoLibrary(input: LandingInput): Promise<{ fetched: number; failed: number }> {
  const rows = await input.rows();
  const files: File[] = [];
  let failed = 0;
  for (const [i, row] of rows.entries()) {
    input.progress(`Fetching proxy ${(i + 1).toLocaleString('en-GB')} of ${rows.length.toLocaleString('en-GB')}`, i / rows.length);
    try {
      files.push(...(await materialize(input.client, input.source, row, { fidelity: 'proxy', quiet: true })));
    } catch {
      failed += 1;
    }
  }
  if (files.length === 0) {
    throw new Error(`None of the ${rows.length} proxies could be fetched from ${input.source} — nothing was made.`);
  }
  input.addFiles(files);
  return { fetched: rows.length - failed, failed };
}

const studio: Destination = {
  tool: 'studio',
  kind: 'project',
  label: 'Studio',
  noun: 'project',
  keptOn: (source) => remoteFor(source, PROJECT_DOC_KIND),
  async list() {
    return (await listProjects()).map((p) => ({
      id: p.id,
      name: p.name || 'Untitled project',
      detail: p.durationSeconds ? `${Math.round(p.durationSeconds)} s` : 'project',
      updatedAt: p.updatedAt,
    }));
  },
  async mirror(remote, id) {
    try {
      const r = await remote.client.getDoc(DOCS_APP, id);
      if (r === 'not-modified') return false;
      await mirrorProject(remote.sourceId, projectFromWire(r.row.doc, id, remote.sourceId), r.row.etag);
      return true;
    } catch {
      return false;
    }
  },
  async make(input, name, keepOn) {
    // The media first: a project with nothing to open is not made.
    await fetchIntoLibrary(input);
    // The factory look replaced by the committed house style, as the gallery's New does.
    const created = createProjectDoc(name, ASPECT_PRESETS[0].id, defaultElementsPreset(), DEFAULT_GUIDES);
    const doc = applyProjectHouseStyle(created, bundledProjectHouseStyle());
    doc.sourceId = keepOn;
    // No folder, and no refs without one (see the header).
    doc.media = { dirHandle: null, files: [], activeId: null, trims: {}, develops: {} };
    await pushFirst(input, keepOn !== DEFAULT_SOURCE_ID ? this.keptOn(keepOn) : null, doc, (r, d) => pushProject(r, d, null));
    if (!(await putProject(doc))) throw new Error('This browser refused to store the project.');
    const route = `/studio/open/${encodeURIComponent(doc.id)}`;
    return { id: doc.id, name: doc.name, route, open: () => navigate(route) };
  },
  async addTo(input, id) {
    const project = await getProject(id);
    if (!project) throw new Error('That project is not in this browser any more.');
    await fetchIntoLibrary(input);
    const route = `/studio/open/${encodeURIComponent(project.id)}`;
    return { id: project.id, name: project.name, route, open: () => navigate(route) };
  },
  verb: (target, count) =>
    target ? `Open «${target.name}» with these ${count.toLocaleString('en-GB')}` : 'Make the project',
};

const roadtrip: Destination = {
  tool: 'roadtrip',
  kind: 'trip',
  label: 'Trips',
  noun: 'trip',
  keptOn: (source) => remoteFor(source, TRIP_DOC_KIND),
  async list() {
    return (await listTrips()).map((t) => ({
      id: t.id,
      name: t.name || 'Untitled trip',
      detail: t.startDate === t.endDate ? fmtDay(t.startDate) : `${fmtDay(t.startDate)} – ${fmtDay(t.endDate)}`,
      updatedAt: t.updatedAt,
    }));
  },
  async mirror(remote, id) {
    try {
      const r = await remote.client.getDoc(DOCS_APP, id);
      if (r === 'not-modified') return false;
      await mirrorTrip(remote.sourceId, tripFromWire(r.row.doc, id, remote.sourceId), r.row.etag);
      return true;
    } catch {
      return false;
    }
  },
  async make(input, name, keepOn) {
    const days = handoffDays(input.handoff.assets);
    if (days.length === 0) throw new Error('These media know no capture day, and a trip is days.');
    const doc = createTripDoc(name, days[0], days[days.length - 1], keepOn);
    await pushFirst(input, keepOn !== DEFAULT_SOURCE_ID ? this.keptOn(keepOn) : null, doc, (r, d) => pushTrip(r, d, null));
    if (!(await putTrip(doc))) throw new Error('This browser refused to store the trip.');
    const route = roadtripPath(tripRef(doc));
    return { id: doc.id, name: doc.name, route, open: () => navigate(roadtripPath(tripRef(doc), days[0])) };
  },
  async addTo(input, id) {
    const trip = (await listTrips()).find((t) => t.id === id);
    if (!trip) throw new Error('That trip is not in this browser any more.');
    const days = handoffDays(input.handoff.assets);
    const span = coverSpan(trip, days);
    if (span.startDate !== trip.startDate || span.endDate !== trip.endDate) {
      const now = Date.now();
      const next = { ...trip, ...span, updatedAt: now };
      if (!(await putTrip(next))) throw new Error('This browser refused to store the trip.');
      // Written behind the editor: its record marked edited, so the sync
      // machine pushes it (or settles a conflict) when the trip opens.
      if (next.sourceId !== DEFAULT_SOURCE_ID) {
        const stored = await getTripRecord(next.id);
        await putTripRecord(
          reduceSync(reopenRecord(stored ?? newSyncRecord(next.id, next.sourceId, now)), { type: 'edited', now }),
        );
      }
    }
    const route = roadtripPath(tripRef(trip));
    return { id: trip.id, name: trip.name, route, open: () => navigate(roadtripPath(tripRef(trip), days[0] ?? null)) };
  },
  verb: (target) => (target ? `Add these days to «${target.name}»` : 'Make the trip'),
};

export const DESTINATIONS: Readonly<Record<WiredTool, Destination>> = { develop, studio, roadtrip };

/** What a split made: the roll, and the project unless its clips would not come. */
export interface SplitLanded {
  roll: Landed;
  project: Landed | null;
  /** Why there is no project (no proxy came); the roll stands either way. */
  projectProblem: string | null;
  photos: number;
  videos: number;
}

/**
 * A mixed hand-off SPLIT (`canSplit`): the stills make or join the roll as
 * Develop always does, then the videos' proxies come into the Library and a
 * Studio project of their own is made under the roll's name. The roll goes
 * FIRST — it is quick and it is what the person chose; a project whose clips
 * will not come is said, never the end of the run.
 *
 * The roll claims the hand-off (the caller does it, or the open roll's intent
 * does, as without a split); the project is REGISTERED with the videos' ids,
 * so Winnow's *In Atelier* lists both documents under the folder. Kept where
 * the roll is when the instance keeps projects, else in this browser.
 */
export async function landSplit(
  input: LandingInput,
  opts: { name: string; keepOn: string; addToRoll: string | null },
): Promise<SplitLanded> {
  const all = await input.rows();
  const { photos, videos } = splitByKind(input.handoff);
  const photoInput: LandingInput = {
    ...input,
    handoff: photos,
    rows: async () => all.filter((r) => r.media_type !== 'video'),
  };
  const videoInput: LandingInput = {
    ...input,
    handoff: videos,
    rows: async () => all.filter((r) => r.media_type === 'video'),
  };
  input.progress('Making the roll…');
  const roll = opts.addToRoll
    ? await develop.addTo(photoInput, opts.addToRoll)
    : await develop.make(photoInput, opts.name, opts.keepOn);

  let project: Landed | null = null;
  let projectProblem: string | null = null;
  try {
    const keep = opts.keepOn !== DEFAULT_SOURCE_ID && studio.keptOn(opts.keepOn) ? opts.keepOn : DEFAULT_SOURCE_ID;
    project = await studio.make(videoInput, roll.name || opts.name, keep);
  } catch (err) {
    projectProblem = err instanceof Error ? err.message : String(err);
  }
  if (project && getWinnowConnection(input.source)?.capabilities?.handoffs?.register) {
    input.progress(`Telling ${input.source} about the project…`);
    const pointer = handoffTarget(studio.kind, project.id, project.name, project.route);
    // A refused register only costs the project's line in Winnow's band.
    if (pointer) {
      await input.client
        .registerDocument(
          videos.assets.map((a) => a.id),
          pointer,
          'studio',
        )
        .catch(() => undefined);
    }
  }
  return { roll, project, projectProblem, photos: photos.assets.length, videos: videos.assets.length };
}

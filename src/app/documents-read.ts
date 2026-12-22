/**
 * What the SHELL reads of the three document stores shared by the suite: the
 * home page's rows for the Studio, Trips and Develop, and the Sources
 * screen's count. Gathered here so the registry and Sources import it
 * DYNAMICALLY (`await import('./documents-read')`) and never statically: a
 * store pulls its whole document model onto whichever chunk imports it (the
 * migrations over every version reach the editors' own code), and that chunk
 * was the shell's first-paint one (audit PERF-04: 650 kB, 75 kB of it this).
 * A row shows a few documents at most, so it asks the store for those alone
 * (`lastRoll`, `lastTrip`, `lastProjects`: audit PERF-05 — `listRolls`
 * migrated every roll, each migration walking every picture's journal, to
 * show one). A tool that keeps its own store reads it in its own folder
 * (`tools/atlas/atlas-door.ts`…).
 */

import { getRollThumbs, lastRoll, listRolls } from '../shared/develop/roll-store';
import { rollProgress, type RollDoc } from '../shared/develop/roll-types';
import { doorPicture, type DoorFacts } from '../shared/lib/door-facts';
import { lastProjects, listProjects } from '../shared/projects/project-store';
import type { ProjectDoc } from '../shared/projects/project-types';
import { lastTrip, listTrips } from '../shared/roadtrip/trip-store';
import type { TripDoc } from '../shared/roadtrip/trip-types';
import { tripCoverage } from '../shared/roadtrip/trip-coverage';

/** The projects this browser touched last, by their previews, the newest the widest. */
export async function studioDoor(): Promise<DoorFacts | null> {
  const projects = await lastProjects(3);
  if (!projects.length) return null;
  const [last] = projects;
  const day = new Date(last.updatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return { line: `${last.name}, ${day}`, picture: doorPicture('row', projects.map((p) => p.thumbnail), true) };
}

/** The trip touched last, its days as a strip: at most 60 cells, so a year is bucketed and a fortnight is a day each. */
export async function tripsDoor(): Promise<DoorFacts | null> {
  const t = await lastTrip();
  if (!t) return null;
  const coverage = tripCoverage(t);
  const size = Math.max(1, Math.ceil(coverage.days.length / 60));
  const cells: number[] = [];
  for (let i = 0; i < coverage.days.length; i += size) {
    const slice = coverage.days.slice(i, i + size);
    cells.push(slice.some((d) => d.posts.length > 0) ? 1 : 0);
  }
  return {
    line: `${t.name}, ${coverage.toldDays}\u00a0of\u00a0${coverage.totalDays} days told`,
    picture: cells.length ? { kind: 'days', cells } : null,
  };
}

/** The roll touched last, its first pictures as a strip. */
export async function developDoor(): Promise<DoorFacts | null> {
  const r = await lastRoll();
  if (!r) return null;
  const ids = r.pictures.slice(0, 5).map((p) => p.id);
  const map = await getRollThumbs(ids);
  const { developed, total } = rollProgress(r);
  return {
    line: `${r.name}, ${total === 0 ? 'no pictures yet' : `${developed}\u00a0of\u00a0${total} developed`}`,
    picture: doorPicture('row', ids.map((id) => map.get(id) ?? null)),
  };
}

/** Every document of the three stores — what the Sources screen counts per source. */
export async function allDocuments(): Promise<{ projects: ProjectDoc[]; trips: TripDoc[]; rolls: RollDoc[] }> {
  const [projects, trips, rolls] = await Promise.all([listProjects(), listTrips(), listRolls()]);
  return { projects, trips, rolls };
}

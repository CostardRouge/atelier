/**
 * What the Sync door says and writes (`tools/develop/SyncDoor.tsx`, lab L3 of
 * the Develop pass, his yes of 2026-12-06): ONE sentence in three beats —
 * WHAT (the sections ticked), TO WHOM (one of four targets), the button.
 *
 * Two rules the nine older places did not share:
 *  - **The door never resets.** A ticked section with nothing set on the open
 *    picture is SKIPPED (`goingSections`), as ⌘V does; the sheet it replaces
 *    wrote it as shot onto the targets. Its tick stays for the next picture.
 *  - **A target is counted before it is written**: every row says how many
 *    pictures it reaches, and a target that reaches none cannot be chosen.
 *
 * *Same light* and *Same camera and lens* read what Winnow knows of a
 * picture's capture (`SyncFacts`, kept beside its culling); a picture with
 * no capture time or no named camera is never reached by them.
 *
 * Pure and DOM-free.
 */

import type { WinnowAssetRow } from '../sources/winnow/client';
import { lightOf, localWallMs, type Light } from '../sources/winnow/capture-moment';
import { CLIP_SECTIONS, PICTURE_SECTIONS, type PictureSection } from './picture-sections';

/** What the door needs of a picture's capture: its light, its day, its body and its lens. */
export interface SyncFacts {
  light: Light | null;
  /** The camera's own calendar day, `YYYY-MM-DD`. */
  day: string | null;
  camera: string | null;
  lens: string | null;
}

/** A Winnow row read for the door. */
export function syncFactsOf(row: WinnowAssetRow): SyncFacts {
  const wall = localWallMs(row);
  const name = (s: string | null | undefined) => s?.trim() || null;
  return {
    light: lightOf(row),
    day: wall === null ? null : new Date(wall).toISOString().slice(0, 10),
    camera: name(row.camera_model) ?? name(row.device),
    lens: name(row.lens),
  };
}

const LIGHT_WORDS: Readonly<Record<Light, string>> = {
  golden: 'golden hour',
  blue: 'blue hour',
  day: 'day',
  night: 'night',
};

export type SyncTargetId = 'others' | 'selection' | 'light' | 'gear';

export interface SyncTarget {
  id: SyncTargetId;
  label: string;
  /** What it matches on, in a few words — the light's name, the body and lens. */
  tag: string;
  /** The pictures it reaches, the open one never among them. */
  ids: string[];
}

const same = (a: string | null, b: string | null) => (a ?? '').toLowerCase() === (b ?? '').toLowerCase();

/**
 * The four targets, in the door's order. `others` is what the band shows
 * beside the open picture (never an ignored one — the host's list);
 * `selection` what is marked there. The two capture targets are cut from
 * `others`, so they follow the band's filter too.
 */
export function syncTargets(input: {
  openId: string;
  others: readonly string[];
  selection: readonly string[];
  facts: ReadonlyMap<string, SyncFacts>;
}): SyncTarget[] {
  const { openId, others, selection, facts } = input;
  const here = facts.get(openId) ?? null;
  const light = here?.light && here.day ? here : null;
  const gear = here?.camera ? here : null;
  return [
    { id: 'others', label: 'All others shown', tag: '', ids: others.filter((id) => id !== openId) },
    { id: 'selection', label: 'The selection', tag: '', ids: selection.filter((id) => id !== openId) },
    {
      id: 'light',
      label: 'Same light',
      tag: light ? LIGHT_WORDS[light.light!] : '',
      ids: light
        ? others.filter((id) => {
            const f = facts.get(id);
            return id !== openId && !!f && f.light === light.light && f.day === light.day;
          })
        : [],
    },
    {
      id: 'gear',
      label: 'Same camera and lens',
      tag: gear ? [gear.camera, gear.lens].filter(Boolean).join(' · ') : '',
      ids: gear
        ? others.filter((id) => {
            const f = facts.get(id);
            return id !== openId && !!f && !!f.camera && same(f.camera, gear.camera) && same(f.lens, gear.lens);
          })
        : [],
    },
  ];
}

/** Where the door opens: on the selection when there is one, else on every other picture shown. */
export function defaultSyncTarget(targets: readonly SyncTarget[]): SyncTargetId {
  return (targets.find((t) => t.id === 'selection')?.ids.length ?? 0) > 0 ? 'selection' : 'others';
}

/** What really goes: the ticked sections that hold something on the open picture, in the sections' own order. */
export function goingSections(ticked: readonly PictureSection[], edited: ReadonlySet<PictureSection>): PictureSection[] {
  return PICTURE_SECTIONS.map((s) => s.id).filter((id) => ticked.includes(id) && edited.has(id));
}

const label = (id: PictureSection) => PICTURE_SECTIONS.find((s) => s.id === id)?.label ?? id;

/** Sections as the door names them: «Develop · Look». */
export function sectionWords(sections: readonly PictureSection[]): string {
  return sections.map(label).join(' · ');
}

/**
 * The line over the button: what goes, to how many — and, when clips are
 * among them and something goes that a clip cannot take, what they take.
 */
export function syncSummary(going: readonly PictureSection[], count: number, clips: number): string {
  if (going.length === 0) return 'Nothing ticked is set on this picture';
  const base = `${sectionWords(going)} → ${count} picture${count === 1 ? '' : 's'}`;
  if (clips === 0 || going.every((id) => CLIP_SECTIONS.includes(id))) return base;
  const taken = going.filter((id) => CLIP_SECTIONS.includes(id));
  return `${base} · ${clips} clip${clips === 1 ? '' : 's'} take${clips === 1 ? 's' : ''} ${taken.length ? `${sectionWords(taken).replace(/ · /g, ', ')} only` : 'nothing of it'}`;
}

/** The button's words. */
export function syncButton(going: readonly PictureSection[], count: number): string {
  if (going.length === 0 || count === 0) return 'Nothing to sync';
  return `Sync ${count} picture${count === 1 ? '' : 's'}`;
}

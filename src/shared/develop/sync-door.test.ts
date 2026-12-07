import { describe, expect, it } from 'vitest';
import type { PictureSection } from './picture-sections';
import { defaultSyncTarget, goingSections, sectionWords, syncButton, syncSummary, syncTargets, type SyncFacts } from './sync-door';

const facts = (over: Partial<SyncFacts>): SyncFacts => ({ light: null, day: null, camera: null, lens: null, ...over });
const golden = facts({ light: 'golden', day: '2026-07-02', camera: 'ILCE-7CM2', lens: 'FE 35mm F1.8' });

const world = new Map<string, SyncFacts>([
  ['open', golden],
  ['a', golden],
  ['b', facts({ light: 'day', day: '2026-07-02', camera: 'ILCE-7CM2', lens: 'FE 35mm F1.8' })],
  ['c', facts({ light: 'golden', day: '2026-07-03', camera: 'ilce-7cm2', lens: 'fe 35mm f1.8' })],
  ['d', facts({ light: 'golden', day: '2026-07-02', camera: 'FC8482', lens: null })],
]);
const others = ['a', 'b', 'c', 'd', 'e'];

describe('the four targets', () => {
  const targets = syncTargets({ openId: 'open', others, selection: ['b', 'open', 'e'], facts: world });
  const of = (id: string) => targets.find((t) => t.id === id)!;

  it('are All others, The selection, Same light, Same camera and lens — in that order', () => {
    expect(targets.map((t) => t.label)).toEqual(['All others shown', 'The selection', 'Same light', 'Same camera and lens']);
  });

  it('never reach the open picture', () => {
    for (const t of targets) expect(t.ids).not.toContain('open');
    expect(of('selection').ids).toEqual(['b', 'e']);
    expect(of('others').ids).toEqual(others);
  });

  it('same light is the same light on the same day', () => {
    expect(of('light').ids).toEqual(['a', 'd']);
    expect(of('light').tag).toBe('golden hour');
  });

  it('same camera and lens ignores case, and a picture with no named camera', () => {
    expect(of('gear').ids).toEqual(['a', 'b', 'c']);
    expect(of('gear').tag).toBe('ILCE-7CM2 · FE 35mm F1.8');
  });

  it('reach nobody from a picture whose capture is not known', () => {
    const blind = syncTargets({ openId: 'e', others: ['open', 'a'], selection: [], facts: world });
    expect(blind.find((t) => t.id === 'light')!.ids).toEqual([]);
    expect(blind.find((t) => t.id === 'gear')!.ids).toEqual([]);
    expect(blind.find((t) => t.id === 'light')!.tag).toBe('');
  });

  it('never reach a picture with no capture time by its light', () => {
    const t = syncTargets({ openId: 'open', others: ['a', 'e'], selection: [], facts: world });
    expect(t.find((x) => x.id === 'light')!.ids).toEqual(['a']);
  });

  it('open on the selection when there is one, else on the others', () => {
    expect(defaultSyncTarget(targets)).toBe('selection');
    expect(defaultSyncTarget(syncTargets({ openId: 'open', others, selection: [], facts: world }))).toBe('others');
    expect(defaultSyncTarget(syncTargets({ openId: 'open', others, selection: ['open'], facts: world }))).toBe('others');
  });
});

describe('what goes', () => {
  const edited = new Set<PictureSection>(['develop', 'look', 'crop', 'detail']);

  it('is what is ticked AND set here, in the sections’ order — a ticked empty section is skipped', () => {
    expect(goingSections(['lens', 'detail', 'develop', 'look'], edited)).toEqual(['develop', 'look', 'detail']);
    expect(goingSections(['border', 'lens', 'repair'], edited)).toEqual([]);
  });

  it('is said in one line with its count', () => {
    expect(sectionWords(['develop', 'look'])).toBe('Develop · Look');
    expect(syncSummary(['develop', 'look'], 12, 0)).toBe('Develop · Look → 12 pictures');
    expect(syncSummary(['develop'], 1, 0)).toBe('Develop → 1 picture');
    expect(syncSummary([], 12, 0)).toBe('Nothing ticked is set on this picture');
  });

  it('says what the clips among the targets take, only when something goes that they cannot', () => {
    expect(syncSummary(['develop', 'look', 'detail'], 37, 3)).toBe('Develop · Look · Detail → 37 pictures · 3 clips take Develop, Look only');
    expect(syncSummary(['develop', 'look'], 37, 3)).toBe('Develop · Look → 37 pictures');
    expect(syncSummary(['detail'], 5, 1)).toBe('Detail → 5 pictures · 1 clip takes nothing of it');
  });

  it('names the button', () => {
    expect(syncButton(['develop'], 12)).toBe('Sync 12 pictures');
    expect(syncButton(['develop'], 1)).toBe('Sync 1 picture');
    expect(syncButton([], 12)).toBe('Nothing to sync');
    expect(syncButton(['develop'], 0)).toBe('Nothing to sync');
  });
});

import { describe, expect, it } from 'vitest';
import { DEFAULT_DEVELOP } from './develop';
import { DEFAULT_FRAMING } from '../media/framing';
import { DEFAULT_KEYSTONE } from '../render/geometry';
import { DEFAULT_LENS } from '../render/lens';
import { DEFAULT_DETAIL } from '../render/detail';
import { createLayer } from './layer';
import {
  DEFAULT_ROLL_EXPORT,
  ROLL_DOC_VERSION,
  addPictures,
  addVariant,
  pictureLabel,
  variantFolder,
  createRollDoc,
  migrateRollDoc,
  movePicture,
  movePicturesTo,
  rollSortedBy,
  sortRoll,
  copyBorderTo,
  copyCropTo,
  copyStraightenTo,
  copyGradeTo,
  delivers,
  isClipPicture,
  isEdited,
  isIgnored,
  matchesDeliveryFilter,
  patchPicture,
  setDelivery,
  setLeaving,
  setPictureWords,
  toggledDelivery,
  pictureEdits,
  readRollDoc,
  readRollExport,
  readRollGrade,
  removePictures,
  rollProgress,
  sameMediaRef,
  type RollDoc,
} from './roll-types';

const ref = (name: string, extra: Record<string, unknown> = {}) => ({ name, size: 100, lastModified: 1, ...extra });
let n = 0;
const ids = () => `p${++n}`;

function roll(names: string[]): RollDoc {
  n = 0;
  return addPictures(createRollDoc('Iceland — day 3', 'local', 1000, 'r1'), names.map((x) => ref(x)), 2000, ids);
}

describe('createRollDoc', () => {
  it('starts empty, on its source, with the default export and no look', () => {
    const doc = createRollDoc('  Sony tests ', 'winnow.example', 5, 'r9');
    expect(doc).toEqual({
      id: 'r9',
      version: ROLL_DOC_VERSION,
      name: 'Sony tests',
      sourceId: 'winnow.example',
      createdAt: 5,
      updatedAt: 5,
      pictures: [],
      export: { ...DEFAULT_ROLL_EXPORT },
      // Every picture opens where it opens until the roll is given a choice.
      opensOn: null,
    });
  });
});

describe('copyGradeTo', () => {
  const look = { layers: [], output: 'rec709-to-srgb' as const, film: null };
  it('writes one look onto the pictures named, each as its own copy, and nothing else', () => {
    const doc = patchPicture(roll(['a.jpg', 'b.jpg', 'c.jpg']), 'p1', { develop: { ...DEFAULT_DEVELOP, exposure: 1 } }, 3000);
    const next = copyGradeTo(doc, ['p1', 'p2'], look, 4000);
    expect(next.pictures.map((p) => p.grade?.output ?? null)).toEqual(['rec709-to-srgb', 'rec709-to-srgb', null]);
    expect(next.pictures[0].grade).not.toBe(look);
    expect(next.pictures[0].develop?.exposure).toBe(1);
    expect(next.updatedAt).toBe(4000);
  });

  it('takes a look off with null, and returns the same roll when nothing changes', () => {
    const dressed = copyGradeTo(roll(['a.jpg', 'b.jpg']), ['p1', 'p2'], look, 3000);
    expect(copyGradeTo(dressed, ['p1'], { ...look }, 5000)).toBe(dressed);
    expect(copyGradeTo(dressed, ['p1'], null, 5000).pictures.map((p) => p.grade ?? null)).toEqual([null, look]);
  });
});

describe('addPictures', () => {
  it('appends each picture once, in order, as shot and uncropped', () => {
    const doc = roll(['a.jpg', 'b.jpg']);
    expect(doc.pictures.map((p) => [p.id, p.ref.name, p.develop, p.framing, p.aspect])).toEqual([
      ['p1', 'a.jpg', null, null, 'original'],
      ['p2', 'b.jpg', null, null, 'original'],
    ]);
    expect(doc.updatedAt).toBe(2000);
  });

  it('never adds a picture already on the roll, however it is named', () => {
    const doc = addPictures(
      createRollDoc('x', 'local', 0, 'r'),
      [ref('A.JPG', { hash: 'h1' }), ref('renamed.jpg', { hash: 'h1' }), ref('a.jpg', { hash: 'h1' })],
      1,
      ids,
    );
    expect(doc.pictures).toHaveLength(1);
    const same = addPictures(doc, [ref('a.jpg', { hash: 'h1' })], 2, ids);
    expect(same).toBe(doc);
  });

  it('tells pictures apart by source id first, then by content, then by name and size', () => {
    expect(sameMediaRef(ref('a', { assetId: 'w/1' }), ref('b', { assetId: 'w/1' }))).toBe(true);
    expect(sameMediaRef(ref('a', { assetId: 'w/1' }), ref('a', { assetId: 'w/2' }))).toBe(false);
    expect(sameMediaRef(ref('a', { hash: 'h' }), ref('b', { hash: 'h' }))).toBe(true);
    expect(sameMediaRef(ref('IMG.JPG'), ref('img.jpg'))).toBe(true);
    expect(sameMediaRef(ref('img.jpg'), { ...ref('img.jpg'), size: 101 })).toBe(false);
  });
});

describe('editing the strip', () => {
  it('moves one picture, clamping the target', () => {
    const doc = roll(['a', 'b', 'c']);
    expect(movePicture(doc, 0, 2, 3).pictures.map((p) => p.ref.name)).toEqual(['b', 'c', 'a']);
    expect(movePicture(doc, 2, -5, 3).pictures.map((p) => p.ref.name)).toEqual(['c', 'a', 'b']);
    expect(movePicture(doc, 1, 1, 3)).toBe(doc);
    expect(movePicture(doc, 9, 0, 3)).toBe(doc);
  });

  it('moves several pictures together, in their roll order, beside a picture that stays', () => {
    const doc = roll(['a', 'b', 'c', 'd', 'e']);
    const names = (r: RollDoc) => r.pictures.map((p) => p.ref.name).join('');
    // Grabbed in any order, they land in the order they held.
    expect(names(movePicturesTo(doc, ['p4', 'p2'], { before: 'p1' }, 3))).toBe('bdace');
    expect(names(movePicturesTo(doc, ['p1', 'p3'], { after: 'p5' }, 3))).toBe('bdeac');
    expect(names(movePicturesTo(doc, ['p5'], 'start', 3))).toBe('eabcd');
    expect(names(movePicturesTo(doc, ['p1'], 'end', 3))).toBe('bcdea');
    expect(movePicturesTo(doc, ['p1', 'p2'], { before: 'p3' }, 3)).toBe(doc);
    expect(movePicturesTo(doc, ['p2'], { before: 'p2' }, 3)).toBe(doc);
    expect(movePicturesTo(doc, ['p2'], { before: 'nope' }, 3)).toBe(doc);
    expect(movePicturesTo(doc, ['nope'], 'start', 3)).toBe(doc);
    expect(movePicturesTo(doc, ['p3'], 'start', 3).updatedAt).toBe(3);
  });

  it('sorts the roll by name naturally, by date, or turns it round — each family kept together', () => {
    n = 0;
    const doc = addPictures(
      createRollDoc('r', 'local', 1, 'r1'),
      [ref('DJI_0010.JPG', { lastModified: 30 }), ref('DJI_0009.JPG', { lastModified: 50 }), ref('dji_0100.jpg', { lastModified: 10 })],
      2,
      ids,
    );
    // A variant of the first file, made after it.
    const withVariant = addVariant(doc, 'p1', 'fresh', 'v1', 3);
    const names = (r: RollDoc) => r.pictures.map((p) => `${p.ref.name}${p.variant ? `#${p.variant}` : ''}`);
    expect(names(sortRoll(withVariant, 'name', 4))).toEqual(['DJI_0009.JPG', 'DJI_0010.JPG', 'DJI_0010.JPG#2', 'dji_0100.jpg']);
    expect(names(sortRoll(withVariant, 'date', 4))).toEqual(['dji_0100.jpg', 'DJI_0010.JPG', 'DJI_0010.JPG#2', 'DJI_0009.JPG']);
    expect(names(sortRoll(withVariant, 'reverse', 4))).toEqual(['dji_0100.jpg', 'DJI_0009.JPG', 'DJI_0010.JPG', 'DJI_0010.JPG#2']);
    const byName = sortRoll(withVariant, 'name', 4);
    expect(sortRoll(byName, 'name', 5)).toBe(byName);
    expect(rollSortedBy(byName.pictures, 'name')).toBe(true);
    expect(rollSortedBy(byName.pictures, 'date')).toBe(false);
    expect(rollSortedBy(byName.pictures, 'reverse')).toBe(false);
    expect(rollSortedBy(roll(['a']).pictures, 'reverse')).toBe(true);
  });

  it('removes pictures by id, and hands back the same roll when none match', () => {
    const doc = roll(['a', 'b', 'c']);
    expect(removePictures(doc, ['p1', 'p3'], 3).pictures.map((p) => p.id)).toEqual(['p2']);
    expect(removePictures(doc, ['nope'], 3)).toBe(doc);
  });

  it('patches one picture and never its id or ref', () => {
    const doc = roll(['a', 'b']);
    const lifted = { ...DEFAULT_DEVELOP, exposure: 0.5 };
    const next = patchPicture(doc, 'p2', { develop: lifted, aspect: '4:5' }, 9);
    expect(next.pictures[1]).toMatchObject({ id: 'p2', ref: { name: 'b' }, develop: lifted, aspect: '4:5' });
    expect(next.pictures[0]).toBe(doc.pictures[0]);
    expect(patchPicture(doc, 'nope', { aspect: '1:1' }, 9)).toBe(doc);
  });

  it('copies a crop onto other pictures, each its own copy, an untouched framing as null', () => {
    const doc = roll(['a', 'b', 'c']);
    const framing = { ...DEFAULT_FRAMING, scale: 1.5, rotation: 90, flipX: true, x: 0.2 };
    const next = copyCropTo(doc, ['p2', 'p3'], { aspect: '4:5', framing }, 9);
    expect(next.pictures[0]).toBe(doc.pictures[0]);
    expect(next.pictures[1]).toMatchObject({ aspect: '4:5', framing });
    expect(next.pictures[1].framing).not.toBe(next.pictures[2].framing);
    expect(next.pictures[1].framing).not.toBe(framing);
    expect(next.updatedAt).toBe(9);
    const plain = copyCropTo(next, ['p2'], { aspect: 'original', framing: { ...DEFAULT_FRAMING } }, 10);
    expect(plain.pictures[1]).toMatchObject({ aspect: 'original', framing: null });
    expect(copyCropTo(doc, ['nope'], { aspect: '1:1', framing: null }, 9)).toBe(doc);
  });

  it('copies the straighten alone, each picture keeping its own turn, flips, format and zone', () => {
    let doc = roll(['a', 'b', 'c']);
    doc = patchPicture(doc, 'p2', { aspect: '4:5', framing: { ...DEFAULT_FRAMING, scale: 1.4, x: 0.1, rotation: 90, flipX: true } }, 5);
    const next = copyStraightenTo(doc, ['p2', 'p3'], -2.5, 9);
    expect(next.pictures[0]).toBe(doc.pictures[0]);
    expect(next.pictures[1]).toMatchObject({ aspect: '4:5', framing: { scale: 1.4, x: 0.1, rotation: 87.5, flipX: true } });
    expect(next.pictures[2].framing).toMatchObject({ scale: 1, x: 0, y: 0, rotation: -2.5 });
    expect(next.updatedAt).toBe(9);
    // Back to level: a picture with nothing else on it stores no framing.
    const level = copyStraightenTo(next, ['p3'], 0, 10);
    expect(level.pictures[2].framing).toBeNull();
    // The same angle again changes nothing, and says so by identity.
    expect(copyStraightenTo(next, ['p2', 'p3'], -2.5, 11)).toBe(next);
  });

  it('copies a border onto other pictures and leaves their crops alone', () => {
    let doc = roll(['a', 'b', 'c']);
    doc = patchPicture(doc, 'p2', { aspect: '1:1', framing: { ...DEFAULT_FRAMING, scale: 2 } }, 5);
    const border = { aspect: '4:5', fill: 'blur', margin: { x: 0.1, y: 0.02 } };
    const next = copyBorderTo(doc, ['p2', 'p3'], border, 9);
    expect(next.pictures[0]).toBe(doc.pictures[0]);
    expect(next.pictures[1]).toMatchObject({ aspect: '1:1', framing: { scale: 2 }, border });
    expect(next.pictures[1].border).not.toBe(border);
    expect(next.pictures[1].border!.margin).not.toBe(next.pictures[2].border!.margin);
    // Taking it off, and a copy that changes nothing, which returns the roll itself.
    expect(copyBorderTo(next, ['p2'], null, 10).pictures[1].border).toBeNull();
    expect(copyBorderTo(next, ['p2', 'p3'], { ...border, margin: { ...border.margin } }, 11)).toBe(next);
  });

  it('reads a border, and a v1 Whole framing that is exactly one as one', () => {
    const raw = {
      id: 'r',
      pictures: [
        { id: 'a', ref: ref('a'), aspect: '4:5', framing: { ...DEFAULT_FRAMING, fit: 'contain' } },
        { id: 'b', ref: ref('b'), aspect: '4:5', framing: { ...DEFAULT_FRAMING, fit: 'contain', rotation: 90 } },
        { id: 'c', ref: ref('c'), border: { aspect: null, fill: '#ffffff', margin: { x: 0.1, y: 0.1 } } },
      ],
    };
    const doc = readRollDoc(raw)!;
    expect(doc.version).toBe(ROLL_DOC_VERSION);
    expect(doc.pictures[0]).toMatchObject({
      aspect: 'original',
      framing: null,
      border: { aspect: '4:5', fill: '#000000', margin: { x: 0, y: 0 } },
    });
    // A quarter-turned Whole is not a border without the picture's size: it stays contain.
    expect(doc.pictures[1]).toMatchObject({ aspect: '4:5', framing: { fit: 'contain', rotation: 90 }, border: null });
    expect(doc.pictures[2].border).toEqual({ aspect: null, fill: '#ffffff', margin: { x: 0.1, y: 0.1 } });
    // Reading it again changes nothing.
    expect(readRollDoc(doc)).toEqual({ ...doc, updatedAt: doc.updatedAt, createdAt: doc.createdAt });
  });

  it('counts a picture as developed when it has a develop, a look or a crop', () => {
    let doc = roll(['a', 'b', 'c', 'd', 'e']);
    doc = patchPicture(doc, 'p5', { grade: { layers: [], output: 'rec709-to-srgb', film: null } });
    doc = patchPicture(doc, 'p1', { develop: { ...DEFAULT_DEVELOP, contrast: 10 } });
    doc = patchPicture(doc, 'p3', { framing: { ...DEFAULT_FRAMING, scale: 1.4 } });
    // A shape alone is a crop: a free zone drawn with the corners pans nothing.
    doc = patchPicture(doc, 'p4', { aspect: 'free:1.5' });
    expect(rollProgress(doc)).toEqual({ total: 5, developed: 4, ignored: 0 });
    // An ignored picture is out of both numbers, and counted apart.
    expect(rollProgress(setDelivery(doc, ['p1', 'p2'], 'ignore'))).toEqual({ total: 3, developed: 3, ignored: 2 });
  });
});

describe('pictureEdits — the one answer to “is it edited?”', () => {
  it('names every kind of edit, and nothing on a picture as it came', () => {
    const doc = roll(['a']);
    const bare = doc.pictures[0];
    expect(pictureEdits(bare)).toEqual([]);
    expect(isEdited(bare)).toBe(false);
    const all = {
      ...bare,
      develop: { ...DEFAULT_DEVELOP, exposure: 1 },
      grade: { layers: [], output: 'rec709-to-srgb' as const, film: null },
      aspect: '4:5',
      border: { aspect: null, fill: '#ffffff', margin: { x: 0.1, y: 0.1 } },
      keystone: { ...DEFAULT_KEYSTONE, vertical: 20 },
      lens: { ...DEFAULT_LENS, distortion: 10 },
      detail: { ...DEFAULT_DETAIL, sharpen: 40 },
      repair: [{ id: 'h1', kind: 'heal' as const, x: 0.5, y: 0.5, radius: 0.02, feather: 0.5, dx: 0.05, dy: 0 }],
      layers: [createLayer('radial', 'l1')],
    };
    expect(pictureEdits(all as RollDoc['pictures'][number])).toEqual([
      'develop', 'look', 'crop', 'border', 'perspective', 'lens', 'detail', 'repair', 'layers',
    ]);
  });

  it('does not count a value dragged back to its default, nor which file the picture is developed from', () => {
    const bare = roll(['a']).pictures[0];
    expect(
      isEdited({
        ...bare,
        develop: { ...DEFAULT_DEVELOP },
        framing: { ...DEFAULT_FRAMING },
        keystone: { ...DEFAULT_KEYSTONE },
        lens: { ...DEFAULT_LENS },
        detail: { ...DEFAULT_DETAIL },
        rendition: 'delivered:a.JPG',
      }),
    ).toBe(false);
  });
});

describe('delivery — which pictures leave', () => {
  const edited = () => patchPicture(roll(['a', 'b']), 'p1', { develop: { ...DEFAULT_DEVELOP, exposure: 1 } });

  it('leaves when edited by default, and the author’s call wins', () => {
    const doc = edited();
    expect(doc.pictures.map(delivers)).toEqual([true, false]);
    const flipped = setDelivery(setDelivery(doc, ['p1'], 'no'), ['p2'], 'yes');
    expect(flipped.pictures.map(delivers)).toEqual([false, true]);
    const gone = setDelivery(doc, ['p1'], 'ignore');
    expect(delivers(gone.pictures[0])).toBe(false);
    expect(isIgnored(gone.pictures[0])).toBe(true);
  });

  it('toggles to the other answer, stored as auto when the rule already says it', () => {
    const [ed, bare] = edited().pictures;
    // Edited → hold (pinned); held edited → back to the rule.
    expect(toggledDelivery(ed)).toBe('no');
    expect(toggledDelivery({ ...ed, deliver: 'no' })).toBe('auto');
    // Bare → send (pinned); sent bare → back to the rule.
    expect(toggledDelivery(bare)).toBe('yes');
    expect(toggledDelivery({ ...bare, deliver: 'yes' })).toBe('auto');
    // Ignored → back into the work on the rule.
    expect(toggledDelivery({ ...ed, deliver: 'ignore' })).toBe('auto');
  });

  it('ticks and unticks a set, pinning only what the rule would answer otherwise', () => {
    // p1 edited, p2 bare, p3 bare and ignored.
    const doc = setDelivery(
      patchPicture(roll(['a', 'b', 'c']), 'p1', { develop: { ...DEFAULT_DEVELOP, exposure: 1 } }),
      ['p3'],
      'ignore',
    );
    const all = setLeaving(doc, ['p1', 'p2', 'p3'], true, 5);
    expect(all.pictures.map((p) => p.deliver ?? 'auto')).toEqual(['auto', 'yes', 'ignore']);
    expect(all.pictures.map(delivers)).toEqual([true, true, false]);
    const none = setLeaving(all, ['p1', 'p2', 'p3'], false, 6);
    expect(none.pictures.map((p) => p.deliver ?? 'auto')).toEqual(['no', 'auto', 'ignore']);
    // Nothing to change: the same roll back.
    expect(setLeaving(all, ['p1', 'p2'], true)).toBe(all);
  });

  it('filters the table, leaving an ignored picture to its own group', () => {
    const doc = setDelivery(setDelivery(roll(['a', 'b', 'c']), ['p2'], 'yes'), ['p3'], 'ignore');
    const withEdit = patchPicture(doc, 'p1', { develop: { ...DEFAULT_DEVELOP, exposure: 1 } });
    const ids = (f: Parameters<typeof matchesDeliveryFilter>[1]) =>
      withEdit.pictures.filter((p) => matchesDeliveryFilter(p, f)).map((p) => p.id);
    expect(ids('all')).toEqual(['p1', 'p2']);
    expect(ids('edited')).toEqual(['p1']);
    expect(ids('leaving')).toEqual(['p1', 'p2']);
    expect(ids('held')).toEqual([]);
  });

  it('writes a state onto several pictures, the same roll when nothing changes', () => {
    const doc = roll(['a', 'b']);
    expect(setDelivery(doc, ['p1'], 'auto')).toBe(doc);
    expect(setDelivery(doc, ['p1', 'p2'], 'ignore', 9).pictures.map((p) => p.deliver)).toEqual(['ignore', 'ignore']);
  });

  it('reads an absent or unknown state as auto, and is never an edit', () => {
    const doc = readRollDoc({ id: 'r', pictures: [{ id: 'a', ref: ref('a.jpg') }, { id: 'b', ref: ref('b.jpg'), deliver: 'maybe' }, { id: 'c', ref: ref('c.jpg'), deliver: 'ignore' }] })!;
    expect(doc.pictures.map((p) => p.deliver)).toEqual(['auto', 'auto', 'ignore']);
    expect(isEdited(doc.pictures[2])).toBe(false);
  });
});

describe('reading a stored roll', () => {
  it('refuses what is not a roll', () => {
    expect(readRollDoc(null)).toBeNull();
    expect(readRollDoc({ id: 'r', pictures: 'many' })).toBeNull();
    expect(readRollDoc({ pictures: [] })).toBeNull();
  });

  it('drops pictures that name nothing and repeats of one id, and normalises the rest', () => {
    const doc = readRollDoc(
      {
        id: 'r',
        name: 'Stored',
        sourceId: 'winnow.example',
        pictures: [
          { id: 'p1', ref: ref('a.jpg'), develop: { exposure: 0 }, framing: { ...DEFAULT_FRAMING }, aspect: 'wide' },
          { id: 'p1', ref: ref('b.jpg') },
          { id: 'p2', ref: { size: 3 } },
          { id: 'p3', ref: ref('c.jpg', { hash: 'h', junk: true }), develop: { exposure: 1 }, framing: { scale: 2 }, aspect: '4:5' },
        ],
        grade: { layers: [], output: 'none' },
        export: { longEdge: 99999, quality: 3, originals: 'maybe' },
        future: 'ignored',
      },
      'local',
    )!;
    expect(doc.pictures.map((p) => p.id)).toEqual(['p1', 'p3']);
    // An as-shot develop and an untouched framing are stored as nothing — one spelling each.
    expect(doc.pictures[0]).toMatchObject({ develop: null, framing: null, aspect: 'original' });
    expect(doc.pictures[1].ref).toEqual({ name: 'c.jpg', size: 100, lastModified: 1, hash: 'h' });
    expect(doc.pictures[1].develop?.exposure).toBe(1);
    expect(doc.pictures[1].framing?.scale).toBe(2);
    expect(doc.pictures.map((p) => p.grade)).toEqual([null, null]);
    // `originals`, written by v1–v3, is left behind: which pixels is the picture's own (v4).
    // v5's one long edge and quality become the one target (v6), through their limits.
    expect(doc.export).toEqual({
      targets: [{ name: '', size: { mode: 'long', value: 16384 }, format: 'jpeg', quality: 1, sharpen: 'off', watermark: false }],
      replace: false,
      hdr: false,
      hdrStops: 2,
      space: 'srgb',
      metadata: DEFAULT_ROLL_EXPORT.metadata,
      watermark: DEFAULT_ROLL_EXPORT.watermark,
      timelapse: DEFAULT_ROLL_EXPORT.timelapse,
    });
    expect(doc.sourceId).toBe('winnow.example');
    expect('future' in doc).toBe(false);
  });

  it('hands a pre-v5 roll’s one look to every picture, and never a v5 roll’s stray key', () => {
    const look = { layers: [{ id: 'l', source: 'builtin:x', intensity: 0.5 }], output: 'rec709-to-srgb' };
    const old = readRollDoc({
      id: 'r',
      version: 4,
      pictures: [{ id: 'a', ref: ref('a.jpg') }, { id: 'b', ref: ref('b.jpg') }],
      grade: look,
    })!;
    expect(old.version).toBe(ROLL_DOC_VERSION);
    expect(old.pictures.map((p) => p.grade?.layers[0]?.source)).toEqual(['builtin:x', 'builtin:x']);
    // Each its own copy: dressing one never dresses the other.
    expect(old.pictures[0].grade).not.toBe(old.pictures[1].grade);
    expect('grade' in old).toBe(false);
    // Idempotent: reading the migrated roll again changes nothing.
    expect(readRollDoc(JSON.parse(JSON.stringify(old)))).toEqual({ ...old, updatedAt: old.updatedAt, createdAt: old.createdAt });

    const bare = readRollDoc({
      id: 'r',
      version: 5,
      pictures: [{ id: 'a', ref: ref('a.jpg'), grade: null }, { id: 'b', ref: ref('b.jpg'), grade: look }],
      grade: look,
    })!;
    expect(bare.pictures.map((p) => p.grade?.output ?? null)).toEqual([null, 'rec709-to-srgb']);
  });

  it('keeps a look with layers or a transform, and reads its layers safely', () => {
    // Strength is capped where every other reader caps it (3, over-applied), never at 1.
    expect(readRollGrade({ layers: [{ id: 'l', source: 'builtin:x', intensity: 7 }], output: 'bogus' })).toEqual({
      layers: [{ id: 'l', source: 'builtin:x', name: 'l', customText: null, intensity: 3, enabled: true }],
      output: 'none',
      film: null,
    });
    expect(readRollGrade({ layers: [{ id: 'l', source: 'builtin:x', intensity: 1.5 }], output: 'none' })?.layers[0].intensity).toBe(1.5);
    expect(readRollGrade({ layers: [{ nope: 1 }], output: 'rec709-to-srgb' })).toEqual({ layers: [], output: 'rec709-to-srgb', film: null });
    // A TEXTURE alone is a look: grain with no LUT is what a stock's texture half is for.
    const grainy = readRollGrade({ layers: [], output: 'none', film: { grain: 0.5 } });
    expect(grainy?.film?.grain).toBe(0.5);
    expect(readRollGrade({ layers: [], output: 'none', film: 'nope' })).toBeNull();
  });

  it('reads the export through its limits, and the source size as null', () => {
    expect(readRollExport({ longEdge: 1920.4, quality: 0.8, originals: 'proxies', replace: true })).toEqual({
      targets: [{ name: '', size: { mode: 'long', value: 1920 }, format: 'jpeg', quality: 0.8, sharpen: 'off', watermark: false }],
      replace: true,
      hdr: false,
      hdrStops: 2,
      space: 'srgb',
      metadata: DEFAULT_ROLL_EXPORT.metadata,
      watermark: DEFAULT_ROLL_EXPORT.watermark,
      timelapse: DEFAULT_ROLL_EXPORT.timelapse,
    });
    // v7: the making-of's options ride the export, read through their limits.
    expect(readRollExport({ timelapse: { format: '1:1', seconds: 999, beat: 120, hook: 'nope', words: { how: 'Comment ?' } } }).timelapse).toMatchObject({
      format: '1:1',
      seconds: 120,
      beat: 120,
      hook: { figure: 'cut', order: 'after-first', seconds: null, bounces: 0 },
      words: { how: 'Comment ?', after: 'This is the after.' },
    });
    // The HDR delivery: off unless said, its reach clamped to the stops a RAW keeps.
    expect(readRollExport({ hdr: true, hdrStops: 9.6 })).toMatchObject({ hdr: true, hdrStops: 4 });
    expect(readRollExport({ hdr: 'yes', hdrStops: 0 })).toMatchObject({ hdr: false, hdrStops: 1 });
    // The colour space: sRGB unless the roll says Display P3 in so many letters.
    expect(readRollExport({ space: 'p3' }).space).toBe('p3');
    expect(readRollExport({ space: 'adobe' }).space).toBe('srgb');
    expect(readRollExport({}).space).toBe('srgb');
    expect(readRollExport({ longEdge: null })).toEqual({ ...DEFAULT_ROLL_EXPORT });
    expect(readRollExport('junk')).toEqual({ ...DEFAULT_ROLL_EXPORT });
    // M3: what leaves is read group by group, a roll written before it as All.
    expect(readRollExport({ metadata: { position: false } }).metadata).toEqual({ ...DEFAULT_ROLL_EXPORT.metadata, position: false });
    // A roll written before the choice existed keeps what is in its folder.
    expect(readRollExport({ quality: 0.9 }).replace).toBe(false);
    expect(readRollExport({ replace: 'yes' }).replace).toBe(false);
  });

  it('reads the rendition a picture is developed from, and nothing as null', () => {
    const doc = readRollDoc({
      id: 'r',
      pictures: [
        { id: 'p1', ref: ref('a.jpg'), rendition: 'delivered:dji_0101.jpg' },
        { id: 'p2', ref: ref('b.jpg'), rendition: '' },
        { id: 'p3', ref: ref('c.jpg') },
      ],
    })!;
    expect(doc.pictures.map((p) => p.rendition)).toEqual(['delivered:dji_0101.jpg', null, null]);
    expect(patchPicture(doc, 'p3', { rendition: 'proxy' }).pictures[2].rendition).toBe('proxy');
  });

  it('migrates a stored roll onto the current shape without changing what it holds', () => {
    const doc = patchPicture(roll(['a', 'b']), 'p1', { develop: { ...DEFAULT_DEVELOP, blacks: -8 } }, 3000);
    expect(migrateRollDoc(doc)).toEqual(doc);
  });
});

describe('a picture’s words (M2)', () => {
  it('are the picture’s own, trimmed, an emptied one taken off', () => {
    const doc = roll(['a.jpg', 'b.jpg']);
    const [a, b] = doc.pictures;
    const titled = setPictureWords(doc, a.id, { title: '  Pinnacles  ', caption: 'At dawn, Nambung.' }, 5);
    expect(titled.pictures[0]).toMatchObject({ title: 'Pinnacles', caption: 'At dawn, Nambung.' });
    expect(titled.pictures[1]).toBe(doc.pictures[1]);
    expect(titled.updatedAt).toBe(5);
    // Nothing changed: the same roll, so a blur is no undo step.
    expect(setPictureWords(titled, a.id, { title: 'Pinnacles' })).toBe(titled);
    const cleared = setPictureWords(titled, a.id, { caption: '  ' });
    expect(cleared.pictures[0].title).toBe('Pinnacles');
    expect('caption' in cleared.pictures[0]).toBe(false);
    expect(setPictureWords(doc, 'nope', { title: 'x' })).toBe(doc);
    void b;
  });

  it('survive a round trip, and a roll written before them reads with none', () => {
    const doc = setPictureWords(roll(['a.jpg']), 'p' + String(n), { title: 'T', caption: 'C' });
    const back = readRollDoc(JSON.parse(JSON.stringify(doc)))!;
    const p = back.pictures[back.pictures.length - 1];
    expect([p.title, p.caption]).toEqual(['T', 'C']);
    const old = readRollDoc(JSON.parse(JSON.stringify(roll(['b.jpg']))))!;
    expect('title' in old.pictures[0] || 'caption' in old.pictures[0]).toBe(false);
  });
});

describe('variants (item 30)', () => {
  const ref = (name: string) => ({ name, size: 10, lastModified: 1 });
  const ids = () => {
    let n = 0;
    return () => `p${++n}`;
  };
  const base = () => {
    let roll = addPictures(createRollDoc('R', 'local', 1, 'r1'), [ref('a.jpg'), ref('b.jpg')], 2, ids());
    roll = patchPicture(roll, 'p1', { develop: { ...DEFAULT_DEVELOP, exposure: 1 }, deliver: 'no' });
    roll = setPictureWords(roll, 'p1', { title: 'Dawn' });
    return roll;
  };

  it('clones a picture right after it, numbered 2, its delivery back on the rule', () => {
    const roll = addVariant(base(), 'p1', 'clone', 'v1', 5);
    expect(roll.pictures.map((p) => p.id)).toEqual(['p1', 'v1', 'p2']);
    const v = roll.pictures[1];
    expect(v.variant).toBe(2);
    expect(v.develop?.exposure).toBe(1);
    expect(v.title).toBe('Dawn');
    expect(v.deliver).toBe('auto');
    expect(v.ref).toEqual(roll.pictures[0].ref);
    expect(v.develop).not.toBe(roll.pictures[0].develop);
    expect(pictureLabel(v)).toBe('a.jpg · 2');
    expect(pictureLabel(roll.pictures[0])).toBe('a.jpg');
    expect(variantFolder(v)).toBe('Variant 2');
    expect(variantFolder(roll.pictures[0])).toBe('');
  });

  it('starts a fresh variant as shot, keeping what belongs to the file', () => {
    let roll = patchPicture(base(), 'p1', {
      develop: { ...DEFAULT_DEVELOP, exposure: 1, base: 'gain', rawGain: 1.5, rawWb: { kelvin: 3000, tint: 0, matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1] } },
      rendition: 'delivered:a.jpg',
    });
    roll = addVariant(roll, 'p1', 'fresh', 'v1');
    const v = roll.pictures[1];
    expect(v.develop).toEqual({ ...DEFAULT_DEVELOP, base: 'gain', rawGain: 1.5 });
    expect(v.rendition).toBe('delivered:a.jpg');
    expect(v.title).toBeUndefined();
    expect(isEdited(addVariant(base(), 'p1', 'fresh', 'v2').pictures[1])).toBe(false);
  });

  it('numbers past the highest of its capture and goes after the last of them', () => {
    let roll = addVariant(base(), 'p1', 'clone', 'v1');
    roll = addVariant(roll, 'p1', 'fresh', 'v2');
    expect(roll.pictures.map((p) => `${p.id}:${p.variant ?? 1}`)).toEqual(['p1:1', 'v1:2', 'v2:3', 'p2:1']);
    roll = removePictures(roll, ['v1']);
    roll = addVariant(roll, 'v2', 'clone', 'v3');
    expect(roll.pictures.find((p) => p.id === 'v3')?.variant).toBe(4);
  });

  it('never lets a file be ADDED twice, and survives being read back', () => {
    const roll = addVariant(base(), 'p1', 'clone', 'v1');
    expect(addPictures(roll, [ref('a.jpg')])).toBe(roll);
    const read = readRollDoc(JSON.parse(JSON.stringify(roll)));
    expect(read?.pictures.map((p) => p.variant)).toEqual([undefined, 2, undefined]);
    expect(addVariant(roll, 'nope', 'clone')).toBe(roll);
  });
});

describe('a clip on the roll', () => {
  it('is told by its ref’s name — a proxy’s .mp4, a rush’s .MP4 — never by a file', () => {
    expect(isClipPicture({ ref: ref('DJI_0001.mp4') })).toBe(true);
    expect(isClipPicture({ ref: ref('DJI_0001.MP4') })).toBe(true);
    expect(isClipPicture({ ref: ref('IMG_0001.MOV') })).toBe(true);
    expect(isClipPicture({ ref: ref('DJI_0001.webp') })).toBe(false);
    expect(isClipPicture({ ref: ref('DJI_0001.DNG') })).toBe(false);
  });

  it('takes a look and a crop like any picture, and never a border', () => {
    const doc = roll(['a.jpg', 'b.mp4', 'c.jpg']);
    const framing = { ...DEFAULT_FRAMING, scale: 1.5 };
    const cropped = copyCropTo(doc, ['p2', 'p3'], { aspect: '4:5', framing }, 9);
    // The crop is one framing held still over the whole clip (2026-10-01).
    expect(cropped.pictures[1]).toMatchObject({ aspect: '4:5', framing });
    expect(cropped.pictures[2]).toMatchObject({ aspect: '4:5', framing });
    expect(pictureEdits(cropped.pictures[1])).toEqual(['crop']);
    const border = { aspect: '4:5', fill: 'blur', margin: { x: 0.1, y: 0.02 } };
    expect(copyBorderTo(doc, ['p2'], border, 9)).toBe(doc);
    const dressed = copyGradeTo(doc, ['p2'], { layers: [], output: 'rec709-to-srgb', film: null }, 9);
    expect(dressed.pictures[1].grade).toEqual({ layers: [], output: 'rec709-to-srgb', film: null });
    expect(pictureEdits(dressed.pictures[1])).toEqual(['look']);
  });
});

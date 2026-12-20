import { describe, expect, it } from 'vitest';
import type { RecapDoc, RecapPicture } from './recap-doc';
import { autoMaterialOf, curvePatch, isRawPicture, materialIsAuto, materialLabel, pictureCurve, pictureMaterial, picturePrintKey, printCurve, printGamutOf, printKey, rawCount, withRawMaterial, isStalePrint } from './recap-raw';

const dji: RecapPicture = { key: 'local:dji', origin: 'local', name: 'DJI_0001.DNG', kind: 'photo', day: null, width: 8064, height: 4536, renderEdge: 960 };
const sony: RecapPicture = { key: 'local:sony', origin: 'local', name: 'DSC01.ARW', kind: 'photo', day: null, width: 7040, height: 4688, renderEdge: 7008 };
const remote: RecapPicture = { key: 'winnow:a:1', origin: 'winnow', instance: 'a', asset: 1, name: 'DJI_0002.DNG', kind: 'photo', day: null, width: 8064, height: 4536 };
const jpeg: RecapPicture = { key: 'local:j', origin: 'local', name: 'IMG.JPG', kind: 'photo', day: null };
const doc = (raw: RecapDoc['raw'] = null, pictures: RecapPicture[] = [dji, sony, remote, jpeg]) => ({ raw, pictures }) as unknown as RecapDoc;

describe('recap RAW material', () => {
  it('knows a RAW still by its name', () => {
    expect(isRawPicture(dji)).toBe(true);
    expect(isRawPicture(jpeg)).toBe(false);
    expect(isRawPicture({ ...dji, kind: 'video' })).toBe(false);
  });
  it('Auto: a local DJI DNG on its sensor, a Sony ARW and a Winnow DNG on their render', () => {
    expect(autoMaterialOf(dji)).toBe('sensor');
    expect(autoMaterialOf(sony)).toBe('render');
    expect(autoMaterialOf(remote)).toBe('render');
  });
  it('a picture made before its render edge was recorded stays on its render', () => {
    expect(autoMaterialOf({ ...dji, renderEdge: undefined })).toBe('render');
  });
  it('the picture wins, then the recap, then Auto; a JPEG is always its render', () => {
    expect(pictureMaterial({ ...dji, material: 'render' }, doc('sensor'))).toBe('render');
    expect(pictureMaterial(remote, doc('sensor'))).toBe('sensor');
    expect(pictureMaterial(dji, doc())).toBe('sensor');
    expect(pictureMaterial(jpeg, doc('sensor'))).toBe('render');
  });
  it('says when the material is Auto’s', () => {
    expect(materialIsAuto(dji, doc())).toBe(true);
    expect(materialIsAuto({ ...dji, material: 'sensor' }, doc())).toBe(false);
    expect(materialIsAuto(dji, doc('render'))).toBe(false);
  });
  it('keeps the sensor’s print beside the render’s', () => {
    expect(printKey('local:dji', 'render')).toBe('local:dji');
    expect(printKey('local:dji', 'sensor')).toBe('local:dji#sensor3');
    expect(printKey('local:dji', 'sensor').replace(/#.*$/, '')).toBe('local:dji');
  });
  it('keeps a sensor printed in Display P3 as a print of its own, never over the sRGB one', () => {
    expect(printKey('local:dji', 'sensor', undefined, 'p3')).toBe('local:dji#sensor3-p3');
    expect(printKey('local:dji', 'sensor', 'linear', 'p3')).toBe('local:dji#sensor3-p3:linear');
    expect(printKey('local:dji', 'sensor', undefined, null)).toBe('local:dji#sensor3');
    // The render's print is the file's: no gamut of ours on it.
    expect(printKey('local:dji', 'render', undefined, 'p3')).toBe('local:dji');
    expect(picturePrintKey({ ...dji, material: 'sensor' }, doc(), 'p3')).toBe(`${dji.key}#sensor3-p3`);
    // Of today's recipe, and pruned with its picture.
    expect(isStalePrint('local:dji#sensor3-p3')).toBe(false);
    expect(isStalePrint('local:dji#sensor3-p3:linear#s')).toBe(false);
    expect(printKey('local:dji', 'sensor', undefined, 'p3').replace(/#.*$/, '')).toBe('local:dji');
    expect(printGamutOf('local:dji#sensor3-p3:linear#s')).toBe('p3');
    expect(printGamutOf('local:dji#sensor3')).toBeNull();
    expect(printGamutOf('local:dji')).toBeNull();
  });
  it('a print kept under an earlier sensor recipe is stale, with its small copy — today’s is not', () => {
    expect(isStalePrint('local:dji#sensor')).toBe(true);
    expect(isStalePrint('local:dji#sensor#s')).toBe(true);
    expect(isStalePrint('local:dji#sensor2')).toBe(true);
    expect(isStalePrint('local:dji#sensor2:linear#s')).toBe(true);
    expect(isStalePrint(printKey('local:dji', 'sensor'))).toBe(false);
    expect(isStalePrint(`${printKey('local:dji', 'sensor')}#s`)).toBe(false);
    expect(isStalePrint('local:dji')).toBe(false);
    expect(isStalePrint('local:dji#s')).toBe(false);
    // A chosen curve's print is of today's recipe too.
    expect(isStalePrint(printKey('local:dji', 'sensor', 'linear'))).toBe(false);
  });
  it('for every RAW: sets the recap’s choice and clears the pictures’ own', () => {
    const d = withRawMaterial(doc(null, [{ ...dji, material: 'render' }, remote]), 'sensor');
    expect(d.raw).toBe('sensor');
    expect(d.pictures.every((p) => p.material === undefined)).toBe(true);
    expect(pictureMaterial(d.pictures[0], d)).toBe('sensor');
  });
  it('counts the RAWs and names a material for its origin', () => {
    expect(rawCount(doc())).toBe(3);
    expect(materialLabel('render', 'winnow')).toBe('Proxy');
    expect(materialLabel('render', 'local')).toBe('Camera render');
    expect(materialLabel('sensor', 'local')).toBe('Sensor');
  });
  it('keeps a sensor drawn with a chosen base curve as a print of its own, the opening as the print it had', () => {
    expect(printKey('local:dji', 'sensor', 'linear')).toBe('local:dji#sensor3:linear');
    expect(printKey('local:dji', 'sensor', 'linear').replace(/#.*$/, '')).toBe('local:dji');
    expect(printKey('local:dji', 'render', 'linear')).toBe('local:dji');
    const dng = { name: 'DJI_0042.DNG' };
    expect(pictureCurve(dng)).toBe('file');
    expect(printCurve(dng)).toBeUndefined();
    expect(pictureCurve({ ...dng, curve: 'shadows' })).toBe('shadows');
    expect(printCurve({ ...dng, curve: 'shadows' })).toBe('shadows');
    // A curve its file does not offer is its opening: an ARW never asked for «the file's own».
    expect(pictureCurve({ name: 'A7C_1.ARW', curve: 'file' })).toBe('standard');
    expect(printCurve({ name: 'A7C_1.ARW', curve: 'file' })).toBeUndefined();
    // As the document reads it: on its sensor the curve is in the key, on its render nothing is.
    expect(picturePrintKey({ ...dji, curve: 'linear' }, doc())).toBe('local:dji#sensor3:linear');
    expect(picturePrintKey(dji, doc())).toBe('local:dji#sensor3');
    expect(picturePrintKey({ ...dji, curve: 'linear' }, doc('render'))).toBe('local:dji');
  });

  it('writes a picked curve with the sensor — a curve acts on the sensor alone — and nothing for the opening', () => {
    expect(curvePatch({ name: 'a.DNG' }, 'linear')).toEqual({ material: 'sensor', curve: 'linear' });
    expect(curvePatch({ name: 'a.DNG' }, 'file')).toEqual({ material: 'sensor', curve: undefined });
    expect(curvePatch({ name: 'a.ARW' }, 'standard')).toEqual({ material: 'sensor', curve: undefined });
  });
});

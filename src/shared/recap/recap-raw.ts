/**
 * A recap's RAW pictures: which material each is read from — its camera
 * render (or Winnow's proxy) or its sensor — and the key its print is kept
 * under (`sensor-outside-develop.md`).
 *
 * The rule is `raw-choice.ts`'s: the picture's own choice, then the recap's
 * (`RecapDoc.raw`, set by «Use … for every RAW of this recap»), then Auto. For
 * Auto a LOCAL RAW is «in hand» whether or not its file is handed over in this
 * visit — its print is kept on the device — so the answer never changes
 * between two visits; an instance's RAW is never in hand.
 *
 * Pure and DOM-free.
 */

import { isRawImage } from '../library/assets';
import { autoMaterial, materialOf, type RawMaterial } from '../develop/raw-choice';
import { openingSensorCurve, sensorCurveOf, storedSensorCurve, type SensorCurve } from '../develop/sensor-curve';
import type { RecapDoc, RecapPicture } from './recap-doc';
import type { Gamut, GamutChoice } from '../colour/gamut';

/** A still whose file is a camera RAW — the pictures the material menu is offered on. */
export function isRawPicture(pic: Pick<RecapPicture, 'kind' | 'name'>): boolean {
  return pic.kind === 'photo' && isRawImage(pic.name);
}

/** What Auto answers for `pic`, from the sizes its pool entry carries. */
export function autoMaterialOf(pic: Pick<RecapPicture, 'origin' | 'width' | 'height' | 'renderEdge'>): RawMaterial {
  const sensorEdge = pic.width && pic.height ? Math.max(pic.width, pic.height) : null;
  return autoMaterial({ inHand: pic.origin === 'local', sensorEdge, renderEdge: pic.renderEdge ?? null });
}

/** The material `pic` is read from in `doc`; a picture that is not a RAW is always its render. */
export function pictureMaterial(pic: RecapPicture, doc: Pick<RecapDoc, 'raw'>): RawMaterial {
  if (!isRawPicture(pic)) return 'render';
  return materialOf(pic.material, doc.raw, autoMaterialOf(pic));
}

/** True when `pic`'s material is Auto's answer — no choice of its own nor of the recap. */
export function materialIsAuto(pic: RecapPicture, doc: Pick<RecapDoc, 'raw'>): boolean {
  return isRawPicture(pic) && !pic.material && !doc.raw;
}

/**
 * The suffix of a sensor's print. Its figure is the RECIPE's: a print is the
 * sensor as `sensorStill` opens it, so when that opening changes the print
 * kept before is another picture and must be made again. `3` adds the detail
 * the file's tags ask for (`openingDetail`, 2026-12-15); `2` is a DNG opened
 * on its own intent (`dng-intent.ts`, 2026-12-14); a bare `#sensor` is the
 * metered gain under our Standard curve.
 */
const SENSOR_PRINT = '#sensor3';

/**
 * The key `pic`'s print is kept under for `material`: the sensor's is a second
 * print beside the render's, and a sensor drawn with a CHOSEN base curve
 * (`RecapPicture.curve`) a third — `<key>#sensor3:linear` — so going back and
 * forth between two curves never reads the RAW again. A sensor printed in
 * Display P3 (`PrintContext.gamut`, made on a P3 screen) is yet another —
 * `<key>#sensor3-p3`, `<key>#sensor3-p3:linear` — so the sRGB print kept
 * before is never overwritten, and an sRGB screen reads exactly what it read.
 */
export function printKey(key: string, material: RawMaterial, curve?: SensorCurve | null, gamut?: GamutChoice): string {
  if (material !== 'sensor') return key;
  const base = `${key}${SENSOR_PRINT}${gamut === 'p3' ? '-p3' : ''}`;
  return curve ? `${base}:${curve}` : base;
}

/**
 * The gamut a print kept under `stored` is in: Display P3 for a sensor printed wide (`printKey`'s `-p3`, its small
 * copy too), else sRGB. What a grader is built in for it — a render's print kept under a sensor's key while its RAW was
 * out of reach is uploaded and converted all the same, never misread.
 */
export function printGamutOf(stored: string): Gamut | null {
  return stored.includes(`${SENSOR_PRINT}-p3`) ? 'p3' : null;
}

/** The base curve `pic`'s sensor is drawn with: its own choice, else what its file opens on. */
export function pictureCurve(pic: Pick<RecapPicture, 'name' | 'curve'>): SensorCurve {
  return sensorCurveOf(pic.curve, pic.name);
}

/** The curve as `printKey` takes it: nothing for the opening, so an untouched picture keeps the print it has. */
export function printCurve(pic: Pick<RecapPicture, 'name' | 'curve'>): SensorCurve | undefined {
  return storedSensorCurve(pictureCurve(pic), pic.name);
}

/** The key the print of `pic` is kept under as `doc` reads it — its material and, on the sensor, its curve and the gamut it is printed in. */
export function picturePrintKey(pic: RecapPicture, doc: Pick<RecapDoc, 'raw'>, gamut?: GamutChoice): string {
  return printKey(pic.key, pictureMaterial(pic, doc), printCurve(pic), gamut);
}

/**
 * What a pick of `curve` writes on `pic`: the curve (nothing for the opening)
 * AND the sensor — a base curve acts on the sensor alone, so a pick from the
 * camera render climbs, as the Develop tool's menu does.
 */
export function curvePatch(pic: Pick<RecapPicture, 'name'>, curve: SensorCurve): Pick<RecapPicture, 'material' | 'curve'> {
  return { material: 'sensor', curve: storedSensorCurve(curve, pic.name) };
}

/** Whether `curve` is the one `pic`'s file opens on — said beside its row. */
export function isOpeningCurve(pic: Pick<RecapPicture, 'name'>, curve: SensorCurve): boolean {
  return curve === openingSensorCurve(pic.name);
}

/** A print kept under an EARLIER sensor recipe (and its small copy): never read again, dropped at the next prune. */
export function isStalePrint(stored: string): boolean {
  const at = stored.indexOf('#sensor');
  return at >= 0 && !stored.startsWith(SENSOR_PRINT, at);
}

/** `doc` with every RAW picture following `material`: the recap's choice set, the pictures' own ones cleared. */
export function withRawMaterial(doc: RecapDoc, material: RawMaterial): RecapDoc {
  return {
    ...doc,
    raw: material,
    pictures: doc.pictures.map((p) => {
      if (!p.material) return p;
      const { material: _gone, ...rest } = p;
      void _gone;
      return rest;
    }),
  };
}

/** How many of `doc`'s pictures are RAWs — whether «for every RAW» means anything. */
export function rawCount(doc: Pick<RecapDoc, 'pictures'>): number {
  return doc.pictures.reduce((n, p) => n + (isRawPicture(p) ? 1 : 0), 0);
}

/** The words of a material for a picture of `origin`: an instance's render is its proxy. */
export function materialLabel(material: RawMaterial, origin: RecapPicture['origin']): string {
  return material === 'sensor' ? 'Sensor' : origin === 'winnow' ? 'Proxy' : 'Camera render';
}

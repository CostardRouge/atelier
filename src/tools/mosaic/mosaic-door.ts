import { counted, doorPicture, type DoorFacts } from '../../shared/lib/door-facts';
import { getThumb, lastMosaics } from './mosaic-store';

/** The home page's row: the last mosaics' posters, the newest the widest. */
export async function mosaicDoor(): Promise<DoorFacts | null> {
  const mosaics = await lastMosaics(3);
  if (!mosaics.length) return null;
  const [last] = mosaics;
  return {
    line: `${last.title}, ${last.tiles.length ? counted(last.tiles.length, 'picture') : 'no pictures yet'}`,
    picture: doorPicture('row', await Promise.all(mosaics.map((m) => getThumb(m.id))), true),
  };
}

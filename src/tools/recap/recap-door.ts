import { counted, doorPicture, type DoorFacts } from '../../shared/lib/door-facts';
import { getThumb, lastRecaps } from './recap-store';

/** The home page's row: the last recaps' posters, whole, side by side. */
export async function recapDoor(): Promise<DoorFacts | null> {
  const recaps = await lastRecaps(6);
  if (!recaps.length) return null;
  const [last] = recaps;
  return {
    line: `${last.title}, ${last.pictures.length ? counted(last.pictures.length, 'picture') : 'no pictures yet'}`,
    picture: doorPicture('shelf', await Promise.all(recaps.map((r) => getThumb(r.id)))),
  };
}

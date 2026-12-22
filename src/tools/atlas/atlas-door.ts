import { counted, doorPicture, type DoorFacts } from '../../shared/lib/door-facts';
import { getThumb, lastAtlas } from './atlas-store';

/** The home page's row: the atlas touched last, under its own poster. */
export async function atlasDoor(): Promise<DoorFacts | null> {
  const atlas = await lastAtlas();
  if (!atlas) return null;
  return {
    line: `${atlas.name}, ${atlas.flights.length ? counted(atlas.flights.length, 'flight') : 'no flights yet'}`,
    picture: doorPicture('row', [await getThumb(atlas.id)]),
  };
}

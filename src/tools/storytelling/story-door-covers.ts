import { counted, doorPicture, type DoorFacts } from '../../shared/lib/door-facts';
import { publishedPosts } from '../../shared/story/story-map';
import { assemble } from '../../shared/story/story-script';
import { paintCover } from './covers';
import { POSTS } from './posts';
import { loadStoredScript } from './script-store';
import { loadStoryFaces } from './story-faces';

/** How many covers the row holds, and the scale of one: a 1080 × 1920 cover at some 200 px wide. */
const COVERS = 4;
const SCALE = 0.18;

/** The posts already out, the last one first; before any is, the series from its start. */
export async function storyCovers(): Promise<DoorFacts | null> {
  const script = loadStoredScript();
  if (!script) return null;
  const out = publishedPosts(script, POSTS);
  const shown = (out.length ? out : POSTS).slice(0, COVERS).map((p) => assemble(p, script, POSTS));
  await loadStoryFaces();
  const covers = await Promise.all(
    shown.map((ep) => new Promise<Blob | null>((resolve) => paintCover(ep, SCALE).toBlob(resolve, 'image/jpeg', 0.86))),
  );
  return {
    line: out.length ? `${shown[0].number}, the last one published` : `${counted(POSTS.length, 'post')}, none published yet`,
    picture: doorPicture('shelf', covers),
  };
}

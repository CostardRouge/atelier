import '@fontsource/geist/300.css';
import '@fontsource/geist/400.css';
import '@fontsource/geist/600.css';
// The Studio's other faces (`shared/story/fonts.ts`): from our own origin, like every font of the suite.
// Space Grotesk, Instrument Serif, Montserrat, VT323 and JetBrains Mono are the shell's already (`main.tsx`).
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/900.css';
import '@fontsource/caveat/600.css';
import '@fontsource/zilla-slab/600.css';
import '@fontsource/zilla-slab/700.css';
import '@fontsource/archivo-black/400.css';
import '@fontsource/special-elite/400.css';
import { STORY_FONTS } from '../../shared/story/fonts';

/**
 * The faces the posts may draw with (`STORY_FONTS`), every weight shipped,
 * loaded before the first frame is painted: a canvas draws a face still
 * loading in its fallback and never redraws, and an export must not.
 */
const FACES = Object.values(STORY_FONTS).flatMap((f) => f.weights.map((w) => `${'italic' in f && f.italic ? 'italic ' : ''}${w} 40px ${f.family}`));
// The hook's badge paints in Trips' title styles (`hook-badge.ts`): their faces are awaited with the series'.
const BADGE_FACES = ['400 40px "Instrument Serif"', '400 40px VT323', '600 40px "Space Grotesk"', '700 40px "Space Grotesk"', '400 40px "JetBrains Mono"'];

/** Settles once every face is in, or refused: a face that fails falls back, and never holds the page. */
export async function loadStoryFaces(): Promise<void> {
  await Promise.all([...FACES, ...BADGE_FACES].map((f) => document.fonts.load(f))).catch(() => undefined);
}

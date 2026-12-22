import type { DoorFacts } from '../../shared/lib/door-facts';
import { hasStoredScript } from './script-held';

/**
 * The home page's row: the series' covers, newest first. They are painted,
 * not kept, and painting one takes the posts, their faces and the cover's
 * painter: all of it is loaded only where a script is held, so a visitor
 * without one pays for this file alone.
 */
export async function storyDoor(): Promise<DoorFacts | null> {
  if (!hasStoredScript()) return null;
  return (await import('./story-door-covers')).storyCovers();
}

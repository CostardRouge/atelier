/**
 * Whether a script is kept on this device, asked without loading a thing of
 * the series: the script's own store (`script-store.ts`) brings the whole
 * reader with it, and the home page asks this on every visit.
 */
export const SCRIPT_KEY = 'atelier.storytelling.script';

export function hasStoredScript(): boolean {
  try {
    return localStorage.getItem(SCRIPT_KEY) !== null;
  } catch {
    return false;
  }
}

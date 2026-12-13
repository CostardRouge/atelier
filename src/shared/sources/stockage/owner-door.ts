/**
 * The OWNER DOOR (Sources lab 1, direction A, his pick of 2026-12-13): the
 * Sésame sign-in and the storage are the author's own, by invitation, so a
 * visitor of the public site never sees them — only what anyone can connect
 * (a Winnow, a Postiz, an agent). The Account section shows on a device that
 * holds a Sésame session, or that opened `#/sources?owner` once: that visit
 * is remembered here (`atelier.owner.v1`) until « Forget this device as
 * owner ». Clarity, not security: the hosts are public anyway (the lab's
 * security section), and what guards them is Sésame.
 */

const KEY = 'atelier.owner.v1';
const listeners = new Set<() => void>();
let cache: boolean | undefined;

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Whether a Sources query asks for the owner door: `?owner`, with or without a value. (pure) */
export function asksOwner(query: string): boolean {
  return new URLSearchParams(query).has('owner');
}

/** Whether the Account section shows: a remembered door, or a session to show. (pure) */
export function showsOwner(remembered: boolean, signedIn: boolean): boolean {
  return remembered || signedIn;
}

/** Whether this device opened the door (the session aside). */
export function ownerDoorRemembered(): boolean {
  if (cache === undefined) cache = storage()?.getItem(KEY) === '1';
  return cache;
}

function set(open: boolean): void {
  if (ownerDoorRemembered() === open) return;
  cache = open;
  try {
    if (open) storage()?.setItem(KEY, '1');
    else storage()?.removeItem(KEY);
  } catch {
    // A private window keeps it for this visit only.
  }
  for (const listener of listeners) listener();
}

export const openOwnerDoor = (): void => set(true);
export const closeOwnerDoor = (): void => set(false);

export function subscribeOwnerDoor(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) {
      cache = undefined;
      listener();
    }
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

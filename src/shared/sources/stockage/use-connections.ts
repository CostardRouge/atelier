import { useEffect, useSyncExternalStore } from 'react';
import { subscribePostiz } from '../postiz/store';
import { subscribeWinnowConnections } from '../winnow/store';
import { connectionsState, deviceConnections, subscribeConnections, syncConnections, type ConnectionsState } from './connections-sync';
import { getSesameSession, subscribeSesameSession } from './session';

/** The quiet after a change before it is sent: a handle typed is one write, not ten. */
const IDLE_MS = 1500;

/** Where the connections stand, for a row to say. */
export function useConnectionsState(): ConnectionsState {
  return useSyncExternalStore(subscribeConnections, connectionsState);
}

/** What a sync would carry — the capability sheets and channel lists re-read all the time are not in it. */
const fingerprint = () => JSON.stringify(deviceConnections());

/**
 * Mounted by the Sources page: syncs on opening it, on signing in or out, and
 * after a change made on it. Leaving the page sends a change still waiting.
 */
export function useConnectionsSync(): void {
  const sub = useSyncExternalStore(subscribeSesameSession, getSesameSession)?.sub ?? null;
  useEffect(() => {
    void syncConnections();
    if (!sub) return;
    let known = fingerprint();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const flush = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      void syncConnections();
    };
    const onChange = () => {
      const next = fingerprint();
      if (next === known) return;
      known = next;
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, IDLE_MS);
    };
    const offWinnow = subscribeWinnowConnections(onChange);
    const offPostiz = subscribePostiz(onChange);
    return () => {
      offWinnow();
      offPostiz();
      if (timer) flush();
    };
  }, [sub]);
}

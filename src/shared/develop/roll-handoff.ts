/**
 * A Develop roll and the Winnow it came from — the two writes "Open in
 * Atelier" adds (`sources/winnow/handoff.ts`, `docs/memory/architecture.md`
 * « A hand-off from a Winnow »):
 *
 * - **claim**: a roll made from, or added to by, a Winnow's hand-off tells that
 *   hand-off which roll it became, once, on the person's confirmation;
 * - **register**: any roll holding a Winnow's media says so to that Winnow —
 *   on a local save, only when what it would say changed (it gained media of
 *   that instance, or its name and so its route changed). Winnow keeps one row
 *   per roll and the media JOIN, so the call is idempotent; it is skipped for an
 *   instance whose capabilities do not list `handoffs.register`, and a failure
 *   is retried on the next save, never said (Winnow's band just lacks the roll).
 *
 * Both go only to the instance the media came from, which the person
 * connected — never a third party (`local-first.md`).
 *
 * And the INTENT the `#/handoff` screen hands Develop for "Add to «…»": the
 * refs are added by the open roll's own edit funnel, so the sync machine pushes
 * them like any edit (writing the stored roll behind its back would not).
 */

import type { SavedMediaRef } from '../projects/project-types';
import { WinnowClient } from '../sources/winnow/client';
import { handoffTarget, registerSignature, winnowIdsBySource, type HandoffTarget } from '../sources/winnow/handoff';
import { getWinnowConnection } from '../sources/winnow/store';
import { developPath, rollRef } from './develop-route';
import type { RollDoc } from './roll-types';

/** The kind a roll is filed under on Winnow's side (as in the document bucket). */
export const ROLL_TARGET_KIND = 'roll';

/** Winnow caps one register call; a bigger roll says its first ids now and the rest never. */
const MAX_REGISTER = 10_000;

/** The pointer Winnow keeps for a roll: its id, its name, the route that reopens it. */
export function rollTarget(doc: Pick<RollDoc, 'id' | 'name'>): HandoffTarget | null {
  return handoffTarget(ROLL_TARGET_KIND, doc.id, doc.name.trim() || 'Untitled roll', developPath(rollRef(doc)));
}

function clientFor(source: string): WinnowClient | null {
  const conn = getWinnowConnection(source);
  return conn ? new WinnowClient({ baseUrl: conn.baseUrl, auth: conn.auth }) : null;
}

/** Tell the hand-off which roll it became. Throws what the client throws. */
export async function claimForRoll(source: string, handoffId: string, doc: Pick<RollDoc, 'id' | 'name'>): Promise<void> {
  const client = clientFor(source);
  const target = rollTarget(doc);
  if (!client || !target) return;
  await client.claimHandoff(handoffId, target);
}

/** What was last said per roll and instance, this tab. */
const said = new Map<string, string>();

/** Register a roll with every connected Winnow whose media it holds. Never throws. */
export async function registerRoll(doc: RollDoc): Promise<void> {
  const target = rollTarget(doc);
  if (!target) return;
  const bySource = winnowIdsBySource(doc.pictures.map((p) => p.ref.assetId));
  for (const [source, all] of bySource) {
    const conn = getWinnowConnection(source);
    if (!conn?.capabilities?.handoffs?.register) continue;
    const ids = all.slice(0, MAX_REGISTER);
    const key = `${doc.id}@${source}`;
    const sig = registerSignature(target, ids);
    if (said.get(key) === sig) continue;
    said.set(key, sig);
    try {
      await new WinnowClient({ baseUrl: conn.baseUrl, auth: conn.auth }).registerDocument(ids, target, 'develop');
    } catch {
      // Unreachable, signed out, refused: nothing to show — the next save asks again.
      said.delete(key);
    }
  }
}

// --- the intent the #/handoff screen leaves for the roll it opens -------------

export interface RollHandoffIntent {
  rollId: string;
  refs: SavedMediaRef[];
  /** The Winnow host and the hand-off to claim once the refs are on the roll. */
  source: string;
  handoffId: string;
}

let pending: RollHandoffIntent | null = null;

export function leaveRollHandoff(intent: RollHandoffIntent): void {
  pending = intent;
}

/** The intent for THIS roll, taken once; null for any other. */
export function takeRollHandoff(rollId: string): RollHandoffIntent | null {
  if (!pending || pending.rollId !== rollId) return null;
  const intent = pending;
  pending = null;
  return intent;
}

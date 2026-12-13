import { useEffect, useState, useSyncExternalStore } from 'react';
import { STOCKAGE_SOURCE_ID } from '../shared/sources/stockage/config';
import {
  getSesameSession,
  sesameProblem,
  signInWithSesame,
  signOutOfSesame,
  subscribeSesameSession,
} from '../shared/sources/stockage/session';
import { refreshStockageSheet } from '../shared/sources/stockage/store';
import { closeOwnerDoor } from '../shared/sources/stockage/owner-door';
import OverflowMenu from '../shared/ui/OverflowMenu';
import { useConnectionsState } from '../shared/sources/stockage/use-connections';
import { missesWinnow } from '../shared/sources/winnow/sesame-session';
import { Fact, SourceRow, ghost, pill, solid } from './source-row';

/**
 * Sources › *Account* (lab 1, direction A): the author's own sign-in with
 * Sésame, which brings his storage (CostardRouge/stockage), his Winnow and
 * his connections. Drawn only behind the owner door (`owner-door.ts`) — a
 * visitor of the public site never sees it. Signed in, every gallery offers
 * the storage beside this browser and any Winnow (a document moves there
 * with the gallery's own *Move to*); opening this page re-asks what it
 * keeps, and brings the connections made on another device
 * (`connections-sync.ts`).
 */
export default function StockageRow() {
  const session = useSyncExternalStore(subscribeSesameSession, getSesameSession);
  const [state, setState] = useState<'asking' | 'ok' | 'down'>('asking');
  const [error, setError] = useState<string | null>(sesameProblem());
  const connections = useConnectionsState();

  useEffect(() => {
    if (!session) return;
    let alive = true;
    setState('asking');
    refreshStockageSheet().then(
      () => alive && setState('ok'),
      () => alive && setState('down'),
    );
    return () => {
      alive = false;
    };
  }, [session?.sub]);

  const signIn = () => {
    setError(null);
    void signInWithSesame('#/sources').catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
  };
  const errorLine = error && (
    <p className="m-0 mt-1.5 text-xs text-danger leading-snug" role="alert">
      {error}
    </p>
  );

  const dot = 'w-[7px] h-[7px] rounded-full block';
  if (!session) {
    return (
      <SourceRow
        glyph="S"
        remote
        name="Owner sign-in"
        aside="for invited people"
        pill={null}
        actions={
          <>
            <button type="button" className={solid} onClick={signIn}>
              Sign in with Sésame
            </button>
            <OverflowMenu
              label="More for the owner sign-in"
              items={[
                {
                  id: 'forget',
                  label: 'Forget this device as owner',
                  title: 'Hides this sign-in on this device, as for any visitor; #/sources?owner shows it again',
                  onSelect: closeOwnerDoor,
                },
              ]}
            />
          </>
        }
        facts={<span>brings your storage, your Winnow and your connections</span>}
        note={errorLine}
      />
    );
  }

  return (
    <SourceRow
      glyph="S"
      remote
      name={session.name ?? session.sub}
      aside="signed in with Sésame"
      pill={
        state === 'ok' ? (
          <span className={`${pill} border-ok-line bg-ok-wash text-ok`}>
            <i className={`${dot} bg-ok`} />
            reachable
          </span>
        ) : state === 'asking' ? (
          <span className={`${pill} border-line-strong bg-surface text-ink-soft`}>
            <i className={`${dot} bg-faint animate-pulse-dot`} />
            asking…
          </span>
        ) : (
          <span className={`${pill} border-danger-line bg-accent-wash text-accent-ink`}>unreachable</span>
        )
      }
      actions={
        <button type="button" className={ghost} onClick={() => void signOutOfSesame()}>
          Sign out
        </button>
      }
      facts={
        <>
          <span title="Your documents kept there — a gallery’s Move to brings one from a Winnow">
            storage <b className="text-ink-soft font-medium">{STOCKAGE_SOURCE_ID}</b>
          </span>
          <Fact
            label="connections"
            value={connections.state === 'synced' ? 'up to date' : connections.state === 'failed' ? 'not synced' : 'syncing…'}
          />
        </>
      }
      note={
        <>
          {missesWinnow(session.apis, location.hostname) && (
            <p className="m-0 mt-1.5 text-xs text-muted leading-snug">
              Your Winnow is not part of this sign-in.{' '}
              <button
                type="button"
                className="p-0 border-0 bg-transparent cursor-pointer underline underline-offset-[3px] text-ink-soft hover:text-ink"
                onClick={signIn}
              >
                Sign in again
              </button>{' '}
              to bring it.
            </p>
          )}
          {errorLine}
          {connections.problem && (
            <p className="m-0 mt-1.5 text-xs text-danger leading-snug" role="alert">
              Your connections did not sync: {connections.problem}
            </p>
          )}
        </>
      }
    />
  );
}

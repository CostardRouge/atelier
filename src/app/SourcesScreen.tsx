import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { navigate } from './use-hash-route';
import {
  WinnowClient,
  WinnowError,
  normalizeBaseUrl,
  sameSite,
  sourceIdFor,
  type WinnowAuth,
} from '../shared/sources/winnow/client';
import {
  getWinnowConnection,
  listWinnowConnections,
  putWinnowConnection,
  removeWinnowConnection,
  subscribeWinnowConnections,
  type WinnowConnection,
} from '../shared/sources/winnow/store';
import { opensWithSesame } from '../shared/sources/winnow/sesame-session';
import { useSourceHealth } from '../shared/sources/winnow/use-source-health';
import {
  CHECKING,
  countBySource,
  describeDocs,
  forgetWarning,
  NO_DOCS,
  type DocCount,
  type SourceHealth,
} from '../shared/sources/source-ledger';
import { describeAgo } from '../shared/sources/doc-sync';
import { LOCAL_SOURCE } from '../shared/sources/source';
import { BridgeConnect, BridgeStatePill, bridgeSentence, useBridge } from './BridgeControl';
import { BRIDGE_DEFAULT_PORT } from '../shared/commands/mcp-protocol';
import { BRIDGE_VERSION, bridgeLabel } from '../shared/commands/bridge-version';

/** Where a connect made from a LINK lands once done — the studio's gallery. */
const AFTER_CONNECT = '/studio/home';

import { Count, Fact, SourceRow, danger, ghost, legend, pill, solid, useRowInfo } from './source-row';
import InfoDot from '../shared/ui/InfoDot';
import OverflowMenu from '../shared/ui/OverflowMenu';
import PostizRow from './PostizRow';
import StockageRow from './StockageRow';
import { getSesameSession, signInWithSesame } from '../shared/sources/stockage/session';
import { useConnectionsState, useConnectionsSync } from '../shared/sources/stockage/use-connections';
import {
  asksOwner,
  openOwnerDoor,
  ownerDoorRemembered,
  showsOwner,
  subscribeOwnerDoor,
} from '../shared/sources/stockage/owner-door';
import { subscribeSesameSession } from '../shared/sources/stockage/session';

/** The dot + words for a state, in the four shapes an instance can be in. */
function HealthPill({ health }: { health: SourceHealth }) {
  const dot = 'w-[7px] h-[7px] rounded-full block';
  switch (health.state) {
    case 'reachable':
      return (
        <span className={`${pill} border-ok-line bg-ok-wash text-ok`}>
          <i className={`${dot} bg-ok`} />
          {health.latencyMs !== null ? `${health.latencyMs} ms` : 'reachable'}
        </span>
      );
    case 'signin':
      return (
        <span className={`${pill} border-warn-line bg-warn-wash text-warn`}>
          <i className={`${dot} bg-warn`} />
          sign-in needed
        </span>
      );
    case 'unreachable':
      return (
        <span className={`${pill} border-danger-line bg-danger-wash text-danger`}>
          <i className={`${dot} bg-danger`} />
          unreachable
        </span>
      );
    default:
      return (
        <span className={`${pill} border-line-strong bg-surface text-ink-soft`}>
          <i className={`${dot} bg-faint animate-pulse-dot`} />
          asking…
        </span>
      );
  }
}

/**
 * The AGENT BRIDGE's row (`shared/commands/bridge-client.ts`): an AI app on
 * this computer (Claude Desktop, Claude Code…) driving THIS tab through the
 * bridge. Not a source of media — a connection all the same, so it lives
 * where connections are made and dropped, and it is never on until the
 * person clicks Connect here or on the setup guide (`#/agents`), for this
 * tab only. The how-to lives on that guide, not in this row.
 */
function AgentBridgeRow() {
  const bridge = useBridge();
  const on = bridge.status !== 'off' && bridge.status !== 'replaced';
  const sentence = bridgeSentence(bridge);
  const outdated = bridge.status === 'connected' && (bridge.bridge === null || bridge.bridge < BRIDGE_VERSION);
  return (
    <SourceRow
      glyph="AI"
      name="Claude & other AI apps"
      aside="edit in this tab"
      dim={!on}
      pill={<BridgeStatePill bridge={bridge} />}
      actions={<BridgeConnect bridge={bridge} portField={false} />}
      facts={
        <>
          <Fact label="port" value={String(bridge.status === 'off' ? BRIDGE_DEFAULT_PORT : bridge.port)} />
          <span>this tab</span>
          {bridge.status === 'connected' && (
            <>
              <Fact label="bridge" value={bridgeLabel(bridge.bridge)} />
              <Fact label="commands run" value={String(bridge.runs)} />
              {bridge.last && <Fact label="last" value={`${bridge.last.command}${bridge.last.ok ? '' : ' (refused)'}`} />}
            </>
          )}
          {!outdated && (
            <a href="#/agents" className="font-sans text-accent-ink font-semibold no-underline hover:underline">
              setup guide →
            </a>
          )}
        </>
      }
      note={
        (sentence || outdated) && (
          <p className="m-0 mt-1.5 text-xs text-muted leading-snug">
            {sentence && `${sentence} `}
            {outdated && (
              <a href="#/agents" className="text-accent-ink font-semibold no-underline hover:underline">
                Update the bridge to {bridgeLabel(BRIDGE_VERSION)} →
              </a>
            )}
          </p>
        )
      }
    />
  );
}

/**
 * Whether signing in with Sésame here would open this Winnow: it is the one
 * Sésame knows, on this page's site, and no sign-in has been tried for it yet
 * — one that was and still left it signed out sends to Winnow's own page,
 * which says why.
 */
function sesameOpens(conn: WinnowConnection): boolean {
  return (
    conn.auth.mode === 'cookie' &&
    opensWithSesame(conn.baseUrl) &&
    sameSite(location.hostname, new URL(conn.baseUrl).hostname) &&
    !getSesameSession()?.apis
  );
}

/**
 * `#/sources` (and its older name `#/connect`) — the one page where a remote
 * source enters this app, is looked at, and leaves it.
 *
 * **Drawn as Sources lab 1 drew it (direction A, his pick of 2026-12-13)**:
 * four groups named by what they do — This device · Photo library ·
 * Publishing · Agents —, one row per thing, its Connect unfolding the
 * address on the row, standing prose behind an ⓘ. The author's own
 * Account (Sésame, his storage) shows only behind the owner door
 * (`owner-door.ts`): a visitor sees only what anyone can connect.
 *
 * **Connecting and managing are the same screen** (the maintainer's call,
 * 2026-09-08): a list with a form under it, rather than a connect flow that
 * writes to a store nothing renders. Before this page existed, dropping a
 * connection meant clearing site data, and a capabilities sheet read months
 * ago silently hid features that had since shipped.
 *
 * Three rules it exists to hold:
 *
 * - **Connecting is the user's act.** `?instance=` may PROPOSE a host — that
 *   is what an instance's own app rail links to — and nothing is sent until
 *   the person clicks Allow. That confirmation is what turns "a link can name
 *   any server" from an injection vector into a decision.
 * - **Opening this page re-asks every connected instance** what it can do,
 *   and stores the answer (`useSourceHealth`). The screen that reports a
 *   stale sheet is the screen that refreshes it.
 * - **A source that cannot be reached is greyed with the reason**, never
 *   hidden — the same honesty as the battery gauge drawing "—".
 */
export default function SourcesScreen({ query }: { query: string }) {
  const params = useMemo(() => new URLSearchParams(query), [query]);
  const proposed = params.get('instance') ?? '';
  const back = params.get('return') ?? '';
  // Only a hash path of ours is honoured as a landing — never an absolute URL.
  const after = back.startsWith('/') && !back.startsWith('//') ? back : AFTER_CONNECT;
  const sentByLink = proposed !== '' || back !== '';

  const connections = useSyncExternalStore(subscribeWinnowConnections, listWinnowConnections);
  const { health, check } = useSourceHealth(connections);
  // Signed in with Sésame, the connections made on another device arrive here.
  useConnectionsSync();
  const { needToken } = useConnectionsState();
  const addressRef = useRef<HTMLInputElement>(null);

  const [raw, setRaw] = useState(proposed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [token, setToken] = useState('');
  const [useToken, setUseToken] = useState(false);
  const [counts, setCounts] = useState<Map<string, DocCount>>(new Map());

  useEffect(() => setRaw(proposed), [proposed]);

  // The owner door (lab 1, A): `?owner` opens it on this device, then leaves the address.
  const remembered = useSyncExternalStore(subscribeOwnerDoor, ownerDoorRemembered);
  const signedIn = useSyncExternalStore(subscribeSesameSession, getSesameSession) !== null;
  useEffect(() => {
    if (!asksOwner(query)) return;
    openOwnerDoor();
    const rest = new URLSearchParams(query);
    rest.delete('owner');
    navigate(`/sources${rest.size ? `?${rest}` : ''}`, { replace: true });
  }, [query]);
  // A Winnow's address field, folded to a Connect until asked — or proposed by a link, or a row's Connect.
  const [adding, setAdding] = useState(false);

  // What each source holds, so a forget can say it before it asks. Read once
  // per visit, through a module imported only now — a static import of the
  // stores put their document models on the shell's chunk (`documents-read.ts`).
  const recount = useCallback(() => {
    void import('./documents-read')
      .then((m) => m.allDocuments())
      .then((docs) => setCounts(countBySource(docs, LOCAL_SOURCE.id)))
      .catch(() => setCounts(new Map()));
  }, []);
  useEffect(recount, [recount]);

  let baseUrl: string | null = null;
  let problem: string | null = null;
  try {
    baseUrl = raw.trim() ? normalizeBaseUrl(raw) : null;
  } catch (err) {
    problem = err instanceof Error ? err.message : 'That is not an address.';
  }
  const already = baseUrl ? getWinnowConnection(sourceIdFor(baseUrl)) : null;
  // Across sites the cookie never travels (Atelier on this computer, the
  // instance on its server): the connection needs an app token instead.
  const crossSite = baseUrl ? !sameSite(location.hostname, new URL(baseUrl).hostname) : false;
  const tokenMode = useToken || crossSite;
  const auth: WinnowAuth = tokenMode ? { mode: 'token', token: token.trim() } : { mode: 'cookie' };
  const ready = !!baseUrl && (!tokenMode || token.trim().length > 0);

  async function allow() {
    if (!baseUrl || !ready) return;
    setBusy(true);
    setError(null);
    setNeedsLogin(null);
    const client = new WinnowClient({ baseUrl, auth });
    try {
      const capabilities = await client.capabilities();
      if (auth.mode === 'token') await client.me();
      const now = Date.now();
      putWinnowConnection({
        id: sourceIdFor(baseUrl),
        baseUrl,
        auth,
        capabilities,
        connectedAt: already?.connectedAt ?? now,
        refreshedAt: now,
      });
      setRaw('');
      setToken('');
      // A link that asked for a specific instance wanted to go somewhere
      // afterwards; a person adding one from this page stays on it and sees
      // the new row appear.
      if (sentByLink) navigate(after);
    } catch (err) {
      if (err instanceof WinnowError && err.kind === 'unauthenticated' && auth.mode === 'token') {
        setError('That instance refused the token: it is mistyped, expired or revoked. Mint a new one on its Users › App tokens.');
      } else if (err instanceof WinnowError && err.kind === 'unauthenticated') {
        setNeedsLogin(client.loginUrl());
      } else {
        setError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setBusy(false);
    }
  }

  function forget(conn: WinnowConnection) {
    removeWinnowConnection(conn.id);
    setConfirming(null);
    recount();
  }

  const localCount = counts.get(LOCAL_SOURCE.id) ?? NO_DOCS;
  const formOpen = adding || raw.trim() !== '' || sentByLink;

  const winnowForm = (
    <div className="flex flex-col gap-2.5">
      <label className="flex flex-col gap-1.5">
        <input
          ref={addressRef}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && ready && !busy) void allow();
          }}
          placeholder="https://winnow.example"
          aria-label="Winnow address"
          spellCheck={false}
          className="font-mono text-base px-3.5 py-2 border border-line-strong rounded-paper bg-paper text-ink focus:outline-none focus:border-accent"
        />
        {problem && <span className="text-xs text-danger">{problem}</span>}
        {!problem && baseUrl && (
          <span className="text-xs text-faint">
            {proposed
              ? `A link asked to connect ${sourceIdFor(baseUrl)}. Check the address before allowing it.`
              : `Will be listed as source “${sourceIdFor(baseUrl)}”.`}
            {already && ' Already connected — allowing again refreshes what it can do.'}
          </span>
        )}
      </label>

      {baseUrl && (
        <div className="flex flex-col gap-1.5">
          {crossSite ? (
            <span className="text-xs text-muted leading-relaxed">
              This page and that instance are on different sites, so its sign-in cannot reach here. Paste an
              app token minted on its <strong className="font-semibold text-ink-soft">Users › App tokens</strong>;
              it is kept in this browser until you forget the source.
            </span>
          ) : (
            <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer">
              <input type="checkbox" checked={useToken} onChange={(e) => setUseToken(e.target.checked)} />
              Use an app token instead of the instance&apos;s sign-in
            </label>
          )}
          {tokenMode && (
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && ready && !busy) void allow();
              }}
              placeholder="wnw_…"
              aria-label="App token"
              autoComplete="off"
              spellCheck={false}
              className="font-mono text-sm px-3.5 py-2 border border-line-strong rounded-paper bg-paper text-ink focus:outline-none focus:border-accent"
            />
          )}
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => void allow()}
          disabled={!ready || busy}
          className={solid}
          title="One request is made — /api/capabilities — and nothing is stored unless it answers"
        >
          {busy ? 'Asking…' : already ? 'Allow again' : 'Allow'}
        </button>
        {sentByLink ? (
          <button type="button" onClick={() => navigate(after)} className={`${ghost} ml-auto`}>
            Not now
          </button>
        ) : (
          <button
            type="button"
            className={ghost}
            onClick={() => {
              setAdding(false);
              setRaw('');
              setToken('');
              setError(null);
              setNeedsLogin(null);
            }}
          >
            Cancel
          </button>
        )}
      </div>

      {needsLogin && (
        <p className="m-0 text-sm leading-relaxed border border-warn-line bg-warn-wash rounded-paper px-3 py-2 text-warn">
          That Winnow does not know you yet.{' '}
          <a
            className="text-accent-ink font-semibold underline underline-offset-[3px]"
            href={needsLogin}
            target="_blank"
            rel="noreferrer"
          >
            Sign in there
          </a>
          , then come back and allow again — the session stays in that site&apos;s cookie, never
          here.
        </p>
      )}
      {error && (
        <p className="m-0 text-sm text-danger leading-relaxed" role="alert">
          {error}
        </p>
      )}
    </div>
  );

  return (
    <section
      className="w-full max-w-[46rem] mx-auto mt-8 mb-12 flex flex-col gap-1 px-1"
      aria-label="Sources"
    >
      <div className="mb-1">
        <p className={legend}>Sources</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5">
          <h1 className="m-0 font-serif text-3xl leading-tight">Where your work lives</h1>
          <InfoDot about="sources">
            A project, a trip and its media belong to exactly one source. Nothing is sent anywhere until you connect
            one.
          </InfoDot>
        </div>
      </div>

      {showsOwner(remembered, signedIn) && (
        <Group title="Account">
          <StockageRow />
        </Group>
      )}

      <Group title="This device">
        <LocalRow count={localCount} />
      </Group>

      <Group title="Photo library">
        {connections.map((conn) => (
          <WinnowRow
            key={conn.id}
            conn={conn}
            state={health.get(conn.id) ?? CHECKING}
            count={counts.get(conn.id) ?? NO_DOCS}
            confirming={confirming === conn.id}
            onConfirm={(on) => setConfirming(on ? conn.id : null)}
            onForget={() => forget(conn)}
            onCheck={() => check(conn.id)}
            onError={setError}
          />
        ))}

        {needToken.map((entry) => (
          <SourceRow
            key={entry.baseUrl}
            glyph={sourceIdFor(entry.baseUrl).slice(0, 1).toUpperCase()}
            remote
            dim
            name={sourceIdFor(entry.baseUrl)}
            aside="connected on another device"
            pill={<span className={`${pill} border-line-strong bg-surface text-ink-soft`}>needs a token here</span>}
            actions={
              <button
                type="button"
                className={ghost}
                title="This page is on another site: its sign-in cannot reach here, an app token can"
                onClick={() => {
                  setRaw(entry.baseUrl);
                  setAdding(true);
                  requestAnimationFrame(() => {
                    addressRef.current?.focus({ preventScroll: true });
                    // This page flows: it is the document that scrolls, which `revealInScroller` never touches.
                    const box = addressRef.current?.getBoundingClientRect();
                    if (box) window.scrollBy({ top: box.top - window.innerHeight / 3 });
                  });
                }}
              >
                Connect
              </button>
            }
            facts={null}
          />
        ))}

        {connections.length === 0 && needToken.length === 0 ? (
          <WinnowWayIn
            open={formOpen}
            onOpen={() => {
              setAdding(true);
              requestAnimationFrame(() => addressRef.current?.focus({ preventScroll: true }));
            }}
            form={winnowForm}
          />
        ) : formOpen ? (
          <div className="border border-dashed border-line-strong rounded-paper px-4 py-3.5">{winnowForm}</div>
        ) : (
          <button
            type="button"
            className="self-start mt-0.5 ml-1 p-0 border-0 bg-transparent cursor-pointer text-xs font-semibold text-accent-ink hover:underline"
            onClick={() => {
              setAdding(true);
              requestAnimationFrame(() => addressRef.current?.focus({ preventScroll: true }));
            }}
          >
            ＋ Another Winnow
          </button>
        )}
        {!formOpen && error && (
          <p className="m-0 text-xs text-danger leading-snug" role="alert">
            {error}
          </p>
        )}
      </Group>

      <Group title="Publishing">
        <PostizRow />
      </Group>

      <Group title="Agents">
        <AgentBridgeRow />
      </Group>
    </section>
  );
}

/** A section of the page: its legend, then its rows. */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 mt-4">
      <p className={legend}>{title}</p>
      {children}
    </div>
  );
}

/** This browser: what it holds, counted; how, behind its ⓘ. */
function LocalRow({ count }: { count: DocCount }) {
  const info = useRowInfo(
    'this browser',
    'Media are read from the folders you open, through the browser (File System Access), and never copied. Documents are kept in this browser (IndexedDB).',
  );
  return (
    <SourceRow
      glyph="FS"
      name="This browser"
      aside="and the folders you open"
      pill={
        <span className={`${pill} border-ok-line bg-ok-wash text-ok`}>
          <i className="w-[7px] h-[7px] rounded-full block bg-ok" />
          always on
        </span>
      }
      actions={info.dot}
      facts={
        <>
          <Count n={count.projects} label="projects" />
          <Count n={count.trips} label="trips" />
          <Count n={count.rolls} label="rolls" />
        </>
      }
      note={info.note}
    />
  );
}

/** No Winnow yet: the row that says what one is, its Connect unfolding the address on the row itself. */
function WinnowWayIn({ open, onOpen, form }: { open: boolean; onOpen: () => void; form: React.ReactNode }) {
  const info = useRowInfo(
    'Winnow',
    'Winnow is a photo library you run on your own server. Connected, its pictures and clips are browsed by day beside your folders — and, when it offers the document bucket, your trips and projects can be kept there. Allow makes one request (/api/capabilities), and nothing is stored unless it answers.',
  );
  return (
    <SourceRow
      glyph="W"
      remote
      dashed
      name="Winnow"
      aside="your own photo library server"
      pill={null}
      actions={
        <>
          {!open && (
            <button type="button" className={solid} onClick={onOpen}>
              Connect
            </button>
          )}
          {info.dot}
        </>
      }
      facts={<span>pictures and clips by day, beside your folders</span>}
      note={
        <>
          {info.note}
          {open && <div className="mt-2.5">{form}</div>}
        </>
      }
    />
  );
}

/** One connected Winnow: its state, what it keeps, read when; Refresh and Forget behind ⋯. */
function WinnowRow({
  conn,
  state,
  count,
  confirming,
  onConfirm,
  onForget,
  onCheck,
  onError,
}: {
  conn: WinnowConnection;
  state: SourceHealth;
  count: DocCount;
  confirming: boolean;
  onConfirm: (on: boolean) => void;
  onForget: () => void;
  onCheck: () => void;
  onError: (message: string) => void;
}) {
  const caps = conn.capabilities;
  const readAt = conn.refreshedAt ?? conn.connectedAt;
  const client = new WinnowClient({ baseUrl: conn.baseUrl, auth: conn.auth });
  const down = state.state === 'unreachable' || state.state === 'signin';
  return (
    <SourceRow
      glyph={conn.id.slice(0, 1).toUpperCase()}
      remote
      name={conn.id}
      aside={caps?.viewer ? `${caps.viewer.username} · ${caps.viewer.role}` : null}
      dim={down}
      pill={<HealthPill health={state} />}
      actions={
        confirming ? null : (
          <>
            {state.state === 'signin' && sesameOpens(conn) && (
              <button
                type="button"
                className={solid}
                onClick={() =>
                  void signInWithSesame('#/sources').catch((err: unknown) =>
                    onError(err instanceof Error ? err.message : String(err)),
                  )
                }
              >
                Sign in with Sésame
              </button>
            )}
            {state.state === 'signin' && !sesameOpens(conn) && (
              <a className={solid} href={client.loginUrl()} target="_blank" rel="noreferrer">
                Sign in there
              </a>
            )}
            <OverflowMenu
              label={`More for ${conn.id}`}
              items={[
                {
                  id: 'refresh',
                  label: state.state === 'reachable' ? 'Refresh' : 'Retry',
                  title: `Ask ${conn.id} what it can do, and store the answer`,
                  disabled: state.state === 'checking',
                  onSelect: onCheck,
                },
                { id: 'forget', label: 'Forget', danger: true, onSelect: () => onConfirm(true) },
              ]}
            />
          </>
        )
      }
      facts={
        caps ? (
          <>
            {/* Read with `?.`: a sheet missing a group must not crash the screen that can forget the connection. */}
            <span
              title={`api v${caps.api?.version ?? '?'} · proxies ${
                caps.media?.proxies
                  ? `${caps.media.proxies.video?.height ?? '?'}p / ${caps.media.proxies.photo?.size ?? '?'}px`
                  : '—'
              } · sidecars ${caps.media?.sidecars ? 'srt' : '—'}`}
            >
              documents{' '}
              <b className="text-ink-soft font-medium">
                {caps.documents?.bucket ? (caps.documents.kinds ?? ['on']).join(' · ') : '—'}
              </b>
            </span>
            {count.projects + count.trips + count.rolls > 0 && <Fact label="here" value={describeDocs(count)} />}
            <Fact label="read" value={describeAgo(Date.now() - readAt)} />
          </>
        ) : (
          <Fact label="capabilities" value="never read" />
        )
      }
      note={
        confirming ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-2 border border-danger-line bg-danger-wash rounded-paper px-3 py-2">
            <span className="text-xs text-danger leading-snug grow basis-[18rem]">{forgetWarning(conn.id, count)}</span>
            <span className="flex gap-2 ml-auto">
              <button type="button" className={danger} onClick={onForget}>
                Forget it
              </button>
              <button type="button" className={ghost} onClick={() => onConfirm(false)}>
                Keep
              </button>
            </span>
          </div>
        ) : state.reason ? (
          <p
            className={`m-0 mt-1.5 text-xs leading-snug border rounded-paper px-3 py-2 ${
              state.state === 'signin'
                ? 'text-warn bg-warn-wash border-warn-line'
                : 'text-danger bg-danger-wash border-danger-line'
            }`}
          >
            {state.reason}
            {count.projects + count.trips + count.rolls > 0 && (
              <>
                {' '}
                {describeDocs(count)} came from it — the copies in this browser still open, they just cannot save back.
              </>
            )}
          </p>
        ) : null
      }
    />
  );
}

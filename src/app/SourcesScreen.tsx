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

import { Fact, SourceRow, danger, ghost, legend, pill, solid } from './source-row';
import PostizRow from './PostizRow';
import StockageRow from './StockageRow';
import { getSesameSession, signInWithSesame } from '../shared/sources/stockage/session';
import { useConnectionsState, useConnectionsSync } from '../shared/sources/stockage/use-connections';

/** The dot + words for a state, in the four shapes an instance can be in. */
function HealthPill({ health }: { health: SourceHealth }) {
  const dot = 'w-[7px] h-[7px] rounded-full block';
  switch (health.state) {
    case 'reachable':
      return (
        <span className={`${pill} border-ok-line bg-ok-wash text-ok`}>
          <i className={`${dot} bg-ok`} />
          reachable{health.latencyMs !== null && ` · ${health.latencyMs} ms`}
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
  return (
    <SourceRow
      glyph="AI"
      name="Agent bridge"
      aside="an AI app on this computer edits in this tab"
      dim={!on}
      pill={<BridgeStatePill bridge={bridge} />}
      actions={<BridgeConnect bridge={bridge} />}
      facts={
        <>
          <Fact label="address" value={`127.0.0.1:${bridge.status === 'off' ? BRIDGE_DEFAULT_PORT : bridge.port}`} />
          <Fact label="scope" value="this tab" />
          <Fact
            label="bridge"
            value={
              bridge.status === 'connected'
                ? `${bridgeLabel(bridge.bridge)}${bridge.bridge !== null && bridge.bridge >= BRIDGE_VERSION ? ' · up to date' : ` · ${bridgeLabel(BRIDGE_VERSION)} is out`}`
                : `latest ${bridgeLabel(BRIDGE_VERSION)}`
            }
          />
          {bridge.status === 'connected' && (
            <>
              <Fact label="commands run" value={String(bridge.runs)} />
              {bridge.last && <Fact label="last" value={`${bridge.last.command}${bridge.last.ok ? '' : ' (refused)'}`} />}
            </>
          )}
        </>
      }
      note={
        <p className="m-0 mt-1.5 text-xs text-muted leading-snug">
          {sentence && `${sentence} `}
          <a href="#/agents" className="text-accent-ink font-semibold no-underline hover:underline">
            {bridge.status === 'connected' && (bridge.bridge === null || bridge.bridge < BRIDGE_VERSION)
              ? `Update the bridge to ${bridgeLabel(BRIDGE_VERSION)}`
              : on
                ? 'Setup guide'
                : 'Set up Claude in three steps'}{' '}
            →
          </a>
        </p>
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

  return (
    <section
      className="w-full max-w-[46rem] mx-auto mt-8 mb-12 flex flex-col gap-6 px-1"
      aria-label="Sources"
    >
      <div>
        <p className={legend}>Sources</p>
        <h1 className="m-0 mt-1 font-serif text-3xl leading-tight">Where your work lives</h1>
        <p className="m-0 mt-1.5 text-sm text-muted leading-relaxed">
          A project, a trip and its media belong to exactly one source. Nothing is sent anywhere
          until you connect one, or sign in to your storage.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <SourceRow
          glyph="FS"
          name={LOCAL_SOURCE.label}
          aside="this browser · the folders you open"
          pill={
            <span className={`${pill} border-ok-line bg-ok-wash text-ok`}>
              <i className="w-[7px] h-[7px] rounded-full block bg-ok" />
              always on
            </span>
          }
          facts={
            <>
              <Fact label="projects" value={String(localCount.projects)} />
              <Fact label="trips" value={String(localCount.trips)} />
              <Fact label="rolls" value={String(localCount.rolls)} />
              <Fact label="media" value="File System Access" />
              <Fact label="documents" value="IndexedDB" />
              <Fact label="scheduling" value="—" />
            </>
          }
        />

        <StockageRow />

        {connections.map((conn) => {
          const state = health.get(conn.id) ?? CHECKING;
          const caps = conn.capabilities;
          const count = counts.get(conn.id) ?? NO_DOCS;
          const readAt = conn.refreshedAt ?? conn.connectedAt;
          const client = new WinnowClient({ baseUrl: conn.baseUrl, auth: conn.auth });
          const down = state.state === 'unreachable' || state.state === 'signin';
          return (
            <SourceRow
              key={conn.id}
              glyph={conn.id.slice(0, 1).toUpperCase()}
              remote
              name={conn.id}
              aside={
                caps?.viewer
                  ? `${caps.viewer.username} · ${caps.viewer.role}`
                  : `read ${describeAgo(Date.now() - readAt)}`
              }
              dim={down}
              pill={<HealthPill health={state} />}
              actions={
                confirming === conn.id ? null : (
                  <>
                    {state.state === 'signin' && sesameOpens(conn) && (
                      <button
                        type="button"
                        className={solid}
                        onClick={() =>
                          void signInWithSesame('#/sources').catch((err: unknown) =>
                            setError(err instanceof Error ? err.message : String(err)),
                          )
                        }
                      >
                        Sign in with Sésame
                      </button>
                    )}
                    {state.state === 'signin' && !sesameOpens(conn) && (
                      <a
                        className={solid}
                        href={client.loginUrl()}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Sign in there
                      </a>
                    )}
                    <button
                      type="button"
                      className={ghost}
                      onClick={() => check(conn.id)}
                      disabled={state.state === 'checking'}
                      title={`Ask ${conn.id} what it can do, and store the answer`}
                    >
                      {state.state === 'reachable' ? 'Refresh' : 'Retry'}
                    </button>
                    <button
                      type="button"
                      className={danger}
                      onClick={() => setConfirming(conn.id)}
                    >
                      Forget
                    </button>
                  </>
                )
              }
              facts={
                caps ? (
                  <>
                    {/* Every group read with `?.`: a sheet missing one must not
                        crash the screen that can forget the connection. */}
                    <Fact label="api" value={`v${caps.api?.version ?? '?'}`} />
                    <Fact
                      label="proxies"
                      value={
                        caps.media?.proxies
                          ? `${caps.media.proxies.video?.height ?? '?'}p / ${caps.media.proxies.photo?.size ?? '?'}px`
                          : '—'
                      }
                    />
                    <Fact label="sidecars" value={caps.media?.sidecars ? 'srt' : '—'} />
                    <Fact
                      label="documents"
                      value={
                        caps.documents?.bucket ? (caps.documents.kinds ?? ['on']).join(' · ') : '—'
                      }
                    />
                    <Fact label="here" value={describeDocs(count)} />
                    <Fact label="read" value={describeAgo(Date.now() - readAt)} />
                  </>
                ) : (
                  <Fact label="capabilities" value="never read" />
                )
              }
              note={
                confirming === conn.id ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 border border-danger-line bg-danger-wash rounded-paper px-3 py-2">
                    <span className="text-xs text-danger leading-snug grow basis-[18rem]">
                      {forgetWarning(conn.id, count)}
                    </span>
                    <span className="flex gap-2 ml-auto">
                      <button type="button" className={danger} onClick={() => forget(conn)}>
                        Forget it
                      </button>
                      <button
                        type="button"
                        className={ghost}
                        onClick={() => setConfirming(null)}
                      >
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
                        {describeDocs(count)} came from it — the copies in this browser still open,
                        they just cannot save back.
                      </>
                    )}
                  </p>
                ) : null
              }
            />
          );
        })}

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
                  addressRef.current?.focus({ preventScroll: true });
                  // This page flows: it is the document that scrolls, which `revealInScroller` never touches.
                  const box = addressRef.current?.getBoundingClientRect();
                  if (box) window.scrollBy({ top: box.top - window.innerHeight / 3 });
                }}
              >
                Connect
              </button>
            }
            facts={null}
          />
        ))}
      </div>

      <div className="flex flex-col gap-3 border border-dashed border-line-strong rounded-paper-lg px-4 py-4">
        <label className="flex flex-col gap-1.5">
          <span className={legend}>{connections.length > 0 ? 'Connect another' : 'Connect a Winnow'}</span>
          <input
            ref={addressRef}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && ready && !busy) void allow();
            }}
            placeholder="https://winnow.example"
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
          {!raw.trim() && (
            <span className="text-xs text-faint">
              An instance becomes a source: its pictures and clips browsed by day, beside your own
              folders — and, when it offers the document bucket, your trips and projects kept there.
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

        <div className="flex items-center gap-3 flex-wrap">
          <button type="button" onClick={() => void allow()} disabled={!ready || busy} className={solid}>
            {busy ? 'Asking…' : already ? 'Allow again' : 'Allow'}
          </button>
          <span className="text-xs text-muted">
            One request is made — <code className="font-mono text-xs">/api/capabilities</code>{' '}
            — and nothing is stored unless it answers.
          </span>
          {sentByLink && (
            <button type="button" onClick={() => navigate(after)} className={`${ghost} ml-auto`}>
              Not now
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

      <div className="flex flex-col gap-2">
        <p className={legend}>Publishing</p>
        <PostizRow />
      </div>

      <div className="flex flex-col gap-2">
        <p className={legend}>Agents</p>
        <AgentBridgeRow />
      </div>
    </section>
  );
}

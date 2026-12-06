import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { navigate } from './use-hash-route';
import { legend, pill } from './source-row';
import { buttonClass } from '../shared/ui/Button';
import { WinnowClient, WinnowError } from '../shared/sources/winnow/client';
import { getWinnowConnection, listWinnowConnections, subscribeWinnowConnections } from '../shared/sources/winnow/store';
import { refreshCapabilitiesOnce } from '../shared/sources/winnow/refresh-capabilities';
import WinnowThumb from '../shared/sources/winnow/WinnowThumb';
import {
  HANDOFF_TOOLS,
  canSplit,
  handoffDays,
  handoffDocName,
  handoffPath,
  handoffTarget,
  initialTool,
  leftOutLine,
  parseHandoffQuery,
  preselectedTarget,
  toolFit,
  type HandoffTool,
  type WinnowHandoff,
} from '../shared/sources/winnow/handoff';
import { DEFAULT_SOURCE_ID } from '../shared/sources/source';
import { useAssetLibrary } from '../shared/library/AssetLibraryContext';
import { DESTINATIONS, landSplit, type Landed, type SplitLanded, type TargetDoc } from './handoff-targets';
import { startTask, type TaskHandle } from '../shared/tasks/tasks';

/** How many tiles the contact strip draws before "+N more". */
const STRIP = 24;
/** Ids per `/api/assets?ids=` read when the refs are built. */
const ID_CHUNK = 400;

type Load =
  | { state: 'loading' }
  | { state: 'older' }
  | { state: 'ready'; handoff: WinnowHandoff }
  | { state: 'failed'; error: WinnowError | Error };

/** The address `#/sources` proposes for a host: plain http only to this machine. */
function instanceAddress(host: string): string {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  return `${local ? 'http' : 'https'}://${host}`;
}

function n(v: number): string {
  return v.toLocaleString('en-GB');
}
function plural(v: number, one: string, many: string): string {
  return `${n(v)} ${v === 1 ? one : many}`;
}

/**
 * `#/handoff?source=<host>&id=<uuid>` — media a Winnow handed to Atelier
 * ("Open in Atelier" there; `shared/sources/winnow/handoff.ts`).
 *
 * The link PROPOSES, it never fetches: an instance this browser has not been
 * allowed to read goes through `#/sources`' Allow first and comes back here.
 * Nothing is built on arrival — the person sees what came and confirms. Three
 * tools take it (`handoff-targets.ts`): Develop (a roll), the Studio (a
 * project, the media fetched into the Library) and Trips (a trip over the
 * days), each as a new document or added to one already started; then the
 * hand-off is CLAIMED so Winnow's "In Atelier" band links back.
 */
export default function HandoffScreen({ query }: { query: string }) {
  const link = useMemo(() => parseHandoffQuery(query), [query]);
  const connections = useSyncExternalStore(subscribeWinnowConnections, listWinnowConnections);
  const conn = link ? (connections.find((c) => c.id === link.source) ?? null) : null;
  const connId = conn?.id ?? null;
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!link || !connId) return;
    let alive = true;
    setLoad({ state: 'loading' });
    void (async () => {
      let c = getWinnowConnection(connId);
      // A sheet read before the instance learned hand-offs: ask it again, once.
      if (c && !c.capabilities?.handoffs) {
        await refreshCapabilitiesOnce(c);
        c = getWinnowConnection(connId);
      }
      if (!alive || !c) return;
      if (!c.capabilities?.handoffs) {
        setLoad({ state: 'older' });
        return;
      }
      try {
        const handoff = await new WinnowClient({ baseUrl: c.baseUrl, auth: c.auth }).handoff(link.id);
        if (alive) setLoad({ state: 'ready', handoff });
      } catch (err) {
        if (alive) setLoad({ state: 'failed', error: err instanceof Error ? err : new Error(String(err)) });
      }
    })();
    return () => {
      alive = false;
    };
  }, [link, connId, round]);

  const frame = (children: React.ReactNode) => (
    <section className="w-full max-w-[46rem] mx-auto mt-8 mb-12 flex flex-col gap-5 px-1" aria-label="Hand-off from Winnow">
      {children}
    </section>
  );

  if (!link) {
    return frame(
      <Head kicker="Winnow" title="This link is not a hand-off">
        A hand-off link names a Winnow and a hand-off, and nothing else. Open it again from Winnow’s “Open in Atelier…”.
      </Head>,
    );
  }

  if (!conn) {
    const back = handoffPath(link);
    return frame(
      <>
        <Head kicker={`From ${link.source}`} title={`Allow ${link.source} first`}>
          This browser has not been allowed to read {link.source} yet — nothing has been sent there. Allow it, and you
          come back here. A link opened from a phone lands in Safari, which keeps its own list.
        </Head>
        <div>
          <button
            type="button"
            className={buttonClass('primary')}
            onClick={() =>
              navigate(
                `/sources?${new URLSearchParams({ instance: instanceAddress(link.source), return: back }).toString()}`,
              )
            }
          >
            Allow {link.source}…
          </button>
        </div>
      </>,
    );
  }

  const client = new WinnowClient({ baseUrl: conn.baseUrl, auth: conn.auth });

  if (load.state === 'loading') {
    return frame(
      <>
        <Head kicker={`From ${conn.id}`} title="Reading the hand-off…" />
        <RunLine words={`Asking ${conn.id} what was sent`} ratio={null} />
      </>,
    );
  }
  if (load.state === 'older') {
    return frame(
      <Head kicker={`From ${conn.id}`} title="This instance does not send hand-offs yet">
        {conn.id} answers, but its version knows nothing of “Open in Atelier”. Update Winnow there, then open the link
        again.
      </Head>,
    );
  }
  if (load.state === 'failed') {
    const e = load.error;
    const kind = e instanceof WinnowError ? e.kind : null;
    return frame(
      <>
        <Head
          kicker={`From ${conn.id}`}
          title={
            kind === 'notfound'
              ? 'Not your hand-off'
              : kind === 'unauthenticated'
                ? `Sign in to ${conn.id}`
                : `${conn.id} did not answer`
          }
        >
          {kind === 'notfound'
            ? `This hand-off is not this account’s on ${conn.id}, or it was forgotten there. A hand-off link only opens for the person who made it.`
            : kind === 'unauthenticated'
              ? 'This browser is not signed in there any more.'
              : e.message}
        </Head>
        <div className="flex gap-2">
          {kind === 'unauthenticated' && (
            <a className={buttonClass('primary')} href={client.loginUrl()} target="_blank" rel="noreferrer">
              Sign in there
            </a>
          )}
          {kind !== 'notfound' && (
            <button type="button" className={buttonClass('default')} onClick={() => setRound((r) => r + 1)}>
              Try again
            </button>
          )}
        </div>
      </>,
    );
  }

  return frame(<Confirm key={load.handoff.id} handoff={load.handoff} client={client} source={conn.id} />);
}

/**
 * A run's one sentence over a bar: filled where the share is known, a sweep
 * where it is not (`DeliverBar`'s `PlainRun`, without a Cancel — nothing here
 * can stop halfway without leaving half a document). A hand-off of hundreds of
 * media takes seconds at each step, and a still screen read as a dead one.
 */
function RunLine({ words, ratio }: { words: string; ratio: number | null }) {
  const known = ratio !== null && ratio > 0;
  return (
    <div className="flex flex-col gap-1.5 min-w-0 max-w-[28rem]" role="status" aria-live="polite">
      <div
        className="relative h-1.5 rounded-[2px] bg-line overflow-hidden"
        role="progressbar"
        aria-label={words}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={known ? Math.round((ratio as number) * 100) : undefined}
      >
        {known ? (
          <span
            className="absolute inset-y-0 left-0 bg-accent transition-[width] duration-200"
            style={{ width: `${Math.min(1, ratio as number) * 100}%` }}
          />
        ) : (
          <span className="absolute inset-y-0 left-0 w-1/2 bg-accent animate-deck-load motion-reduce:animate-none" />
        )}
      </div>
      <span className="font-mono text-2xs text-ink truncate" title={words}>
        {words}
      </span>
    </div>
  );
}

function Head({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
  return (
    <div>
      <p className={legend}>{kicker}</p>
      <h1 className="m-0 mt-1 font-serif text-3xl leading-tight">{title}</h1>
      {children && <p className="m-0 mt-1.5 text-sm text-muted leading-relaxed">{children}</p>}
    </div>
  );
}

const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function whatCame(h: WinnowHandoff): string {
  if (h.scope === 'day' && h.assets[0]?.captured_at) {
    const t = Date.parse(h.assets[0].captured_at.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'));
    if (!Number.isNaN(t)) return DAY.format(t);
  }
  if (h.session) {
    const part = h.scope === 'picks' ? 'The picks of ' : h.scope === 'favourites' ? 'The ♥ of ' : '';
    return `${part}${h.session.name}`;
  }
  return h.scope === 'asset' ? 'One frame' : 'A selection';
}

type Into = { kind: 'new' } | { kind: 'doc'; id: string };

/** The confirmation: what came, which tool, a new document or one already started, one verb. */
function Confirm({ handoff: h, client, source }: { handoff: WinnowHandoff; client: WinnowClient; source: string }) {
  const lib = useAssetLibrary();
  const total = h.counts.photo + h.counts.video;
  const notReady = h.assets.filter((a) => !a.ready).length;
  const days = handoffDays(h.assets);
  const [tool, setTool] = useState<HandoffTool | null>(() => initialTool(h));
  const dest = tool && tool !== 'ask' ? DESTINATIONS[tool] : null;
  const [docs, setDocs] = useState<TargetDoc[] | null>(null);
  const [into, setInto] = useState<Into>({ kind: 'new' });
  const [name, setName] = useState(() => handoffDocName(h));
  const [keepOn, setKeepOn] = useState<string>(DEFAULT_SOURCE_ID);
  const [busy, setBusy] = useState<string | null>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // Where a mixed hand-off's videos go when Develop takes it: clips on the
  // roll (the default), or a Studio project of their own (`landSplit`).
  const [videosTo, setVideosTo] = useState<'roll' | 'studio'>('roll');
  const [done, setDone] = useState<SplitLanded | null>(null);
  const preset = dest ? preselectedTarget(h, dest.kind) : null;
  const remote = dest ? dest.keptOn(source) : null;

  // The tool's own documents, re-read when the tool changes. The one Winnow
  // chose to continue — kept on the instance but never opened in this browser
  // (another device's) — is fetched and mirrored first, as a gallery opens a
  // document only there.
  useEffect(() => {
    if (!dest) return;
    let alive = true;
    setDocs(null);
    setInto({ kind: 'new' });
    setKeepOn(dest.keptOn(source) ? source : DEFAULT_SOURCE_ID);
    void (async () => {
      let all = await dest.list();
      const r = dest.keptOn(source);
      if (preset && r && !all.some((d) => d.id === preset.id) && (await dest.mirror(r, preset.id))) {
        all = await dest.list();
      }
      if (!alive) return;
      const sorted = [...all].sort((a, b) => b.updatedAt - a.updatedAt);
      setDocs(sorted);
      if (preset && sorted.some((d) => d.id === preset.id)) setInto({ kind: 'doc', id: preset.id });
    })();
    return () => {
      alive = false;
    };
    // `preset` follows `dest`, which is what this re-reads on.
  }, [dest, source]);

  const target = into.kind === 'doc' ? (docs?.find((d) => d.id === into.id) ?? null) : null;
  const presetMissing = preset && docs && !docs.some((d) => d.id === preset.id);
  const fits = tool ? toolFit(tool, h) : null;
  const canGo = !busy && !!dest && fits?.ok === true && (into.kind === 'new' ? name.trim() !== '' : !!target);
  const mixed = dest?.tool === 'develop' && canSplit(h);
  const split = mixed && videosTo === 'studio';

  async function go() {
    if (!canGo || !dest) return;
    setProblem(null);
    // The masthead's pill says it too: a run of hundreds of media outlives a
    // glance at this screen.
    const task: TaskHandle = startTask({ label: `Opening ${n(total)} from ${source} in ${dest.label}` });
    const progress = (words: string, share: number | null = null) => {
      setBusy(words);
      setRatio(share);
      task.update({ detail: words, progress: share });
    };
    /** The rows behind the ids, read once per run, in the hand-off's order. */
    const rowsOf = async () => {
      const ids = h.assets.map((a) => a.id);
      const rows = [];
      for (let i = 0; i < ids.length; i += ID_CHUNK) {
        const end = Math.min(ids.length, i + ID_CHUNK);
        progress(`Reading ${n(i + 1)}–${n(end)} of ${n(ids.length)} from ${source}…`, i / ids.length);
        rows.push(...(await client.assetsByIds(ids.slice(i, i + ID_CHUNK))));
      }
      return rows;
    };
    progress('Starting…');
    const claim = async (landed: Landed) => {
      if (landed.claimsItself) return;
      progress(`Telling ${source} where it went…`);
      const pointer = handoffTarget(dest.kind, landed.id, landed.name || name, landed.route);
      // The document stands either way; a claim that does not land only
      // costs Winnow's link back.
      if (pointer) await client.claimHandoff(h.id, pointer).catch(() => undefined);
    };
    try {
      const input = { handoff: h, client, source, rows: rowsOf, addFiles: lib.addFiles, progress };
      if (split) {
        // Two documents: the person opens the one they want from here.
        const made = await landSplit(input, { name, keepOn, addToRoll: into.kind === 'doc' && target ? target.id : null });
        await claim(made.roll);
        setBusy(null);
        setRatio(null);
        setDone(made);
        return;
      }
      const landed = into.kind === 'doc' && target ? await dest.addTo(input, target.id) : await dest.make(input, name, keepOn);
      await claim(landed);
      progress(`Opening ${dest.label}…`);
      landed.open();
    } catch (err) {
      setProblem(err instanceof Error ? err.message : String(err));
      setBusy(null);
      setRatio(null);
    } finally {
      task.done();
    }
  }

  const label = 'flex items-start gap-3 px-3.5 py-2.5 rounded-paper border cursor-pointer';
  const on = 'border-ink bg-surface';
  const off = 'border-line bg-transparent';
  const field = 'px-2.5 py-1.5 rounded-[8px] border border-line-strong bg-paper text-sm';

  if (done) return <SplitDone made={done} source={source} />;

  return (
    <>
      <Head kicker={`From ${source}`} title={whatCame(h)}>
        {h.counts.photo > 0 && h.counts.video > 0
          ? `${plural(total, 'medium', 'media')} — ${plural(h.counts.photo, 'photo', 'photos')} · ${plural(h.counts.video, 'video', 'videos')}`
          : h.counts.video > 0
            ? plural(h.counts.video, 'video', 'videos')
            : plural(h.counts.photo, 'photo', 'photos')}
        {days.length > 1 && ` · ${n(days.length)} days`}
        {h.gone > 0 && ` · ${plural(h.gone, 'is', 'are')} no longer in Winnow`}
        {notReady > 0 && ` · ${n(notReady)} without a preview yet`}
      </Head>

      {h.assets.length > 0 && (
        <div>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))' }}>
            {h.assets.slice(0, STRIP).map((a) => (
              <div key={a.id} className="rounded-[6px] overflow-hidden bg-paper-2">
                <WinnowThumb
                  client={client}
                  id={a.id}
                  label={a.filename.split('.').pop()?.toUpperCase() ?? ''}
                  alt={a.filename}
                  box="w-full h-[56px]"
                />
              </div>
            ))}
          </div>
          {h.assets.length > STRIP && <p className="m-0 mt-1.5 text-xs text-muted">+{n(h.assets.length - STRIP)} more</p>}
          {leftOutLine(h.left_out) && (
            <p className="m-0 mt-2 px-3 py-2 rounded-paper bg-paper-2 text-xs text-muted">{leftOutLine(h.left_out)}</p>
          )}
          {h.session?.path && <p className="m-0 mt-1.5 font-mono text-2xs text-muted break-all">{h.session.path}</p>}
        </div>
      )}

      <fieldset className="m-0 p-0 border-0 flex flex-col gap-2">
        <legend className={`${legend} mb-2`}>Open in</legend>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {HANDOFF_TOOLS.map((t) => {
            const fit = toolFit(t.id, h);
            const chosen = tool === t.id;
            return (
              <label
                key={t.id}
                className={`${label} flex-col gap-0.5 ${chosen ? on : off} ${fit.ok ? '' : 'opacity-50 cursor-not-allowed'}`}
              >
                <input
                  type="radio"
                  name="handoff-tool"
                  className="sr-only"
                  checked={chosen}
                  disabled={!fit.ok || !!busy}
                  onChange={() => setTool(t.id)}
                />
                <span className="text-sm font-semibold">{t.label}</span>
                <span className="text-xs text-muted">{fit.ok ? t.blurb : fit.why}</span>
                {fit.ok && fit.note && (
                  <span className="text-xs text-ink">
                    {t.id === 'develop' && split ? `${plural(h.counts.video, 'video goes', 'videos go')} to a Studio project` : fit.note}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      {dest && (
        <fieldset className="m-0 p-0 border-0 flex flex-col gap-2">
          <legend className={`${legend} mb-2`}>Into</legend>
          <label className={`${label} ${into.kind === 'new' ? on : off}`}>
            <input type="radio" name="handoff-into" checked={into.kind === 'new'} onChange={() => setInto({ kind: 'new' })} />
            <span className="flex-1 min-w-0 flex flex-col gap-1.5">
              <span className="text-sm font-semibold">
                A new {dest.noun}
                {dest.tool === 'roadtrip' && days.length > 0 && (
                  <span className="font-normal text-muted">
                    {' '}
                    · {days.length === 1 ? days[0] : `${days[0]} → ${days[days.length - 1]}`}
                  </span>
                )}
              </span>
              {into.kind === 'new' && (
                <span className="flex flex-wrap items-center gap-2">
                  <input
                    className={`${field} flex-1 min-w-[12rem]`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    aria-label={`The ${dest.noun}’s name`}
                  />
                  <select className={field} value={keepOn} onChange={(e) => setKeepOn(e.target.value)} aria-label="Where it is kept">
                    {remote && <option value={source}>Kept on {source}</option>}
                    <option value={DEFAULT_SOURCE_ID}>Kept in this browser</option>
                  </select>
                </span>
              )}
            </span>
          </label>
          {docs && docs.length > 0 && (
            <label className={`${label} ${into.kind === 'doc' ? on : off}`}>
              <input
                type="radio"
                name="handoff-into"
                checked={into.kind === 'doc'}
                onChange={() =>
                  setInto({ kind: 'doc', id: preset && docs.some((d) => d.id === preset.id) ? preset.id : docs[0].id })
                }
              />
              <span className="flex-1 min-w-0 flex flex-col gap-1.5">
                <span className="text-sm font-semibold">
                  {dest.tool === 'roadtrip' ? 'Add these days to a trip' : `Add to a ${dest.noun} already started`}
                </span>
                {into.kind === 'doc' && (
                  <select
                    className={`${field} max-w-full`}
                    value={into.id}
                    onChange={(e) => setInto({ kind: 'doc', id: e.target.value })}
                    aria-label={`Which ${dest.noun}`}
                  >
                    {docs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} · {d.detail}
                        {preset?.id === d.id ? ' · chosen in Winnow' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </span>
            </label>
          )}
          {presetMissing && (
            <p className="m-0 text-xs text-muted">
              Winnow asked to add to «{preset.title}», which neither this browser nor {source} holds any more — make a
              new {dest.noun} instead.
            </p>
          )}
          {mixed && (
            <div className="flex flex-col gap-1.5 mt-1">
              <span className={legend}>The {plural(h.counts.video, 'video', 'videos')}</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    ['roll', 'Clips on the roll', 'Graded with the photos: colour, look and crop.'],
                    ['studio', 'A Studio project', 'Their own project, under the same name, ready to cut.'],
                  ] as const
                ).map(([value, title, blurb]) => (
                  <label key={value} className={`${label} ${videosTo === value ? on : off}`}>
                    <input
                      type="radio"
                      name="handoff-videos"
                      checked={videosTo === value}
                      disabled={!!busy}
                      onChange={() => setVideosTo(value)}
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold">{title}</span>
                      <span className="text-xs text-muted">{blurb}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {dest.tool === 'studio' && (
            <p className="m-0 text-xs text-muted">
              The {n(total)} proxies are fetched into the Library first, then the project opens on them.
            </p>
          )}
        </fieldset>
      )}

      {problem && <p className="m-0 text-sm text-danger">{problem}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={buttonClass('primary')} disabled={!canGo} onClick={() => void go()}>
          {busy
            ? 'Working…'
            : split
              ? target
                ? `Add ${n(h.counts.photo)} to «${target.name}», ${n(h.counts.video)} to a project`
                : 'Make the roll and the project'
              : dest
                ? dest.verb(target, total)
                : 'Open'}
        </button>
        {!busy && (
          <>
            <a href="#/" className={buttonClass('ghost')}>
              Not now
            </a>
            <span className={`${pill} border-line text-muted`}>nothing is made until you confirm</span>
          </>
        )}
      </div>
      {busy && <RunLine words={busy} ratio={ratio} />}
    </>
  );
}

/**
 * After a split: two documents, so the person picks which to open — the roll
 * first (the tool they chose). The project's clips were fetched into THIS
 * tab's Library, which a reload empties (the Studio destination's rule: a
 * project made from a hand-off records no refs), so it says so.
 */
function SplitDone({ made, source }: { made: SplitLanded; source: string }) {
  const { roll, project } = made;
  return (
    <>
      <Head kicker={`From ${source}`} title={project ? 'A roll and a project' : 'A roll'}>
        «{roll.name}» in Develop — {plural(made.photos, 'photo', 'photos')}
        {project && ` · «${project.name}» in the Studio — ${plural(made.videos, 'clip', 'clips')}`}
      </Head>
      {made.projectProblem && <p className="m-0 text-sm text-danger">No project: {made.projectProblem}</p>}
      {roll.claimsItself && (
        <p className="m-0 text-sm text-muted">The photos join «{roll.name}» when it opens.</p>
      )}
      {project && (
        <p className="m-0 text-sm text-muted">
          The clips are in this tab’s Library: open the project before closing the tab.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={buttonClass('primary')} onClick={roll.open}>
          Open the roll
        </button>
        {project && (
          <button type="button" className={buttonClass('default')} onClick={project.open}>
            Open the project
          </button>
        )}
      </div>
    </>
  );
}

import { useEffect, useState } from 'react';
import { PostizClient, PostizError, findApi, postizHome, type PostizChannel } from '../shared/sources/postiz/client';
import { keepPostiz, postizProblem, startPostizSignIn } from '../shared/sources/postiz/oauth';
import { forgetPostiz, publishChannel, updatePostiz, type PostizConnection } from '../shared/sources/postiz/store';
import NetworkMark from '../shared/sources/postiz/NetworkMark';
import { networkOf } from '../shared/sources/postiz/networks';
import { useConnectionsState } from '../shared/sources/stockage/use-connections';
import { usePostiz } from '../shared/sources/postiz/use-postiz';
import { DEFAULT_RHYTHM, rhythmSlotLabel, type Rhythm, type RhythmSlot } from '../shared/sources/postiz/rhythm';
import OverflowMenu from '../shared/ui/OverflowMenu';
import { focusOnMount } from '../shared/ui/focus';
import { Fold, SourceRow, danger, ghost, pill, solid } from './source-row';

const input = 'font-mono text-sm px-3 py-1.5 border border-line-strong rounded-paper bg-paper text-ink focus:outline-none focus:border-accent';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ZONES = ['Europe/Paris', 'Europe/London', 'Australia/Sydney', 'Australia/Perth', 'America/New_York'];

/**
 * Sources › *Publishing* (lab 12): the person's own Postiz — connected by
 * signing in to it (`oauth.ts`) or by an API key they paste, the accounts it publishes to (lab 18: every network
 * Recap posts to — Instagram, TikTok, YouTube, Bluesky, Threads, X — the one
 * checked first ringed), the collaborator it proposes, and their RHYTHM (the
 * week's slots, a ceiling a week). One request on connect (`/is-connected`,
 * then `/integrations`); opening this page, or *Refresh*, re-asks.
 */
export default function PostizRow() {
  const conn = usePostiz();
  const [state, setState] = useState<'asking' | 'ok' | 'refused' | 'down'>('asking');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(postizProblem());
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    if (!conn) return;
    let alive = true;
    setState('asking');
    const client = new PostizClient(conn.apiBase, conn.apiKey);
    client
      .channels()
      .then((channels) => {
        if (!alive) return;
        setState('ok');
        updatePostiz({ channels });
      })
      .catch((err: unknown) => alive && setState(err instanceof PostizError && (err.status === 401 || err.status === 403) ? 'refused' : 'down'));
    return () => {
      alive = false;
    };
    // Re-asked when another Postiz is connected, not on every edit of the rhythm.
  }, [conn?.apiBase, conn?.apiKey, asked]);

  if (!conn) return <PostizConnect />;
  const dot = 'w-[7px] h-[7px] rounded-full block';
  const health =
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
      <span className={`${pill} border-danger-line bg-danger-wash text-danger`}>
        <i className={`${dot} bg-danger`} />
        {state === 'refused' ? 'access refused' : 'unreachable'}
      </span>
    );
  return (
    <SourceRow
      glyph="PZ"
      remote
      name={new URL(conn.apiBase).host}
      aside={null}
      pill={health}
      actions={
        confirming ? (
          <>
            <button type="button" className={danger} onClick={() => forgetPostiz()}>
              Forget it
            </button>
            <button type="button" className={ghost} onClick={() => setConfirming(false)}>
              Keep
            </button>
          </>
        ) : (
          <>
            {state === 'refused' && (
              <button
                type="button"
                className={solid}
                onClick={() => {
                  setError(null);
                  startPostizSignIn(conn.apiBase, conn).catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
                }}
                title="Opens your Postiz, which gives this browser a new access"
              >
                Sign in again
              </button>
            )}
            <OverflowMenu
              label={`More for ${new URL(conn.apiBase).host}`}
              items={[
                {
                  id: 'refresh',
                  label: state === 'asking' ? 'Asking…' : 'Refresh',
                  title: 'Ask your Postiz again — after adding a network there',
                  disabled: state === 'asking',
                  onSelect: () => setAsked((n) => n + 1),
                },
                {
                  id: 'forget',
                  label: 'Forget',
                  title: 'Drops the address and its access from this browser. Nothing changes in Postiz, where you can revoke it in Settings.',
                  danger: true,
                  onSelect: () => setConfirming(true),
                },
              ]}
            />
          </>
        )
      }
      facts={<ChannelPicker conn={conn} channels={conn.channels} />}
      note={
        <div className="mt-1.5 flex flex-col">
          {error && (
            <p className="m-0 mb-1.5 text-xs text-danger" role="alert">
              {error}
            </p>
          )}
          <Fold label={`Rhythm · ${conn.rhythm.slots.map(shortSlot).join(' · ')}`} value={`${conn.rhythm.perWeek} a week`}>
            <RhythmEditor rhythm={conn.rhythm} onChange={(rhythm) => updatePostiz({ rhythm })} onError={setError} />
          </Fold>
          <Fold label="Collaborator" value={conn.collaborator ? `@${conn.collaborator}` : 'none'}>
            <input
              className={`${input} w-full`}
              value={conn.collaborator}
              onChange={(e) => updatePostiz({ collaborator: e.target.value })}
              placeholder="instagram handle, without @"
              spellCheck={false}
              aria-label="A collaborator Recap proposes"
              title="A collaborator Recap proposes on Instagram"
            />
          </Fold>
        </div>
      }
    />
  );
}

/** A slot as the folded rhythm says it: `Tue 9:00`. (pure) */
function shortSlot(s: RhythmSlot): string {
  return rhythmSlotLabel(s).replace(/^(\w{3})\w*/, '$1');
}

function ChannelPicker({ conn, channels }: { conn: PostizConnection; channels: PostizChannel[] }) {
  const chosen = publishChannel(conn);
  if (!channels.length)
    return <span className="font-sans text-xs">No account in this Postiz yet: add one there (Add Channel), then Refresh in ⋯.</span>;
  return (
    <span
      className="flex flex-wrap items-center gap-1.5 font-sans"
      role="radiogroup"
      aria-label="The account Recap checks first"
      title="A recap goes out on any of these — chosen in its Export › Publish. The ringed one is checked the first time."
    >
      {channels.map((c) => {
        const net = networkOf(c.identifier);
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={chosen?.id === c.id}
            disabled={c.disabled || !net}
            title={!net ? `Recap does not post to ${c.identifier} yet` : c.disabled ? 'Reconnect it in your Postiz' : `${net.label} · checked first in a recap’s Publish`}
            onClick={() => updatePostiz({ channelId: c.id })}
            className={`inline-flex items-center gap-1.5 pl-0.5 pr-2.5 py-0.5 min-h-8 pointer-coarse:min-h-11 rounded-full border text-xs cursor-pointer disabled:opacity-40 disabled:cursor-default ${chosen?.id === c.id ? 'border-accent bg-accent-wash text-ink' : 'border-line-strong text-ink-soft hover:border-accent'}`}
          >
            <NetworkMark identifier={c.identifier} picture={c.picture} size="sm" className="w-6 h-6" />
            {c.name}
          </button>
        );
      })}
    </span>
  );
}

function RhythmEditor({ rhythm, onChange, onError }: { rhythm: Rhythm; onChange: (r: Rhythm) => void; onError: (e: string | null) => void }) {
  const set = (slots: RhythmSlot[]) => onChange({ ...rhythm, slots });
  const zones = [...new Set([rhythm.timeZone, ...ZONES, Intl.DateTimeFormat().resolvedOptions().timeZone])];
  return (
    <div className="flex flex-col gap-1.5" title="Recap proposes the next free slot; past the ceiling or two the same day, it says so — it never stops you.">
      <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
        {rhythm.slots.map((s, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2">
            <select className={input} value={s.day} aria-label={`Slot ${i + 1}: day`} onChange={(e) => set(rhythm.slots.map((x, k) => (k === i ? { ...x, day: Number(e.target.value) } : x)))}>
              {DAYS.map((d, k) => (
                <option key={d} value={k}>
                  {d}
                </option>
              ))}
            </select>
            <input type="time" className={input} value={s.time} aria-label={`Slot ${i + 1}: time`} onChange={(e) => e.target.value && set(rhythm.slots.map((x, k) => (k === i ? { ...x, time: e.target.value } : x)))} />
            <button
              type="button"
              className={ghost}
              disabled={rhythm.slots.length < 2}
              onClick={() => set(rhythm.slots.filter((_, k) => k !== i))}
              aria-label={`Remove ${rhythmSlotLabel(s)}`}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={ghost} disabled={rhythm.slots.length >= 14} onClick={() => set([...rhythm.slots, { day: 3, time: '12:00' }])}>
          + A slot
        </button>
        <label className="inline-flex items-center gap-2 text-xs text-muted">
          At most
          <input
            type="number"
            min={1}
            max={21}
            className={`${input} w-16`}
            value={rhythm.perWeek}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isInteger(n) && n >= 1 && n <= 21) {
                onError(null);
                onChange({ ...rhythm, perWeek: n });
              }
            }}
            aria-label="Posts a week at most"
          />
          a week
        </label>
        <select className={input} value={rhythm.timeZone} onChange={(e) => onChange({ ...rhythm, timeZone: e.target.value })} aria-label="Time zone of the slots">
          {zones.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
        <button type="button" className={ghost} onClick={() => onChange(DEFAULT_RHYTHM)} title="Tuesday 9:00, Friday 19:00, Sunday 10:00 in Paris — three a week">
          Reset
        </button>
      </div>
    </div>
  );
}

function PostizConnect() {
  // One connected on another device: its address and choices came with Sésame, its key never does.
  const { offerPostiz } = useConnectionsState();
  const [typed, setTyped] = useState<string | null>(null);
  const address = typed ?? (offerPostiz ? postizHome(offerPostiz.apiBase) : '');
  const [withKey, setWithKey] = useState(false);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(postizProblem());
  // Folded to its Connect, unless there is something to finish: an offer from another device, a refusal to say.
  const [asked, setOpen] = useState(false);
  const open = asked || offerPostiz !== null || error !== null;
  const ready = address.trim().length > 0 && (!withKey || key.trim().length > 0);
  async function connect() {
    setBusy(true);
    setError(null);
    const choices = offerPostiz && postizHome(offerPostiz.apiBase) === address.trim().replace(/\/+$/, '') ? offerPostiz : null;
    try {
      if (!withKey) {
        // Leaves the page: busy stays on until it does.
        await startPostizSignIn(address, choices);
        return;
      }
      await keepPostiz(await findApi(address, key.trim()), key.trim(), choices);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
    setBusy(false);
  }
  const onEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && ready && !busy) void connect();
  };
  const form = (
    <div className="mt-2 flex flex-col gap-2.5">
      <input
        className={`${input} text-base`}
        value={address}
        onChange={(e) => setTyped(e.target.value)}
        onKeyDown={onEnter}
        placeholder="https://postiz.example"
        ref={asked ? focusOnMount : undefined}
        inputMode="url"
        autoCapitalize="none"
        spellCheck={false}
        aria-label="Postiz address"
      />
      {offerPostiz && typed === null && (
        <span className="text-xs text-muted">Connected on another device — {withKey ? 'paste its API key' : 'sign in'} to use it here, with the same rhythm.</span>
      )}
      {withKey && (
        <input
          className={input}
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          onKeyDown={onEnter}
          placeholder="API key — in Postiz, Settings › Public API"
          autoComplete="off"
          spellCheck={false}
          aria-label="Postiz API key"
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={solid}
          disabled={!ready || busy}
          onClick={() => void connect()}
          title={withKey ? 'Two requests — is the key good, which accounts — and nothing is kept unless they answer' : 'Opens your Postiz, where you allow Atelier, then comes back here'}
        >
          {busy ? (withKey ? 'Asking…' : 'Opening…') : 'Connect Postiz'}
        </button>
        <button
          type="button"
          className={ghost}
          disabled={busy}
          onClick={() => {
            setWithKey(!withKey);
            setError(null);
          }}
        >
          {withKey ? 'Sign in instead' : 'Use an API key'}
        </button>
      </div>
      {error && (
        <p className="m-0 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
  return (
    <SourceRow
      glyph="PZ"
      remote
      dashed
      name="Postiz"
      aside="schedules your posts"
      pill={null}
      actions={
        !open && (
          <button type="button" className={solid} onClick={() => setOpen(true)} title="Your own Postiz: Recap renders a recap, sends it there and schedules it">
            Connect
          </button>
        )
      }
      facts={<span>Instagram · TikTok · YouTube · Bluesky · Threads · X</span>}
      note={open && form}
    />
  );
}

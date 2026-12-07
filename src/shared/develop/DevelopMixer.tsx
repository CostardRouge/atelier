import { useState } from 'react';
import type { FoldSwitch } from './parked';
import DevelopFold from './DevelopFold';
import Segmented from '../ui/Segmented';
import { ToggleField } from '../ui/Inspector';
import { developLinkClass } from './develop-classes';
import { RangeSlider } from './DevelopSliders';
import {
  BAND_CENTRES,
  MIXER_BANDS,
  MIXER_CHANNELS,
  bandLabel,
  isDefaultMixer,
  straightMono,
  withMixerValue,
  withMonoValue,
  withoutMixerChannel,
  type ColourMixer,
  type MixerChannel,
  type MonoMix,
} from './mixer';

const CHANNEL_LABELS: Readonly<Record<MixerChannel, string>> = {
  hue: 'Hue',
  saturation: 'Saturation',
  luminance: 'Luminance',
};

const MONO_HINT =
  'Black and white, and how light each colour becomes in grey — the red, orange or yellow filter a film photographer screwed on, band by band: a blue sky pulled down goes dark behind white clouds, an orange raised lifts a face. A grey stays its own grey. The colour mixer is kept, not applied, and comes back with Colour; the grading wheels still tint the grey, which is how a split tone is made. V switches the treatment.';

const HINT =
  'Eight bands of colour, each moved on its own — darken a blue sky, calm a green lawn, warm a skin — while everything else stays. A grey is never touched, a hue shift keeps its light, and a band fades into its neighbours so no colour falls between two.';

/** The mixer's channel last looked at — this tab's memory, never stored. */
let lastMixerChannel: MixerChannel = 'hue';

/**
 * The colour mixer (`mixer.ts`), Lightroom's HSL panel: one channel at a
 * time — Hue, Saturation or Luminance — over the eight bands, the way
 * Lightroom and Capture One both lay it out, because the eight sliders of one
 * channel are what is compared. A channel with anything in it is marked in
 * the switch, so a move made under another tab is never hidden.
 */
export default function DevelopMixer({
  value,
  onChange,
  mono,
  onMono,
  switched,
}: {
  value: ColourMixer | null | undefined;
  onChange: (mixer: ColourMixer | null) => void;
  /** The black-and-white treatment (`MonoMix`), null for colour. */
  mono: MonoMix | null | undefined;
  onMono: (mono: MonoMix | null) => void;
  /** The fold's on/off switch (`parked.ts`); while off, the value given is the one that waits. */
  switched?: FoldSwitch;
}) {
  // The channel last looked at, kept across pictures for the session: the
  // inspector is built anew per picture and used to reopen on Hue.
  const [channel, setChannelState] = useState<MixerChannel>(() => lastMixerChannel);
  const setChannel = (c: MixerChannel) => {
    lastMixerChannel = c;
    setChannelState(c);
  };
  const used = (c: MixerChannel) => Boolean(value?.[c].some((v) => v !== 0));
  // Lightroom's Treatment, ON THE BAND of the one section it changes (lab L2,
  // 2026-12-07): a switch one can see and press with the fold shut, where the
  // Colour · B&W choice used to appear only once the fold was open. In black
  // and white the same eight bands become eight LIGHTS in grey.
  const treatment = (
    <span className="flex-none inline-flex items-center gap-1.5" title="Black and white (V)">
      <span aria-hidden="true" className={`text-xs select-none ${mono ? 'text-ink' : 'text-ink-soft'}`}>
        B&amp;W
      </span>
      <ToggleField label="Black and white" checked={Boolean(mono)} onChange={(on) => onMono(on ? straightMono() : null)} />
    </span>
  );
  if (mono) {
    const mixed = mono.mix.some((v) => v !== 0);
    return (
      <DevelopFold id="mixer" title="B&W mix" info={<p>{MONO_HINT}</p>} marked switched={switched} dimOff defaultOpen={false} aside={treatment}>
        {MIXER_BANDS.map((band, i) => (
          <RangeSlider
            key={band}
            label={bandLabel(band)}
            swatch={`hsl(${BAND_CENTRES[band]} 75% 52%)`}
            value={mono.mix[i]}
            range={{ min: -100, max: 100, step: 1, unit: '' }}
            onChange={(v) => onMono(withMonoValue(mono, band, v))}
          />
        ))}
        {/* With a switch the reset is the fold's ⋯ (pass E, E7). */}
        {!switched && mixed && (
          <button type="button" className={`${developLinkClass} self-start`} onClick={() => onMono(straightMono())}>
            Reset mix
          </button>
        )}
      </DevelopFold>
    );
  }
  return (
    <DevelopFold
      id="mixer"
      title="Colour mixer"
      info={<p>{HINT}</p>}
      marked={!isDefaultMixer(value)}
      switched={switched}
      dimOff
      defaultOpen={false}
      aside={treatment}
    >
      <Segmented
        fill
        size="sm"
        label="Mixer channel"
        value={channel}
        onChange={setChannel}
        options={MIXER_CHANNELS.map((c) => ({
          id: c,
          label: used(c) ? `${CHANNEL_LABELS[c]} •` : CHANNEL_LABELS[c],
          title: used(c) ? `${CHANNEL_LABELS[c]} — moved` : CHANNEL_LABELS[c],
        }))}
      />
      {MIXER_BANDS.map((band, i) => (
        <RangeSlider
          key={band}
          label={bandLabel(band)}
          swatch={`hsl(${BAND_CENTRES[band]} 75% 52%)`}
          value={value?.[channel][i] ?? 0}
          range={{ min: -100, max: 100, step: 1, unit: '' }}
          onChange={(v) => onChange(withMixerValue(value, channel, band, v))}
        />
      ))}
      {!isDefaultMixer(value) && (
        <span className="flex gap-3">
          {used(channel) && (
            <button type="button" className={developLinkClass} onClick={() => onChange(withoutMixerChannel(value, channel))}>
              Reset {CHANNEL_LABELS[channel].toLowerCase()}
            </button>
          )}
          {!switched && (
            <button type="button" className={developLinkClass} onClick={() => onChange(null)}>
              Reset mixer
            </button>
          )}
        </span>
      )}
    </DevelopFold>
  );
}

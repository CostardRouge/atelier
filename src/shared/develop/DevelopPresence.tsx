import {
  DEFAULT_DETAIL,
  DETAIL_RANGES,
  isDetailParked,
  resetDetail,
  shownDetail,
  storedDetail,
  toggleDetail,
  writeDetail,
  type DetailKey,
  type DetailSettings,
} from '../render/detail';
import DevelopFold from './DevelopFold';
import { DevelopKeySlider, RangeSlider } from './DevelopSliders';
import type { DevelopKey, DevelopSettings } from './develop';
import { foldSwitch, isSet } from './parked';

const DETAIL_HINT =
  'Texture is local contrast at a small scale — pores, bark, fabric — and smooths them below zero. Clarity is the same at a large scale, on the midtones only, so shapes and clouds gain body while the ends are spared. Dehaze reads the haze from the darkest channel around each place and takes it out (or adds one below zero); a bright sky darkens with it, as haze removal does. All three look around the pixel, so their scale is a share of the picture — the stage and the file see the same thing.';

const COLOUR_HINT =
  'Vibrance is saturation weighted by how pale a colour already is, so a strong colour barely moves — that is what protects skin. Saturation moves every colour alike.';

const PRESENCE: readonly { key: DetailKey; label: string }[] = [
  { key: 'texture', label: 'Texture' },
  { key: 'clarity', label: 'Clarity' },
  { key: 'dehaze', label: 'Dehaze' },
];
const PRESENCE_KEYS = PRESENCE.map((p) => p.key);

/** The picture's detail record, where Texture, Clarity and Dehaze live — a photograph's only. */
export interface PresenceDetail {
  value: DetailSettings | null;
  onChange: (detail: DetailSettings | null) => void;
}

/**
 * Presence, five bars in Lightroom's order (lab L2, his yes of 2026-12-06):
 * Texture, Clarity and Dehaze over the detail record they share with the
 * Detail tab (`shared/render/presence.ts`), then Vibrance and Saturation, the
 * two develop sliders the Colour section used to hold. A clip, and the
 * Develop sheet of Trips and the Studio, pass no `detail` and draw the last
 * two alone: the first three are passes over ONE frame.
 *
 * The fold's eye switches Vibrance and Saturation (`parked.ts`, the group
 * `presence`); the other three switch bar by bar, their record being another.
 */
export default function DevelopPresence({
  value,
  onChange,
  onSwitch,
  detail,
}: {
  value: DevelopSettings;
  onChange: (key: DevelopKey, v: number) => void;
  onSwitch?: (next: DevelopSettings) => void;
  detail?: PresenceDetail;
}) {
  const d = detail?.value ?? null;
  const detailSet = Boolean(d) && PRESENCE_KEYS.some((k) => d![k] !== DEFAULT_DETAIL[k] || isDetailParked(d, k));
  return (
    <DevelopFold
      id="presence"
      title="Presence"
      info={
        <>
          {detail && <p>{DETAIL_HINT}</p>}
          <p>{COLOUR_HINT}</p>
        </>
      }
      marked={detailSet || isSet(value, 'vibrance') || isSet(value, 'saturation')}
      switched={foldSwitch(value, 'presence', onSwitch)}
      onReset={detail && detailSet ? () => detail.onChange(storedDetail(resetDetail(d, PRESENCE_KEYS))) : undefined}
    >
      {detail &&
        PRESENCE.map(({ key, label }) => (
          <RangeSlider
            key={key}
            label={label}
            value={shownDetail(d, key)}
            range={{ ...DETAIL_RANGES[key], unit: '' }}
            onChange={(v) => detail.onChange(storedDetail(writeDetail(d, key, v)))}
            // The dot is a switch here too (E7): hiding parks the value.
            toggle={{ off: isDetailParked(d, key), onToggle: () => detail.onChange(storedDetail(toggleDetail(d, key))) }}
          />
        ))}
      <DevelopKeySlider k="vibrance" value={value} onChange={onChange} onSwitch={onSwitch} />
      <DevelopKeySlider k="saturation" value={value} onChange={onChange} onSwitch={onSwitch} />
    </DevelopFold>
  );
}

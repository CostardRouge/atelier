import { useMemo } from 'react';
import { isSet, type FoldSwitch } from '../../shared/develop/parked';
import DevelopFold from '../../shared/develop/DevelopFold';
import { RangeSlider } from '../../shared/develop/DevelopSliders';
import { developLinkClass } from '../../shared/develop/develop-classes';
import { PickGreyButton, PickingLine, WhiteBalanceOffset, type GreyPicker } from '../../shared/develop/DevelopWhiteBalance';
import type { DevelopSettings } from '../../shared/develop/develop';
import {
  KELVIN_RANGE,
  TINT_RANGE,
  WB_PRESETS,
  asShotTempTint,
  describeWhiteBalance,
  wbMatrix,
  type RawWhite,
  type RawWhiteBalance,
} from '../../shared/raw/white-balance';
import { profiledAsShot, profiledWbMatrix } from '../../shared/raw/dng-color';

const HINT =
  'On a RAW, white balance is a temperature in kelvin and a tint, as in Lightroom — the light the picture was lit by. Lower is bluer, higher warmer; tint above zero adds magenta, below adds green. The camera’s own reading is As shot, and every value is turned into the multipliers the camera would have used under that light, through its own matrix. The dropper asks you instead — click something that ought to be grey (W arms it); what it finds, like a preset’s or a paste’s relative temperature and tint, is an Offset on top of the kelvin balance, shown under the tint with its reset.';

/** The slider walks the range on a LOG scale, as Lightroom's does: 2000 → 50000 K over 1000 steps. */
const STEPS = 1000;
const LOG_SPAN = Math.log(KELVIN_RANGE.max / KELVIN_RANGE.min);
const toStep = (k: number) => Math.round((Math.log(k / KELVIN_RANGE.min) / LOG_SPAN) * STEPS);
const toKelvin = (step: number) => Math.round(KELVIN_RANGE.min * Math.exp((step / STEPS) * LOG_SPAN));

/**
 * White balance in kelvin (`shared/raw/white-balance.ts`) — drawn only on a
 * RAW base whose decode gave the camera's white. Lightroom's presets, a
 * temperature and a tint; As shot is `null`.
 *
 * It is THE white balance section of such a picture (lab L2, 2026-12-07):
 * the same fold as `DevelopWhiteBalance` draws on any other, with the dropper
 * beside the list and the relative pair shown only as an Offset row.
 */
export default function WhiteBalancePanel({
  white,
  profiled = false,
  value,
  onChange,
  switched,
  picker,
  develop,
  onOffsetReset,
}: {
  white: RawWhite;
  /**
   * The picture carries the camera profile (`DevelopSettings.rawProfile`):
   * the as-shot light is read, and a new one solved, through the file's
   * interpolated calibrations, so the matrix written REPLACES the profile's.
   */
  profiled?: boolean;
  value: RawWhiteBalance | null;
  onChange: (next: RawWhiteBalance | null) => void;
  /** The fold's on/off switch (`parked.ts`); while off, the value given is the one that waits. */
  switched?: FoldSwitch;
  /** The grey picker, beside the list. */
  picker?: GreyPicker;
  /** The picture's develop, for the relative offset a preset, a paste or the dropper left on top. */
  develop?: DevelopSettings;
  onOffsetReset?: () => void;
}) {
  const shot = useMemo(() => (profiled ? profiledAsShot(white) : asShotTempTint(white)), [white, profiled]);
  if (!shot) return null;
  const kelvin = value?.kelvin ?? shot.kelvin;
  const tint = value?.tint ?? shot.tint;
  const set = (k: number, t: number) => {
    const matrix = profiled ? profiledWbMatrix(white, k, t) : wbMatrix(white, k, t);
    if (matrix) onChange({ kelvin: k, tint: t, matrix });
  };
  const offset = Boolean(develop) && (isSet(develop, 'temperature') || isSet(develop, 'tint'));
  const preset = value
    ? (WB_PRESETS.find((p) => p.kelvin === Math.round(value.kelvin) && p.tint === Math.round(value.tint))?.id ?? 'custom')
    : 'shot';
  return (
    <DevelopFold
      id="white-balance"
      title="White balance"
      info={<p>{HINT}</p>}
      marked={Boolean(value) || offset}
      switched={switched}
      dimOff
    >
      <div className="flex items-center gap-2">
        <select
          aria-label="White balance preset"
          className="flex-1 min-w-0 h-9 pointer-coarse:h-11 rounded-control border border-line bg-paper px-2.5 text-sm max-[820px]:text-base text-ink cursor-pointer"
          value={preset}
          onChange={(e) => {
            const id = e.target.value;
            if (id === 'shot') onChange(null);
            const p = WB_PRESETS.find((x) => x.id === id);
            if (p) set(p.kelvin, p.tint);
          }}
        >
          <option value="shot">As shot</option>
          {WB_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label} · {p.kelvin} K
            </option>
          ))}
          {preset === 'custom' && <option value="custom">Custom</option>}
        </select>
        {picker && <PickGreyButton picker={picker} />}
      </div>
      <RangeSlider
        label="Temperature"
        value={toStep(kelvin)}
        reset={toStep(shot.kelvin)}
        range={{ min: 0, max: STEPS, step: 1, unit: '' }}
        printed={`${Math.round(kelvin)} K`}
        onChange={(step) => (step === toStep(shot.kelvin) && !value?.tint ? onChange(null) : set(toKelvin(step), tint))}
      />
      <RangeSlider
        label="Tint"
        value={Math.round(tint)}
        reset={Math.round(shot.tint)}
        range={{ min: TINT_RANGE.min, max: TINT_RANGE.max, step: 1, unit: '' }}
        onChange={(t) => set(kelvin, t)}
      />
      {develop && onOffsetReset && <WhiteBalanceOffset value={develop} onReset={onOffsetReset} />}
      {picker?.picking ? (
        <PickingLine />
      ) : (
        <span className="flex items-center gap-2 font-mono text-3xs text-faint">
          <span className="truncate">as shot {describeWhiteBalance({ ...shot, matrix: [] })}</span>
          <span className="flex-1" />
          {value && (
            <button type="button" className={developLinkClass} onClick={() => onChange(null)}>
              As shot
            </button>
          )}
        </span>
      )}
    </DevelopFold>
  );
}

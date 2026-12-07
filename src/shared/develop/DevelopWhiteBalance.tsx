import IconButton from '../ui/IconButton';
import { Icons } from '../ui/icons';
import DevelopFold from './DevelopFold';
import { DevelopKeySlider } from './DevelopSliders';
import { signed, type DevelopKey, type DevelopSettings } from './develop';
import { foldSwitch, isSet, shownOf } from './parked';

/**
 * The grey picker, as the White balance section holds it (lab L2, his yes of
 * 2026-12-06): ONE place for it — it left Auto's menu — and `W` arms it. A
 * host with no stage to click on passes none.
 */
export interface GreyPicker {
  picking: boolean;
  onPicking: (on: boolean) => void;
}

const HINT =
  'Temperature and tint are channel gains in linear light: lower is bluer, higher warmer; tint above zero adds magenta, below adds green. The dropper asks you instead — click something in the picture that ought to be grey (W arms it). On a picture that is not a RAW these are relative: there is no kelvin to read in eight bits.';

/** The dropper: armed it is filled, and the section's last line says what to do. */
export function PickGreyButton({ picker }: { picker: GreyPicker }) {
  return (
    <IconButton
      label={picker.picking ? 'Put the grey picker down' : 'Pick grey'}
      title={picker.picking ? 'Put the picker down (Esc)' : 'Pick grey — click something in the picture that should be neutral (W)'}
      aria-pressed={picker.picking}
      variant={picker.picking ? 'primary' : 'default'}
      className="flex-none !w-9 !h-9 pointer-coarse:!w-11 pointer-coarse:!h-11"
      onClick={() => picker.onPicking(!picker.picking)}
    >
      {Icons.eyedropper}
    </IconButton>
  );
}

/** What an armed dropper waits for — the section's last line while it is armed. */
export function PickingLine() {
  return (
    <span className="font-mono text-3xs text-accent-ink" role="status">
      click something grey · Esc leaves
    </span>
  );
}

/**
 * White balance on a picture with no kelvin to read — a JPEG, a HEIF, a clip,
 * a RAW developed from its camera render, and the Develop sheet of Trips and
 * the Studio: the two relative sliders the Colour section used to hold, with
 * the dropper beside the first. A RAW developed from its sensor draws
 * `WhiteBalancePanel` under the SAME fold id instead, so the section is one
 * and remembers one folded state («No Kelvin on an 8-bit picture», kept).
 */
export default function DevelopWhiteBalance({
  value,
  onChange,
  onSwitch,
  picker,
}: {
  value: DevelopSettings;
  onChange: (key: DevelopKey, v: number) => void;
  onSwitch?: (next: DevelopSettings) => void;
  picker?: GreyPicker;
}) {
  return (
    <DevelopFold
      id="white-balance"
      title="White balance"
      info={<p>{HINT}</p>}
      marked={isSet(value, 'temperature') || isSet(value, 'tint')}
      switched={foldSwitch(value, 'whiteBalance', onSwitch)}
    >
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <DevelopKeySlider k="temperature" value={value} onChange={onChange} onSwitch={onSwitch} />
        </div>
        {picker && <PickGreyButton picker={picker} />}
      </div>
      <DevelopKeySlider k="tint" value={value} onChange={onChange} onSwitch={onSwitch} />
      {picker?.picking && <PickingLine />}
    </DevelopFold>
  );
}

/**
 * On a RAW the kelvin pair IS the white balance, and the relative pair is
 * hidden at zero — never two pairs of sliders (lab L2 q3). When a preset, a
 * paste, Auto colour or the dropper set it, it reads as ONE quiet row under
 * the tint: «Offset +10 · +3» and a ↺ that puts both back to zero.
 */
export function WhiteBalanceOffset({ value, onReset }: { value: DevelopSettings; onReset: () => void }) {
  if (!isSet(value, 'temperature') && !isSet(value, 'tint')) return null;
  return (
    <span className="flex items-center gap-2 font-mono text-3xs text-ink-soft">
      <span className="truncate" title="A relative nudge on top of the kelvin balance — set by a preset, a paste, Auto colour or the grey picker">
        Offset {signed(shownOf(value, 'temperature'))} · {signed(shownOf(value, 'tint'))}
      </span>
      <span className="flex-1" />
      <button
        type="button"
        onClick={onReset}
        aria-label="Reset the white balance offset"
        title="Offset back to zero"
        className="touch-halo relative flex-none inline-grid place-items-center w-6 h-6 rounded-[6px] border-0 bg-transparent text-muted cursor-pointer hover:bg-paper-2 hover:text-ink [&>svg]:w-3.5 [&>svg]:h-3.5"
      >
        {Icons.reset}
      </button>
    </span>
  );
}

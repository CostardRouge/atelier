import InfoDot from '../ui/InfoDot';
import Segmented from '../ui/Segmented';
import { gamutLabel, type Gamut } from '../colour/gamut';

type Choice = 'srgb' | 'p3';

/**
 * The base menu's *Colour space* row (`docs/display-p3.md`): the gamut THIS
 * picture is developed in while it is on its sensor — sRGB, as every picture
 * stored before the choice, or Display P3. A row of its own file so the menu
 * that mounts it changes by three lines.
 *
 * It says what the picture HOLDS, never what a screen shows or a file is
 * written in: the stage is wide only on a screen that shows P3, an export
 * only where the roll asks.
 */
export default function DevelopGamutRow({ gamut, onGamut }: { gamut: Gamut | null; onGamut: (next: Gamut | null) => void }) {
  return (
    <div className="pl-[2.125rem] pr-2.5 pb-1.5 flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-3xs tracking-[0.12em] uppercase text-muted">Colour space</span>
        <InfoDot about="the colour space">
          The colours this picture is developed in. sRGB is what every screen shows. Display P3 keeps the reds,
          greens and oranges the sensor saw past sRGB: a Mac, an iPhone or an iPad shows them on the stage, and an
          export asked for Display P3 writes them. On an sRGB screen and in an sRGB export the picture is what it
          would be in sRGB.
        </InfoDot>
      </div>
      <Segmented<Choice>
        size="sm"
        fill
        label="The picture’s colour space"
        value={gamut === 'p3' ? 'p3' : 'srgb'}
        onChange={(next) => onGamut(next === 'p3' ? 'p3' : null)}
        options={[
          { id: 'srgb', label: gamutLabel(null), title: 'sRGB — what every screen shows' },
          { id: 'p3', label: gamutLabel('p3'), title: 'Display P3 — keeps the colours the sensor saw past sRGB' },
        ]}
      />
    </div>
  );
}

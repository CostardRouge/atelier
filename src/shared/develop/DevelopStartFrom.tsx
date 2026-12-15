import { useState } from 'react';
import LutGalleryModal, { type LutPreviewSource } from '../lut/LutGalleryModal';
import { MAX_LAYER_INTENSITY, startLook } from '../lut/lut-stack';
import type { SavedGrade } from '../lut/saved-grade';
import type { LutStack } from '../lut/use-lut-stack';
import { usePickLook } from '../lut/use-pick-look';
import BottomSheet from '../ui/BottomSheet';
import { Icons } from '../ui/icons';
import SliderBar from '../ui/SliderBar';
import { useIsCompact } from '../ui/use-layout-mode';
import DevelopFold from './DevelopFold';
import { DevelopPresetList, presetInUse } from './DevelopSections';
import type { DevelopSettings } from './develop';
import type { DevelopApplyVerb, DevelopPresets } from './develop-host';

/** The picture's own look, where the host's pictures OWN one (the Develop tool) — absent, the line is the preset's alone. */
export interface StartFromLook {
  stack: LutStack;
  /** The decoded picture on the stage: the gallery's scene grades THIS photograph. */
  previewImage?: LutPreviewSource | null;
  previewLabel?: string | null;
}

/** One of the line's two buttons: what it chooses, small, over what is chosen. */
function Pick({
  label,
  name,
  none,
  dot = false,
  open = false,
  title,
  onClick,
}: {
  label: string;
  name: string;
  /** Nothing is chosen: the name is the faint «None». */
  none: boolean;
  /** The picture's numbers ARE the preset's. */
  dot?: boolean;
  open?: boolean;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      title={title}
      onClick={onClick}
      className={`min-w-0 flex items-center gap-2 h-11 pointer-coarse:h-12 pl-2.5 pr-2 rounded-control border bg-surface text-left cursor-pointer hover:border-line-strong ${
        open ? 'border-accent' : 'border-line'
      }`}
    >
      <span className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="font-mono text-3xs tracking-[0.1em] uppercase leading-none text-muted">{label}</span>
        <span className={`flex items-center gap-1.5 min-w-0 text-sm leading-tight ${none ? 'text-faint' : 'font-medium text-ink'}`}>
          {dot && <span aria-hidden="true" className="flex-none w-1.5 h-1.5 rounded-full bg-accent" />}
          <span className="truncate">{name}</span>
        </span>
      </span>
      <span aria-hidden="true" className={`flex-none text-muted transition-transform [&>svg]:w-4 [&>svg]:h-4 ${open ? 'rotate-180' : ''}`}>
        {Icons.down}
      </span>
    </button>
  );
}

/**
 * *Start from* — where a picture's develop begins, on ONE line right under
 * Auto (lab L2, https://claude.ai/artifact/NBKwkJK73U2N9bmt3Kx8vk, his yes of
 * 2026-12-06): the preset and the look, which stood at the column's far end
 * (the fourteenth and sixteenth of sixteen blocks, 1 643 and 2 032 px down).
 *
 *  - **Preset** names the preset whose numbers ARE the picture's, with a dot;
 *    a slider moved, the dot goes out and the name reads *None* (nothing is
 *    stored: `presetInUse`). It opens the rows of the 2026-10-22 lab
 *    (`DevelopPresetList`) — a box under the line on a computer, a sheet on a
 *    phone — and a pick closes it.
 *  - **Look** names the picture's first look and opens the gallery; a pick
 *    REPLACES that look in its place (`placeLayer`), or adds the first one.
 *    Its strength is the bar under the line — a look is dosed on every
 *    picture, never left at 100 %. With several looks the rest are in *Look
 *    layers*, folded further down with the stack's order and switches.
 *
 * A host whose look belongs to the piece (the Develop sheet of Trips and the
 * Studio) passes no `look`: the line is the preset's, full width.
 */
export default function DevelopStartFrom({
  presets,
  draft,
  asShot,
  onApply,
  onTold,
  onNaming,
  presetLook,
  onApplyLook,
  look,
  spread,
}: {
  presets: DevelopPresets;
  draft: DevelopSettings;
  asShot: boolean;
  onApply: (settings: DevelopSettings) => void;
  onTold: (message: string) => void;
  onNaming?: (naming: boolean) => void;
  /** The picture's look as a preset may save it («with this picture's look»). */
  presetLook?: SavedGrade | null;
  onApplyLook?: (look: SavedGrade) => void;
  look?: StartFromLook;
  /** The host's batch verbs, offered on each preset's row where they say `all`. */
  spread?: readonly DevelopApplyVerb[];
}) {
  const compact = useIsCompact();
  const [listOpen, setListOpen] = useState(false);
  const [gallery, setGallery] = useState(false);
  const current = presetInUse(presets.list, draft);
  const worn = look ? startLook(look.stack.layers) : null;
  const more = look ? look.stack.layers.length - 1 : 0;
  // `look` is the host's; the hook needs a stack either way, and is never called without one.
  const pickLook = usePickLook(look?.stack as LutStack);
  const closeList = () => {
    setListOpen(false);
    onNaming?.(false);
  };
  const list = (
    <DevelopPresetList
      presets={presets}
      draft={draft}
      asShot={asShot}
      onApply={onApply}
      onTold={onTold}
      onNaming={onNaming}
      look={presetLook}
      onApplyLook={onApplyLook}
      onApplied={closeList}
      spread={spread}
    />
  );
  return (
    <DevelopFold
      id="start-from"
      title="Start from"
      foldable={false}
      info={
        <>
          <p>
            A preset is your own settings{presets.keptOn ? `, kept ${presets.keptOn}` : ''} — applied as a copy, so editing a preset later changes no
            picture. The dot says this picture’s numbers ARE the preset’s; move a slider and it goes out.
          </p>
          {look && (
            <p>
              The look is this picture’s own, applied AFTER its correction. Picking another replaces it in its place; the bar doses it — a look is
              almost never worn whole. With several looks this is the first, and the rest are in Look layers.
            </p>
          )}
        </>
      }
    >
      <div className={`grid gap-2 ${look ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <Pick
          label="Preset"
          name={current?.name ?? 'None'}
          none={!current}
          dot={Boolean(current)}
          open={listOpen}
          title={current ? `${current.name} — this picture’s numbers are its own` : 'Apply one of your presets, or save this picture as one'}
          onClick={() => (listOpen ? closeList() : setListOpen(true))}
        />
        {look && (
          <Pick
            label="Look"
            name={worn ? worn.name : 'None'}
            none={!worn}
            title={worn ? `${worn.name}${more > 0 ? ` — and ${more} more in Look layers` : ''} · pick another to replace it` : 'Choose a look on this picture'}
            onClick={() => setGallery(true)}
          />
        )}
      </div>
      {listOpen &&
        (compact ? (
          <BottomSheet open title="Presets" onClose={closeList}>
            <div className="pb-3">{list}</div>
          </BottomSheet>
        ) : (
          <div className="rounded-control border border-line bg-surface shadow-paper py-2">{list}</div>
        ))}
      {look && worn && !worn.missing && (
        <SliderBar
          label={worn.name}
          name={`${worn.name} strength`}
          value={Math.round(worn.intensity * 100)}
          min={0}
          max={MAX_LAYER_INTENSITY * 100}
          step={5}
          origin={0}
          dot={false}
          disabled={!worn.enabled}
          printed={`${Math.round(worn.intensity * 100)} %`}
          onChange={(v) => look.stack.setIntensity(worn.id, v / 100)}
        />
      )}
      {look && worn?.missing && <span className="font-mono text-3xs leading-relaxed text-warn">{worn.missing}</span>}
      {look && gallery && (
        <LutGalleryModal
          includeFilm
          previewImage={look.previewImage ?? null}
          previewLabel={look.previewLabel ?? null}
          onPick={(id, intensity) => {
            pickLook(id, intensity, worn?.id ?? null);
            setGallery(false);
          }}
          onClose={() => setGallery(false)}
        />
      )}
    </DevelopFold>
  );
}

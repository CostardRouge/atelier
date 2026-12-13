import { useEffect, useRef, useState } from 'react';
import { FORMATS, RECIPES, isListTemplate, type RecapTemplate } from '../../shared/recap/recap-doc';
import { defaultCarousel } from '../../shared/recap/recap-carousel';
import { ruleWords } from '../../shared/recap/recap-rule';
import { lockedPrecision, openingPeriod, type Precision } from '../../shared/recap/recap-period';
import type { TripSpan } from '../../shared/recap/recap-suggest';
import { todayIso } from '../../shared/roadtrip/trip-days';
import { DEFAULT_SOURCE_ID, type SourceInfo } from '../../shared/sources/source';
import { useWinnowConnection } from '../../shared/sources/winnow/use-connection';
import WhenCalendar, { whenOf, type When } from './WhenCalendar';
import Segmented from '../../shared/ui/Segmented';
import useDialogKeys from '../../shared/ui/use-dialog-keys';
import TemplatePreview from './TemplatePreview';

export interface NewRecapChoice {
  template: RecapTemplate;
  anchor: string;
  range: { from: string; to: string } | null;
  sourceId: string;
  /** Its carousel chosen by hand in the Winnow picker rather than by the rule (a dump, a sheet). */
  byHand: boolean;
  /** The precision it was picked at: the next of its template opens on it. */
  precision: Precision;
}

const QUESTION: Partial<Record<RecapTemplate, string>> = { month: 'Which month', week: 'Which week', onThisDay: 'Which day' };
/** The stage's own room around the preview. */
const STAGE_MARGIN = 22;

/**
 * What a new recap is ABOUT, asked at the click (`frontend.md`, «a picker
 * asked at the click»): the template's own question — which month, which
 * week, which day, which period — and where it is kept when an instance can
 * keep recaps. Two halves (the new-recap window's lab, his pick of
 * 2026-12-13): the preview on its stage, playing its whole film and titled
 * with the period chosen; the settings beside it, or under it on a phone.
 * It opens on the precision he used last for the template.
 */
export default function NewRecapDialog({
  template,
  sources,
  trips,
  kept,
  onCancel,
  onCreate,
}: {
  template: RecapTemplate;
  sources: readonly SourceInfo[];
  /** The trips kept on this device: the last one is a shortcut. */
  trips: readonly TripSpan[];
  /** The precision chosen last for this template. */
  kept: Precision | null;
  onCancel: () => void;
  onCreate: (choice: NewRecapChoice) => void;
}) {
  const today = todayIso();
  const [opening] = useState(() => openingPeriod(template, kept, today));
  const [when, setWhen] = useState<When>(() => whenOf(template, opening.span));
  const precision = useRef<Precision>(opening.precision);
  const { connection, client } = useWinnowConnection();
  const [target, setTarget] = useState(sources.some((s) => s.id === DEFAULT_SOURCE_ID) ? DEFAULT_SOURCE_ID : (sources[0]?.id ?? DEFAULT_SOURCE_ID));
  const recipe = RECIPES[template];
  // A dump or a sheet: the rule chooses its pictures, or he ticks them himself in the Winnow picker.
  const canHand = isListTemplate(template);
  const [byHand, setByHand] = useState(recipe.selection === 'hand');
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => buttonRef.current?.focus({ preventScroll: true }), []);

  const choice = (): NewRecapChoice => ({ template, anchor: when.anchor, range: when.range, sourceId: target, byHand: canHand && byHand, precision: precision.current });
  useDialogKeys({ onCancel, onConfirm: () => onCreate(choice()) });

  // The preview as big as its half allows, whatever the format and the screen.
  const stageRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const { width: fw, height: fh } = FORMATS[recipe.format];
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => setHeight(Math.max(0, Math.round(Math.min(520, stage.clientHeight - 2 * STAGE_MARGIN, ((stage.clientWidth - 2 * STAGE_MARGIN) * fh) / fw))));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [fw, fh]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 max-[760px]:p-2.5 bg-[rgba(20,18,15,0.45)] backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`New ${recipe.label}`}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-[58.75rem] max-h-[calc(var(--app-h,100dvh)-2rem)] grid grid-cols-[minmax(0,42fr)_minmax(0,58fr)] overflow-hidden bg-surface border border-line rounded-paper-lg shadow-paper max-[760px]:max-h-[calc(var(--app-h,100dvh)-1.25rem)] max-[760px]:block max-[760px]:overflow-y-auto">
        <div ref={stageRef} className="relative min-h-0 bg-paper-2 max-[760px]:h-[18rem]">
          <div className="absolute inset-0 grid place-items-center">{height > 0 && <TemplatePreview template={template} anchor={when.anchor} period={when.range} height={height} playing whole />}</div>
        </div>
        <div className="min-w-0 min-h-0 flex flex-col gap-4 px-7 pt-6 min-[761px]:overflow-y-auto max-[760px]:px-4 max-[760px]:pt-4">
          <div>
            <h2 className="m-0 font-serif text-3xl leading-tight">{recipe.label}</h2>
            <p className="m-0 mt-1 text-sm text-muted">{recipe.rule}</p>
          </div>

          {/* Its tallest precision's room, held: the window does not jump as the calendar changes. */}
          <div className={lockedPrecision(template) ? '' : 'min-[761px]:min-h-[31rem]'}>
            <WhenCalendar
              template={template}
              when={when}
              kept={opening.precision}
              client={connection ? client : null}
              trips={trips}
              question={QUESTION[template] ?? 'From which period'}
              onPrecision={(p) => (precision.current = p)}
              onChange={(w) => setWhen(w)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">The pictures</span>
            {canHand && (
              <Segmented<'rule' | 'hand'>
                fill
                label="Who chooses the pictures"
                value={byHand ? 'hand' : 'rule'}
                onChange={(v) => setByHand(v === 'hand')}
                options={[
                  { id: 'rule', label: 'Chosen by the rule', title: 'The best of the period, spread through it — corrected by hand after' },
                  { id: 'hand', label: 'Chosen by me', title: 'You tick them in the Winnow picker, in the order they play — it opens with the recap' },
                ]}
              />
            )}
            {/* What the rule does, in a line (2026-12-13): it is set in the inspector, where its pictures show. */}
            {!(canHand && byHand) && (
              <p className="m-0 text-xs text-muted" title="Set in the inspector: Pictures › The rule">
                {ruleWords(defaultCarousel(template), connection?.capabilities?.curation?.favourites === true)}. Changed in the inspector, under <em>The rule</em>.
              </p>
            )}
          </div>

          {sources.length > 1 && (
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold">Save to</span>
              <select value={target} onChange={(e) => setTarget(e.target.value)} className="font-sans text-base px-3.5 py-2 border border-line-strong rounded-paper bg-paper text-ink focus:outline-none focus:border-accent">
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id === DEFAULT_SOURCE_ID ? 'this browser (local)' : s.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="sticky bottom-0 z-10 mt-auto flex items-center justify-end gap-4 py-3.5 bg-surface border-t border-line">
            <button type="button" onClick={onCancel} className="min-h-11 px-1 border-0 bg-transparent text-sm text-muted cursor-pointer hover:text-ink">
              Cancel
            </button>
            <button
              ref={buttonRef}
              type="button"
              onClick={() => onCreate(choice())}
              className="min-h-11 px-[1.4rem] inline-flex items-center border border-ink rounded-full bg-ink text-paper cursor-pointer text-sm font-semibold transition-colors duration-200 ease-paper hover:bg-accent hover:border-accent"
            >
              Make it
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

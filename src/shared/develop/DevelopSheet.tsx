import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSplitBefore } from './use-split-before';
import type { BeforeHold, SplitBefore } from './split-before';
import { foldSwitch, shownOf } from './parked';
import { ParkedPill, ParkedProvider } from './ParkedMenu';
import { createPortal } from 'react-dom';
import type { LutStack } from '../lut/use-lut-stack';
import { describeKeyTarget, targetOwnsSpace, targetOwnsTyping, targetTakesText } from '../media/transport-keys';
import StageZoomControl from '../ui/StageZoomControl';
import useDialogKeys from '../ui/use-dialog-keys';
import { useIsCompact } from '../ui/use-layout-mode';
import { fileIdentity } from '../library/assets';
import { useLocalFlag } from '../ui/use-local-flag';
import { usePixelView } from '../ui/use-pixel-view';
import { describeZoomKey, zoomChord, zoomKeyAction } from '../ui/zoom-keys';
import { VIEW_ZOOM_STEP } from '../ui/pan-zoom';
import { toggleScale } from './stage-double-click';
import { isCompareKey } from './roll-editor';
import type { DevelopSettings } from './develop';
import { developButtonClass, developLegendClass, developPillClass } from './develop-classes';
import { PRESS_LOOK } from '../ui/press';
import type { DevelopApplyVerb, DevelopPresets } from './develop-host';
import MaterialMenu, { type MaterialCurve, type MaterialRow } from './MaterialMenu';
import type { RawMaterial } from './raw-choice';

/** The slider folds the sheet draws: its colour sliders are in White balance and Presence (lab L2). */
const LIGHT_AND_TONE = ['light', 'tone'] as const;
import { usePresetBookHost } from './use-preset-book';
import {
  DevelopApplySection,
  DevelopClipboardActions,
  DevelopLookSection,
} from './DevelopSections';
import DevelopStartFrom from './DevelopStartFrom';
import DevelopWhiteBalance from './DevelopWhiteBalance';
import DevelopPresence from './DevelopPresence';
import DevelopCurve from './DevelopCurve';
import { DevelopAutoSection, DevelopLevelsSection, runAutoVerb } from './DevelopAuto';
import { DEFAULT_AUTO_PLAN, autoPlanPref } from './auto-plan';
import { useAutoAll, type AutoAllStep } from './use-auto-all';
import { useLocalPref } from '../ui/local-pref';
import { whiteBalanceFor } from './auto-develop';
import { useAutoMemory } from './use-auto-memory';
import DevelopHistogram from './DevelopHistogram';
import DevelopMixer from './DevelopMixer';
import DevelopGrading from './DevelopGrading';
import DevelopSliders from './DevelopSliders';
import DevelopTransport from './DevelopTransport';
import DevelopViewport, { DevelopCaption } from './DevelopViewport';
import { useDevelopDraft, useTold } from './use-develop-draft';
import { useDevelopPicture, type SplitHold } from './use-develop-picture';
import { usePicturePixels } from './use-picture-pixels';
import { pictureFidelity } from './picture-fidelity';
import { renderPrecisionHere } from '../render/graph-grader';
import { useStageDeck } from './use-stage-deck';
import { drawsInImg, type DeckNeighbour, type StageDeckView } from './stage-deck';
import { DECK_GAP } from '../ui/use-media-viewer';
import { useObjectUrls } from '../lib/use-object-urls';

/** A picture beside the open one, as a host names it to the sheet's deck. */
export interface SheetDeckPicture {
  id: string;
  name: string;
  /** Its bytes, when in hand — drawn in the slot a swipe reveals if an `<img>` can. */
  file: File | null;
  /**
   * What starts the sheet afresh, when it is more than the id — the Studio
   * waits for the media's hash, which guards the numbers it opens on.
   */
  key?: string;
}

/**
 * The host's pictures around the open one: the sheet PAGES between them — the
 * two arrows on the picture's edges, ←/→ at the fit, and a swipe
 * (`stage-deck.ts`: with A/B off, a drag at the fit reveals the neighbour and
 * a release pages to it), as in the Develop tool and the lightbox. A page
 * WRITES the open picture's numbers first (`onStep` gets them, as Done would)
 * and keeps the sheet open on the next — Cancel then only takes back the
 * picture on screen.
 */
export interface SheetDeck {
  /** The picture on screen; the sheet starts afresh — draft, view — when it changes. */
  current: SheetDeckPicture;
  previous: SheetDeckPicture | null;
  next: SheetDeckPicture | null;
  /** Where the open picture stands among the host's, said beside the name: «3 / 16». */
  at?: { index: number; count: number } | null;
  /** Write `develop` to the picture on screen, then open the one `dir` away. */
  onStep: (dir: -1 | 1, develop: DevelopSettings | null) => void;
}

/**
 * A RAW the HOST can read from its render (or a source's proxy) or from its
 * sensor (`sensor-outside-develop.md`), offered inside the sheet: the chip
 * that says what the picture is read from becomes the menu that changes it —
 * the card's own rows (`MaterialMenu`), so the two cannot disagree. The host
 * writes the pick at once, as its card does, and hands the sheet the new
 * `file`; the draft's numbers stay.
 */
export interface SheetMaterial {
  /** The picture's own name, said by the menu: `DJI_0042.DNG`. */
  name: string;
  current: RawMaterial;
  /** `current` is Auto's answer, not a choice. */
  auto: boolean;
  rows: readonly MaterialRow[];
  onPick: (material: RawMaterial) => void;
  /** The sensor's base curve — the Develop tool's *Base curve*, under the materials (`sensor-curve.ts`). */
  curve?: MaterialCurve | null;
  /** The sensor is being read: the picture on screen is still the one before. */
  busy?: boolean;
}

export interface DevelopSheetProps {
  /** The picture, or null when the slide has none — the controls still show. */
  file: File | null;
  /** Frame of a clip to sit on; ignored for a photo. */
  videoTimeSeconds?: number;
  /** What the sheet is about, in the header: usually the file's name. */
  title: string;
  /**
   * What the picture IS, when the host knows better than the sheet can. Left
   * out — which is what both hosts do — the sheet says it itself, from the
   * file and the pixels it measures (`usePicturePixels`): one sentence for
   * every Develop screen, so Trips and the Studio cannot drift apart from the
   * tool (2026-09-20).
   */
  fidelity?: string | null;
  /** One line under the picture: what this picture can and cannot give back. */
  note?: string | null;
  /** What an empty frame says — the host knows where a picture comes from. */
  emptyText?: string;
  /**
   * The host's stack. The sheet holds its DRAFT in `stack.develop`, so the
   * preview bakes through the deferred path the strength slider already uses;
   * the host's own renderers keep reading the stored value through
   * `composeWith` until Done writes it.
   */
  stack: LutStack;
  /** What the sheet opened on. */
  value: DevelopSettings | null;
  /** The corrected picture's numbers; null when it came back to as shot. */
  onDone: (develop: DevelopSettings | null) => void;
  onCancel: () => void;
  /** Drawn above the Look panel — a host's scope chips. */
  lookHeader?: ReactNode;
  /** What Done writes to, in the footer: "writes to this slide". */
  footerHint?: string;
  /**
   * The presets drawn beside the sliders. Omitted, it is the person's own book
   * (`use-preset-book.ts`), the same list in every Develop host; a host passes
   * a list only to show another one.
   */
  presets?: DevelopPresets;
  /** Batch verbs the host offers (`DevelopApplyVerb`). */
  applyTo?: readonly DevelopApplyVerb[];
  /** The pictures beside this one, paged to by the arrows, ←/→ and a swipe; null keeps the sheet to one picture. */
  deck?: SheetDeck | null;
  /** A RAW whose material the host lets the sheet choose (`SheetMaterial`); null or absent, the chip only says. */
  material?: SheetMaterial | null;
}

/**
 * The sheet's deck, made ABOVE the body the open picture keys: the object
 * URLs of the three stills live here, so the still a landed page opens on is
 * the very URL its slot just showed — already decoded, no seam (the Develop
 * tool's `RollEditor` holds them above its workbench for the same reason).
 */
export default function DevelopSheet(props: DevelopSheetProps) {
  const { deck = null } = props;
  // Keyed on the three pictures, never on the `deck` object a host builds per
  // render: a new map each render would revoke and remake every URL.
  const [prev, cur, next] = deck ? [deck.previous, deck.current, deck.next] : [null, null, null];
  const blobs = useMemo(() => {
    const out = new Map<string, Blob>();
    for (const [id, file] of [
      [prev?.id, prev?.file],
      [cur?.id, cur?.file],
      [next?.id, next?.file],
    ] as const) {
      if (id && file && drawsInImg(file)) out.set(id, file);
    }
    return out;
  }, [prev?.id, prev?.file, cur?.id, cur?.file, next?.id, next?.file]);
  const urls = useObjectUrls(blobs);
  const slot = (p: SheetDeckPicture | null): DeckNeighbour | null =>
    p ? { id: p.id, name: p.name, src: urls.get(p.id) ?? null } : null;
  const neighbours = deck && (deck.previous || deck.next) ? { previous: slot(deck.previous), next: slot(deck.next) } : null;
  // The A/B divider, above the body keyed per picture: a page keeps it.
  const split = useState(0);
  // What the split's left side shows, kept across the deck like the line.
  const before = useState<SplitBefore>('shot');
  return (
    <DevelopSheetBody
      key={deck ? (deck.current.key ?? deck.current.id) : 'one'}
      {...props}
      split={split}
      before={before}
      neighbours={neighbours}
      still={deck ? (urls.get(deck.current.id) ?? null) : null}
    />
  );
}

/**
 * The Develop sheet: one picture, its correction as sliders, the look under
 * it, and Done — the MODAL home of the develop workbench.
 *
 * The workbench is shared blocks, and this file only lays them out in a
 * dialog: `useDevelopDraft` (the numbers, riding the host's stack),
 * `useDevelopPicture` + `DevelopViewport` (decode, grade, split, zoom),
 * `DevelopSliders`, and the sections of `DevelopSections.tsx`. The Develop
 * tool (`docs/develop-tool.md`) lays the same blocks out full-screen, so a
 * change to how a picture is developed is made once.
 *
 * Every host opens the same sheet (`docs/photo-develop.md` §7.1): Trips over a
 * slide, the Studio over its active media. What it draws is develop → look →
 * output — the host's stack with the draft baked in first — so the picture on
 * the sheet IS what the piece will deliver, and the before/after is the
 * untouched frame against it. Cancel puts the stack back.
 */
function DevelopSheetBody({
  file,
  videoTimeSeconds = 0,
  title,
  fidelity = null,
  note = null,
  emptyText,
  stack,
  value,
  onDone,
  onCancel,
  lookHeader,
  footerHint,
  presets: hostPresets,
  applyTo,
  deck = null,
  material = null,
  neighbours,
  still,
  split,
  before,
}: DevelopSheetProps & {
  neighbours: { previous: DeckNeighbour | null; next: DeckNeighbour | null } | null;
  still: string | null;
  split: SplitHold;
  before: BeforeHold;
}) {
  const book = usePresetBookHost();
  const presets = hostPresets ?? book;
  const draft = useDevelopDraft(value, stack);
  // What the picture is, said with its pixels. The host may override both,
  // but neither does: the sheet is where the file is, so this is where the
  // measurement belongs.
  const pixels = usePicturePixels(file);
  const own = pictureFidelity(file, draft.draft.base, pixels, renderPrecisionHere());
  const chip = fidelity ?? own.chip;
  const caption = note ?? own.note;
  const [told, tell] = useTold();
  // The Auto row's switches remember their clicks on the develop itself, so
  // Done keeps them with the numbers in the host's document.
  const auto = useAutoMemory({ develop: draft.draft, onPatch: draft.patch, onTold: tell });
  const [naming, setNaming] = useState(false);
  const [pixelView, setPixelView] = usePixelView();
  const compact = useIsCompact();
  // The picture's task scope: its edge draws what is happening to it — a
  // verb's re-render, at once (`docs/press-feedback.md` C4), as in the tool.
  const scope = file ? fileIdentity(file) : null;
  // The clipping view and the readout ride the shared strip: seeing what has
  // clipped is a way of looking, not a panel (§4.2).
  const [clipping, setClipping] = useState(false);
  // The before/after split as a SWITCH, the Develop tool's own `A/B` — and
  // its own preference, so the machine remembers one answer for every
  // Develop screen, like the pixel view.
  const [compareOn, setCompareOn] = useLocalFlag('atelier.develop.compare', true);
  // The loupe too: the modal hosts gain RENDERING, never panels (§4.2), and
  // the file's own pixels under a magnified view are rendering.
  // The host's pictures as a DECK under the stage (`use-stage-deck.ts`): with
  // A/B off, a fitted drag or a sideways sweep pages, writing this picture's
  // numbers first, as Done would. The travel is read off the viewport the
  // picture hook below owns, at gesture time.
  const pictureRef = useRef<{ width: () => number } | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const deckOnStep = deck?.onStep;
  const sheetDeck = useStageDeck({
    neighbours: { previous: Boolean(neighbours?.previous), next: Boolean(neighbours?.next) },
    travel: () => (pictureRef.current?.width() ?? 0) + DECK_GAP,
    onStep: (dir) => deckOnStep?.(dir, draftRef.current.result()),
  });
  const beforeView = useSplitBefore(draft.draft, before, stack.composeWith);
  const picture = useDevelopPicture({
    file,
    videoTimeSeconds,
    cube: stack.composed,
    beforeCube: beforeView.cube,
    // The grade's texture reaches the sheet too: the modal hosts RENDERING,
    // never panels (§4.2), and grain is rendering.
    film: stack.film,
    loupe: true,
    pixelView,
    clipping,
    compare: compareOn,
    split,
    swipe: neighbours ? sheetDeck.hands : null,
  });
  pictureRef.current = { width: () => picture.view.viewportRef.current?.clientWidth ?? 0 };
  const deckView: StageDeckView | null = neighbours
    ? { offset: sheetDeck.offset, settling: sheetDeck.settling, previous: neighbours.previous, next: neighbours.next }
    : null;
  // The one `Auto` over the three verbs a sheet has (`use-auto-all.ts`); the
  // plan's other steps belong to the Develop tool's tabs.
  const [autoPlan] = useLocalPref(autoPlanPref, DEFAULT_AUTO_PLAN);
  const stats = picture.stats;
  const autoSteps = useMemo<AutoAllStep[]>(
    () =>
      (['tone', 'colour', 'bands'] as const).map((id) => ({
        id,
        state: auto.state(id),
        apply: () => {
          if (stats && stats.total > 0) runAutoVerb(id, stats, auto);
        },
        turnOff: () => auto.turnOff(id),
      })),
    [auto, stats],
  );
  const autoAll = useAutoAll({ plan: autoPlan, steps: autoSteps, onTold: tell });
  // The dropper holds the split while it is armed; the pill says so rather
  // than claiming a divider nobody can see.
  const compareHeld = compareOn && picture.picking;

  const done = () => onDone(draft.result());
  // While a preset is being named, Enter belongs to that field's own form.
  useDialogKeys({ onCancel, onConfirm: naming ? null : done });
  // `Z` and the arrows over the picture, the grammar every Looking surface
  // shares (`zoom-keys.ts`); the workbench maps the same `Z` through
  // `roll-editor.ts` and gives its arrows to the roll.
  // At the fit the arrows have nothing to pan, so with a deck they step to
  // the picture beside — the Develop tool's ←/→, instant, writing as a swipe
  // does; a field or a slider the keyboard is on keeps its arrows.
  const keys = useRef({ view: picture.view, neighbours, step: deckOnStep, draft });
  keys.current = { view: picture.view, neighbours, step: deckOnStep, draft };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const v = keys.current.view;
      const press = describeZoomKey(e);
      // ⌘/Ctrl = − 0 1 (`zoomChord`): the picture's zoom, never the page's;
      // a field holding text keeps them.
      const chord = !press.defaultPrevented && !targetTakesText(press.target) ? zoomChord(press) : null;
      if (chord) {
        e.preventDefault();
        if (chord === 'in') v.zoom.zoomIn();
        else if (chord === 'out') v.zoom.zoomOut();
        else if (chord === 'fit') v.zoom.reset();
        else v.zoom.zoomTo?.(v.onePixel);
        return;
      }
      const action = zoomKeyAction(press, v.zoomed);
      if (!action) {
        const { neighbours: n, step, draft: d } = keys.current;
        const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        if (!dir || v.zoomed || !step || !n || press.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        if (targetOwnsTyping(press.target) || !(dir < 0 ? n.previous : n.next)) return;
        e.preventDefault();
        step(dir, d.result());
        return;
      }
      e.preventDefault();
      if (action.kind === 'pan') v.pan(action.dx, action.dy);
      else if (v.zoomed) v.zoom.reset();
      // `Z` is the double-click's jump, the fit ↔ 100 % (lab L4, 2026-12-06).
      else if (v.zoom.zoomTo) v.zoom.zoomTo(toggleScale(v.zoom.scale, v.onePixel, VIEW_ZOOM_STEP));
      else v.zoom.zoomIn();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // `/` — the A/B pill's press from the keyboard, as in the Develop tool
  // (`isCompareKey`): a picture there, a field keeps its key.
  const compareKeys = useRef({ on: compareOn, set: setCompareOn, shown: Boolean(picture.source) });
  compareKeys.current = { on: compareOn, set: setCompareOn, shown: Boolean(picture.source) };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !compareKeys.current.shown) return;
      const press = { key: e.key, repeat: e.repeat, metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey };
      if (!isCompareKey({ ...press, targetTypes: targetOwnsTyping(describeKeyTarget(e.target)) })) return;
      e.preventDefault();
      compareKeys.current.set(!compareKeys.current.on);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Space is the SHEET's while it is open: it plays and pauses a clip, and on
  // a photograph, held, it is the hand (`space-hand.ts`, bound by the
  // stage's own zoom, which reads it past this `preventDefault`) — above all
  // it must not reach the tool
  // behind the modal, whose own transport (the Studio's clip, the Trips deck)
  // is bound on the same window and would play unseen. Taken in the CAPTURE
  // phase, ahead of those listeners, which all stand down on
  // `defaultPrevented`; a control the keyboard is on keeps its press.
  const clipRef = useRef(picture.video);
  clipRef.current = picture.video;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
      if (targetOwnsSpace(describeKeyTarget(e.target))) return;
      e.preventDefault();
      const v = clipRef.current;
      if (e.repeat || !v) return;
      if (v.paused) void v.play().catch(() => {});
      else v.pause();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  // PORTALLED to the end of <body>: a host's own sheet is `fixed z-50` too
  // (the Studio's Grade tab on a phone is a `BottomSheet`), and at one z the
  // later element paints on top — the sheet sat over the picture being
  // developed. At the end of the document the modal is the later one.
  return createPortal(
    <ParkedProvider develop={draft.draft} write={draft.replace}>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(20,18,15,0.55)] backdrop-blur-[2px] max-[820px]:p-0"
      role="dialog"
      aria-modal="true"
      aria-label={`Develop ${title}`}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-[64rem] h-[min(calc(var(--app-h)*0.9),54rem)] flex flex-col gap-3 bg-surface border border-line rounded-paper-lg shadow-paper p-4 overflow-hidden max-[820px]:max-w-none max-[820px]:h-[var(--app-h)] max-[820px]:rounded-none max-[820px]:border-0 max-[820px]:p-3 max-[820px]:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {/* Header: what, what it is, the clipboard, the zoom, close. On a
            phone the row WRAPS into two — the name with Close, then the chip
            and the verbs — because one row of five things left the name as
            "D…" at 390px: the verbs never wrap and the name gave way first.
            The wrapper is `contents` at every other width, so the desktop
            row is the one flex line it always was. */}
        <div className="flex-none flex flex-wrap items-center gap-x-2.5 gap-y-1.5 min-w-0">
          <div className="flex-1 min-w-0 flex items-baseline gap-2.5">
            <h2 className="m-0 font-serif text-lg min-w-0 truncate" title={title}>
              Develop · {title}
            </h2>
            {/* Where this picture stands among the host's — only when there is
                another to page to. Against the name, not at the end of the
                room the name is given: the row's verbs come and go with the
                decode, and a count pushed about by them reads as a change. */}
            {deck?.at && deck.at.count > 1 && (
              <span className="flex-none font-mono text-2xs text-faint tabular-nums whitespace-nowrap" aria-label={`Picture ${deck.at.index + 1} of ${deck.at.count}`}>
                {deck.at.index + 1} / {deck.at.count}
              </span>
            )}
          </div>
          <div className={compact ? 'basis-full order-last flex items-center gap-2.5 min-w-0' : 'contents'}>
            {chip && material ? (
              <MaterialMenu
                name={material.name}
                current={material.current}
                auto={material.auto}
                rows={material.rows}
                onPick={material.onPick}
                curve={material.curve}
                busy={material.busy}
                pill={chip}
                className="flex-initial"
              />
            ) : (
              chip && <span className={developPillClass}>{chip}</span>
            )}
            <span className="flex-1" />
            <DevelopClipboardActions draft={draft.draft} asShot={draft.asShot} onReplace={draft.setDraft} echo={scope} />
            {/* The compare as a switch, the Develop tool's `A/B` with the
                Studio's colours — one wipe control across the suite. Kept at
                the zoom pill's height, in the row a phone wraps to. */}
            {picture.source && (
              <button
                type="button"
                className={`flex-none inline-flex items-center justify-center h-[2.125rem] px-2.5 rounded-full border font-mono text-2xs tracking-[0.06em] whitespace-nowrap cursor-pointer transition-[background-color,border-color,color,translate,box-shadow] duration-150 ease-paper ${PRESS_LOOK} data-pressed:bg-paper-2 ${
                  compareHeld
                    ? 'border-line-strong border-dashed bg-paper-2 text-faint'
                    : compareOn
                      ? 'border-accent bg-accent-wash text-accent-ink'
                      : 'border-line-strong bg-surface text-muted hover:border-accent hover:text-accent-ink'
                }`}
                onClick={() => setCompareOn(!compareOn)}
                aria-pressed={compareOn}
                title={
                  compareHeld
                    ? 'Before / after (/) — held while the dropper is armed; the divider comes back where it was'
                    : compareOn
                      ? 'Before / after (/) — the divider is on, and a drag across the picture places it'
                      : 'Before / after (/) — off: the whole picture is shown corrected'
                }
              >
                A/B
              </button>
            )}
          </div>
          {/* In the header, never over the picture (the lightbox's rule); under
              820px there is none — the pinch is the gesture there. */}
          {picture.source && !compact && (
            <StageZoomControl zoom={picture.view.zoom} hint="wheel, pinch, or Z" className="flex-none" />
          )}
          {/* Only where it means anything: below 1:1 the browser is downscaling
              and `pixelated` is simply worse. The preference is the machine's,
              shared with the Develop tool (`use-pixel-view.ts`). */}
          {picture.source && picture.view.magnifying && !compact && (
            <button
              type="button"
              className={`${developPillClass} flex-none cursor-pointer hover:border-accent`}
              onClick={() => setPixelView(pixelView === 'pixels' ? 'smooth' : 'pixels')}
              title={
                pixelView === 'pixels'
                  ? 'Pixels as pixels — past 100 % nothing is invented between them'
                  : 'Smoothed — past 100 % the gradients between pixels are the browser’s, not the picture’s'
              }
            >
              {pixelView === 'pixels' ? 'pixels' : 'smooth'}
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            // The zoom pill's own height (34px), the lightbox's rule: controls
            // sharing a row share a height. Kept when the pill is absent, so the
            // header does not change height as a picture decodes.
            className="flex-none inline-flex items-center h-[2.125rem] font-mono text-3xs tracking-[0.12em] uppercase text-muted border border-line rounded-full px-3.5 hover:text-accent hover:border-line-strong transition-colors cursor-pointer"
            aria-label="Close"
          >
            close ✕
          </button>
        </div>

        <div className="flex-1 min-h-0 flex gap-4 max-[820px]:flex-col max-[820px]:gap-3">
          <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 max-[820px]:flex-none">
            {/* The stage and, OUTSIDE its element, the two arrows that page (his
                ask, 2026-12-14): the viewport answers the pointer for the wipe,
                the pan and the swipe, and a button inside it would fight them —
                the lightbox's rule and its arrows. Shown under a finger too,
                at 44 px: with A/B on, a drag places the divider and a swipe
                pages nothing, so the arrows are the phone's only way across. */}
            <div className="relative flex-1 min-h-0 flex flex-col max-[820px]:flex-none max-[820px]:h-[calc(var(--app-h)*0.38)]">
            {neighbours?.previous && deckOnStep && (
              <DeckArrow dir={-1} name={neighbours.previous.name} onStep={() => deckOnStep(-1, draft.result())} />
            )}
            {neighbours?.next && deckOnStep && (
              <DeckArrow dir={1} name={neighbours.next.name} onStep={() => deckOnStep(1, draft.result())} />
            )}
            <DevelopViewport
              picture={picture}
              parked={<ParkedPill />}
              beforeMenu={beforeView.menu}
              deck={deckView}
              still={still}
              scope={scope}
              // A picture just paged to may still be on its way to the host (a
              // print read from its store): its slot's still stands in for
              // it, never the empty frame's words over a black stage.
              hasFile={Boolean(file) || Boolean(still)}
              emptyText={emptyText}
              pixelView={pixelView}
              onPick={(linear) => {
                const { temperature, tint, clamped } = whiteBalanceFor(linear);
                auto.apply(
                  'pick',
                  { temperature, tint },
                  `picked grey · temperature ${temperature}, tint ${tint}` + (clamped ? ' · as far as the sliders reach' : ''),
                );
              }}
              // On a phone the picture takes a fixed share of the MEASURED app
              // height (`--app-h`, never `vh`: a locked document is where a
              // stale unit can never be corrected — `frontend.md`) and the
              // column scrolls under it — the share is the wrapper's, above.
              className="flex-1"
            />
            </div>
            {/* A clip is judged MOVING: the grade on a still frame is half of
                it. Viewing only — where it is paused is written nowhere. */}
            {picture.video && <DevelopTransport video={picture.video} className="flex-none" />}
            <DevelopCaption draft={draft.draft} note={caption} picture={picture} />
          </div>

          {/* The column: the pipeline in order, then the look under it. Its
              right gutter is the room the presets' rows bleed into (`-mx-2`,
              their hover wash): 6 px of it made the column 2 px wider than
              itself and scroll sideways (2026-11-12). */}
          <div className="w-[22rem] flex-none min-h-0 overflow-y-auto overscroll-contain pr-2 flex flex-col gap-0 max-[820px]:w-full max-[820px]:flex-1">
            <DevelopHistogram
              histogram={picture.histogram}
              clipping={clipping}
              onClipping={() => setClipping((on) => !on)}
              readout={picture.readout}
            />
            <DevelopAutoSection
              stats={picture.stats}
              auto={auto}
              all={autoAll}
              echo={scope}
            />
            {/* The Develop tool's order (lab L2, 2026-12-07). The line is the
                preset's alone here: the look belongs to the piece, and has
                its own section below. */}
            <DevelopStartFrom
              presets={presets}
              draft={draft.draft}
              asShot={draft.asShot}
              onApply={draft.setDraft}
              onTold={tell}
              onNaming={setNaming}
              spread={applyTo}
            />
            <DevelopWhiteBalance
              value={draft.draft}
              onChange={draft.set}
              onSwitch={draft.replace}
              picker={{ picking: picture.picking, onPicking: picture.setPicking }}
            />
            <DevelopSliders value={draft.draft} onChange={draft.set} onSwitch={draft.replace} groups={LIGHT_AND_TONE} />
            <DevelopPresence value={draft.draft} onChange={draft.set} onSwitch={draft.replace} />
            <DevelopMixer
              value={shownOf(draft.draft, 'mixer')}
              onChange={(mixer) => draft.patch({ mixer })}
              mono={shownOf(draft.draft, 'mono')}
              onMono={(mono) => draft.patch({ mono })}
              switched={foldSwitch(draft.draft, shownOf(draft.draft, 'mono') ? 'mono' : 'mixer', draft.replace)}
            />
            <DevelopCurve
              value={shownOf(draft.draft, 'curves')}
              histogram={picture.histogram}
              onChange={(curves) => draft.patch({ curves })}
              switched={foldSwitch(draft.draft, 'curve', draft.replace)}
            />
            <DevelopLevelsSection
              value={shownOf(draft.draft, 'levels')}
              onChange={(levels) => draft.patch({ levels })}
              switched={foldSwitch(draft.draft, 'levels', draft.replace)}
            />
            <DevelopGrading
              value={shownOf(draft.draft, 'grading')}
              onChange={(grading) => draft.patch({ grading })}
              switched={foldSwitch(draft.draft, 'grading', draft.replace)}
            />
            {applyTo && <DevelopApplySection verbs={applyTo} draft={draft.draft} onTold={tell} />}
            <DevelopLookSection
              stack={stack}
              header={lookHeader}
              previewImage={picture.source}
              previewLabel={title}
            />
          </div>
        </div>

        {/* Footer: Enter is Done, Escape is Cancel. */}
        {/* The words take the row's free width, two lines at most; on a phone
            they take a row of their own above the verbs — squeezed beside
            Cancel and Done they stacked one word per line. */}
        <div className="flex-none flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-3 border-t border-line">
          <p className="m-0 min-w-0 flex-1 max-[820px]:basis-full line-clamp-2 leading-snug" title={told ?? undefined}>
            {footerHint && <span className={developLegendClass}>{footerHint}</span>}
            {told && (
              <span className="font-mono text-2xs text-accent-ink" role="status">
                {footerHint ? ' · ' : ''}
                {told}
              </span>
            )}
          </p>
          <span className="ml-auto flex-none flex items-center gap-2">
            <button type="button" onClick={onCancel} className={developButtonClass}>
              Cancel
            </button>
            <button
              type="button"
              onClick={done}
              className={`px-4 py-[0.4rem] rounded-full border border-ink bg-ink text-paper text-xs font-semibold cursor-pointer hover:bg-accent hover:border-accent transition-[background-color,border-color,translate,box-shadow] duration-150 ease-paper ${PRESS_LOOK} data-pressed:bg-accent data-pressed:border-accent`}
            >
              Done
              <span className="ml-1.5 font-mono text-3xs opacity-70">↵</span>
            </button>
          </span>
        </div>
      </div>
    </div>
    </ParkedProvider>,
    document.body,
  );
}

/**
 * One of the two arrows that page the sheet's deck, on the stage's edge at
 * mid-height — the one place no corner pill, caption or readout stands. The
 * lightbox's own arrow (`MediaLightbox.tsx`): the same round ground, the same
 * strokes, the key said in the tooltip with the picture it opens.
 */
function DeckArrow({ dir, name, onStep }: { dir: -1 | 1; name: string; onStep: () => void }) {
  const label = dir < 0 ? 'Previous picture' : 'Next picture';
  return (
    <button
      type="button"
      onClick={onStep}
      aria-label={`${label} — ${name}`}
      title={`${label} (${dir < 0 ? '←' : '→'}) — ${name}`}
      className={`absolute ${dir < 0 ? 'left-2' : 'right-2'} top-1/2 -translate-y-1/2 z-10 w-9 h-9 pointer-coarse:w-11 pointer-coarse:h-11 grid place-items-center rounded-full border border-line bg-surface/86 backdrop-blur-[2px] text-ink-soft hover:text-accent hover:border-line-strong cursor-pointer transition-colors`}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={dir < 0 ? 'M10 3.5 5.5 8 10 12.5' : 'M6 3.5 10.5 8 6 12.5'} />
      </svg>
    </button>
  );
}

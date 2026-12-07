/**
 * The inspector's grammar: SECTIONS of ROWS.
 *
 * Every side panel in the suite grew its own layout — a mono legend over a
 * control here, a card of choices there, a slider whose value sat in its
 * label — so no two panels read alike, and a long one was a column of
 * unrelated shapes. The maintainer asked for one grammar (2026-09-13), the
 * one the interface audit drew:
 *
 * - an `InspectorSection` is a titled block, parted from the next by a rule
 *   and FOLDED by a click anywhere on its header band — the title, the empty
 *   stretch and the chevron alike; its standing prose sits behind an ⓘ, and
 *   whether it is open is remembered per section;
 * - inside it, a `FieldRow` is a label at the left and ITS control at the
 *   right, on one line, with an optional sentence under the control;
 * - `SelectField` and `ToggleField` are the controls a row most often holds,
 *   so the selects and the switches look the same in every panel;
 * - a slider is NOT a `FieldRow`: a `SliderRow` is the bar itself across the
 *   whole width, its name inside it (`SliderBar.tsx`, 2026-10-13), because a
 *   label column left the track what the readout and a pill did not take.
 *
 * A section is a rule and not a card on purpose: the inspector is one column,
 * and a card per block would be the boxes-in-boxes the audit removed.
 */

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode, type SelectHTMLAttributes } from 'react';
import InfoDot, { InfoDotButton } from './InfoDot';
import SliderBar, { type SliderBarProps } from './SliderBar';
import { Icons } from './icons';

const OPEN_KEY = 'atelier.inspector.';

/** Where a fold is remembered: for good on this browser, or for this tab's session only. */
export type FoldMemory = 'local' | 'session';

function foldStore(memory: FoldMemory): Storage | null {
  try {
    return memory === 'session' ? sessionStorage : localStorage;
  } catch {
    return null;
  }
}

function readOpen(id: string, fallback: boolean, memory: FoldMemory): boolean {
  try {
    const stored = foldStore(memory)?.getItem(OPEN_KEY + id) ?? null;
    return stored === null ? fallback : stored === '1';
  } catch {
    return fallback;
  }
}

interface InspectorSectionProps {
  /** Stable id — what remembers whether the section is folded. */
  id: string;
  title: string;
  /** A small tag after the title: "Trip" for a setting the whole trip wears. */
  badge?: ReactNode;
  /** The standing prose, folded behind an ⓘ beside the title. */
  info?: ReactNode;
  /** Controls pinned at the right of the header, before the chevron. */
  actions?: ReactNode;
  defaultOpen?: boolean;
  /**
   * Where the fold is remembered: `local` (the default) keeps it on this
   * browser; `session` keeps it for the tab's session only — the Develop
   * inspector's, where the maintainer wanted a fold to survive a change of
   * picture but not to become a lasting setting (2026-09-23).
   */
  remember?: FoldMemory;
  /**
   * An accent dot after the title: something in the section departs from
   * its default. What keeps a FOLDED section from hiding an edit.
   */
  marked?: boolean;
  /**
   * Drawn IN PLACE of the `marked` dot: a control about the whole section —
   * Develop's eye that switches a fold off (`parked.ts`). Never the band's: a
   * click on it does not fold.
   */
  mark?: ReactNode;
  /** The body drawn faded: what it holds is kept but not applied — a fold switched off. */
  dimmed?: boolean;
  /**
   * A right-click on the header band (or its menu key) opens the section's
   * menu at that point — Develop's Reset · Hide · Show only for a fold.
   */
  onBandMenu?: (point: { x: number; y: number } | null) => void;
  /**
   * `false` draws the same header with no chevron and no fold — a section too
   * small to be worth folding (one row of verbs) still reads like its
   * neighbours.
   */
  foldable?: boolean;
  /**
   * What the section is set to, in a few words, drawn on its band while it is
   * FOLDED (Recap's Export tab, lab 13: «High · 30 fps · 1 pass») — a folded
   * section still says its state, so folding hides controls, never a choice.
   */
  summary?: ReactNode;
  /**
   * A control about the WHOLE section that must be reachable folded — the
   * mixer's black-and-white switch (lab L2). Drawn on the band open or shut,
   * before the summary and the actions; a click on it never folds.
   */
  aside?: ReactNode;
  /**
   * Controlled fold, for a section whose body COSTS something while open (a
   * request to an instance): the owner decides, and nothing is remembered.
   */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

export function InspectorSection({
  id,
  title,
  badge,
  info,
  actions,
  defaultOpen = true,
  remember = 'local',
  marked = false,
  mark,
  dimmed = false,
  onBandMenu,
  foldable = true,
  summary,
  aside,
  open: controlled,
  onOpenChange,
  children,
}: InspectorSectionProps) {
  const [remembered, setRemembered] = useState(() => readOpen(id, defaultOpen, remember));
  const open = !foldable || (controlled ?? remembered);
  const bodyId = useId();
  const locked = useContext(SectionsLocked);
  const bodyRef = useInert<HTMLDivElement>(locked);
  const actionsRef = useInert<HTMLSpanElement>(locked);
  const toggle = () => {
    if (controlled !== undefined) {
      onOpenChange?.(!controlled);
      return;
    }
    setRemembered((o) => {
      try {
        foldStore(remember)?.setItem(OPEN_KEY + id, o ? '0' : '1');
      } catch {
        /* storage disabled: the fold lasts the session */
      }
      return !o;
    });
  };
  // The whole band folds, not only the 28px chevron the maintainer kept
  // hunting for. The band cannot be ONE button — the ⓘ and the header's
  // actions are buttons of their own — so it listens instead, and folds only
  // for a click on itself or on a part marked `data-fold` (title, badge,
  // stretch, chevron). Anything else a click lands on — an action, the ⓘ, the
  // note it unfolds, a menu portalled out of an action — is not the band's.
  // The title stays the real button, so the keyboard and a screen reader keep
  // one control with `aria-expanded`; its click bubbles here like any other.
  // Under a finger the band is 44 px tall and the title takes its height; the
  // gap opens to 14 px so the ⓘ's 44 px zone stops short of the title.
  const onBandClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!foldable) return;
    const band = e.currentTarget;
    const hit = e.target as Element;
    if (hit !== band) {
      const part = hit.closest('[data-fold]');
      if (!part || !band.contains(part)) return;
    }
    toggle();
  };

  return (
    // `data-section`: what a remembered scroll anchors to (`use-remembered-scroll.ts`).
    <section data-section={id} className="flex flex-col border-t border-line first:border-t-0 py-3 first:pt-1">
      <div
        onClick={onBandClick}
        onContextMenu={
          onBandMenu &&
          ((e) => {
            if ((e.nativeEvent as { pointerType?: string }).pointerType === 'touch') return;
            e.preventDefault();
            onBandMenu(e.clientX === 0 && e.clientY === 0 ? null : { x: e.clientX, y: e.clientY });
          })
        }
        className={`group/band flex flex-wrap items-center gap-x-2 pointer-coarse:gap-x-3.5 gap-y-0 min-h-7 pointer-coarse:min-h-11 ${foldable ? 'cursor-pointer' : ''}`}
      >
        {foldable ? (
          <button
            type="button"
            data-fold
            aria-expanded={open}
            aria-controls={bodyId}
            className="min-w-0 pointer-coarse:self-stretch p-0 border-0 bg-transparent text-left font-sans text-sm font-semibold text-ink cursor-pointer truncate select-none group-hover/band:text-accent-ink focus:outline-none focus-visible:underline"
          >
            {title}
          </button>
        ) : (
          <span className="min-w-0 font-sans text-sm font-semibold text-ink truncate">{title}</span>
        )}
        {mark ?? (marked && (
          <span
            data-fold
            role="img"
            aria-label="changed"
            title="Something here is set"
            className="flex-none w-1.5 h-1.5 rounded-full bg-accent"
          />
        ))}
        {badge && (
          <span
            data-fold
            className="flex-none font-mono text-3xs tracking-[0.1em] uppercase text-muted border border-line-strong rounded-[5px] px-1.5 py-px select-none"
          >
            {badge}
          </span>
        )}
        {info && <InfoDot about={title.toLowerCase()}>{info}</InfoDot>}
        <span data-fold className="flex-1 self-stretch" />
        {aside}
        {!open && summary && (
          <span data-fold className="min-w-0 max-w-[65%] truncate font-mono text-3xs text-muted tabular-nums select-none">
            {summary}
          </span>
        )}
        {open && actions && (
          <span ref={actionsRef} className={`contents ${locked ? '[&>*]:opacity-45' : ''}`}>
            {actions}
          </span>
        )}
        {foldable && (
          <span
            data-fold
            aria-hidden="true"
            className={`flex-none grid place-items-center w-7 h-7 -mr-1.5 rounded-[8px] text-muted group-hover/band:bg-paper-2 group-hover/band:text-ink transition-transform duration-200 ease-paper [&>svg]:w-4 [&>svg]:h-4 ${
              open ? '' : '-rotate-90'
            }`}
          >
            {Icons.down}
          </span>
        )}
      </div>
      {open && (
        <div
          ref={bodyRef}
          id={bodyId}
          aria-disabled={locked || undefined}
          className={`flex flex-col gap-2.5 pt-2.5 ${locked ? 'opacity-45 select-none' : dimmed ? 'opacity-55' : ''}`}
        >
          {children}
        </div>
      )}
    </section>
  );
}

/**
 * Whether a row's `hint` is FOLDED behind an ⓘ beside its label instead of
 * standing under the control. Off everywhere by default; the Develop
 * inspector turns it on (`FoldHints`), where the maintainer found the prose
 * under every dial — the grain's, the look's — costing the column more than
 * the dials (2026-09-24). A hint that says a STATE rather than explaining
 * (`hintShown`) stays in the open either way.
 */
const HintsFolded = createContext<false | 'inline' | 'float'>(false);

/**
 * Sections whose BODY is locked — what a host sets while a run it started
 * goes on from settings taken at the click (Develop's Export tab during an
 * export, L2 of the 2026-09-28 lab): a control that looks live but no longer
 * reaches what is running is a lie, so the body goes inert and dim. The band
 * stays alive — a section still folds, its ⓘ still opens — and the host says
 * WHY above them; a lock nobody explains reads as a bug.
 */
const SectionsLocked = createContext(false);

export function LockSections({ locked, children }: { locked: boolean; children: ReactNode }) {
  return <SectionsLocked.Provider value={locked}>{children}</SectionsLocked.Provider>;
}

/** An element made inert while `locked` — React 18 has no `inert` prop, the DOM does. */
function useInert<T extends HTMLElement>(locked: boolean) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    if (ref.current) ref.current.inert = locked;
  });
  return ref;
}

/**
 * Rows inside fold their hints behind an ⓘ. `float` opens a hint as a bubble OVER what follows rather than in the
 * flow — for a panel whose length is the cost (Mosaic's Target, lab 4's follow-up: «l'interface devient longue et
 * lourde … un pop-over temporaire»); a press elsewhere or Escape closes it.
 */
export function FoldHints({ children, float = false }: { children: ReactNode; float?: boolean }) {
  return <HintsFolded.Provider value={float ? 'float' : 'inline'}>{children}</HintsFolded.Provider>;
}

/** A row's hint as a bubble under the row, over what follows; closed by a press outside it and its dot, or Escape. */
function HintBubble({ id, onClose, children }: { id: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || ref.current?.contains(t) || t.closest(`[aria-controls="${CSS.escape(id)}"]`)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [id, onClose]);
  return (
    <div
      ref={ref}
      id={id}
      role="note"
      className="absolute left-0 right-0 top-full mt-1 z-30 px-3 py-2.5 rounded-control border border-line bg-surface shadow-paper text-xs leading-relaxed text-muted [&>p]:m-0 [&>p+p]:mt-1.5"
    >
      {children}
    </div>
  );
}

/** The hint of a row: under the control, or behind a dot the caller draws. */
function useRowHint(hint: ReactNode, shown: boolean, about: ReactNode) {
  const mode = useContext(HintsFolded);
  const folded = Boolean(mode) && !shown && Boolean(hint);
  const [open, setOpen] = useState(false);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  const dot = folded ? (
    <InfoDotButton
      about={typeof about === 'string' ? about.toLowerCase() : 'this setting'}
      open={open}
      controls={id}
      onToggle={() => setOpen((o) => !o)}
    />
  ) : null;
  const visible = hint && (!folded || open);
  /** The hint as the row draws it: a bubble over what follows when folded to float, else a line in the flow. */
  const note = !visible ? null : folded && mode === 'float' ? (
    <HintBubble id={id} onClose={close}>
      {hint}
    </HintBubble>
  ) : null;
  return { dot, visible: visible && !note, note, id };
}

interface FieldRowProps {
  label: ReactNode;
  children: ReactNode;
  /** A sentence under the control — what it will really do, or why it cannot. */
  hint?: ReactNode;
  /** The hint says a STATE, not a why: never folded behind a dot (`FoldHints`). */
  hintShown?: boolean;
  /** `start` for a control taller than one line (a list, a grid of choices). */
  align?: 'center' | 'start';
  /** Ties the label to a single input, when there is one. */
  htmlFor?: string;
}

/** A label at the left, its control at the right, on one line. */
export function FieldRow({ label, children, hint, hintShown = false, align = 'center', htmlFor }: FieldRowProps) {
  const Label = htmlFor ? 'label' : 'span';
  const { dot, visible, note, id } = useRowHint(hint, hintShown, label);
  return (
    <div
      className={`relative grid grid-cols-[5.75rem_minmax(0,1fr)] gap-x-3 gap-y-1 ${
        align === 'start' ? 'items-start' : 'items-center'
      }`}
    >
      <span className={`flex items-center gap-1.5 min-w-0 ${align === 'start' ? 'pt-1.5' : ''}`}>
        <Label htmlFor={htmlFor} className="text-sm text-ink-soft leading-tight">
          {label}
        </Label>
        {dot}
      </span>
      <div className="min-w-0 flex items-center gap-2">{children}</div>
      {visible && (
        <div id={id} className="col-start-2 text-xs leading-relaxed text-muted [&>p]:m-0">
          {hint}
        </div>
      )}
      {note}
    </div>
  );
}

/** A value to read, not to edit — a range, a length, a count. */
export function Readout({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  return (
    <span className={`font-mono text-sm tabular-nums truncate ${muted ? 'text-muted' : 'text-ink'}`}>
      {children}
    </span>
  );
}

interface SliderRowProps extends Omit<SliderBarProps, 'after'> {
  /** A sentence under the bar — what it will really do, or why it cannot. */
  hint?: ReactNode;
  /** The hint says a STATE, not a why: never folded behind a dot (`FoldHints`). */
  hintShown?: boolean;
  /**
   * What the row says beside its number — an owner pill, a verb (`Auto`,
   * `Max`, a re-roll) — on its own line under the bar, so it never takes a
   * pixel of the track (`docs/slider-touch.md`, R1).
   */
  trailing?: ReactNode;
}

/**
 * A slider ROW: the bar across the whole width of the panel, its name inside
 * it, never a label column beside it — a `FieldRow` gave its 104 px to the
 * label and left the track to share what remained with the readout and
 * whatever pill the row carried.
 */
export function SliderRow({ hint, hintShown = false, trailing, ...bar }: SliderRowProps) {
  const { dot, visible, note, id } = useRowHint(hint, hintShown, bar.name ?? bar.label);
  return (
    <div className="relative flex flex-col gap-1.5 min-w-0">
      <SliderBar {...bar} after={dot} />
      {trailing && <div className="flex flex-wrap items-center gap-2 min-w-0">{trailing}</div>}
      {visible && (
        <div id={id} className="text-xs leading-relaxed text-muted [&>p]:m-0">
          {hint}
        </div>
      )}
      {note}
    </div>
  );
}

export interface SelectOption<T extends string> {
  id: T;
  label: string;
  disabled?: boolean;
}

interface SelectFieldProps<T extends string> {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  label: string;
}

/** A native select in the suite's dress: the keyboard and the phone wheel for free. */
export function SelectField<T extends string>({ value, options, onChange, label }: SelectFieldProps<T>) {
  return (
    <span className="relative flex-1 min-w-0 inline-flex">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        aria-label={label}
        className={selectClass}
      >
        {options.map((o) => (
          <option key={o.id} value={o.id} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <span
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex text-muted [&>svg]:w-4 [&>svg]:h-4"
        aria-hidden="true"
      >
        {Icons.down}
      </span>
    </span>
  );
}

interface ToggleFieldProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  /** The words beside the switch; `label` stays the accessible name. */
  children?: ReactNode;
}

/**
 * A switch, for a setting that is on or off. Under a finger its line is 44 px
 * tall and the switch is grabbed on 44 × 44 (`touch-halo`) inside that line,
 * never over the row above or below.
 */
export function ToggleField({ checked, onChange, label, children }: ToggleFieldProps) {
  return (
    <label className="inline-flex items-center gap-2 min-w-0 pointer-coarse:min-h-11 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`touch-halo relative flex-none w-9 h-5 p-0 border-0 rounded-full cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 ${
          checked ? 'bg-accent' : 'bg-line-strong'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-surface shadow-[0_1px_2px_rgba(27,24,19,0.25)] transition-transform duration-150 ease-paper ${
            checked ? 'translate-x-4' : ''
          }`}
        />
      </button>
      {children && <span className="text-sm text-ink-soft truncate">{children}</span>}
    </label>
  );
}

// Under a finger a field and a select are 44 px tall, iOS's own form height
// (`docs/touch-targets.md` T1): a replaced element draws no `::after`, so its
// zone can only be its box.
// `max-[820px]:text-base` on every typed field and select: below 16px iOS
// zooms the page the moment the control is focused, and on a tool screen the
// document is locked so it never zooms back (`frontend.md`, «Touch sizing»).
// A viewport query rather than the layout hook because under 820px every
// inspector in the suite is a `position: fixed` sheet, the one place a raw
// breakpoint still belongs — and because these are recipe strings, not
// components.
export const fieldClass =
  'w-full min-w-0 font-sans text-sm max-[820px]:text-base h-[2.125rem] pointer-coarse:h-11 px-3 border border-line-strong rounded-control bg-surface text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-45';
const selectClass =
  'w-full appearance-none font-sans text-sm max-[820px]:text-base h-[2.125rem] pointer-coarse:h-11 pl-3 pr-9 border border-line-strong rounded-control bg-surface text-ink truncate cursor-pointer focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20';

interface NumberFieldProps {
  /** `null` draws an empty field — with `onClear`, for a value that may be absent. */
  value: number | null;
  onChange: (value: number) => void;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  /** A unit written inside the field's right edge: "s", "px", "°". */
  unit?: string;
  disabled?: boolean;
  placeholder?: string;
  /** Called instead of `onChange` when the field is emptied. */
  onClear?: () => void;
}

/** A number typed rather than dragged — a time in seconds, a count. */
export function NumberField({
  value,
  onChange,
  label,
  min,
  max,
  step,
  unit,
  disabled,
  placeholder,
  onClear,
}: NumberFieldProps) {
  return (
    <span className="relative flex-1 min-w-0 inline-flex">
      <input
        type="number"
        value={value !== null && Number.isFinite(value) ? value : ''}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => {
          if (e.target.value === '' && onClear) onClear();
          else onChange(Number(e.target.value));
        }}
        className={`${fieldClass} font-mono tabular-nums ${unit ? 'pr-8' : ''}`}
      />
      {unit && (
        <span
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-muted"
          aria-hidden="true"
        >
          {unit}
        </span>
      )}
    </span>
  );
}

interface TextFieldProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  disabled?: boolean;
}

/** One line of text, in the inspector's dress. */
export function TextField({ value, onChange, label, placeholder, disabled }: TextFieldProps) {
  return (
    <input
      type="text"
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      className={fieldClass}
    />
  );
}

/** Text that may run over several lines: Enter starts a new one. */
export function TextAreaField({ value, onChange, label, placeholder, rows = 2 }: Omit<TextFieldProps, 'disabled'> & { rows?: number }) {
  return (
    <textarea
      value={value}
      placeholder={placeholder}
      rows={rows}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      className={textAreaClass}
    />
  );
}

const textAreaClass =
  'block w-full min-w-0 font-sans text-sm max-[820px]:text-base leading-snug px-3 py-1.5 border border-line-strong rounded-control bg-surface text-ink resize-y focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20';

/** The colour swatch every row uses — 44 px under a finger: an `<input type="color">` draws no `::after` to grow a zone with. */
export const swatchClass =
  'flex-none w-8 h-8 pointer-coarse:w-11 pointer-coarse:h-11 p-0 border border-line-strong rounded-[7px] bg-surface cursor-pointer disabled:opacity-40 disabled:cursor-default';

interface NativeSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  children: ReactNode;
}

/**
 * `SelectField` for a list that is already written as `<option>`s (optgroups,
 * mapped keys): the same dress, the options passed straight through.
 */
export function NativeSelect({ label, children, className = '', ...rest }: NativeSelectProps) {
  return (
    <span className="relative flex-1 min-w-0 inline-flex">
      <select
        aria-label={label}
        className={`${selectClass} ${className}`}
        {...rest}
      >
        {children}
      </select>
      <span
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex text-muted [&>svg]:w-4 [&>svg]:h-4"
        aria-hidden="true"
      >
        {Icons.down}
      </span>
    </span>
  );
}

interface SwitchRowProps {
  /** The setting, as a phrase — it is the row's whole label. */
  label: ReactNode;
  /** The accessible name, when `label` is not plain text. */
  name?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: ReactNode;
  /** The hint says a STATE, not a why: never folded behind a dot (`FoldHints`). */
  hintShown?: boolean;
}

/**
 * A setting that is on or off and needs a phrase to say so ("Letters at
 * N / E / S / W"): the phrase across the row, the switch at its end.
 */
export function SwitchRow({ label, name, checked, onChange, hint, hintShown = false }: SwitchRowProps) {
  const { dot, visible, note, id } = useRowHint(hint, hintShown, label);
  return (
    <div className="relative flex flex-col gap-1">
      <div className="flex items-center gap-3 pointer-coarse:min-h-11">
        {/* The phrase is the switch too (`docs/touch-targets.md` T3) — not
            its ⓘ, which is a button of its own. */}
        <span
          onClick={(e) => {
            if (!(e.target as Element).closest('button')) onChange(!checked);
          }}
          className="flex-1 min-w-0 flex items-center gap-1.5 text-sm text-ink-soft leading-tight cursor-pointer select-none"
        >
          <span className="min-w-0">{label}</span>
          {dot}
        </span>
        <ToggleField label={name ?? (typeof label === 'string' ? label : 'Toggle')} checked={checked} onChange={onChange} />
      </div>
      {visible && (
        <div id={id} className="text-xs leading-relaxed text-muted [&>p]:m-0">
          {hint}
        </div>
      )}
      {note}
    </div>
  );
}

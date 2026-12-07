import { useRef, type ReactNode } from 'react';
import { InspectorSection } from '../ui/Inspector';
import IconButton from '../ui/IconButton';
import OverflowMenu, { type OverflowItem } from '../ui/OverflowMenu';
import { Icons } from '../ui/icons';
import type { AnchorRect } from '../ui/menu-anchor';
import { LONG_PRESS_MS } from '../ui/press-intent';
import type { FoldSwitch } from './parked';
import { pointRect, useParkedOpener } from './ParkedMenu';

/**
 * A section of the Develop inspector — the suite's one foldable section
 * (`InspectorSection`, Trips' and the Studio's), with the Develop rules
 * (2026-09-23, the maintainer's ask once the Adjust tab had grown past a
 * dozen blocks):
 *
 * - **Folded or not is remembered for the SESSION**, never on the roll: it
 *   survives stepping from one picture to the next and a reload, and a new
 *   tab starts from the defaults. One id per block, so the Develop tool and
 *   the Trips / Studio sheet share it.
 * - **A folded section never hides an edit**: `marked` puts the accent dot
 *   after its title whenever something in it departs from as shot.
 * - What is folded by default is what a pass over a picture reaches for
 *   LAST — the mixer, the curve, levels, the wheels, the vignette, the look's
 *   own stack and the camera profile —; the white balance, the light, the
 *   tone and presence stay open, under Auto and *Start from* (lab L2,
 *   2026-12-07: the look's name and dose are on that line, so its stack folds).
 * - **A fold that holds work can be switched OFF** (`switched`, his pick of
 *   2026-10-24, `docs/slider-peek.md` §7): an eye takes the dot's place, a
 *   tap parks everything set in it (`parked.ts`), and the export follows.
 *   A fold of sliders greys bar by bar; a fold of one block (`dimOff`) fades
 *   its whole body. Inside a `ParkedProvider` it has a MENU too (Reset ·
 *   Hide · Show only, `ParkedMenu.tsx`): its ⋯ while open, a right-click on
 *   its band, or its eye held under a finger.
 * - **A section is reset from its ⋯ — one idiom** (pass E, E7): a fold
 *   outside the parked menu (Presence, Detail's sections) takes `onReset`
 *   and draws the same ⋯ with *Reset <title>*, so no section carries an
 *   inline «Reset» link of its own.
 */
export default function DevelopFold({
  id,
  title,
  info,
  marked = false,
  defaultOpen = true,
  foldable = true,
  actions,
  switched,
  dimOff = false,
  onReset,
  summary,
  aside,
  menu,
  children,
}: {
  id: string;
  title: string;
  info?: ReactNode;
  marked?: boolean;
  defaultOpen?: boolean;
  foldable?: boolean;
  actions?: ReactNode;
  /** The fold's on/off switch, drawn while something in it is set. */
  switched?: FoldSwitch;
  /** Fade the whole body while switched off — a fold that is ONE block (the curve, the wheels). */
  dimOff?: boolean;
  /** Puts what the fold holds back to as shot, from its ⋯ — given only while it holds something. */
  onReset?: () => void;
  /** What the fold is set to, in a few words, on its band while folded (`InspectorSection`). */
  summary?: ReactNode;
  /**
   * More verbs for the fold's ⋯, after its Reset — a section's *Sync crop…*
   * (lab L3). Drawn on a fold outside the parked menu, with or without a reset.
   */
  menu?: readonly OverflowItem[];
  /** A control about the whole fold, on its band open or shut (`InspectorSection`). */
  aside?: ReactNode;
  children: ReactNode;
}) {
  const off = switched?.state === 'off';
  const openMenu = useParkedOpener();
  const onMenu =
    openMenu && switched ? (rect: AnchorRect) => openMenu({ kind: 'group', id: switched.id, name: title }, rect) : undefined;
  const rectOf = (el: Element): AnchorRect => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  };
  return (
    <InspectorSection
      id={`develop.${id}`}
      title={title}
      info={info}
      marked={marked}
      mark={switched && <FoldEye title={title} switched={switched} onMenu={onMenu} />}
      onBandMenu={
        onMenu &&
        ((point) => {
          const band = document.querySelector(`[data-section="develop.${id}"] > div`);
          onMenu(point ? pointRect(point.x, point.y) : band ? rectOf(band) : pointRect(0, 0));
        })
      }
      dimmed={dimOff && off}
      summary={summary}
      aside={aside}
      defaultOpen={defaultOpen}
      foldable={foldable}
      remember="session"
      actions={
        onMenu ? (
          <>
            {actions}
            <IconButton size="sm" variant="ghost" label={`Actions for ${title}`} onClick={(e) => onMenu(rectOf(e.currentTarget))}>
              {Icons.more}
            </IconButton>
          </>
        ) : onReset || (menu && menu.length > 0) ? (
          <>
            {actions}
            <OverflowMenu
              label={`Actions for ${title}`}
              items={[...(onReset ? [{ id: 'reset', label: `Reset ${title}`, onSelect: onReset }] : []), ...(menu ?? [])]}
            />
          </>
        ) : (
          actions
        )
      }
    >
      {children}
    </InspectorSection>
  );
}

/**
 * The fold's eye: open while what it holds is applied (all of it, or some
 * — `mixed` reads open, and a tap switches all of it off), crossed out while
 * it waits switched off. The accent says the fold is set, as the dot did.
 */
function FoldEye({ title, switched, onMenu }: { title: string; switched: FoldSwitch; onMenu?: (rect: AnchorRect) => void }) {
  const off = switched.state === 'off';
  // Held still, the eye opens the fold's menu — a finger's way to it — and
  // its click then switches nothing.
  const hold = useRef<{ timer: number; held: boolean } | null>(null);
  const endHold = () => {
    if (hold.current) window.clearTimeout(hold.current.timer);
  };
  const verb = off ? `Show ${title}` : switched.state === 'mixed' ? `Hide all of ${title}` : `Hide ${title}`;
  return (
    <button
      type="button"
      aria-pressed={!off}
      aria-label={verb}
      title={verb}
      onPointerDown={(e) => {
        if (!onMenu || e.button !== 0) return;
        const button = e.currentTarget;
        const timer = window.setTimeout(() => {
          if (hold.current) hold.current.held = true;
          const r = button.getBoundingClientRect();
          onMenu({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
        }, LONG_PRESS_MS);
        hold.current = { timer, held: false };
      }}
      onPointerUp={endHold}
      onPointerCancel={endHold}
      onPointerLeave={endHold}
      onContextMenu={(e) => {
        if (!onMenu) return;
        e.preventDefault();
        e.stopPropagation();
        if ((e.nativeEvent as { pointerType?: string }).pointerType !== 'touch') {
          const r = e.currentTarget.getBoundingClientRect();
          onMenu({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
        }
      }}
      onClick={() => {
        const h = hold.current;
        hold.current = null;
        if (h?.held) return;
        switched.onSwitch();
      }}
      className={`touch-halo relative flex-none inline-grid place-items-center w-6 h-6 rounded-[6px] cursor-pointer hover:bg-accent-wash [&>svg]:w-3.5 [&>svg]:h-3.5 ${
        off ? 'text-muted' : switched.state === 'mixed' ? 'text-accent-ink/60' : 'text-accent-ink'
      }`}
    >
      {off ? Icons.eyeOff : Icons.eye}
    </button>
  );
}

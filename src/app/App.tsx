import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties } from 'react';
import AssetSidebar from './AssetSidebar';
import LoadingState from '../shared/ui/LoadingState';
import ErrorBoundary from './ErrorBoundary';
import Home from './Home';
import { REPO_URL } from './site';
import { APP_VERSION } from './version';
import { HOME_PATH, toolForPath } from './tools';
import ToolSwitcher from './ToolSwitcher';
import SourcePill from './SourcePill';
import AgentPill from './AgentPill';
import TaskPill from '../shared/ui/TaskPill';
import { useHashRoute } from './use-hash-route';
import { countScreen } from './audience';
import BottomSheet from '../shared/ui/BottomSheet';
import SectionRail from '../shared/ui/SectionRail';
import { DEFAULT_SNAPS } from '../shared/ui/sheet-snap';
import { useSectionBar } from '../shared/ui/section-rail';
import { useAppHeight } from '../shared/ui/use-app-height';
import { useDropGuard } from '../shared/ui/use-drop-guard';
import { usePinnedDocument } from '../shared/ui/use-pinned-document';
import { useLayoutMode } from '../shared/ui/use-layout-mode';
import { useLocalFlag } from '../shared/ui/use-local-flag';
import { useAssetLibrary } from '../shared/library/AssetLibraryContext';
import { useWinnowConnection } from '../shared/sources/winnow/use-connection';
import ThemeToggle from './ThemeToggle';
import { buttonClass } from '../shared/ui/Button';
import { useRegisterCommands } from '../shared/commands/use-commands';
import { appCommands } from './app-commands';
import { useMediaActions } from '../shared/sources/media-scope';
import { ShellExtrasProvider, useShellChrome } from '../shared/ui/shell-chrome';
import { THEME_COLORS } from '../shared/ui/theme';
import { useShellExtrasValue } from './shell-extras';

// A chunk of its own: it routes media into a roll, a project or a trip, so it
// reads all three document models — which the entry must never carry
// (`deployment.md`; statically imported it put ~435 kB on the entry, pass D).
const HandoffScreen = lazy(() => import('./HandoffScreen'));
// The shell's reading screens, each a chunk of its own: read once in a while,
// they carried ~95 kB of source (Postiz's client and networks with Sources)
// on every first paint.
const SourcesScreen = lazy(() => import('./SourcesScreen'));
const AgentsGuide = lazy(() => import('./AgentsGuide'));
const LegalNotice = lazy(() => import('./LegalNotice'));

/**
 * Whether the library column is collapsed to its rail, remembered PER SIZE.
 *
 * Two keys rather than one, because they are two different preferences: what
 * you want beside a 1440px editor and what you want beside a 900px one are not
 * the same answer, and a single flag made changing one silently change the
 * other. The desktop key keeps its original name so an existing choice
 * survives; the tablet one is new and defaults to collapsed — see the note on
 * `railByDefault` below.
 */
const COLLAPSE_KEY = 'atelier.library.collapsed';

const COLLAPSE_KEY_MEDIUM = 'atelier.library.collapsed.medium';

/**
 * App shell for the Atelier suite: a masthead whose nav + active tool both
 * derive from the {@link TOOLS} registry, the active tool (or the home page)
 * rendered in `<main>`, and a shared footer. Adding a tool never touches this
 * file — it's all driven by the registry and the hash route.
 */
export default function App() {
  const path = useHashRoute();
  // `#/sources` — and `#/connect?instance=…`, the older name an instance's
  // own app rail links to — is not a tool: it is the one screen that lets a
  // remote source into the app, lists what is connected and takes one out
  // again. It belongs to the shell so no tool has to know about sources. The
  // query rides in the hash, after the path.
  const sourcesPath = ['/sources', '/connect'].find(
    (base) => path === base || path.startsWith(`${base}?`),
  );
  // No matching tool → the home page. The wordmark always links back here, so
  // an empty or unknown hash lands on home with nothing to redirect.
  // `#/agents` — how to let an AI app edit in this tab (`AgentsGuide.tsx`);
  // a reading page of the shell, like the sources it hangs off.
  const agentsPath = path === '/agents';
  // `#/legal` — the legal notice (`LegalNotice.tsx`): who publishes and hosts
  // the site, what it keeps and counts. Linked from the footer, not counted.
  const legalPath = path === '/legal';
  // `#/handoff?source=…&id=…` — media a Winnow handed over ("Open in Atelier"
  // there, `HandoffScreen.tsx`): a screen of the shell, since it decides
  // WHICH tool the media go to.
  const handoffPath = path === '/handoff' || path.startsWith('/handoff?');
  const reading = sourcesPath || agentsPath || legalPath || handoffPath;
  const tool = reading ? undefined : toolForPath(path);
  const Active = tool?.Component ?? Home;

  // The tab's title names the screen: a browser's tab strip, its history and
  // a screen reader's "page changed" all read it, and it never changed before
  // (WCAG 2.4.2, the 2026-10-02 audit). The document's own name is the
  // tool's to add, if it ever does.
  useEffect(() => {
    document.title = tool
      ? `${tool.label} — Atelier`
      : sourcesPath
        ? 'Sources — Atelier'
        : agentsPath
          ? 'Agents — Atelier'
          : legalPath
            ? 'Legal notice — Atelier'
            : handoffPath
              ? 'From Winnow — Atelier'
              : 'Atelier — a studio for your captures';
  }, [tool, sourcesPath, agentsPath, legalPath, handoffPath]);

  // Audience measurement, light (`app/audience.ts`): the home page's view
  // and a tool's opening, by its id — never the route inside it. Nothing is
  // requested in a build without a website id, nor for a browser that says
  // no (Do Not Track, Global Privacy Control).
  useEffect(() => {
    countScreen({ tool: tool?.id, home: !tool && !reading });
  }, [tool, reading]);

  // The active view, guarded so a single tool's crash shows a recoverable
  // panel instead of blanking the suite. Keyed by route, so navigating to
  // another tool clears a prior error and mounts the next one fresh.
  //
  // A tool is a chunk of its own (`tools.tsx`), so its first opening waits on
  // a download: the `Suspense` draws that wait in the tool's own frame, and a
  // chunk that fails to load lands in the same boundary as a crash would.
  const activeContent = (
    <ErrorBoundary resetKey={path}>
      {sourcesPath || agentsPath || legalPath ? (
        <Suspense fallback={<LoadingState label="Opening…" className="flex-1" />}>
          {sourcesPath ? (
            <SourcesScreen query={path.slice(sourcesPath.length + 1)} />
          ) : agentsPath ? (
            <AgentsGuide />
          ) : (
            <LegalNotice />
          )}
        </Suspense>
      ) : handoffPath ? (
        <Suspense fallback={<LoadingState label="Opening what Winnow sent…" className="flex-1" />}>
          <HandoffScreen query={path.includes('?') ? path.slice(path.indexOf('?') + 1) : ''} />
        </Suspense>
      ) : (
        <Suspense
          fallback={
            tool ? <LoadingState label={`Opening ${tool.label}…`} className="flex-1" /> : null
          }
        >
          <Active />
        </Suspense>
      )}
    </ErrorBoundary>
  );

  // How much room the shell has, decided once and published by the provider
  // (`shared/ui/layout-mode.ts`). On a phone the library is not a column at
  // all: it rises as a sheet over the stage, summoned from the app bar.
  // Everywhere else it stays where it has always been — docked at the left.
  const mode = useLayoutMode();
  const compact = mode === 'compact';
  const libraryDocked = !compact;

  // Every tool reads its assets from the shared library, shown as a left
  // sidebar that collapses to a thin rail. The choice is remembered per size.
  //
  // **Below 1180px the rail is the DEFAULT**, and that is arithmetic rather
  // than taste: the full column is 288px while a tool's own layout splits
  // side-by-side at an 800px CONTAINER, so a full library leaves a 900px
  // tablet only 564px for the Studio and its editor stacks the inspector
  // beneath a 240px stage. The 48px rail leaves 804px, which is over the line
  // — measured at 820, 900, 1024, 1100, 1180, 1280 and 1440. So the sidebar is
  // visible at the left at every one of those widths, just narrow where the
  // full panel would cost the editor its shape; widening it there is one
  // click, and stacking the editor is then a choice made in the moment.
  const railByDefault = mode === 'medium';
  // Both through `useLocalFlag`: a browser that refuses storage (site data
  // blocked, some private windows) throws on the very first read, and this
  // component sits outside every error boundary — a bare `localStorage` here
  // was a blank page rather than a forgotten preference.
  const [collapsedWide, setCollapsedWide] = useLocalFlag(COLLAPSE_KEY, false);
  // Absent means collapsed here, unlike the desktop key: the default IS the
  // rail, so only an explicit '0' opens it.
  const [collapsedMedium, setCollapsedMedium] = useLocalFlag(COLLAPSE_KEY_MEDIUM, true);
  // **An empty library starts as the rail.** With nothing in it and no
  // instance connected, the 288px column was a drop zone, one sentence and
  // "0 selected" — a fifth of the screen for a fact the rail's "0" already
  // states, with an add button beside it. Expanding it anyway is one click
  // (`peeked`), and the first file to arrive opens it on its own, since the
  // preference below then applies again.
  const lib = useAssetLibrary();
  const winnow = useWinnowConnection();
  const { connection } = winnow;
  const mediaActions = useMediaActions();
  // The shell's own commands — where the suite is, going somewhere, waiting
  // for a tool's commands to open (`app-commands.ts`) — and what an agent
  // reads before it acts: the Library and the connected Winnow.
  useRegisterCommands('shell', appCommands(path, { library: () => lib, winnow: () => winnow }));
  const shellState = useRef({ lib: () => lib, winnow: () => winnow, actions: () => mediaActions });
  shellState.current = { lib: () => lib, winnow: () => winnow, actions: () => mediaActions };
  useEffect(() => {
    let alive = true;
    let off: (() => void) | null = null;
    void import('./agent-shell-commands').then((m) => {
      if (alive) off = m.registerShellCommands(() => shellState.current);
    });
    return () => {
      alive = false;
      off?.();
    };
  }, []);
  const libraryEmpty = lib.assets.length === 0 && !connection;
  const [peeked, setPeeked] = useState(false);
  useEffect(() => {
    if (!libraryEmpty) setPeeked(false);
  }, [libraryEmpty]);
  const preferredCollapsed = railByDefault ? collapsedMedium : collapsedWide;
  const collapsed = (libraryEmpty && !peeked) || preferredCollapsed;
  const toggleLibrary = () => {
    if (libraryEmpty && !peeked) {
      // Opening the empty rail: remember the wish as the size's preference
      // too, so the panel is what the first file lands in.
      setPeeked(true);
      if (railByDefault) setCollapsedMedium(false);
      else setCollapsedWide(false);
      return;
    }
    if (railByDefault) setCollapsedMedium(!collapsedMedium);
    else setCollapsedWide(!collapsedWide);
  };

  // How tall the screen really is, measured once for the whole app and
  // published as `--app-h` (`shared/ui/app-height.ts`). Everything below that
  // means "the whole screen" is sized in it rather than in `100dvh`.
  useAppHeight();

  // A file let go where nothing takes it is refused, never opened by the
  // browser over the app (`use-drop-guard.tsx`).
  const dropGuard = useDropGuard();

  // **A tool screen is an APP, so the document itself must not scroll.**
  // The frame is already `h-dvh` and clips, and in a fixed-size browser that
  // is the end of it — measured at 390×844, `scrollHeight === clientHeight`.
  // On iOS it is not: the initial containing block is the LARGE viewport
  // (toolbars retracted) while `dvh` is the CURRENT one, so `<html>` stays
  // about a toolbar taller than the frame inside it and the whole page slides
  // under a finger — the masthead leaves the top, the section bar lifts off
  // the bottom, and the paper shows below the frame. Nothing in the app's own
  // boxes can fix that: the overflow belongs to the document.
  //
  // So the shell tells the document which of its two lives it is in, and
  // `index.css` locks the one that is an app (height, overflow, and the
  // overscroll that is the rubber band). The reading pages — Home, `#/sources`
  // — keep the ordinary page scroll they are written for.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.shell = tool ? 'fixed' : 'flow';
    return () => {
      delete root.dataset.shell;
    };
  }, [tool]);
  // And what a finger cannot scroll, code still can — a `scrollIntoView`, iOS
  // lifting a field above its keyboard — so the locked page is put back at the
  // top whenever it moves (`use-pinned-document.ts`).
  usePinnedDocument(!!tool);

  const [libraryOpen, setLibraryOpen] = useState(false);
  // A sheet belongs to the screen it was opened on: switching tool or growing
  // the window past a phone both make it stale, so it closes.
  useEffect(() => {
    setLibraryOpen(false);
  }, [path, mode]);
  // What the active tool put in the thumb zone, if anything — and, before it,
  // the library, which the shell adds to every one of these bars.
  //
  // **A compact tool screen always has the bar**, even when the tool publishes
  // no sections: it is the phone's one bottom menu, and the way to the pictures
  // is in it. It used to be a burger in the app bar on every screen but a
  // gallery, which is what the maintainer reported from the trip overview —
  // one tool, two different ways to the same library depending on the screen.
  const sectionBar = useSectionBar();
  const showRail = compact && !!tool;
  // An editor that asked for the screen (`shell-chrome.tsx`): no masthead,
  // the bottom bar laid OVER it in glass — and gone while its chrome is
  // hidden. Its height is published as `--shell-bar-h`, which is how the
  // tool keeps what it floats above the bar.
  const chrome = useShellChrome();
  const immersive = compact && !!tool && !!chrome?.immersive;
  const chromeHidden = immersive && !!chrome?.hidden;
  const railFloats = immersive && !!chrome?.floating;
  // The stage's black behind the whole tool, the island's band included —
  // and the browser's own chrome (`theme-color`) with it, given back on leave.
  const framed = immersive && chrome?.backdrop === 'frame';
  useEffect(() => {
    if (!framed) return;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    const frame = getComputedStyle(document.documentElement).getPropertyValue('--color-frame').trim();
    if (frame) meta.setAttribute('content', frame);
    // The theme's own colour on the way out, read then: the theme may have
    // changed while the picture was open.
    return () => meta.setAttribute('content', THEME_COLORS[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light']);
  }, [framed]);
  // A callback ref, not `useElementSize`: the bar's box comes and goes with
  // the route while the shell stays mounted, so it is observed when it lands.
  const [railEl, setRailEl] = useState<HTMLDivElement | null>(null);
  const [railHeight, setRailHeight] = useState(0);
  useEffect(() => {
    if (!railEl) return;
    const measure = () => setRailHeight(railEl.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(railEl);
    return () => ro.disconnect();
  }, [railEl]);
  const extras = useShellExtrasValue(tool);

  // Every tool runs in a fixed-height, FULL-WIDTH frame — editing wants every
  // pixel (a landscape clip beside two panels eats width fast), so tools run
  // edge-to-edge with only a thin breathing margin. Only the Home landing
  // keeps a readable column and the natural page scroll + footer.
  //
  // **The frame keeps the screen's height at every width**, phones included,
  // and takes it from `--app-h` for the same reason the document does: on iOS
  // `100dvh` can be a retracted toolbar short of the screen and stay that way
  // (`shared/ui/app-height.ts`). It used to
  // give it up under 820px (`h-auto min-h-dvh`) so the page could scroll, and
  // that is what turned the suite into a stack: the library card first, the
  // editor third, the stage 240px of an 844px screen. It also made every
  // height above a stage indefinite, which is what let one pinch collapse the
  // Studio canvas to 1×1 — a whole bug class that a definite height retires
  // rather than patches. On a phone the library is a sheet instead of a
  // column, so nothing needs the page to grow.
  //
  // It CLIPS (`overflow: clip`), never `hidden`: a hidden box can still be
  // scrolled by code, and a cell kept in view by `scrollIntoView` slid the
  // whole frame up under its own masthead, leaving a band of paper below.
  //
  // Sideways it clips at every width, as before: a control row that outgrows
  // the screen should wrap (they are built to), and the one that someday
  // doesn't must not hand the whole document a horizontal scrollbar and let
  // the interface drift into the margin. Anything legitimately wider than the
  // screen scrolls inside its own container, untouched by this.
  const toolShell = compact
    ? `relative h-[var(--app-h)] flex flex-col min-h-0 overflow-clip w-full pt-[env(safe-area-inset-top)] ${framed ? 'bg-frame' : ''}`
    : 'h-[var(--app-h)] flex flex-col min-h-0 overflow-clip w-full px-4 pt-3 pb-3';

  return (
    <>
    {dropGuard}
    {/* The reading pages keep the page scroll and their own rhythm; the only
        thing `viewport-fit=cover` changes for them is that their top margin
        must never be less than a notch, whatever a launch decides to put
        there. Left and right are paid by `body` (`index.css`). */}
    <div
      style={railFloats ? ({ '--shell-bar-h': `${chromeHidden ? 0 : railHeight}px` } as CSSProperties) : undefined}
      className={
        tool
          ? toolShell
          : 'max-w-[1080px] mx-auto px-[clamp(1.25rem,5vw,3.5rem)] pt-[max(clamp(1.25rem,4vw,3rem),env(safe-area-inset-top))] pb-20'
      }
    >
      {!immersive && (
      <header
        className={`flex items-baseline justify-between gap-4 border-b border-line ${
          tool ? (compact ? 'flex-none h-12 px-3 items-center' : 'pb-2.5') : 'pb-4'
        }`}
      >
        <span className="inline-flex items-baseline gap-[0.4rem] font-serif text-2xl tracking-[-0.01em] italic">
          <a
            href={`#${HOME_PATH}`}
            className="text-ink no-underline transition-colors duration-200 ease-paper hover:text-accent"
          >
            Atelier
          </a>
          {tool && (
            <>
              <span className="text-faint not-italic" aria-hidden="true">
                /
              </span>
              <ToolSwitcher tool={tool} />
            </>
          )}
        </span>
        <div className={`flex items-center ${compact && tool ? 'gap-1.5' : 'gap-[0.9rem]'}`}>
          {/* The most visible corner of a tool screen used to carry the
              tool's tagline ("Unified editor"). It says an action or a state
              now: where the documents live, and the way to `#/sources`. */}
          {/* What is running, at every width — the masthead is the one row
              every screen keeps. Nothing to say, nothing drawn. */}
          <TaskPill compact={compact} />
          <AgentPill />
          {tool && !compact && <SourcePill />}
          <ThemeToggle />
          {/* On the home page, at every width: the theme, the source, GitHub. */}
          {!tool && !reading && <SourcePill iconOnly />}
          <a
            className={buttonClass(
              'ghost',
              'sm',
              'w-7 text-muted hover:text-ink [&>svg]:w-4 [&>svg]:h-4',
              { square: true },
            )}
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="View source on GitHub"
            title="View source on GitHub"
          >
            <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
              <path
                fill="currentColor"
                d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
              />
            </svg>
          </a>
        </div>
      </header>
      )}

      <main
        className={
          tool
            ? compact
              ? // **No vertical gutter here.** The masthead and the section bar
                // are fixed by construction on a tool screen, so a gap between
                // them and the SCROLL CONTAINER is 8px of paper that content
                // is then clipped against — reported from a phone as a stripe
                // above a half-cut card, which is exactly what it is. Breathing
                // room belongs INSIDE the scroller, where it scrolls away with
                // the content; here it can only hold the content off the edge
                // it is supposed to run to.
                //
                // The sides keep theirs: a card touching the screen edge is a
                // different fault, and nothing is clipped horizontally.
                //
                // The bar below pays the device's bottom inset, and it is
                // always there on a compact tool screen — so nothing is owed
                // here.
                'flex-1 min-h-0 flex flex-col px-2'
              : 'flex-1 min-h-0 flex mt-3 flex-row gap-4'
            : undefined
        }
      >
        {tool ? (
          <>
            {/* The library is guarded too, and separately: it is not part of
                the tool, and a crash in it (or in a source's browser, which it
                renders) used to blank the whole suite because only the tool
                sat inside a boundary. Keyed by tool so switching clears it.
                Below `expanded` it is not here at all — it is in the drawer
                or the sheet below. */}
            {libraryDocked && (
              <ErrorBoundary resetKey={`library:${tool.id}`}>
                <AssetSidebar tool={tool} collapsed={collapsed} onToggle={toggleLibrary} />
              </ErrorBoundary>
            )}
            <div className="flex-1 min-w-0 flex flex-col min-h-0">
              <ShellExtrasProvider value={extras}>{activeContent}</ShellExtrasProvider>
            </div>
          </>
        ) : (
          activeContent
        )}
      </main>

      {/* The library is a cell of the bottom menu like any other, so it opens
          the way the others do: a sheet, over the stage, at the tallest rest
          it has. It used to be a DOCK taking a share of the height, on the
          argument that picking a picture is a comparison with the piece
          behind it — the maintainer's answer is that half a phone screen is
          not enough library to pick from AND not enough stage to compare
          against, and that a menu whose cells behave differently from each
          other is the worse fault. `initialSnap` is the big rest: this is a
          grid of pictures, and 55% of a phone shows two rows of it. */}
      {tool && compact && libraryOpen && (
        <ErrorBoundary resetKey={`library:${tool.id}`}>
          <BottomSheet
            open
            onClose={() => setLibraryOpen(false)}
            title="Library"
            initialSnap={DEFAULT_SNAPS[DEFAULT_SNAPS.length - 1]}
            // The panel scrolls its own list, so the sheet must not scroll as
            // well — two nested scrollers give a finger two things to move and
            // neither of them reliably.
            bodyScrolls={false}
          >
            <AssetSidebar
              tool={tool}
              collapsed={false}
              onToggle={() => setLibraryOpen(false)}
              variant="sheet"
            />
          </BottomSheet>
        </ErrorBoundary>
      )}

      {/* The library, then the tool's own cells, in the thumb zone. */}
      {showRail &&
        (railFloats || chromeHidden ? (
          // Over the tool, in glass; its own `hidden` takes it off with the
          // tool's chrome (a tap on the picture), and nothing is measured then.
          <div ref={setRailEl} className={`absolute inset-x-0 bottom-0 z-20 ${chromeHidden ? 'hidden' : ''}`}>
            <SectionRail bar={sectionBar} onLibrary={() => setLibraryOpen(true)} floating />
          </div>
        ) : (
          <SectionRail bar={sectionBar} onLibrary={() => setLibraryOpen(true)} />
        ))}

      {/* Tools run in a fixed-height frame, so the global footer would push it
          past the viewport — show it only on the Home landing. */}
      {!tool && (
        <footer className="mt-14 pt-5 border-t border-line text-xs text-muted flex flex-wrap items-center gap-[0.5rem_0.7rem]">
          <span className="w-[5px] h-[5px] rounded-full bg-accent inline-block" />
          Runs entirely in your browser — files are never uploaded.
          <span className="w-[5px] h-[5px] rounded-full bg-accent inline-block" />
          Everything stays on your machine — no account, no server.
          <span className="w-[5px] h-[5px] rounded-full bg-accent inline-block" />
          <a
            className="text-accent-ink underline underline-offset-[3px] font-semibold hover:text-accent"
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
          >
            Source on GitHub
          </a>
          <span className="w-[5px] h-[5px] rounded-full bg-accent inline-block" />
          {/* Who publishes and hosts the site, what it keeps and counts. */}
          <a
            className="text-accent-ink underline underline-offset-[3px] font-semibold hover:text-accent"
            href="#/legal"
          >
            Legal notice
          </a>
          {/* Which release this build is (CHANGELOG.md), so a phone in hand
              can say which one it runs. */}
          <span className="w-[5px] h-[5px] rounded-full bg-accent inline-block" />
          <span className="font-mono">v{APP_VERSION}</span>
        </footer>
      )}
    </div>
    </>
  );
}

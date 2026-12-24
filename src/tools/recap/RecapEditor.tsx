import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { navigate } from '../../app/use-hash-route';
import DevelopSheet from '../../shared/develop/DevelopSheet';
import type { DevelopApplyVerb } from '../../shared/develop/develop-host';
import { sameDevelop, type DevelopSettings } from '../../shared/develop/develop';
import { drawsInImg } from '../../shared/develop/stage-deck';
import { useLutStack } from '../../shared/lut/use-lut-stack';
import { gradeKey, type SavedGrade } from '../../shared/lut/saved-grade';
import { MAX_SLIDES, cleanRecapTitle, withCleared, withPick, withPicture, withPictures, withRecap, withRoomFor, withSwap, type RecapDoc, type RecapPicture } from '../../shared/recap/recap-doc';
import { clipSlideNumbers, layoutRecap, pageOfSlot, recapSlides, styleRoleOfText, type CarouselSlide } from '../../shared/recap/recap-layout';
import SlideStrip from './SlideStrip';
import PlacesTray from './PlacesTray';
import SlideTray from './SlideTray';
import DayChooser from './DayChooser';
import { slideLabel } from '../../shared/recap/recap-chooser';
import { tripPlaceFacts } from '../../shared/recap/recap-places';
import { tripOf } from '../../shared/recap/recap-opener-trip';
import RuleSection from './RuleSection';
import { CarouselSection, SheetSection } from './CarouselPanel';
import FrameRateSection from './FrameRateSection';
import { NestClipSection, NestMotionSection, NestSortSection } from './NestPanels';
import PictureThumb from './PictureThumb';
import { PileMotionSection } from './PilePanels';
import { PeekMotionSection } from './PeekPanels';
import type { PeekMade } from '../../shared/recap/recap-peek';
import { RelayPassageSection, RelayTrackSection } from './RelayPanels';
import { relayAims, relayGrid, relayPassages, relaySpan, withPassage } from '../../shared/recap/recap-relay';
import { nestDominant, nestHandle } from '../../shared/recap/recap-nest-paint';
import type { NestSpot } from '../../shared/recap/recap-nest';
import { restTime } from '../../shared/recap/recap-rate';
import { clipPlayOf } from '../../shared/recap/recap-clip-play';
import { nestPassage, nestPlan } from '../../shared/recap/recap-nest';
import { filledOf, naturalLength, pageAt, planFilm, restAt, type ClipLength } from '../../shared/recap/recap-motion';
import { filmClicks, hasOpenerSlide, openerRest, planOpener } from '../../shared/recap/recap-opener-plan';
import { inOpener } from '../../shared/recap/recap-opener-paint';
import { PlayClock } from '../../shared/media/play-clock';
import { prefersReducedMotion } from '../../shared/ui/reduced-motion';
import { useClockSelect } from '../../shared/media/use-play-clock';
import FilmScrubber from './FilmScrubber';
import { PAINT_FONTS, paintRecap, type Drawable, type PaintSources } from '../../shared/recap/recap-paint';
import { DEFAULT_FRAME, isDefaultFrame, type Frame } from '../../shared/recap/recap-frame';
import { backgroundChoices, type ClipChoice } from '../../shared/recap/recap-clips';
import ClipDrawer from './ClipDrawer';
import { countMax, deleteTarget, hasCarouselPictures, heldAssets, oneFolder, otherShownPhotos, shownCount, shownPhotoAround, withAdded, withDevelopOn, withHandPicked, withRemoved, withSwappedFlow } from '../../shared/recap/recap-selection';
import StyleSection from './StyleSection';
import { backgroundPicture, resolveRecap, templateDays, type DeviceAliases } from '../../shared/recap/recap-slots';
import { todayIso } from '../../shared/roadtrip/trip-days';
import type { WinnowAssetRow } from '../../shared/sources/winnow/client';
import WinnowPicker from '../../shared/sources/winnow/picker/WinnowPicker';
import type { PickerHost } from '../../shared/sources/winnow/picker/picker-host';
import { useWinnowConnection } from '../../shared/sources/winnow/use-connection';
import Button from '../../shared/ui/Button';
import IconButton from '../../shared/ui/IconButton';
import InspectorBlock, { BLOCK_TABS } from '../../shared/ui/InspectorBlock';
import PageBar from '../../shared/ui/PageBar';
import SaveDot from '../../shared/ui/SaveDot';
import Segmented from '../../shared/ui/Segmented';
import { Icons } from '../../shared/ui/icons';
import { isHelpKey } from '../../shared/ui/editor-keys';
import useEditorKeys from '../../shared/ui/use-editor-keys';
import { useIsCompact } from '../../shared/ui/use-layout-mode';
import { useSurface } from '../../shared/ui/use-surface';
import { AboutSection, BackgroundSection, LayoutSection, MotionSection, SlotSection, SourcesSection, materialCurve, materialRows, type Change } from './RecapPanels';
import { isTripOpener } from '../../shared/recap/recap-opener';
import { openerTripFrom } from '../../shared/recap/recap-opener-trip';
import OpenerSection from './OpenerSection';
import RecapTextPanel from './RecapTextPanel';
import { textStyleOf, type TextRole, type TextStyle } from '../../shared/recap/recap-text';
import { STORY_FONTS, type StoryFontId } from '../../shared/story/fonts';
import RecapStage, { sameSelection, type Selection } from './RecapStage';
import { fillFromWinnow } from './recap-fill';
import { pictureOfFile, pictureOfRow, printAs, sensorFileOf } from './recap-media';
import { sensorStill } from '../../shared/develop/sensor-still';
import { isRawPicture, materialIsAuto, pictureCurve, pictureMaterial, picturePrintKey, printCurve } from '../../shared/recap/recap-raw';
import { markRenderPrint, markSensorStill } from '../../shared/develop/sensor-still-mark';
import { getClip, getPrint, getValue, putThumb, setValue } from './recap-store';
import { useDeckStills } from './use-deck-stills';
import { gradedCopy, useRecapPictures } from './use-recap-pictures';
import { useDisplayP3 } from '../../shared/colour/use-display-p3';
import type { GamutChoice } from '../../shared/colour/gamut';
import { decodePhoto } from '../../shared/media/photo-frame';
import { useRecapCommands } from './use-recap-commands';
import { useRecapClips } from './use-recap-clips';
import { useRecapSound } from './use-recap-sound';
import { useTripOpener } from './use-trip-opener';
import SoundSection from './SoundSection';
import RecapExportPanel from './RecapExportPanel';
import { recapMark, recapSignedSlides } from '../../shared/recap/recap-signature';
import { signatureFonts } from '../../shared/signature/signature-fonts';
import { useSignatureStyle } from '../../shared/signature/signature-pref';
import { withPlace, type SignPlace } from '../../shared/signature/signature';
import RecapShortcuts from './RecapShortcuts';
import { sendAgainAsked } from './publish-where';

export type SaveState = 'saved' | 'saving' | 'failed';

type Tab = 'pictures' | 'text' | 'layout' | 'background' | 'motion' | 'export';
const TABS: { id: Tab; label: string }[] = [
  { id: 'pictures', label: 'Pictures' },
  { id: 'text', label: 'Text' },
  { id: 'layout', label: 'Layout' },
  { id: 'background', label: 'Background' },
  { id: 'motion', label: 'Motion' },
  { id: 'export', label: 'Export' },
];

/** Which tab a selection opens: the inspector follows what was clicked on the stage. */
function tabOf(s: Selection): Tab | null {
  if (!s) return null;
  if (s.kind === 'cell') return 'pictures';
  if (s.kind === 'text') return 'text';
  return 'background';
}

const ALIASES_KEY = 'device-aliases';

/** A file input asked at the click — photos and clips, several at once. */
function pickFiles(accept: string, multiple = true): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.addEventListener('change', () => resolve(Array.from(input.files ?? [])));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });
}

interface Props {
  doc: RecapDoc;
  change: Change;
  saveState: SaveState;
  onBack: () => void;
  headerExtra?: ReactNode;
  syncPill?: ReactNode;
  /** The recap as the shell holds it NOW — an agent's command reads it right after a write. */
  latest?: () => RecapDoc | null;
}

/**
 * The Recap editor — Develop's layout (`docs/recap.md`): the recap on its
 * stage, the inspector's tabs beside it, and the stage driving the
 * inspector: a click on a cell opens that day's pictures, on the heading its
 * words, on the background the background. Pictures come from the connected
 * Winnow (a fill by the rule, or picked by hand) and from local files; each
 * one is developed with Develop's own sheet, under one look for the recap.
 */
export default function RecapEditor({ doc, change, saveState, onBack, headerExtra, syncPill, latest }: Props) {
  useSurface('darkroom');
  const compact = useIsCompact();
  const { connection, client } = useWinnowConnection();
  const instance = connection?.id ?? null;
  const [files, setFiles] = useState<Map<string, File>>(() => new Map());
  const [selection, setSelection] = useState<Selection>(null);
  /** What a double-click on the stage is framing — the background or a cell's picture. */
  const [framing, setFraming] = useState<Selection>(null);
  // *Send again* in the gallery's Planned opens this recap on Export › Publish (`publish-where.ts`).
  const [tab, setTab] = useState<Tab>(() => (sendAgainAsked(doc.id) ? 'export' : 'pictures'));
  // The Export panel is mounted the first time its tab opens, then kept: a run it started stays in the foot.
  const exportSeen = useRef(false);
  if (tab === 'export') exportSeen.current = true;
  const [footEl, setFootEl] = useState<HTMLDivElement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filling, setFilling] = useState(false);
  const [picking, setPicking] = useState(false);
  // Opened to choose the carousel by hand («Choose them myself…»): «Use these N» is its primary, as on a recap chosen by hand.
  const [pickingHand, setPickingHand] = useState(false);
  const [developing, setDeveloping] = useState<string | null>(null);
  const [guides, setGuides] = useState(true);
  const [aliases, setAliases] = useState<DeviceAliases>({});
  const stack = useLutStack();

  useEffect(() => {
    void getValue<Record<string, string>>(ALIASES_KEY).then((a) => a && setAliases(a));
    // Canvas text needs its faces loaded before the first paint (`frontend.md`).
    void Promise.all([...PAINT_FONTS.map((f) => document.fonts?.load(f).catch(() => undefined)), signatureFonts()]).then(() => setFontsReady(true));
  }, []);
  const [fontsReady, setFontsReady] = useState(false);


  // The recap's look lives in the document; the stack wears it (and the Develop sheet edits it there).
  const lookKey = gradeKey(doc.look ?? null);
  const restored = useRef<string | null>(null);
  useEffect(() => {
    if (developing || restored.current === lookKey) return;
    restored.current = lookKey;
    void stack.restore(doc.look?.layers ?? [], doc.look?.output ?? 'none', doc.look?.film ?? null);
    // `stack` is a fresh object per render; its restore is what matters, keyed on the look.
  }, [lookKey, developing]);

  const resolved = useMemo(() => resolveRecap(doc), [doc]);
  const today = todayIso();
  // A face being tried in the Text tab dresses the STAGE only, never the recap: nothing is saved until it is kept.
  const [textRole, setTextRole] = useState<TextRole>('heading');
  const [tried, setTried] = useState<{ role: TextRole; font: string } | null>(null);
  const view = useMemo<RecapDoc>(() => {
    if (!tried) return doc;
    const st = textStyleOf(doc.texts, tried.role);
    return { ...doc, texts: { ...doc.texts, [tried.role]: { ...st, font: (tried.font || 'auto') as TextStyle['font'] } } };
  }, [doc, tried]);
  const [facesLoaded, setFacesLoaded] = useState(0);
  const facesWanted = useMemo(() => {
    const out = new Set<string>();
    const add = (font: string, weight: number) => {
      if (font && font !== 'auto' && font in STORY_FONTS) out.add(`${weight} 40px ${STORY_FONTS[font as StoryFontId].family}`);
    };
    for (const st of Object.values(doc.texts)) if (st) add(st.font, st.weight);
    if (tried) add(tried.font, textStyleOf(doc.texts, tried.role).weight);
    return [...out].sort().join('|');
  }, [doc.texts, tried]);
  useEffect(() => {
    if (!facesWanted) return;
    let alive = true;
    void Promise.all(facesWanted.split('|').map((f) => document.fonts?.load(f).catch(() => undefined))).then(() => alive && setFacesLoaded((n) => n + 1));
    return () => {
      alive = false;
    };
  }, [facesWanted]);
  const layout = useMemo(() => layoutRecap(view, resolved, today), [view, resolved, today]);
  // The opener leads the film (`recap-opener.ts`): planned once, read by the film plan, the stage, the strip and the exports.
  // Trips' own variants drive the copy of a trip the recap keeps, or its located pictures alone (`recap-trip-opener.ts`).
  const tripOpener = useTripOpener(view, resolved);
  // The trip whose places a picture is offered (lab 17 part III): the opener's copy when the recap keeps one, else the trip covering its days.
  const placesTrip = useMemo(() => {
    const t = doc.opener.tripCopy ? tripOf(doc.opener.tripCopy) : tripOpener.covering;
    const places = tripPlaceFacts(t);
    return t && places.length ? { name: t.name, places } : null;
  }, [doc.opener.tripCopy, tripOpener.covering]);
  // The inspector's block: what the trip drawer rises in (lab 16).
  const [asideEl, setAsideEl] = useState<HTMLElement | null>(null);
  // A recap that plays a trip opener with no copy of a trip — one made before lab 16, which read the trip of this
  // device covering its days — takes that trip's copy once, when it opens, unless he chose to use none.
  const tookTrip = useRef(false);
  useEffect(() => {
    if (tookTrip.current || !tripOpener.trips) return;
    tookTrip.current = true;
    const o = doc.opener;
    const from = tripOpener.covering;
    if (isTripOpener(o.kind) && !o.tripCopy && o.tripAuto && from) change((d) => withRecap(d, { opener: { ...d.opener, tripCopy: openerTripFrom(from), tripAuto: false } }));
  }, [tripOpener.trips, tripOpener.covering, doc.opener, change]);
  const opener = useMemo(() => planOpener(view, resolved, aliases, tripOpener.plan), [view, resolved, aliases, tripOpener.plan]);
  const openerSlide = hasOpenerSlide(doc, opener);
  const clipSlides = useMemo(() => clipSlideNumbers(doc, resolved, layout, openerSlide), [doc, resolved, layout, openerSlide]);
  // Every slide, for the strip under the stage — a carousel carries the first twenty of them (`carouselSlides`).
  const slides = useMemo(() => recapSlides(doc, resolved, layout, openerSlide), [doc, resolved, layout, openerSlide]);

  // A sensor is printed in Display P3 on a screen that shows it (`docs/display-p3.md`), its stage drawn wide with it;
  // an sRGB screen reads the prints, and paints the stage, exactly as before.
  const displayP3 = useDisplayP3();
  const printGamut = displayP3 ? ('p3' as const) : null;
  const ctx = useMemo(() => ({ client, instance, files, gamut: printGamut }), [client, instance, files, printGamut]);
  const shownKeys = useMemo(() => {
    const keys = resolved.slots.flatMap((s) => (s.picture ? [s.picture.key] : []));
    // A Badge may show a picture of the pool no place shows; so may a blurred ground.
    if (opener?.kind === 'badge' && opener.key) keys.push(opener.key);
    if (doc.background.kind === 'blur') {
      const ground = backgroundPicture(doc, resolved);
      if (ground) keys.push(ground.key);
    }
    return [...new Set(keys)];
  }, [resolved, opener, doc]);
  const pictures = useRecapPictures(doc, shownKeys, ctx, stack);

  // ---- the clock -------------------------------------------------------------------
  const [playing, setPlaying] = useState(false);
  const clipKeys = useMemo(() => {
    const keys = resolved.slots.flatMap((s) => (s.picture?.kind === 'video' ? [s.picture.key] : []));
    if (doc.background.kind === 'video' && doc.background.video) keys.push(doc.background.video);
    return keys;
  }, [resolved, doc.background.kind, doc.background.video]);
  const clips = useRecapClips(doc, clipKeys, ctx);
  const sound = useRecapSound(doc);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const slotKeys = useMemo(() => new Map(resolved.slots.flatMap((s) => (s.picture ? [[s.id, s.picture.key] as [string, string]] : []))), [resolved]);
  const clipLength = useMemo<ClipLength>(() => {
    const picOf = (slot: string) => resolved.slots.find((s) => s.id === slot)?.picture ?? null;
    return Object.assign(
      (slot: string) => {
        const pic = picOf(slot);
        if (!pic || pic.kind !== 'video') return null;
        return clips.lengths.get(pic.key) ?? pic.duration ?? null;
      },
      // How that clip spends its time, where the template plays it by settings (a Nest: `recap-clip-play.ts`).
      { play: (slot: string) => picOf(slot)?.play ?? null },
    );
  }, [resolved, clips.lengths]);
  const film = useMemo(() => planFilm(view, layout, clipLength, filledOf(resolved), opener), [view, layout, resolved, clipLength, opener]);
  /** How long a Nest's clip moves, and the part of it spent as an inset — at the Nest's own pace, whatever length the film was given. */
  const clipPassage = (slotId: string): { moves: number; nested: number } => {
    const j = layout.pages.findIndex((p) => p.parts.some((x) => x.kind === 'cell' && x.id === slotId));
    if (j < 0) return { moves: 0, nested: 0 };
    const p = nestPassage(nestPlan(doc.nest, layout, clipLength).pages, layout, doc.nest, j, clipPlayOf(clipLength.play?.(slotId)));
    return { moves: p.to - p.from, nested: p.to - p.from - (p.core.to - p.core.from) };
  };
  // A Peek writes both its films whatever the stage plays (`recap-peek.ts`): the reel is its video, its loops the carousel's slides.
  const films = useMemo(() => {
    if (view.template !== 'peek') return { film };
    const as = (made: PeekMade) => (film.peek?.made === made ? film : planFilm({ ...view, peek: { ...view.peek, made } }, layout, clipLength, filledOf(resolved), opener));
    return { film: as('reel'), slides: as('carousel') };
  }, [film, view, layout, resolved, clipLength, opener]);
  const natural = useMemo(() => naturalLength(doc.template === 'peek' ? { ...doc, peek: { ...doc.peek, made: 'reel' } } : doc, layout, clipLength, filledOf(resolved), opener), [doc, layout, resolved, clipLength, opener]);
  // The film's clicks (a Défilé's, a Pile's), played live with the stage and mixed into the Reel.
  const ticks = useMemo(() => filmClicks(view, film), [view, film]);
  const ticksRef = useRef(ticks);
  ticksRef.current = ticks;
  const [page, setPage] = useState(0);
  const pageCount = layout.pages.length;
  const restT = (p: number) => restTime(film, doc.motion, p);
  // The playhead lives OUTSIDE React state (`performance.md`): the stage paints from the clock and the scrubber reads it,
  // so a playing film re-renders the editor only when its page or its opener changes — never per frame.
  const [clock] = useState(() => {
    const c = new PlayClock();
    c.setTotal(film.total);
    c.seek(restT(0));
    return c;
  });
  useLayoutEffect(() => clock.setTotal(film.total), [clock, film.total]);
  const setT = useCallback((v: number) => clock.seek(v), [clock]);
  const pageNow = useRef(0);
  const scrubbed = useRef(false);
  /** The stage holds the opener's last frame while it is being set (the Opener section, its slide in the strip). */
  const peekOpener = useRef(false);
  useEffect(() => {
    if (page >= pageCount) setPage(Math.max(0, pageCount - 1));
  }, [page, pageCount]);
  // Paused, the stage shows the page with everything on: an edit is seen at once.
  useEffect(() => {
    if (playing || soloRef.current) return;
    // Its still (`openerRest`: the last frame, a Virée's just before its map fades), on the film's clock — a set length scales the opener.
    if (peekOpener.current && film.lead && film.opener) setT(Math.max(0, Math.min(film.lead - 0.02, (openerRest(film.opener) / film.opener.seconds) * film.lead)));
    else if (!scrubbed.current) setT(restT(Math.min(page, pageCount - 1)));
  }, [film, page, playing, pageCount]);
  useEffect(() => {
    if (playing) peekOpener.current = false;
  }, [playing]);
  // Another tab, or a click on the stage, lets go of the opener: the stage rests on its page again.
  const leaveOpener = useCallback(() => {
    if (!peekOpener.current) return;
    peekOpener.current = false;
    scrubbed.current = false;
    setT(restT(Math.min(page, pageCount - 1)));
    // `restT` reads the film of this render.
  }, [page, pageCount, film]);
  useEffect(() => {
    if (tab !== 'motion') leaveOpener();
  }, [tab, leaveOpener]);
  const peekAtOpener = useCallback(() => {
    peekOpener.current = true;
    scrubbed.current = true;
    setPlaying(false);
    setPage(0);
  }, []);
  const filmRef = useRef(film);
  filmRef.current = film;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  /** Where the film begins a page: its first second for the first (the opener with it), else the page's start — a picture's own first frame. */
  const startOf = (p: number) => (p <= 0 ? 0 : (filmRef.current.pages[p]?.start ?? 0));
  /** A moment the next Play starts from (the opener's button, a library track), or the running film jumps to. */
  const playFrom = useRef<number | null>(null);
  const jumpTo = useRef<number | null>(null);
  // ---- a Relay's transition in hand (`RelayPanels.tsx`): the stage loops it alone ----
  const [relayHand, setRelayHand] = useState<{ at: number; solo: boolean }>({ at: 0, solo: false });
  const relayPics = useMemo(() => (doc.template === 'relay' ? layout.pages.flatMap((p) => p.parts.flatMap((c) => (c.kind === 'cell' ? (resolved.slots.find((s) => s.id === c.id)?.picture ?? []) : []))) : []), [doc.template, layout, resolved]);
  const relayPs = useMemo(() => relayPassages(doc.relay, relayPics.length), [doc.relay, relayPics.length]);
  const relayAt = Math.max(0, Math.min(relayHand.at, relayPs.length - 1));
  const solo = useMemo(() => (relayHand.solo && tab === 'motion' && doc.template === 'relay' ? relaySpan(film, relayPs, relayAt) : null), [relayHand.solo, tab, doc.template, film, relayPs, relayAt]);
  const soloRef = useRef(solo);
  soloRef.current = solo;
  /** The transition in hand starts over at the next frame. */
  const soloAgain = useRef(false);
  const leaveSolo = useCallback(() => setRelayHand((h) => (h.solo ? { ...h, solo: false } : h)), []);
  useEffect(() => {
    if (tab !== 'motion') leaveSolo();
  }, [tab, leaveSolo]);
  const showPassage = useCallback((at: number) => {
    setRelayHand({ at, solo: true });
    soloAgain.current = true;
    peekOpener.current = false;
    scrubbed.current = false;
    // Without motion, the transition is held half way: what it does is seen.
    setPlaying(!prefersReducedMotion());
  }, []);
  // Paused on it, the stage stays where it was in the transition — or shows it half way.
  useEffect(() => {
    if (playing || !solo) return;
    const turn = film.relay?.[relayAt];
    if (turn && (soloAgain.current || clock.t < solo[0] || clock.t > solo[1])) setT((turn.at + turn.end) / 2);
    soloAgain.current = false;
  }, [playing, solo, film, relayAt, clock, setT]);
  const aimPassage = useCallback(
    (x: number, y: number) => {
      const page = layoutRef.current.pages[0];
      const { C, R } = relayGrid(doc.relay.cols, page.width, page.height);
      // The tile under the pointer, as the pattern reads it: a fraction from the first tile to the last.
      const tile = (f: number, n: number) => Math.min(1, Math.floor(f * n) / (n - 1));
      change((d) => {
        const p = relayPassages(d.relay, relayPics.length)[relayAt];
        return p ? withRecap(d, { relay: withPassage(d.relay, relayAt, p, { from: [tile(x, C), tile(y, R)] }) }) : d;
      });
      showPassage(relayAt);
    },
    [change, doc.relay.cols, relayPics.length, relayAt, showPassage],
  );
  /** How long a Relay's or a Peek's clip is on the page: from the first tile of it to the last. */
  const tiledClipSeconds = (slotId: string) => Math.max(0.1, (film.pages[pageOfSlot(layout, slotId)]?.clips.get(slotId) ?? []).reduce((s, w) => s + w.to - w.from, 0));
  const relayStill = useCallback((key: string) => pictures.small(key) ?? pictures.still(key), [pictures.small, pictures.still]);
  /**
   * Show a page. Paused, the stage rests on it and Play starts there; playing, the film JUMPS to where the page
   * begins and keeps playing (his ask: a click on a picture while it plays is a seek, as in a video editor).
   */
  const goToPage = useCallback((p: number) => {
    leaveSolo();
    scrubbed.current = false;
    peekOpener.current = false;
    if (playingRef.current) jumpTo.current = startOf(p);
    setPage(p);
  }, []);
  const clipsRef = useRef(clips);
  clipsRef.current = clips;
  const wasPlaying = useRef(false);
  useEffect(() => {
    // An edit while it plays runs this again: a transition looped alone then goes on where it was.
    const goesOn = wasPlaying.current;
    wasPlaying.current = playing;
    if (!playing) {
      clipsRef.current.halt();
      soundRef.current.halt();
      // A library track was heard with the film: stopping gives the stage its own sound back.
      soundRef.current.preview(null);
      return;
    }
    let raf = 0;
    let last = performance.now();
    // Play starts where the stage is: the moment scrubbed to, else the beginning of the page shown (the first page from
    // the film's first second) — his ask: a slide clicked, then Play, plays from that slide, not from the start.
    let now = playFrom.current ?? (scrubbed.current && clock.t < filmRef.current.total - 0.05 ? clock.t : startOf(pageNow.current));
    const alone = soloRef.current;
    if (alone && playFrom.current === null) now = goesOn && clock.t >= alone[0] && clock.t < alone[1] ? clock.t : alone[0];
    playFrom.current = null;
    jumpTo.current = null;
    scrubbed.current = false;
    soundRef.current.cue(ticksRef.current, now);
    // A Peek's carousel: the slide in hand goes round alone, as it will in the post.
    let slide = pageAt(filmRef.current, now);
    const spanAt = (t: number): readonly [number, number] => {
      if (soloRef.current) return soloRef.current;
      const f = filmRef.current;
      const p = f.peek?.made === 'carousel' && !inOpener(f, t) ? f.pages[Math.min(slide, f.pages.length - 1)] : null;
      return p ? [p.start, p.start + p.length - 1e-6] : [0, f.total];
    };
    const tick = () => {
      const at = performance.now();
      now += (at - last) / 1000;
      last = at;
      // A slide or a picture clicked while it plays: the film jumps there and goes on.
      if (jumpTo.current !== null) {
        now = Math.max(0, Math.min(jumpTo.current, filmRef.current.total - 0.05));
        jumpTo.current = null;
        slide = pageAt(filmRef.current, now);
        soundRef.current.cue(ticksRef.current, now);
      }
      // The film goes round — or the one transition, the one slide in hand does.
      const [begin, end] = spanAt(now);
      if (now >= end || now < begin || (soloAgain.current && soloRef.current)) {
        now = begin;
        soundRef.current.cue(ticksRef.current, now);
      }
      soloAgain.current = false;
      clock.seek(now);
      // The page only when it turns: the editor re-renders a few times a film, not sixty times a second.
      const p = pageAt(filmRef.current, now);
      if (p !== pageNow.current) setPage(p);
      clipsRef.current.drive(now, filmRef.current, slotKeys);
      soundRef.current.drive(now, filmRef.current.total);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, slotKeys, clock]);
  const togglePlay = useCallback(() => setPlaying((p) => !p), []);
  /** The film from its first second: the opener, then the recap. */
  const playOpener = useCallback(() => {
    leaveSolo();
    setPlaying(false);
    window.setTimeout(() => {
      playFrom.current = 0;
      setPlaying(true);
    }, 0);
  }, []);
  /** The film from its first second with a network's library track over it (Export › Publish › Sound); a pause gives the stage its own sound back. */
  const listenWithFilm = useCallback((over: { url: string; music: number; film: number } | null) => {
    setPlaying(false);
    window.setTimeout(() => {
      soundRef.current.preview(over);
      if (!over) return;
      playFrom.current = 0;
      setPlaying(true);
    }, 0);
  }, []);
  const framingRef = useRef(framing);
  framingRef.current = framing;

  // *Sort by colour* (Nest lab 2): the Nest's pictures in his order, and each one's dominant colour as the Nest
  // measures it — on the small copy when the print is not in hand yet, which is the same picture.
  const nestFlow = useMemo(() => (doc.template === 'nest' ? resolved.slots.flatMap((s) => (s.flow && s.picture ? [s.picture] : [])) : []), [doc.template, resolved]);
  const nestPage = layout.pages[0];
  const nestColour = useCallback(
    (pic: RecapPicture) => {
      const d = pictures.still(pic.key) ?? pictures.small(pic.key);
      return d && nestPage ? nestDominant(d, pic.frame, nestPage.width, nestPage.height) : null;
    },
    // `version` moves when a picture lands.
    [pictures.still, pictures.small, pictures.version, nestPage?.width, nestPage?.height],
  );
  const sources = useMemo<PaintSources>(
    () => ({ still: pictures.still, ...clips.sources }),
    // The stills' identity is the hook's; it repaints through `version`.
    [pictures.still, clips.sources, pictures.version, clips.version],
  );
  // The STAGE alone shows a picture's small copy while its print is on its way (`use-recap-pictures.ts`); an export,
  // the poster, a frame and an agent's read take `sources` — the print or nothing.
  const stageSources = useMemo<PaintSources>(
    () => ({ still: pictures.shown, ...clips.sources }),
    [pictures.shown, clips.sources, pictures.version, clips.version],
  );

  // ---- a Nest by hand: where a pair's spot is written, and the pair the inspector turns (lab 3) ----
  const placeNest = useCallback((key: string, spot: NestSpot) => change((d) => withRecap(d, { nest: { ...d.nest, hand: { ...d.nest.hand, [key]: spot } } })), [change]);
  const nestPair = useMemo(
    () =>
      view.template === 'nest' && view.nest.place === 'hand' && tab === 'layout' && !playing && !framing
        ? nestHandle(view, resolved, layout, film, stageSources, film.pages[Math.min(page, film.pages.length - 1)]?.allOn ?? 0)
        : null,
    [view, resolved, layout, film, stageSources, page, tab, playing, framing],
  );

  // ---- framing: what a frame moves over, and where it is written -----------------------
  const frameSource = useCallback(
    (s: Selection): Drawable | null => {
      if (s?.kind === 'background') {
        const bg = doc.background;
        // Through the PEEK: framing never seeks the stage's own element.
        if (bg.kind === 'video') return clips.peek.background?.(bg.loopIn) ?? null;
        const first = bg.kind === 'blur' ? (backgroundPicture(doc, resolved) ?? undefined) : undefined;
        return first ? pictures.still(first.key) : null;
      }
      if (s?.kind === 'cell') {
        const pic = resolved.slots.find((x) => x.id === s.id)?.picture;
        return pic ? pictures.still(pic.key) : null;
      }
      return null;
    },
    // The stills' identity is the hook's; a landed picture moves `version`.
    [doc.background, resolved, clips.peek, pictures.still, pictures.version, clips.version],
  );
  const setFrame = useCallback(
    (s: Selection, frame: Frame) => {
      const kept = isDefaultFrame(frame) ? undefined : frame;
      if (s?.kind === 'background') change((d) => withRecap(d, { background: { ...d.background, frame: kept } }));
      else if (s?.kind === 'cell') {
        // The frame belongs to the PICTURE: it follows it to another cell, another page, another format.
        const key = resolved.slots.find((x) => x.id === s.id)?.picture?.key;
        if (key) change((d) => withPicture(d, key, { frame: kept }));
      }
    },
    [change, resolved],
  );
  /** The frame a selection wears now — the background's, or its cell's picture's. */
  const frameOf = (s: Selection): Frame | undefined =>
    s?.kind === 'background' ? doc.background.frame : s?.kind === 'cell' ? resolved.slots.find((x) => x.id === s.id)?.picture?.frame : undefined;
  const frameOfRef = useRef(frameOf);
  frameOfRef.current = frameOf;
  const setFrameRef = useRef(setFrame);
  setFrameRef.current = setFrame;
  /** The frame as it was when the framing began: what Escape gives back. */
  const framedFrom = useRef<Frame | undefined>(undefined);
  const startFraming = useCallback(
    (s: Selection) => {
      if (s) framedFrom.current = frameOfRef.current(s);
      setFraming(s);
      if (s) {
        setPlaying(false);
        setSelection(s);
        setTab(s.kind === 'background' ? 'background' : 'pictures');
      }
    },
    [],
  );
  /** Escape: the framing ends and the picture is back where it was (⌘Z brings the framing back). */
  const cancelFraming = useCallback(() => {
    const s = framingRef.current;
    if (!s) return;
    const was = framedFrom.current ?? DEFAULT_FRAME;
    if (JSON.stringify(was) !== JSON.stringify(frameOfRef.current(s) ?? DEFAULT_FRAME)) setFrameRef.current(s, was);
    setFraming(null);
  }, []);

  // ---- the poster: the gallery's card, drawn from the stage's own painter -------------
  const posterTimer = useRef<number | null>(null);
  useEffect(() => {
    if (posterTimer.current) window.clearTimeout(posterTimer.current);
    posterTimer.current = window.setTimeout(() => {
      const w = 432;
      const h = Math.round((layout.pages[0].height / layout.pages[0].width) * w);
      const c = new OffscreenCanvas(w, h);
      const g = c.getContext('2d');
      if (!g) return;
      // Through the clips' PEEK: the poster never seeks the stage's own elements (that made a paused background jump).
      paintRecap(g, w, doc, resolved, layout, film, { still: pictures.still, ...clips.peek }, { t: restAt(film.pages[0], 1), page: 0, aliases, clipSlides });
      void c.convertToBlob({ type: 'image/jpeg', quality: 0.82 }).then((b) => putThumb(doc.id, b));
    }, 1500);
    return () => {
      if (posterTimer.current) window.clearTimeout(posterTimer.current);
    };
  }, [doc, resolved, layout, film, sources, aliases, clipSlides, pictures.version, fontsReady, facesLoaded]);

  // ---- selection and the inspector ---------------------------------------------------
  const select = useCallback((s: Selection) => {
    leaveOpener();
    // Playing, a picture clicked on the stage sends the film back to where it begins — the film plays on.
    if (s?.kind === 'cell' && playingRef.current) {
      const p = pageOfSlot(layoutRef.current, s.id);
      goToPage(p);
      // On a Pile's one page, a picture begins when it lands.
      const plan = filmRef.current.pages[p];
      if (plan?.leaves) jumpTo.current = plan.cells.get(s.id)?.at ?? jumpTo.current;
    }
    setSelection((cur) => (sameSelection(cur, s) && s?.kind === 'background' ? null : s));
    const to = tabOf(s);
    if (to) setTab(to);
    // A text clicked on the stage is the one the Text tab sets.
    if (s?.kind === 'text') setTextRole(styleRoleOfText(s.id));
  }, [leaveOpener, goToPage]);
  const slot = selection?.kind === 'cell' ? (resolved.slots.find((s) => s.id === selection.id) ?? null) : null;
  // A slot picked from the inspector shows on its page — when the SELECTION changes, never on an edit (his report: every
  // setting changed sent the stage back to the first slide), and not when the page shown already holds it (a week's
  // slide shows the same days as the calendar).
  const pageRef = useRef(page);
  pageRef.current = page;
  pageNow.current = page;
  const selectedCell = selection?.kind === 'cell' ? selection.id : null;
  // Only when the selection CHANGES: run again on a pause, it pulled the stage back to a cell held earlier and fought the
  // slide just clicked — the stage flickered between the two pages without end (his report).
  const selectionWas = useRef(selectedCell);
  useEffect(() => {
    if (selectionWas.current === selectedCell) return;
    selectionWas.current = selectedCell;
    if (!selectedCell || playingRef.current) return;
    const shown = layoutRef.current.pages[pageRef.current];
    if (shown?.parts.some((p) => p.kind === 'cell' && p.id === selectedCell)) return;
    setPage(pageOfSlot(layoutRef.current, selectedCell));
  }, [selectedCell]);

  // The Pictures tab follows the slide on the stage (lab 17, part II): on a carousel slide the tab holds one of ITS
  // pictures — the one in hand if it is there, else its first — so the card and the day chooser speak of that slide.
  const shownPage = layout.pages[Math.min(page, Math.max(0, pageCount - 1))];
  const flowPage = Boolean(shownPage?.parts.some((p) => p.kind === 'cell' && resolved.slots.some((s) => s.id === p.id && s.flow)));
  const firstOnPage = flowPage ? (shownPage!.parts.find((p) => p.kind === 'cell' && resolved.slots.some((s) => s.id === p.id && s.flow && s.picture))?.id ?? null) : null;
  // Only when the PAGE changes with a cell in hand elsewhere: the hold follows the slide shown. Nothing in hand stays
  // nothing — a click in the void or Escape lets go, and the stage is then seen with nothing selected (his ask).
  const selectedRef = useRef(selectedCell);
  selectedRef.current = selectedCell;
  const heldPage = useRef(page);
  useEffect(() => {
    // Playing, the hold waits: on the pause it follows the page the film stopped on.
    if (playing || heldPage.current === page) return;
    heldPage.current = page;
    const cell = selectedRef.current;
    if (tab !== 'pictures' || !firstOnPage || cell === null) return;
    if (!layoutRef.current.pages[page]?.parts.some((p) => p.kind === 'cell' && p.id === cell)) setSelection({ kind: 'cell', id: firstOnPage });
  }, [tab, page, firstOnPage, playing]);

  // ---- the keys (`editor-keys.ts` decides who owns a press; `RecapShortcuts` lists them) ----
  const [keysOpen, setKeysOpen] = useState(false);
  /** ← → : the page before or after — playing, the film jumps there and plays on. */
  const stepPage = (by: number) => goToPage(Math.max(0, Math.min(pageCount - 1, pageNow.current + by)));
  useEditorKeys((k) => {
    if (isHelpKey(k)) {
      setKeysOpen((o) => !o);
      return true;
    }
    if (k.name === 'space') {
      togglePlay();
      return true;
    }
    if (framingRef.current) {
      // Enter keeps the framing, Escape gives the picture back; the arrows, + − and 0 are the stage's while it frames.
      if (k.name === 'enter') setFraming(null);
      else if (k.name === 'escape') cancelFraming();
      else return false;
      return true;
    }
    switch (k.name) {
      case 'escape':
        if (!selection) return false;
        setSelection(null);
        return true;
      case 'enter': {
        // What a double-click on the stage does, on what is in hand.
        const can = selection?.kind === 'cell' ? Boolean(slot?.picture) : selection?.kind === 'background' && (doc.background.kind === 'video' || doc.background.kind === 'blur');
        if (!can) return false;
        startFraming(selection);
        return true;
      }
      case 'left':
      case 'right':
        if (pageCount < 2) return false;
        stepPage(k.dx);
        return true;
      case 'delete': {
        // The inspector's own verb for the place in hand: one fewer in a carousel, an empty place elsewhere.
        // Only a picture SEEN (`deleteTarget`): never a cell held on another page — his report: Delete removed pictures
        // at random after the film had played on, then did nothing at times once that was refused.
        const target = deleteTarget(layout.pages[Math.min(pageNow.current, pageCount - 1)], resolved.slots, selectedCell);
        const pic = target?.picture;
        if (!target || !pic) return false;
        if (target.flow) change((d) => withRemoved(d, resolved, pic.key));
        else change((d) => withCleared(d, target.id));
        if (selectedCell !== target.id) setSelection({ kind: 'cell', id: target.id });
        return true;
      }
      default:
        return false;
    }
  });

  // ---- bringing pictures in ------------------------------------------------------------
  const fillRun = useRef<AbortController | null>(null);
  const autoFilled = useRef(false);
  useEffect(
    () => () => {
      fillRun.current?.abort();
      autoFilled.current = false;
    },
    [],
  );
  const fill = useCallback(async (): Promise<string> => {
    if (!client || !instance) return 'no Winnow is connected';
    // One fill at a time: the days moved again, the one under way is given up.
    fillRun.current?.abort();
    const run = new AbortController();
    fillRun.current = run;
    setFilling(true);
    setNotice(null);
    let said: string;
    try {
      const { pictures: pics, partOf } = await fillFromWinnow(doc, client, instance, run.signal);
      if (run.signal.aborted) return 'the days moved: another fill took over';
      const before = doc.pictures.length;
      change((d) => withPictures(withRoomFor(d, pics.length), pics));
      const added = new Set(pics.map((p) => p.key)).size;
      said = added ? `${added.toLocaleString()} picture${added === 1 ? '' : 's'} read from ${instance}${before ? ' (the ones already here kept)' : ''} — each cell shows the best of its day.${partOf ? ` These days hold ${partOf.toLocaleString()} files: your picks and stars were read first, then a sample spread over the period. The numbers it writes count what was read.` : ''}` : `${instance} holds no picture on these days.`;
    } catch (err) {
      if (run.signal.aborted) return 'the days moved: another fill took over';
      said = err instanceof Error ? `${instance} did not answer: ${err.message}` : `${instance} did not answer.`;
    } finally {
      if (fillRun.current === run) setFilling(false);
    }
    setNotice(said);
    return said;
  }, [client, instance, doc, change]);

  // A new recap with a Winnow at hand fills itself once: the rule knows which days to read.
  useEffect(() => {
    if (autoFilled.current || !client || !instance || doc.pictures.length) return;
    autoFilled.current = true;
    void fill();
  }, [client, instance, doc.pictures.length, fill]);

  // His ask (2026-11-05): moving the recap to other days (a month, a week, a period, a step back) fills them from the
  // Winnow by itself, as a new recap does — the pictures already in the pool are kept.
  const daysKey = useMemo(() => templateDays(doc).join(','), [doc]);
  const filledFor = useRef<string | null>(null);
  useEffect(() => {
    if (filledFor.current === null) {
      filledFor.current = daysKey;
      return;
    }
    if (filledFor.current === daysKey) return;
    // Let the hand settle: stepping through the years would read each one on the way.
    const later = setTimeout(() => {
      filledFor.current = daysKey;
      if (client && instance) void fill();
    }, 600);
    return () => clearTimeout(later);
  }, [daysKey, client, instance, fill]);

  /** What an «Add» did, said only when some of it could not be shown (no free place): it is kept in the pool. */
  const addedSaid = (pics: readonly RecapPicture[]): string => {
    const keys = pics.map((p) => p.key);
    const n = new Set(keys).size;
    const after = withAdded(withPictures(latest?.() ?? doc, pics), keys);
    const seen = shownCount(after, keys);
    if (seen >= n) return '';
    // A carousel full to the most a recap holds says so — never a silent cut (his «une centaine»).
    const why = hasCarouselPictures(after) && (after.carousel.chosen?.length ?? 0) >= countMax(after) ? `a recap holds ${countMax(after)} pictures at most` : 'no free place left';
    return seen ? ` ${seen} shown, ${n - seen} kept in the pool — ${why}.` : ` Kept in the pool — ${why}.`;
  };
  const addedSaidRef = useRef(addedSaid);
  addedSaidRef.current = addedSaid;
  const addFiles = useCallback(async () => {
    const picked = await pickFiles('image/*,video/*,.heic,.heif,.dng,.jxl');
    if (!picked.length) return;
    setNotice(`Reading ${picked.length} file${picked.length === 1 ? '' : 's'}…`);
    const pics: RecapPicture[] = [];
    const next = new Map(files);
    for (const f of picked) {
      const p = await pictureOfFile(f);
      pics.push(p);
      next.set(p.key, f);
    }
    setFiles(next);
    // Files he chose join the carousel, each at its moment, or fill the empty places (`withAdded`).
    change((d) => withAdded(withPictures(d, pics), pics.map((p) => p.key)));
    setNotice(`${pics.length} file${pics.length === 1 ? '' : 's'} added — read here, never uploaded.${addedSaidRef.current(pics)}`);
  }, [files, change]);

  const stillsInRef = useRef<(gamut: GamutChoice, signal: AbortSignal) => Promise<(key: string) => Drawable | null>>(async () => pictures.still);
  useRecapCommands({
    latest: () => latest?.() ?? doc,
    change,
    resolved,
    layout,
    film,
    films,
    sources,
    // Made further down, with the export's other doors: read when an agent exports, never during a render.
    stillsIn: (gamut, signal) => stillsInRef.current(gamut, signal),
    aliases,
    clipSlides,
    fill,
    canFill: () => (client && instance ? true : 'no Winnow is connected — connect one on #/sources'),
    winnow: () => (client && instance ? { client, instance } : null),
  });

  // «Use these N» is offered where the recap draws a carousel of pictures — the ticks become it (`withHandPicked`).
  const carouselRecap = hasCarouselPictures(doc);
  const carouselMost = countMax(doc);
  const byHand = carouselRecap && (doc.carousel.byHand || pickingHand);
  // The folder his ticks came from, on THIS instance: the picker re-opens on it.
  const pickedFolder = doc.carousel.pickedFrom?.instance === instance ? doc.carousel.pickedFrom.session : null;
  const pickerHost = useMemo<PickerHost | null>(() => {
    if (!instance) return null;
    // Held = what the recap SHOWS, never its pool: an auto-filled month would leave nothing of it to tick.
    const held = heldAssets(doc.pictures, resolved, instance);
    const span = doc.range ?? (resolved.slots.length ? { from: resolved.slots.find((s) => s.day)?.day ?? doc.anchor, to: [...resolved.slots].reverse().find((s) => s.day)?.day ?? doc.anchor } : null);
    // A cell in hand: the picker is FOR it — opened on the recap's days as usual (another day a click away), any picture
    // may be ticked (one already in the recap, one of another day: his ask, an empty day must be fillable), and the first
    // ticked lands on it.
    const target = selection?.kind === 'cell' ? (resolved.slots.find((s) => s.id === selection.id) ?? null) : null;
    const use = {
      key: 'use',
      label: (n: number) => (n > carouselMost ? `Use the first ${carouselMost} of ${n.toLocaleString()}` : n ? `Use these ${n.toLocaleString()}` : 'Use these'),
      enabled: (rows: readonly WinnowAssetRow[]) => rows.length > 0,
      run: async (rows: WinnowAssetRow[]) => {
        const pics = rows.map((r) => pictureOfRow(r, instance));
        const folder = oneFolder(rows.map((r) => r.session_id));
        // Ticked by hand: they ARE the carousel now, in the order he ticked them; one folder is remembered.
        change((d) => withHandPicked(withPictures(d, pics), pics.map((p) => p.key), Date.now(), folder ? { instance, session: folder } : null));
        // Past the most a recap holds, the first ticked are kept — said, never a silent cut.
        if (rows.length > carouselMost) setNotice(`The first ${carouselMost} ticked are the carousel — ${(rows.length - carouselMost).toLocaleString()} left out: a recap holds ${carouselMost} pictures at most.`);
        return true;
      },
    };
    const add = {
      key: 'add',
      label: (n: number) => (target ? (n > 1 ? `Put the first on ${target.label}, add ${n - 1}` : `Put it on ${target.label}`) : n ? `Add ${n.toLocaleString()} to the recap` : 'Add to the recap'),
      run: async (rows: WinnowAssetRow[]) => {
        const pics = rows.map((r) => pictureOfRow(r, instance));
        change((d) => {
          let next = withPictures(d, pics);
          // Picked by hand for the slot on screen: the first one lands there, whatever day it was taken.
          if (target && pics[0]) next = withPick(next, target.id, pics[0].key);
          // Added by hand: they join the carousel, each at its moment, the count growing with them — or, with no carousel,
          // fill the empty places. Whatever finds no place stays in the pool, and the notice says so.
          else next = withAdded(next, pics.map((p) => p.key));
          return next;
        });
        if (!target) setNotice(`${pics.length.toLocaleString()} picture${pics.length === 1 ? '' : 's'} added from ${instance}.${addedSaidRef.current(pics)}`);
        return true;
      },
    };
    // The last verb is the primary: «Use these N» for a carousel chosen by hand, «Add N» otherwise.
    const actions = target || !carouselRecap ? [add] : byHand ? [add, use] : [use, add];
    // A carousel chosen by hand from one folder opens on that folder; else on the recap's days.
    const start: PickerHost['start'] =
      !target && byHand && pickedFolder !== null
        ? { day: doc.anchor, scope: 'session', sessionId: pickedFolder }
        : { day: target?.day ?? doc.anchor, scope: span ? 'span' : 'day', span };
    return {
      title: target ? `Choose for ${target.label}` : byHand ? `Choose from ${instance}` : `Add from ${instance}`,
      destination: target ? `Recap · ${target.label}` : `Recap · ${doc.title}`,
      start,
      held: (row: WinnowAssetRow) => !target && held.has(row.id),
      heldLabel: 'in this recap',
      openTicks: 'none',
      accepts: (row: WinnowAssetRow) => row.media_type === 'photo' || row.media_type === 'video',
      actions,
    };
  }, [instance, doc.pictures, doc.range, doc.anchor, doc.title, resolved, change, selection, carouselRecap, carouselMost, byHand, pickedFolder]);

  // A carousel chosen by hand and still empty opens the picker by itself, once: there is nothing to see before his ticks.
  const handOpened = useRef<string | null>(null);
  useEffect(() => {
    if (!byHand || doc.carousel.chosen?.length || !connection || !client || !pickerHost || handOpened.current === doc.id) return;
    handOpened.current = doc.id;
    setPicking(true);
  }, [byHand, doc.carousel.chosen, doc.id, connection, client, pickerHost]);

  const setAlias = useCallback((model: string, name: string) => {
    setAliases((a) => {
      const next = { ...a };
      if (name.trim()) next[model] = name.trim().slice(0, 40);
      else delete next[model];
      void setValue(ALIASES_KEY, next);
      return next;
    });
  }, []);

  // ---- develop ------------------------------------------------------------------------
  const developPic = developing ? doc.pictures.find((p) => p.key === developing) : null;
  // What the sheet's picture is read from: the picture's own material — its card's menu, and the sheet's chip.
  const developMaterial = developPic ? pictureMaterial(developPic, doc) : 'render';
  // On its sensor, the base curve it is drawn with is part of what is read: another curve is another print.
  const developCurve = developPic && developMaterial === 'sensor' ? pictureCurve(developPic) : null;
  // The file the sheet works on, named with its picture: the sheet PAGES (its deck, below), and the render right after a
  // page still holds the picture before — its file must never reach the next one's sheet, not for a frame.
  const [developRead, setDevelopRead] = useState<{ key: string; file: File } | null>(null);
  // Another picture starts from nothing (or from its file in hand, at once); another MATERIAL of the same one keeps the
  // picture on screen while it is read.
  const developFile =
    developRead && developRead.key === developing ? developRead.file : ((developing && developMaterial === 'render' ? files.get(developing) : null) ?? null);
  // A material being read (a sensor: the original fetched, then decoded), and one that could not be.
  const [developReading, setDevelopReading] = useState(false);
  const [developShort, setDevelopShort] = useState(false);
  useEffect(() => {
    let alive = true;
    setDevelopShort(false);
    setDevelopReading(false);
    if (!developPic) {
      setDevelopRead(null);
      return;
    }
    const pic = developPic;
    // On its sensor a RAW is developed on its sensor's print — the file in hand would give the sheet its embedded render.
    const local = developMaterial === 'render' ? files.get(pic.key) : undefined;
    if (local) {
      setDevelopRead({ key: pic.key, file: local });
      return;
    }
    setDevelopReading(true);
    void printAs(pic, ctx, developMaterial)
      .catch(() => null)
      .then((print) => {
        if (!alive) return;
        setDevelopReading(false);
        if (!print) return;
        const file = new File([print.blob], `${pic.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' });
        // The sheet's chip names what the print was made from, never «JPEG · 8-bit» (`sensor-still-mark.ts`).
        if (print.material === 'sensor') {
          if (pic.width && pic.height) markSensorStill(file, { raw: pic.name, sensor: { width: pic.width, height: pic.height }, rung: null, developed: false, curve: printCurve(pic) ?? null });
        } else if (pic.origin === 'winnow') markRenderPrint(file, { of: pic.name, via: 'proxy' });
        else if (isRawPicture(pic)) markRenderPrint(file, { of: pic.name, via: 'render' });
        // A sensor asked for and not reached: the render's print is shown, and the sheet says so.
        setDevelopShort(print.material !== developMaterial);
        setDevelopRead({ key: pic.key, file });
      });
    return () => {
      alive = false;
    };
  }, [developing, developMaterial, developCurve]);
  useEffect(() => {
    if (developPic) stack.setDevelop(developPic.develop ?? null);
  }, [developing]);

  // The sheet's batch verb (his ask on a Nest, 2026-12-14): its numbers — or a preset, from the preset's own row —
  // onto the other photographs the recap SHOWS, each its own copy, now; Done still writes the open one.
  const developOthers = useMemo(() => (developing ? otherShownPhotos(resolved, developing) : []), [resolved, developing]);
  const developApplyTo = useMemo<DevelopApplyVerb[]>(() => {
    const n = developOthers.length;
    if (!n) return [];
    return [
      {
        id: 'recap',
        label: `Apply to ${n} other picture${n === 1 ? '' : 's'}`,
        all: `Apply to all ${n + 1} pictures`,
        hint: 'the other photographs this recap shows',
        // The open picture's base curve goes with its numbers where it chose one — as a paste carries it in Develop.
        run: (settings: DevelopSettings) => change((d) => withDevelopOn(d, developOthers, settings, d.pictures.find((p) => p.key === developing)?.curve)),
      },
    ];
  }, [developOthers, change]);

  // The sheet PAGES among the photographs the recap shows (his ask, 2026-12-14: «aware of the siblings», arrows) — the
  // batch verb's own list and order, so «3 / 16» counts what «all 16» writes to.
  const developAround = useMemo(() => (developing ? shownPhotoAround(resolved, developing) : null), [resolved, developing]);
  // A neighbour's still: its kept print, else its file of this visit when an `<img>` draws it — never a fetch.
  const deckStill = useDeckStills([developAround?.previous ?? null, developAround ? developing : null, developAround?.next ?? null], async (key) => {
    const pic = doc.pictures.find((p) => p.key === key);
    if (!pic) return null;
    const kept = (pictureMaterial(pic, doc) === 'sensor' ? await getPrint(picturePrintKey(pic, doc, printGamut)) : null) ?? (await getPrint(key));
    if (kept) return new File([kept], `${pic.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' });
    const local = files.get(key);
    return local && drawsInImg(local) ? local : null;
  });

  const deckPicture = (key: string | null) => {
    const pic = key ? doc.pictures.find((p) => p.key === key) : null;
    return pic ? { id: pic.key, name: pic.name, file: deckStill(pic.key) } : null;
  };

  const lookOf = (): SavedGrade | null => {
    const layers = stack.toSaved();
    return layers.length || stack.film ? { layers, output: stack.output, film: stack.film } : null;
  };

  // ---- the header ---------------------------------------------------------------------
  const [title, setTitle] = useState(doc.title);
  useEffect(() => setTitle(doc.title), [doc.title]);
  const commitTitle = () => {
    const clean = cleanRecapTitle(title);
    if (clean && clean !== doc.title) change((d) => withRecap(d, { title: clean }));
    else setTitle(doc.title);
  };
  const titleField = (
    <input
      aria-label="Recap title"
      value={title}
      onChange={(e) => setTitle(e.target.value)}
      onBlur={commitTitle}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') {
          setTitle(doc.title);
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={`min-w-0 flex-1 px-2 rounded-control border border-transparent bg-transparent font-serif text-ink hover:border-line focus:border-line-strong focus:bg-paper focus:outline-none ${compact ? 'w-full h-7 text-lg' : 'h-9 text-2xl'}`}
    />
  );

  // ---- a Winnow clip's original, for an export that asks for it --------------------------
  const fetchOriginal = useCallback(
    async (key: string, signal: AbortSignal): Promise<Blob | null> => {
      const pic = doc.pictures.find((p) => p.key === key);
      if (!pic) return null;
      // A local clip IS its original: the file in hand, else the whole file kept here when it was added.
      if (pic.origin === 'local') return files.get(key) ?? (await getClip(key));
      if (pic.asset === undefined || !client || pic.instance !== instance) return null;
      return client.fetchFile(client.originalUrl(pic.asset), pic.name, '', 0, { signal });
    },
    [doc.pictures, client, instance, files],
  );
  /** A picture's original, decoded and dressed like its print (its develop, the look) — for an export that asks, in its gamut. */
  const stillOriginal = useCallback(
    async (key: string, signal: AbortSignal, gamut: GamutChoice = null): Promise<Drawable | null> => {
      const pic = doc.pictures.find((p) => p.key === key);
      if (!pic || pic.kind !== 'photo') return null;
      // On its sensor, the RAW is read again at the page's density (at most 4096, a phone's export ceiling).
      if (pictureMaterial(pic, doc) === 'sensor') {
        const raw = await sensorFileOf(pic, { ...ctx, signal });
        if (!raw) return null;
        const still = await sensorStill(raw, { edge: 4096, purpose: 'export', signal, curve: pictureCurve(pic), gamut });
        const bmp = await createImageBitmap(still.blob);
        const graded = gradedCopy(stack, pic, bmp, still.gamut);
        if (graded) {
          bmp.close();
          return graded;
        }
        return { image: bmp, width: bmp.width, height: bmp.height };
      }
      const file = pic.origin === 'winnow' ? (pic.asset !== undefined && client && pic.instance === instance ? await client.fetchFile(client.originalUrl(pic.asset), pic.name, '', 0, { signal }) : null) : (files.get(key) ?? null);
      if (!file) return null;
      // At most 4096 on its long side: four times a page's width is past any zoom a cell takes.
      const bmp = await decodePhoto(file, { maxEdge: 4096 });
      const graded = gradedCopy(stack, pic, bmp);
      if (graded) {
        bmp.close();
        return graded;
      }
      return { image: bmp, width: bmp.width, height: bmp.height };
    },
    [doc, ctx, client, instance, files, stack],
  );
  /**
   * The stage's stills in `gamut`, for an export (`ExportInput.stillsIn`): the stage's own where they already are —
   * always on an sRGB screen — else each SENSOR it shows from its print in that gamut, kept or made, graded the same.
   * A film from a P3 screen is then the film an sRGB screen makes.
   */
  const stillsIn = useCallback(
    async (gamut: GamutChoice, signal: AbortSignal): Promise<(key: string) => Drawable | null> => {
      const want = gamut === 'p3' ? ('p3' as const) : null;
      const stage = pictures.still;
      if (want === printGamut) return stage;
      const got = new Map<string, Drawable>();
      for (const key of new Set(shownKeys)) {
        const pic = doc.pictures.find((p) => p.key === key);
        if (!pic || pic.kind !== 'photo' || pictureMaterial(pic, doc) !== 'sensor') continue;
        const print = await printAs(pic, { ...ctx, gamut: want, signal }, 'sensor').catch((err) => {
          if (signal.aborted) throw err;
          return null;
        });
        // Out of reach in this gamut: the stage's picture, converted by the canvas it is painted on.
        if (!print || print.material !== 'sensor') continue;
        const bmp = await createImageBitmap(print.blob);
        const graded = gradedCopy(stack, pic, bmp, want);
        if (graded) bmp.close();
        got.set(key, graded ?? { image: bmp, width: bmp.width, height: bmp.height });
      }
      return (key) => got.get(key) ?? stage(key);
    },
    [doc, ctx, shownKeys, stack, pictures.still, printGamut],
  );
  stillsInRef.current = stillsIn;
  const originals = useMemo(
    () => resolved.slots.some((s) => s.picture && (s.picture.origin === 'winnow' || files.has(s.picture.key))) || doc.pictures.some((p) => clipKeys.includes(p.key) && (p.origin === 'winnow' || files.has(p.key))),
    [resolved, doc.pictures, clipKeys, files],
  );
  const [choosingClip, setChoosingClip] = useState(false);
  const clipCount = useMemo(() => {
    const g = backgroundChoices(doc);
    return g.days.length + g.kept.length + g.elsewhere.length;
  }, [doc]);
  const bgClip = doc.background.video ? (doc.pictures.find((p) => p.key === doc.background.video) ?? null) : null;
  const chooseClip = useCallback(
    (c: ClipChoice) => {
      setChoosingClip(false);
      // A Live Photo's motion joins the pool as a loose clip, the background's only.
      change((d) => withRecap(c.added ? withPictures(d, [c.clip]) : d, { background: { ...d.background, kind: 'video', video: c.key, loopIn: 0, loopOut: null } }));
    },
    [change],
  );
  const addBackgroundClip = useCallback(async () => {
    setChoosingClip(false);
    const [f] = await pickFiles('video/*', false);
    if (!f) return;
    // Kept for the recap as its background only: never a cell's, whatever day it was shot.
    const p = { ...(await pictureOfFile(f)), loose: true };
    setFiles((m) => new Map(m).set(p.key, f));
    change((d) => withRecap(withPictures(d, [p]), { background: { ...d.background, kind: 'video', video: p.key } }));
  }, [change]);

  // The days under the place in hand: every template whose places are days or a period — a Wrapped's are its stats.
  // The ♥ is offered where the Winnow knows it (#355), or the pool carries one.
  const favourites = connection?.capabilities?.curation?.favourites === true || doc.pictures.some((p) => p.fav);
  const chooser = doc.template !== 'wrapped' && resolved.inScope.some((p) => p.day && !p.loose);
  const panel = (which: Tab) => {
    switch (which) {
      case 'pictures':
        return (
          <>
            <AboutSection doc={doc} change={change} client={instance ? client : null} />
            <SourcesSection
              doc={doc}
              connected={instance}
              filling={filling}
              onFill={() => void fill()}
              onPick={() => setPicking(true)}
              onAddFiles={() => void addFiles()}
              missing={pictures.missing.length}
              aliases={aliases}
              change={change}
              onAlias={setAlias}
            />
            <RuleSection doc={doc} resolved={resolved} change={change} favourites={favourites} />
            {/* A Wrapped's slides are its stats: no carousel to draw beyond them. */}
            {doc.template !== 'wrapped' && doc.template !== 'second' && (
              <CarouselSection
                doc={doc}
                resolved={resolved}
                change={change}
                thumbs={{ client: instance ? client : null, instance, files }}
                onChoose={
                  connection && client && instance
                    ? () => {
                        setSelection(null);
                        setPickingHand(true);
                        setPicking(true);
                      }
                    : null
                }
              />
            )}
            {doc.template === 'nest' && (
              <NestSortSection
                resolved={resolved}
                change={change}
                flow={nestFlow}
                dominant={nestColour}
                thumb={(pic) => <PictureThumb pic={pic} client={instance ? client : null} instance={instance} file={files.get(pic.key) ?? null} className="absolute inset-0 w-full h-full" />}
              />
            )}
            {/* The slide on the stage: a carousel slide shows ITS pictures; the template's own page, its places, dragged to swap (a dump's, a sheet's and a pile's ARE the carousel's tray). */}
            {flowPage && shownPage && doc.template !== 'pile' ? (
              <SlideTray
                page={shownPage}
                index={Math.min(page, pageCount - 1)}
                resolved={resolved}
                held={selection?.kind === 'cell' ? selection.id : null}
                onHold={(id) => select({ kind: 'cell', id })}
                change={change}
                thumbs={{ client: instance ? client : null, instance, files }}
              />
            ) : doc.template !== 'dump' && doc.template !== 'sheets' && doc.template !== 'pile' && (
              <PlacesTray
                doc={doc}
                resolved={resolved}
                change={change}
                thumbs={{ client: instance ? client : null, instance, files }}
                selected={selection?.kind === 'cell' ? selection.id : null}
                onSelect={(id) => select({ kind: 'cell', id })}
              />
            )}
            {doc.template === 'nest' && slot?.picture?.kind === 'video' && (
              <NestClipSection pic={slot.picture} length={clips.lengths.get(slot.picture.key) ?? slot.picture.duration ?? 0} base={doc.nest.hold + doc.nest.move} passage={clipPassage(slot.id)} dive={doc.nest.direction === 'dive'} change={change} />
            )}
            {(doc.template === 'relay' || doc.template === 'peek') && slot?.picture?.kind === 'video' && (
              <NestClipSection
                pic={slot.picture}
                length={clips.lengths.get(slot.picture.key) ?? slot.picture.duration ?? 0}
                base={tiledClipSeconds(slot.id)}
                passage={{ moves: tiledClipSeconds(slot.id), nested: 0 }}
                dive={false}
                change={change}
                timed={false}
              />
            )}
            {slot ? (
              <SlotSection
                doc={doc}
                slot={slot}
                client={client}
                instance={instance}
                files={files}
                change={change}
                onDevelop={setDeveloping}
                onFrameStage={() => startFraming({ kind: 'cell', id: slot.id })}
                onPickFor={connection && client ? () => setPicking(true) : null}
                resolved={resolved}
                title={slot.flow ? (slideLabel(layout, slot.id) ?? slot.label) : slot.label}
                candidates={!chooser}
                trip={placesTrip}
              />
            ) : (
              <p className="m-0 px-1 text-xs text-muted">Click a cell on the stage to choose its picture, develop it or empty it. Drag a picture onto another cell to swap them.</p>
            )}
            {chooser && (
              <DayChooser
                doc={doc}
                resolved={resolved}
                layout={layout}
                held={slot}
                change={change}
                thumbs={{ client: instance ? client : null, instance, files }}
                // On the template's own page, a day opened in the month is that day's place in hand.
                onDay={flowPage ? undefined : (d) => resolved.slots.some((s) => s.id === d && !s.flow) && select({ kind: 'cell', id: d })}
                onElsewhere={connection && client ? () => setPicking(true) : null}
              />
            )}
          </>
        );
      case 'text':
        return (
          <RecapTextPanel
            doc={doc}
            change={change}
            vars={resolved.vars}
            role={textRole}
            onRole={setTextRole}
            onPreview={(role, font) => setTried(font === null ? null : { role, font })}
          />
        );
      case 'layout':
        return (
          <>
            <LayoutSection
              doc={doc}
              change={change}
              page={layout.pages[Math.min(page, pageCount - 1)]}
              pages={layout.pages}
              onPage={(i) => {
                scrubbed.current = false;
                setPlaying(false);
                setPage(i);
              }}
              nestHand={nestPair ? { pair: nestPair, onPlace: placeNest } : null}
            />
            {doc.template === 'sheets' && <SheetSection doc={doc} change={change} pictures={resolved.slots.filter((s) => s.picture).length} page={Math.min(page, pageCount - 1)} />}
            <StyleSection doc={doc} change={change} />
          </>
        );
      case 'background':
        return (
          <>
            <BackgroundSection
              doc={doc}
              change={change}
              clip={bgClip}
              clipLength={bgClip ? (clips.lengths.get(bgClip.key) ?? bgClip.duration ?? 0) : 0}
              clipUnplayable={Boolean(bgClip && clips.missing.includes(bgClip.key))}
              clipCount={clipCount}
              onOpenClips={() => setChoosingClip(true)}
              thumbClient={instance ? client : null}
              thumbInstance={instance}
              frameSource={() => frameSource({ kind: 'background' })}
              frameVersion={pictures.version + clips.version}
              onLayout={() => setTab('layout')}
              resolved={resolved}
              files={files}
            />
            <SoundSection doc={doc} change={change} onChanged={sound.reload} />
          </>
        );
      case 'motion':
        return (
          <>
            <OpenerSection
              doc={doc}
              resolved={resolved}
              change={(fn) => {
                change(fn);
                peekAtOpener();
              }}
              plan={opener}
              trip={tripOpener}
              host={asideEl}
              client={instance ? client : null}
              instance={instance}
              files={files}
              onPlay={playOpener}
            />
            {doc.template === 'relay' ? (
              <>
                <RelayTrackSection
                  doc={doc}
                  change={change}
                  pictures={relayPics}
                  hand={{ at: relayAt, solo: Boolean(solo) }}
                  onShow={showPassage}
                  onSolo={(on) => (on ? showPassage(relayAt) : leaveSolo())}
                  film={film}
                  clock={clock}
                  playing={playing}
                  thumb={(pic) => <PictureThumb pic={pic} client={instance ? client : null} instance={instance} file={files.get(pic.key) ?? null} className="absolute inset-0 w-full h-full" />}
                />
                <RelayPassageSection doc={doc} change={change} pictures={relayPics} hand={{ at: relayAt, solo: Boolean(solo) }} onShow={showPassage} still={relayStill} version={pictures.version} />
              </>
            ) : doc.template === 'nest' ? <NestMotionSection doc={doc} change={change} /> : doc.template === 'peek' ? <PeekMotionSection doc={doc} change={change} /> : doc.template === 'pile' ? <PileMotionSection doc={doc} change={change} pictures={film.pages[0]?.cells.size ?? 0} seconds={film.total} /> : <MotionSection doc={doc} change={change} />}
            <FrameRateSection doc={doc} change={change} />
          </>
        );
      case 'export':
        // Drawn below, kept mounted once opened (its run lives in the foot on every tab).
        return null;
    }
  };

  const transport = (
    <div className="flex-none flex flex-wrap items-center gap-2 px-2 py-1.5 border border-line rounded-control bg-surface shadow-paper-soft">
      <Button size="sm" variant={playing ? 'default' : 'primary'} icon={playing ? Icons.pause : Icons.play} onClick={togglePlay} title={playing ? 'Pause (Space)' : 'Play the recap as it will be exported (Space)'}>
        {playing ? 'Pause' : 'Play'}
      </Button>
      <FilmScrubber
        clock={clock}
        total={film.total}
        onScrub={(v) => {
          leaveSolo();
          setPlaying(false);
          scrubbed.current = true;
          peekOpener.current = false;
          setPage(pageAt(film, v));
          setT(v);
        }}
      />
      {pageCount > 1 && (
        <span className="inline-flex items-center gap-1" role="group" aria-label="Page">
          <IconButton size="sm" label="Previous page (←)" disabled={page === 0} onClick={() => stepPage(-1)}>
            {Icons.back}
          </IconButton>
          <span className="font-mono text-2xs tabular-nums">
            {page + 1}/{pageCount}
          </span>
          <IconButton size="sm" label="Next page (→)" disabled={page >= pageCount - 1} onClick={() => stepPage(1)}>
            {Icons.forward}
          </IconButton>
        </span>
      )}
      {doc.format === 'story' && (
        <Button size="sm" variant="ghost" aria-pressed={guides} onClick={() => setGuides((g) => !g)} title="Shade where a Reel's buttons and caption cover the frame" className="aria-pressed:text-accent-ink aria-pressed:bg-accent-wash">
          Safe zones
        </Button>
      )}
      {!compact && (
        <IconButton size="sm" variant="ghost" label="Keys and gestures (H)" onClick={() => setKeysOpen(true)}>
          {Icons.keyboard}
        </IconButton>
      )}
    </div>
  );

  /** A cell's picture dropped on a slide of the strip: it takes that slide's first place, the two swapped. */
  const dropOnSlide = (slot: string, x: number, y: number) => {
    const key = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('[data-slide-key]')?.dataset.slideKey;
    const target = key ? slides.find((s) => s.key === key) : undefined;
    if (!target || target.kind !== 'page') return;
    const first = layout.pages[target.page].parts.find((p) => p.kind === 'cell' && p.id !== slot);
    if (!first) return;
    const sa = resolved.slots.find((s) => s.id === slot);
    const sb = resolved.slots.find((s) => s.id === first.id);
    const ka = sa?.picture?.key ?? null;
    const kb = sb?.picture?.key ?? null;
    // Two carousel places trade in the selection (pins are not read once it is frozen); any other two by pins.
    if (sa?.flow && sb?.flow && ka && kb) change((d) => withSwappedFlow(d, resolved, ka, kb));
    else change((d) => withSwap(d, slot, ka, first.id, kb));
    setPage(target.page);
    select({ kind: 'cell', id: first.id });
  };

  // The signature on the stage: the page as its STILL will wear it — paused, on a page the rule signs. A film wears
  // nothing over its pictures (it closes on the end card), so nothing shows while it plays.
  const [signStyle] = useSignatureStyle();
  const signedPages = useMemo(() => recapSignedSlides(doc, pageCount), [doc, pageCount]);
  const onOpenerFrames = useClockSelect(clock, (c) => Boolean(film.lead) && inOpener(film, c.t));
  const signedHere = !playing && !onOpenerFrames && signedPages.has(Math.min(page, pageCount - 1));
  // The slide shown, by its key: a mark dragged here is THIS slide's own place (his ask: each slide its own).
  const shownSlide = layout.pages[Math.min(page, pageCount - 1)]?.key ?? null;
  const stageMark = useMemo(
    () => (signedHere ? recapMark(doc, signStyle, shownSlide) : null),
    // The same object while what it draws is the same: the stage repaints on a change, not on every render.
    [signedHere, doc.signature, doc.format, signStyle, shownSlide],
  );
  const onPlaceMark = useCallback((at: SignPlace) => change((d) => withRecap(d, { signature: withPlace(d.signature, at, shownSlide) })), [change, shownSlide]);
  /** The signature's popover opened: the stage shows a page that wears it. */
  const onSignPreview = useCallback(
    (open: boolean) => {
      if (!open || !signedPages.size) return;
      scrubbed.current = false;
      peekOpener.current = false;
      setPlaying(false);
      setPage((p) => (signedPages.has(p) ? p : Math.max(...signedPages)));
    },
    [signedPages],
  );

  const stage = (
    <RecapStage
      mark={stageMark}
      onPlaceMark={onPlaceMark}
      doc={view}
      resolved={resolved}
      layout={layout}
      film={film}
      sources={stageSources}
      gamut={printGamut}
      page={Math.min(page, pageCount - 1)}
      clock={clock}
      version={pictures.version + clips.version + (fontsReady ? 1 : 0) + facesLoaded + tripOpener.version}
      selection={selection}
      onSelect={select}
      onSwap={(a, b) => {
        const sa = resolved.slots.find((s) => s.id === a);
        const sb = resolved.slots.find((s) => s.id === b);
        const ka = sa?.picture?.key ?? null;
        const kb = sb?.picture?.key ?? null;
        // Two carousel places: the two pictures trade places in the selection (which freezes); else the pins swap.
        if (sa?.flow && sb?.flow && ka && kb) change((d) => withSwappedFlow(d, resolved, ka, kb));
        else change((d) => withSwap(d, a, ka, b, kb));
      }}
      onMoveHeading={(dx, dy) => change((d) => withRecap(d, { headingOffset: { x: Math.max(-0.5, Math.min(0.5, d.headingOffset.x + dx)), y: Math.max(-0.5, Math.min(0.5, d.headingOffset.y + dy)) } }))}
      aliases={aliases}
      clipSlides={clipSlides}
      guides={guides}
      framing={framing}
      onFraming={startFraming}
      frameSource={frameSource}
      onFrame={setFrame}
      onDropOut={dropOnSlide}
      pan={playing}
      onNestSpot={placeNest}
      onAim={solo && relayPs[relayAt] && relayAims(relayPs[relayAt].kind) ? aimPassage : undefined}
    />
  );

  // ---- the strip of slides under the stage (carousel lab, A) ---------------------------
  // Painted from the SMALL copies: sixty pages 46 px wide have no use for sixty 2048 px prints (`recap-small.ts`).
  const peekSources = useMemo<PaintSources>(
    () => ({ still: pictures.small, ...clips.peek }),
    // The stills' identity is the hook's; it repaints through `version`.
    [pictures.small, clips.peek, pictures.version, clips.version],
  );
  // The strip's current slide is the opener's only while the playhead is in it: read off the clock, re-rendered when it flips.
  const openerNow = useClockSelect(clock, (c) => openerSlide && inOpener(film, c.t));
  const showSlide = (s: CarouselSlide) => {
    // Playing, a slide clicked is a seek: the film jumps to where that slide begins and plays on.
    if (s.kind === 'page') goToPage(s.page);
    else if (s.kind === 'opener') {
      if (playingRef.current) {
        jumpTo.current = 0;
        return;
      }
      // The opener's slide is its last frame: the stage stops there.
      peekAtOpener();
      setT(Math.max(0, (film.lead ?? 0) - 0.02));
    } else {
      // A clip's slide is its cell's clip, whole: shown where the cell is, the cell in hand.
      goToPage(pageOfSlot(layout, s.slot));
      select({ kind: 'cell', id: s.slot });
    }
  };
  const strip = (
    <SlideStrip
      doc={view}
      resolved={resolved}
      layout={layout}
      film={film}
      slides={slides}
      carried={MAX_SLIDES}
      sources={peekSources}
      pending={pictures.pending}
      aliases={aliases}
      clipSlides={clipSlides}
      version={pictures.version + clips.version + (fontsReady ? 1 : 0) + facesLoaded}
      current={openerNow ? 'opener' : (layout.pages[Math.min(page, pageCount - 1)]?.key ?? null)}
      onShow={showSlide}
      onOrder={(order) => change((d) => withRecap(d, { carousel: { ...d.carousel, order } }))}
    />
  );

  const status = [
    pictures.loading > 0 ? `${pictures.loading} picture${pictures.loading === 1 ? '' : 's'} on the way` : null,
    `${resolved.slots.filter((s) => s.picture).length}/${resolved.slots.length} places filled`,
    `${doc.pictures.filter((p) => !p.loose).length.toLocaleString()} in the pool`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section className="@container flex-1 min-h-0 flex flex-col gap-3" aria-label="Recap">
      <PageBar
        back={{ label: 'Recaps', onClick: onBack, iconOnly: compact }}
        trailing={
          <span className="inline-flex items-center gap-2">
            {/* The history first, then the state — every editor's order (`SaveDot`). */}
            {headerExtra}
            {syncPill}
            <SaveDot state={saveState} noun="recap" />
          </span>
        }
      >
        {titleField}
      </PageBar>
      {notice && (
        <p className="m-0 px-1 text-xs text-ink-soft" role="status">
          {notice}
        </p>
      )}
      {!connection && !doc.pictures.length && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 border border-line rounded-control bg-surface text-xs text-ink-soft">
          Add pictures from this device, or connect your Winnow and the recap fills itself from its days.
          <span className="flex-1" />
          <Button size="sm" variant="ghost" onClick={() => navigate('/sources')}>
            Connect a Winnow
          </Button>
          <Button size="sm" variant="primary" icon={Icons.import} onClick={() => void addFiles()}>
            Add files…
          </Button>
        </div>
      )}
      <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto overflow-x-hidden @min-[860px]:overflow-visible @min-[860px]:grid @min-[860px]:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="flex-none min-w-0 flex flex-col gap-2 @min-[860px]:min-h-0">
          <div
            // The frame's own margin is void too: a click there lets go of what is in hand, as the stage's surround does.
            onClick={(e) => {
              if (!framing && e.target === e.currentTarget) setSelection(null);
            }}
            className="flex-none h-[calc(var(--app-h,100dvh)*0.58)] min-h-[260px] min-w-0 rounded-control bg-paper-2 p-2 @min-[860px]:h-auto @min-[860px]:flex-1"
          >
            {stage}
          </div>
          {strip}
          {transport}
          <p className="m-0 px-1 font-mono text-3xs tabular-nums text-muted" role="status">
            {status}
          </p>
        </div>
        {/* The inspector is a block of its own (`InspectorBlock`, lab 13): the tabs pinned at its top on one row, the
            sections scrolling under them with their titles sticky, what Export TRIGGERS at its foot. */}
        <InspectorBlock
          label="Recap settings"
          blockRef={setAsideEl}
          footRef={setFootEl}
          head={
            <Segmented<Tab>
              size="sm"
              fill
              label="Settings"
              value={tab}
              onChange={setTab}
              options={TABS.map((x) => ({ id: x.id, label: x.label }))}
              // Six tabs hold one row at this size only (measured: 340 of 340 px at 23rem).
              className={`${BLOCK_TABS} [&>button]:text-2xs`}
            />
          }
        >
          {panel(tab)}
          {exportSeen.current && (
            <RecapExportPanel
              ctx={{ doc, ...films, layout, resolved, sources, aliases, clipSlides, files, original: fetchOriginal, stillOriginal, stillsIn, originals, listen: listenWithFilm }}
              natural={natural}
              change={change}
              visible={tab === 'export'}
              foot={footEl}
              onSignPreview={onSignPreview}
            />
          )}
        </InspectorBlock>
      </div>

      {keysOpen && <RecapShortcuts onClose={() => setKeysOpen(false)} />}
      {choosingClip && (
        <ClipDrawer doc={doc} client={instance ? client : null} instance={instance} files={files} lengths={clips.lengths} onChoose={chooseClip} onFile={() => void addBackgroundClip()} onClose={() => setChoosingClip(false)} />
      )}
      {picking && connection && client && pickerHost && (
        <WinnowPicker
          connection={connection}
          client={client}
          host={pickerHost}
          onClose={() => {
            setPicking(false);
            setPickingHand(false);
          }}
        />
      )}
      {developPic && (
        <DevelopSheet
          file={developFile}
          title={developPic.name}
          emptyText="The picture is on its way…"
          stack={stack}
          value={developPic.develop ?? null}
          // A RAW's material, chosen on the chip as on its card: written at once, the sheet's numbers kept.
          material={
            isRawPicture(developPic)
              ? {
                  name: developPic.name,
                  current: developMaterial,
                  auto: materialIsAuto(developPic, doc),
                  rows: materialRows(developPic),
                  curve: materialCurve(developPic, change),
                  busy: developReading && developMaterial === 'sensor',
                  onPick: (m) => {
                    const key = developPic.key;
                    change((d) => withPicture(d, key, { material: m }));
                  },
                }
              : null
          }
          note={developShort ? `Its sensor could not be read${developPic.origin === 'winnow' ? ' — the original is out of reach' : ' — its file is not in hand in this visit'}: this is still its ${developPic.origin === 'winnow' ? 'proxy' : 'camera render'}.` : null}
          applyTo={developApplyTo}
          deck={
            developAround
              ? {
                  // The still its slot showed first, so a page lands with no seam; the sheet's own file once there is no other.
                  current: { id: developPic.key, name: developPic.name, file: deckStill(developPic.key) ?? developFile },
                  previous: deckPicture(developAround.previous),
                  next: deckPicture(developAround.next),
                  at: developAround,
                  // A page writes as Done does — this picture's numbers and the recap's look — and the sheet stays open
                  // on the one beside; the stage behind follows, so closing leaves its cell selected.
                  onStep: (dir, develop) => {
                    const to = dir < 0 ? developAround.previous : developAround.next;
                    if (!to) return;
                    const look = lookOf();
                    const key = developPic.key;
                    restored.current = gradeKey(look);
                    // Paging across untouched pictures writes nothing: no undo step per arrow.
                    if (!sameDevelop(develop, developPic.develop ?? null) || gradeKey(look) !== lookKey) {
                      change((d) => withRecap(withPicture(d, key, { develop }), { look }));
                    }
                    setDeveloping(to);
                    const cell = resolved.slots.find((s) => s.picture?.key === to);
                    if (cell) select({ kind: 'cell', id: cell.id });
                  },
                }
              : null
          }
          footerHint="writes to this picture; the look to the whole recap"
          onDone={(develop) => {
            const look = lookOf();
            const key = developPic.key;
            setDeveloping(null);
            restored.current = gradeKey(look);
            change((d) => withRecap(withPicture(d, key, { develop }), { look }));
          }}
          onCancel={() => {
            setDeveloping(null);
            restored.current = null;
          }}
        />
      )}
    </section>
  );
}

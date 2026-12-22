import { useEffect, useState } from 'react';
import type { DoorFacts, DoorPicture } from '../shared/lib/door-facts';
import { useObjectUrl } from '../shared/media/use-object-url';
import { TOOLS, type Tool } from './tools';
import DoorArt from './DoorArt';
import WipBadge from './WipBadge';

/**
 * Home page for the Atelier suite: an index of its editors by NAME, each
 * with what this browser last made there, and the instruments beside the
 * editor they belong to.
 *
 * The name is what the page is for, so it is the largest thing on it; the
 * picture beside it is never behind a hover, at any width. A row SHOWS the
 * last documents (their previews, the last one's name, how far it got) and
 * OPENS the tool's gallery, where the choice is made: a resume destination
 * is right only when you came back for the same thing (`frontend.md`). What
 * a row says and shows comes from the registry (`Tool.last`), so a new
 * editor is an entry there and never a branch here.
 */
export default function Home() {
  const editors = TOOLS.filter((t) => t.group === 'editor');
  return (
    <section className="pt-6">
      <h1 className="m-0 mb-3 text-base font-medium text-muted">One bench, every tool</h1>
      <ul className="m-0 p-0 list-none" aria-label="Tools">
        {editors.map((t) => (
          <ToolRow key={t.id} tool={t} />
        ))}
      </ul>
    </section>
  );
}

const focusRing = 'rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent';

function ToolRow({ tool }: { tool: Tool }) {
  const last = useLast(tool);
  const instruments = (tool.instruments ?? []).flatMap((id) => TOOLS.find((t) => t.id === id) ?? []);
  return (
    <li
      className={`border-t border-line pt-3 min-[1000px]:py-3.5 min-[1000px]:grid min-[1000px]:gap-7 min-[1000px]:items-center ${
        instruments.length ? 'pb-0.5 min-[1000px]:grid-cols-[minmax(0,1fr)_224px]' : 'pb-3'
      }`}
    >
      {/* The name never breaks: on a very narrow phone the picture gives way. */}
      <a
        href={`#${tool.path}`}
        className={`group grid min-w-0 items-center gap-3.5 no-underline text-inherit grid-cols-[minmax(min-content,1fr)_minmax(0,150px)] min-[640px]:gap-7 min-[640px]:grid-cols-[minmax(240px,2fr)_minmax(0,3fr)] min-[1000px]:grid-cols-[330px_minmax(0,1fr)] ${focusRing}`}
      >
        <span className="flex flex-col items-start gap-1.5 min-[640px]:gap-2 min-w-0">
          <h2 className="m-0 font-serif font-normal text-[clamp(2.25rem,1.08rem+4.8vw,4rem)] leading-[0.95] tracking-[-0.02em] whitespace-nowrap transition-colors duration-200 ease-paper group-hover:text-accent-ink group-focus-visible:text-accent-ink">
            {tool.label}
          </h2>
          {/* Nothing is said while the documents are being read, or the row would say two things in a blink. */}
          <span className={`text-sm min-[640px]:text-base leading-snug text-muted text-balance break-words ${last === undefined ? 'invisible' : ''}`}>
            {last?.line ?? tool.subtitle}
          </span>
          <WipBadge tool={tool} />
        </span>
        <span className="block h-[88px] min-[640px]:h-[124px] rounded-[10px] overflow-hidden bg-paper-2 transition-shadow duration-200 ease-paper group-hover:shadow-[0_0_0_1px_var(--color-line-strong)] group-focus-visible:shadow-[0_0_0_1px_var(--color-line-strong)]">
          {last === undefined ? null : last?.picture ? (
            <Picture picture={last.picture} />
          ) : (
            <span className="block h-full p-1.5 min-[640px]:p-3.5">
              <DoorArt toolId={tool.id} />
            </span>
          )}
        </span>
      </a>
      {instruments.length > 0 && (
        <ul className="m-0 p-0 list-none flex flex-wrap gap-x-5 min-[1000px]:flex-col" aria-label={`Instruments beside ${tool.label}`}>
          {instruments.map((t) => (
            <li key={t.id}>
              <a
                href={`#${t.path}`}
                className={`flex flex-col justify-center min-h-11 no-underline text-inherit transition-colors duration-200 ease-paper hover:text-accent-ink focus-visible:text-accent-ink ${focusRing}`}
              >
                <span className="text-sm font-medium leading-tight">{t.label}</span>
                <span className="hidden min-[1000px]:block text-xs leading-tight text-muted whitespace-nowrap">{t.subtitle}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** What the tool holds here: undefined while it is read, null when there is nothing (or it cannot be read). */
function useLast(tool: Tool): DoorFacts | null | undefined {
  const [last, setLast] = useState<DoorFacts | null | undefined>(tool.last ? undefined : null);
  useEffect(() => {
    if (!tool.last) return;
    let alive = true;
    tool
      .last()
      .catch(() => null)
      .then((facts) => {
        if (alive) setLast(facts);
      });
    return () => {
      alive = false;
    };
  }, [tool]);
  return last;
}

/** How many pictures of a row a phone has room for: one when the first leads, two otherwise. */
const phoneCount = (picture: { lead?: boolean }) => (picture.lead ? 1 : 2);

function Picture({ picture }: { picture: DoorPicture }) {
  if (picture.kind === 'days') {
    return (
      <span className="flex h-full items-end p-2.5 gap-px min-[640px]:p-4 min-[640px]:gap-0.5 min-[1000px]:gap-1">
        {picture.cells.map((on, i) => (
          <span key={i} className={`flex-1 min-w-0 rounded-[1px] ${on ? 'bg-accent h-full' : 'bg-line-strong h-[30%]'}`} />
        ))}
      </span>
    );
  }
  if (picture.kind === 'shelf') {
    // Whole pages at their own shape: those with no room left wrap onto a line the shelf cuts, never half a page.
    return (
      <span className="flex h-full flex-wrap content-start overflow-hidden justify-center gap-x-1.5 gap-y-4 py-[7px] min-[640px]:justify-start min-[640px]:gap-x-3 min-[640px]:px-3.5 min-[640px]:py-2.5">
        {picture.images.map((blob, i) => (
          <StoredImage key={i} blob={blob} className="block h-[74px] min-[640px]:h-[104px] w-auto max-w-full rounded-[3px] object-contain" />
        ))}
      </span>
    );
  }
  return (
    <span className="flex h-full gap-0.5 bg-paper">
      {picture.images.map((blob, i) => (
        <span
          key={i}
          className={`h-full min-w-0 bg-paper-2 ${picture.lead && i === 0 ? 'flex-[2.2]' : 'flex-1'} ${i >= phoneCount(picture) ? 'max-[639px]:hidden' : ''}`}
        >
          <StoredImage blob={blob} className="block w-full h-full object-cover" />
        </span>
      ))}
    </span>
  );
}

function StoredImage({ blob, className }: { blob: Blob; className: string }) {
  const url = useObjectUrl(blob);
  return url && <img src={url} alt="" className={className} />;
}

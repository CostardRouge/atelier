import { useEffect, useState } from 'react';
import { useObjectUrl } from '../../shared/media/use-object-url';
import type { RecapPicture } from '../../shared/recap/recap-doc';
import type { WinnowClient } from '../../shared/sources/winnow/client';
import { Icons } from '../../shared/ui/icons';
import { getPrint, onPrint } from './recap-store';
import { printCurve, printKey } from '../../shared/recap/recap-raw';
import { smallKey } from '../../shared/recap/recap-small';

/** The copies of a picture this device may hold, lightest first: its small ones, then its prints (`recap-small.ts`). */
function keptKeys(pic: RecapPicture): string[] {
  // Its sensor as drawn with its own base curve, else as its file opens — a tile says WHICH picture, not its tones.
  // Printed in sRGB or, on a P3 screen, in Display P3 (`printKey`): either says which picture.
  const curve = printCurve(pic);
  const sensors = [...new Set([printKey(pic.key, 'sensor', curve), printKey(pic.key, 'sensor'), printKey(pic.key, 'sensor', curve, 'p3'), printKey(pic.key, 'sensor', undefined, 'p3')])];
  return [smallKey(pic.key), ...sensors.map(smallKey), pic.key, ...sensors];
}

async function readKept(pic: RecapPicture): Promise<Blob | null> {
  for (const k of keptKeys(pic)) {
    const blob = await getPrint(k);
    if (blob) return blob;
  }
  return null;
}

/**
 * A pool picture as a small square: Winnow's thumbnail, the local file in
 * hand, else the copy kept on this device — its small one first — and its
 * name when none of them can be had (a local file not handed over again). A
 * RAW's print is made after its tile is drawn: the tile hears it land
 * (`onPrint`) and shows it then.
 */
export default function PictureThumb({
  pic,
  client,
  instance,
  file,
  className = '',
}: {
  pic: RecapPicture;
  client: WinnowClient | null;
  instance: string | null;
  file: File | null;
  className?: string;
}) {
  const remote = pic.origin === 'winnow' && client && pic.asset !== undefined && pic.instance === instance ? client.thumbUrl(pic.liveStill ?? pic.asset) : null;
  const [kept, setKept] = useState<Blob | null>(null);
  const localImage = file && pic.kind === 'photo' && /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name) ? file : null;
  useEffect(() => {
    if (remote || localImage) return;
    let alive = true;
    let found = false;
    const read = () =>
      void readKept(pic).then((b) => {
        if (!alive || !b) return;
        found = true;
        setKept(b);
      });
    read();
    // Nothing kept yet: wait for this picture's print, then stop listening.
    const own = new Set(keptKeys(pic));
    const stop = onPrint((key) => {
      if (!found && own.has(key)) read();
    });
    return () => {
      alive = false;
      stop();
    };
  }, [pic.key, pic.curve, remote, localImage]);
  const url = useObjectUrl(localImage ?? kept);
  const src = remote ?? url;
  return (
    <span className={`relative block overflow-hidden bg-frame ${className}`}>
      {src ? (
        <img src={src} alt="" loading="lazy" draggable={false} className="block w-full h-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center p-1 text-center font-mono text-3xs text-on-media/70 break-all leading-tight">{pic.name}</span>
      )}
      {pic.kind === 'video' && <span className="absolute left-1 bottom-1 inline-flex w-4 h-4 items-center justify-center rounded-[3px] bg-accent text-on-media [&>svg]:w-3 [&>svg]:h-3">{Icons.play}</span>}
    </span>
  );
}

import type { FilmStockId } from '../film/stocks';
import { BUILTIN_LUTS } from './builtin-luts';
import { FILM_PICK, readPackPick } from './gallery-nodes';
import { defaultLookStrength } from './look-strength';
import { familyForLookName } from './lut-pack';
import type { LutStack } from './use-lut-stack';
import { useLutPacks } from './use-lut-packs';

/**
 * A look picked by its id — from the `<select>`, the gallery, or the Start
 * from line — becomes a layer of the stack, whichever family it is: a built-in,
 * a film stock, a purchased or uploaded look of the vault.
 *
 * `intensity` is what the gallery's scene was judged at — the layer is born
 * wearing it, rather than at 100 % with the author sent to find the strength
 * slider again. A pick that says nothing about strength takes the look's
 * DEFAULT — a creative look well under 100 %, a conversion whole
 * (`look-strength.ts`, the maintainer's rule). `replaces` names a layer the
 * new one takes the place of (`placeLayer`).
 */
export function usePickLook(stack: LutStack): (id: string, intensity?: number, replaces?: string | null) => void {
  const packs = useLutPacks();
  return (id, intensity, replaces = null) => {
    const packPick = readPackPick(id);
    if (packPick) {
      // The layer stores the REFERENCE; the vault holds the lattice.
      const pack = packs.find((p) => p.id === packPick.pack);
      const look = pack?.looks.find((l) => l.id === packPick.look);
      void stack.addPackLook(
        { pack: packPick.pack, look: packPick.look, hash: look?.hash ?? '' },
        undefined,
        intensity ?? defaultLookStrength(look?.family ?? 'rec709'),
        replaces,
      );
    } else if (id.startsWith(FILM_PICK)) {
      stack.addFilm(id.slice(FILM_PICK.length) as FilmStockId, intensity ?? defaultLookStrength('rec709'), replaces);
    } else {
      const name = BUILTIN_LUTS.find((l) => l.id === id)?.name ?? id;
      void stack.addBuiltin(id, intensity ?? defaultLookStrength(familyForLookName(name)), replaces);
    }
  };
}

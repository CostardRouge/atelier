import { useMemo } from 'react';
import { withRecap, isListTemplate, type RecapDoc } from '../../shared/recap/recap-doc';
import type { RecapCarousel } from '../../shared/recap/recap-carousel';
import { RECAP_LEAVES, isDayTemplate, ruleBand, ruleReport } from '../../shared/recap/recap-rule';
import { withRuleAgain } from '../../shared/recap/recap-selection';
import { placeCount, type ResolvedRecap } from '../../shared/recap/recap-slots';
import { InspectorSection } from '../../shared/ui/Inspector';
import PictureRulesFields from '../../shared/ui/PictureRulesFields';
import Segmented from '../../shared/ui/Segmented';
import type { Change } from './RecapPanels';

const link = 'self-start p-0 border-0 bg-transparent text-left text-2xs text-accent-ink cursor-pointer underline-offset-2 hover:underline pointer-coarse:min-h-11';
const n = (v: number) => v.toLocaleString('en-GB');

/**
 * THE RULE, one section at the same place for every template (2026-12-13,
 * his «Yes, build it»): where it draws from, what it did, what it leaves out
 * and what it prefers. It fills everything the recap chooses by itself — the
 * days of a month, a bento's places, a dump, the highlights. Chosen by hand
 * or frozen by a correction, it says so instead of looking live. Folded, its
 * band still says what it is set to; it opens by itself only where a recap has
 * something to answer (its days still in the older order).
 */
export default function RuleSection({ doc, resolved, change, favourites }: { doc: RecapDoc; resolved: ResolvedRecap; change: Change; favourites: boolean }) {
  const c = doc.carousel;
  const list = isListTemplate(doc.template);
  const days = isDayTemplate(doc.template);
  const set = (patch: Partial<RecapCarousel>) => change((d) => withRecap(d, { carousel: { ...d.carousel, ...patch } }));
  const own = useMemo(() => resolved.slots.filter((s) => !s.flow), [resolved.slots]);
  const report = useMemo(
    () => {
      // On days in the older order, the rule's places are the highlights; a Wrapped's, the grid its stats leave.
      const taken = days ? own : own.filter((s) => s.id.startsWith('w:'));
      return ruleReport(doc, resolved.inScope, days ? doc.carousel.highlights : placeCount(doc), new Set(taken.flatMap((s) => (s.picture ? [s.picture.key] : []))));
    },
    [doc, resolved.inScope, own, days],
  );
  // A fixed order, from before the rule filled these places: a bento and a single always followed it.
  const before = !c.ownPlaces && (days || doc.template === 'wrapped');
  const frozen = c.chosen !== null && (list || c.after === 'highlights');

  if (c.byHand)
    return (
      <InspectorSection id="recap-rule" title="The rule" summary="You choose">
        <div className="flex flex-col gap-1.5">
          <p className="m-0 text-xs text-muted">You chose these pictures: the rule is at rest.</p>
          <button type="button" onClick={() => change((d) => withRuleAgain(d))} className={link} title="The rule chooses the best of the period again">
            Let the rule choose
          </button>
        </div>
      </InspectorSection>
    );

  const filled = days && c.ownPlaces ? ` · ${own.filter((s) => s.picture).length} of ${own.length} ${doc.template === 'onThisDay' ? 'places' : 'days'}` : '';
  return (
    <InspectorSection id="recap-rule" title="The rule" summary={before ? `${doc.template === 'wrapped' ? 'Stats' : 'Days'} in the older order` : ruleBand(c, favourites)} defaultOpen={before}>
      <div className="flex flex-col gap-2.5">
        {before && (
          <div className="flex flex-col gap-1 rounded-control bg-accent-wash px-2.5 py-2">
            <p className="m-0 text-xs text-accent-ink">
              {doc.template === 'wrapped' ? 'Its stats' : 'Its days'} keep the order this recap was made with: {favourites ? '♥, ' : ''}picks, stars, then midday.
            </p>
            <button type="button" onClick={() => set({ ownPlaces: true })} className={link} title="The pictures you placed by hand stay">
              Use this rule for them too
            </button>
          </div>
        )}
        <Segmented
          size="sm"
          fill
          label="Draw from"
          value={c.picksOnly === null ? 'auto' : c.picksOnly === 'favs' ? 'favs' : c.picksOnly ? 'picks' : 'all'}
          onChange={(v) => set({ picksOnly: v === 'auto' ? null : v === 'favs' ? 'favs' : v === 'picks' })}
          options={[
            // Where the Winnow knows the ♥ (#355), it leads; «Picks only» stays only for a recap already set to it.
            ...(favourites ? [{ id: 'favs', label: 'Favourites', title: `Only the pictures you marked ♥ in Winnow — ${days ? 'a day without one stays empty' : 'fewer places rather than others'}` }] : []),
            {
              id: 'auto',
              label: 'Auto',
              title: days
                ? 'Each day takes its best, by the order below'
                : favourites
                  ? 'Your ♥ when they fill the places, else your picks when they do, else every picture kept — the ♥ first'
                  : 'Your Winnow picks when they fill the places, else every picture kept',
            },
            ...(!favourites || c.picksOnly === true ? [{ id: 'picks', label: 'Picks only', title: `Only the pictures you picked in Winnow${days ? ' — a day without one stays empty' : ''}` }] : []),
            { id: 'all', label: 'Everything', title: 'Every picture not left out below' },
          ]}
        />
        <span className="font-mono text-2xs text-muted tabular-nums">
          {report.draws === 'favs' ? `Your ♥ · ${n(report.favs)}` : report.draws === 'picks' ? `Your picks · ${n(report.picks)}` : `${n(report.kept)} kept${report.favs ? ` · ${n(report.favs)} ♥` : ''}${report.picks ? ` · ${n(report.picks)} ${report.picks === 1 ? 'pick' : 'picks'}` : ''}`}
          {filled}
          {frozen ? (list ? ' · your selection is frozen' : ' · your highlights are frozen') : ''}
        </span>
        <PictureRulesFields
          rules={c.rules}
          onRules={(rules) => set({ rules })}
          counts={report.left}
          leaveKeys={RECAP_LEAVES}
          tie={doc.template === 'second' ? 'A day plays a clip before a photo.' : days ? 'Equal, a day takes a photo before a clip, the nearest 13:00.' : undefined}
        />
      </div>
    </InspectorSection>
  );
}

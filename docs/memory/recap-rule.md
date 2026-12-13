# Recap — the rule: how it chooses, where it is set

Read before touching `recap-rule.ts`, `RuleSection.tsx`, `carouselReport` (`recap-carousel.ts`) or how a template's own places are filled (`recap-slots.ts`).

## One rule for every template, set in one place (2026-12-13, his «Yes, build it»)

His question: «cette règle, elle se paramètre où?». It was set behind a small link of the carousel's section, not at all for a Bento or a Single with nothing after the first slide, and Month, Week, On this day followed a fixed order nobody could change. Now the inspector's *Pictures › The rule* stands at the same place for all ten templates: *Draw from*, what it kept, what it leaves out, what it prefers.

- **It is set in the inspector, not in the new-recap window**: a condition is judged on the pictures it changes, and the window is already full. The window only SAYS it (`ruleWords`) and where it is changed.
- **Folded by default, its band says its state** (`ruleBand`): nine rows open would push the pictures under the fold. It opens by itself only where a recap has something to answer (below).
- **A day is ONE place** (`dayReport`): «Auto» there keeps every picture and lets the order choose. «The ♥ when they fill the places» read over a month would empty each day without one. *Favourites* / *Picks only* do empty them, and say so.
- **A day whose pictures are all left out stays empty**, and its place says «left out by the rule», not «no picture that day»; `candidates` keeps them, so his hand can still take one. A Wrapped's stat is never emptied: a number first, the best there is when the rule keeps none.
- **A picture he marked ♥ or picked is never left out as a screenshot**: a phone's file with no camera name reads as one.
- Ties on a day: a photo before a clip, then nearest 13:00 (`dayTie`); One second a day still plays a clip first.
- `ruleReport` counts against the places the template really fills (`placeCount`), so «Your picks · 8» is said only when that is what it draws from.

**`carousel.ownPlaces`** says the rule fills the template's own places. A document written without it keeps `rankPictures`' fixed order, so no recap changes its pictures by itself; its section offers *Use this rule for them too*. **How to apply**: any new way the rule acts on an existing recap goes behind this flag (or another); a recap MADE from an older one (`readyRecap`) gets it true, having printed nothing yet.

Not built: the rule as part of «Keep as my style» — a style is how a recap looks (`recap-style.ts`), and nobody asked.

Driven in the pane on a local stand-in without the ♥ (ten templates, an older month, a recap chosen by hand, 375 px); never on his Winnow.

# Recap — the period: its calendar, its words, its fill

Read before touching `WhenCalendar.tsx`, `NewRecapDialog.tsx`, `recap-period.ts`, `use-day-counts.ts`, `recap-fill.ts` or the word `{period}`.

## The period is picked at a precision (2026-12-13, lab of 2026-12-12, his «Yes, build it»)

Lab: https://claude.ai/artifact/X7JL1ia16uk6HXW5hZSVH9 (layout 1 «two halves», period A «the calendar to scale», shortcuts UNDER the calendar because their number varies). One calendar, its cells the units of a precision: Day, Week, Month, Year, Longer. A template **named after its span is locked** to it and shows no choice (Month, Week, On this day); Wrapped offers month, year, longer; One second a day week → longer; the others all five (`precisionsOf`). The rules are pure in `recap-period.ts`; the component draws.

- **The title IS the setting** (his ask: «plutôt que d'utiliser les flèches de nombreuses fois»): month and year are lists, the pick FOLLOWS them (13 Dec 2026 → 2024 = 13 Dec 2024; May → Aug keeps its months), clamped to today (`movePeriod`). In *Longer* the year list only browses, its two ends may lie in two years. This replaces the 2026-11-06 rule «a whole month follows the month shown» and its *Take all of <month>*.
- **A drag takes several units**, committed on release; Shift-click is the same for a keyboard. The pointer is captured only from the SECOND unit on, so one press stays a click. `touch-pan-y` on the grids, `touch-none` on the list of weeks, whose run goes down the page.
- **Whole units are stored full** (a month to its last day, a year to 31 Dec), so a recap of the year under way fills as the year goes; every count and «N days» stops at today. Consequence kept in `recap-suggest.ts`: a Wrapped of the year MADE before 1 December does not count as the year's.
- **Opening**: the precision used last for that template (`new:precision` in the recap store's KV, device only), else the year for Wrapped and Nest (in January, the year that ended), last month for the others.
- **Shortcuts** (`shortcuts`, four at most): the latest units, the busiest one, everything, the last trip of Trips. A «busiest» is offered only when every year it compares is in hand (`known`), never of days still being counted; without a Winnow, none.
- **Counts** come a YEAR at a time, once each, two requests at once (`useDayCounts`). Years listed stop 25 back: one misdated file must not ask for forty.
- The settings' half holds the height of the tallest precision (31 rem): the window must not jump from one to another.

## `{period}` (2026-12-13)

`periodWords` says a span as shortly as it can («2026», «May → Aug 2026», «30 Nov → 6 Dec 2026»); it is `aboutLine`, the default title and the text word `{period}`, the heading of every period template. `{month}` names the FIRST day's month: on a year it wrote «January». `withPeriod` is the one way to change a period (picks, empties and captions go; a heading that is `{month}` alone becomes `{period}` once longer than a month). A commands' or a gallery's range goes through it too.

## A long period is read in part, and says so (2026-12-13)

The fill asked for every asset of its days: fine for a month, tens of thousands for a year. `planFill` counts first (the calendar), reads whole under 5 000 files, else the picks and the ≥ 3 stars month by month plus a sample: whole days spread over the period, or a share of EVERY day for a template with a place per day. Four requests at once, a newer fill aborts the former. The notice says how many files the days hold, and that **the numbers written (`{count}`, Wrapped's) count what was read, not the library** — known and left: true totals would need Winnow's own counts in the document. `withRoomFor` lets go of the rule's pictures of other days when the pool would pass its 6 000.

**Trap.** The window, its counts and the partial fill were driven against a local stand-in only (its route takes `from`/`to` for the calendar, `date_from`/`date_to` for assets), never on his Winnow.

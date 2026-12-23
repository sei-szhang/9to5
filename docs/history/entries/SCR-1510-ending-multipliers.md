## SCR-1510: Endings can multiply a week's EP and PP

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: spec/04-scenario-format.md, spec/05-gameplay.md, endings schema.
- Change: optional `epMultiplier` and `ppMultiplier` (1 to 3) on an ending headline. They apply to
  the whole week when its last day is passed; replaying for a better ending banks only the
  difference; auto play runs record nothing.
- Reason: human asked that different endings be worth different EP and PP.
- Impact on other modules / phases: `workweek` (endings, types), `game` (day end, scorecard), `app`
  (progress). Existing scenarios are unchanged.

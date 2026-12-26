## SCR-1870: Completion replaces the PP record

- Date / milestone: 2026-12-26, feedback round, Play
- Status: implemented
- Spec sections affected: 01 §4.2 (FR-PLY-01), 05 §2, 06 (Play lobby and start popup)
- Change: the lobby's **PP Record** column is now **Completion**, a percent of the world's max PP.
  The start popup shows a scenario's best PP and percent, with an info button. The max is worked
  out from the world's files (`src/workweek/max-pp.ts`) and is never shown.
- Reason: human's design, to encourage exploring and to show how much is left.
- Impact: none on formats or saved progress.

## SCR-1511: A variant can require another to be beaten

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: spec/04-scenario-format.md, spec/05-gameplay.md, variants schema, progress
  file.
- Change: optional `requires` on a variant naming an earlier one. The variant is locked in the
  start popup until that one's week has been passed without auto play. The progress file gains
  `beaten` (variant ids).
- Reason: human asked for harder variants that open after the first.
- Impact on other modules / phases: `workweek` (package checks), `app` (start popup, play route,
  progress).

## SCR-1450: A variant can set a minimum Reputation

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: spec/04-scenario-format.md, spec/05-gameplay.md, spec/autoplay.md,
  variants schema.
- Change: optional `minReputation` on a variant, 0 when left out. Falling below it ends the run at
  once (after the dialog that shows why): the day is a Failure, its EP is not banked and only the
  day or the run can be played again. Every Reputation bar marks it with a red tick. An avatar
  starting below it is an error.
- Reason: human asked for another way to make a variant hard.
- Impact on other modules / phases: `workweek` (run, auto play, validation), `game`, the
  difficulty tool. Existing scenarios are unchanged.

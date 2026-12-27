## SCR-2181: Real time played, shown in Play

- Date: 2026-12-27.
- Status: implemented.
- Spec sections affected: doc 03 §6, doc 06 §3.
- Change: progress keeps the real time spent playing each scenario, and the Play table has a Played
  column with each world's total.
- Reason: human feedback.
- Impact: a new optional `playedMs` field in the progress file. Older files read as never timed.

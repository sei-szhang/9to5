## SCR-2280: A bigger end of day

- Date / milestone: 2026-12-28.
- Status: implemented.
- Spec sections affected: 04 (daily objectives: `teaser`), 05 (scorecard).
- Change: the day results count up PP, EP and Reputation (skipped by any press), stamp "New best"
  when the run beats the scenario's earlier best PP, and show the day's teaser about tomorrow. A day
  of `objectives` may carry `teaser`, at most 60 characters; every story scenario has one on each
  day but its last.
- Reason: human request, so that players want to start the next day.
- Impact on other modules / phases: scenarios schema (version unchanged, field optional), the
  story world kit, run progress.

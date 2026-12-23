## SCR-1451: Day results say Success or Failure, and fold away the details

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: spec/05-gameplay.md, spec/09-ui-style-guide.md.
- Change: the title is "End of <day>" with "Success" or "Failure" beside it. "Metric" is now
  "Stats". Stats, Social capital and Encounters are sections that start closed. A day without
  objectives is a Success unless the run fell below its minimum Reputation.
- Reason: human asked.
- Impact on other modules / phases: `game` only.

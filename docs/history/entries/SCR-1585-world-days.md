## SCR-1585: a world can be 1 to 5 days long

- Date / milestone: 2026-12-23
- Status: implemented-pending-spec
- Spec sections affected: 01-requirements FR-WW-01, 04-world-format, 05-gameplay, autoplay
- Change: the `.world` takes an optional `days` (1 to 5, default 5). The run is Monday to that
  day. The last day does what Friday did: the ending and its multipliers, the finish bonus, and the
  unlock of a scenario that `requires` this one. The colleague and schedule day lists hold exactly
  those days, and no deadline or objective may be later. The Play and World Inspector tables show a
  **Days** column beside Floors. Test worlds now end on their last day with something new to try,
  and their descriptions are shorter.
- Reason: the human's feedback: no empty days to sit through, and endings can be tested quickly.
- Impact on other modules / phases: the manual's pictures of the world tables (end-of-wave retake).

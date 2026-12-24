## SCR-1611: Random shows only when there is a choice

- Date / milestone: 2026-12-23
- Status: implemented-pending-spec
- Spec sections affected: 01-requirements FR-PLY-04, 06-screens-and-editor
- Change: in the start popup, "Random" (character) and "Random scenario" show only when there is more
  than one to pick from. A locked scenario cannot be picked, so it does not count. A lone character or
  open scenario is already chosen.
- Reason: the human's feedback.
- Impact on other modules / phases: none.

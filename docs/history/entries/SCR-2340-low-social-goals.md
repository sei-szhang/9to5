## SCR-2340: Goals for a low social result

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 04 (scenario goals, setup `favorLow`, `reward.capital`), 05 (goals,
  favors, social questions, Social Butterfly), auto play.
- Change: a new goal kind `social-low` (`axis`, `max`): a color at or below a value at the end of a
  day. One scenario asks a color one way only. A setup person may carry `favorLow`, a favor whose
  `capital` is below 0. Five story scenarios ask one color to be low.
- Reason: human request: answers that lose social capital should sometimes be the ones to pick.
- Impact on other modules / phases: scenarios, setup and task-bank schemas; favors, hints, Social
  Butterfly and auto play follow the goal's direction.

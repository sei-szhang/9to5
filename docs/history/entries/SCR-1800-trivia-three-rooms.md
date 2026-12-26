## SCR-1800: Video Game 1 has three rooms of three NPCs on each path

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec (world design doc updated in the same PR)
- Spec sections affected: none; docs/world-designs/challenge/
- Change: the first Challenge world is renamed from "Video Game Trivia Challenge" to "Video Game 1"
  (folder and ids unchanged, so PP records and unlocks stay). Each path grows from two rooms to
  three, with three NPCs in each and a locked door between them, so a run holds 36 questions. The
  miss limit stays at three.
- Reason: human feedback.
- Impact on other modules / phases: none in code. Later Challenge worlds copy this shape.

## SCR-1830: The social test shows odds and rolls one color

- Date / milestone: 2026-12-26, feedback round, game rules
- Status: implemented
- Spec sections affected: 04 (people bank, social questions), 05 §8
- Change: each answer shows its chance of landing on each of the four colors, the NPC's color
  favored by how good the answer is; a slider rolls one color, which alone gains 3 to 8. A hint
  leans the odds. Personality types no longer carry `socialCapital`, and an AI chat's range comes
  from the type. Topple & Co.'s social goals and ending lines are lowered to match.
- Reason: human's feedback.
- Impact: a world file that still has `socialCapital` fails validation;
  `tools/upgrade-world.mjs` removes it.

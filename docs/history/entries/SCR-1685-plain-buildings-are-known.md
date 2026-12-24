## SCR-1685: A building with no scenario is known from the start

- Date / milestone: 2026-12-24 / Challenge test play feedback.
- Status: implemented.
- Spec sections affected: spec/05-gameplay.md §1.
- Change: in a world with no scenario (nothing but a building), every floor and room is known on
  arrival, so no floor reads as unknown on the maps. A world with a scenario explores as before.
- Reason: human feedback: testing a blueprint should not hide its floors.
- Impact on other modules / phases: none.

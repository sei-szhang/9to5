## SCR-1470: The player's face follows Reputation

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (`person`), 05-gameplay.md (scores),
  06-screens-and-editor.md (Avatars), 07-world-rendering-camera.md (figures); avatars and older
  variants schemas.
- Change: an avatar no longer names a `face`. The player's face has five expressions that follow
  Reputation between the variant's minimum and 100. Coworkers keep their authored `face`. An avatar
  file that still names one loads with it ignored; the visual editor drops it on the next edit.
- Reason: human asked.
- Impact on other modules / phases: `core` (moods), `workweek` (avatar schema), `render`, `game`.

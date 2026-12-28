## SCR-2290: Light follows the clock

- Date / milestone: 2026-12-27, polish wave
- Status: implemented-pending-spec
- Spec sections affected: 07 §11 (new)
- Change: the world is lit for the time on the workday clock: bright morning, golden afternoon,
  dusk by 5 PM, per rendering style. Challenges keep the midday light.
- Reason: the human approved it as polish. Days feel different and time visibly runs out, with no
  added text.
- Impact on other modules / phases: the renderer gained `setTimeOfDay`. Only colors, light
  strengths and the sun's height change, so there is no new drawing pass or rebuild.

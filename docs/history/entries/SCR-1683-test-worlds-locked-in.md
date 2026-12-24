## SCR-1683: Small test worlds keep the player in the start room

- Date / milestone: 2026-12-24 / Challenge test play feedback.
- Status: implemented.
- Spec sections affected: spec/04.
- Change: a test world whose features are all in the start room locks its door until 16:59 on its last day.
- Reason: human feedback: walking an empty building confuses. The world check refuses a start room that never opens, so the lock has an unlock time.
- Impact on other modules / phases: None.

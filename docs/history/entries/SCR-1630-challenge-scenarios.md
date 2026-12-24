## SCR-1630: Challenge scenarios

- Date / milestone: 2026-12-24
- Status: implemented-pending-spec
- Spec sections affected: doc 04 (scenarios), doc 05 §1
- Change: a scenario may have a `challenge` field (`missCost`, `finalTask`, `pp`). It plays as a
  test with a few lives: no day clock, no offers or deadlines, no Help, perks, hints, auto play,
  social test or chat bonus; misses cost Reputation; each attempt draws new questions with the
  answers shuffled; winning pays PP once and ends the run. `content/challenge/video-game-trivia`
  is the first such world and Test: Challenge samples the field. Create from AI's whole-world zip
  gains `CHALLENGE.md`.
- Reason: the human's feedback, point 6: a Video Game Trivia Challenge.
- Impact on other modules / phases: scenarios schema, run rules, Play screen, results.

## SCR-1552: One Start, Submit, Abandon and Play again for every minigame

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: doc 05 §7
- Change: every game starts with a Start button that names the difficulty, not seconds or counts.
  "Give up" in Copier Jam and Calendar Tetris is now Submit, as it always scored what was there.
  Abandon is a hold button, as on questions. Play again is centered at the foot of the window. An
  abandoned replay says "Abandoned" instead of repeating the earlier result. Stapler Timing now keeps
  its window open while running, like the other games.
- Reason: feedback from the human: unclear "27 s", uneven buttons, and "Solved!" after Abandon.
- Impact on other modules / phases: none.

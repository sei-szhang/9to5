## SCR-1963: quizzes end on a result screen; EP and PP reward lines

- Date / milestone: 2026-12-26
- Status: implemented
- Spec sections affected: 05-gameplay.md (quizzes, minigame results)
- Change: a finished quiz shows the minigames' result screen. Both show **EP Rewards** (only where
  EP is paid) and **PP Rewards** as "+n / max", the max being the task's `ppMax`, or in a Challenge
  `ppPerRight` for each question or game.
- Reason: human's feedback.
- Impact on other modules / phases: none.

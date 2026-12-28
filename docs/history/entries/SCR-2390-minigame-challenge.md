## SCR-2390: A Challenge of minigames

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 04 "Challenge scenarios", 05 §1
- Change: a Challenge of minigames draws a new level each time the run is tried again and plays none
  twice while there are more. A solved game pays `ppPerRight` scaled by speed, as minigames are
  scored elsewhere, in place of all or nothing. The trivia bank schema no longer asks for at least
  one category and one question, so that a world without quizzes holds none.
- Reason: the minigame Challenge world (human feedback, issue #449).

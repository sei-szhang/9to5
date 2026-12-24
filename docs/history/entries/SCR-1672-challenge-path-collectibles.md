## SCR-1672: A collectible at the end of each Challenge path

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: doc 04 (scenarios), doc 05 §1
- Change: a Challenge path may name a `collectible`. It is in the building only once the path is
  done, and taking a trophy also picks up those of finished paths. The Video Game Trivia Challenge
  has one per path: a golden joystick, a dragon egg, a rocket boot and a golden puzzle piece, all
  original objects rather than anything from a real game.
- Reason: the human's feedback: PP alone does not show how many paths were completed.
- Impact on other modules / phases: scenarios schema, run rules, content.

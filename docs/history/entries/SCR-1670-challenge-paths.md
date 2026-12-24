## SCR-1670: Challenge paths, a trophy ending and PP per answer

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: doc 04 (scenarios, trivia bank), doc 05 §1
- Change: a scenario's `challenge` is now `missCost`, `seconds`, `ppPerRight` and `paths`
  (`finalTask`, `trophy`); `finalTask` and `pp` at its top are gone. Right answers pay PP at once, a
  finished path's trophy ends and wins the run, a lost run keeps its PP, and scenarios differ in
  time per question. A trivia question's `difficulty` is optional. The Video Game Trivia Challenge
  is rebuilt as a "+" of four paths.
- Reason: the human's feedback after test playing: not to gate the game behind old arcade trivia,
  to let a long run score high, and not to rate questions by difficulty.
- Impact on other modules / phases: scenarios and trivia schemas, run rules, results, content.

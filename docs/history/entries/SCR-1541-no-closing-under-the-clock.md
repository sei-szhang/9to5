## SCR-1541: What runs on a clock can only be finished or abandoned

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 05 §4, §7
- Change: replaces "a closed game keeps its clock stopped until Resume". An unanswered question and a
  started minigame or Sudoku have no Close, and Esc and the window hotkeys do nothing. Abandon gives
  up one question; practice games at objects have Abandon too.
- Reason: human feedback.

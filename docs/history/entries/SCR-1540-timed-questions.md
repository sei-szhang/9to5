## SCR-1540: Questions are timed and asked in a window of their own

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 05 §4, §5, §8; 04 (question banks); schemas trivia-bank, dialogue-bank,
  social-question-bank
- Change: quiz, work talk, social and meeting questions start from a button and open in their own
  window with a time limit (`seconds`, else from the word count). A timeout picks an answer at
  random. Meeting questions, not named by the request, are treated like work talks.
- Reason: human feedback (pressure, and no lingering answers).
- Impact: a later Challenge setting can make a timeout a miss (`WorkWeekRun.timeoutChoice`).

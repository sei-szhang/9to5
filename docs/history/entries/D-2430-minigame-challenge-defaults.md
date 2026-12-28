## D-2430: Choices made for Minigames 1

- Date: 2026-12-28
- Context: the backlog item left open what a miss is, how PP is scored and whether speed counts.
- Decision: (1) A miss is a game not fully solved (timed out or partly right) or abandoned, as a
  wrong answer is in the trivia worlds. (2) A solved game pays up to 10 PP. (3) Speed counts as in
  every other minigame: all of it within half the time limit, half at the limit. (4) Three Lives and
  Sudden Death, as the trivia worlds. (5) Twelve paths on four floors: the nine minigames, Sudoku
  4×4 and 6×6 as paths of their own, and a mixed path, The Gauntlet, in the twelfth place. (6) Each
  path is three rooms of three, easy to extreme.
- Change any of these in `tools/worlds/minigames-1/build.mjs` or the scenarios file.

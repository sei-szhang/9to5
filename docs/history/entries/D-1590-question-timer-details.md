## D-1590: Details of the question timers

- The clock keeps running while the Help confirm of a question is open (a minigame's still waits), so
  the confirm cannot be used to stop time.
- Abandon on a question is a hold button; on a task or game window it stays a click.
- A meeting's abandoned question is remembered in the meeting's state, not as an answer.
- The one open dialog of a question is outside the Work Week modal (`src/game/ask.ts`), so the window
  that asked stays as it was; `src/game/close-lock.ts` is what keeps windows from closing.

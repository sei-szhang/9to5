## SCR-1551: A minigame task can be offered again after Abandon

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: doc 04 (task bank), doc 05 §4 and §7; `task-bank.v1.schema.json`
- Change: a `minigame` activity may set `retryAfterAbandon` (default false). An abandoned attempt is
  then taken back and the task is offered again with a new puzzle. An abandoned replay keeps what was
  earned and leaves Play again. Without the flag nothing changes. The minigame test world sets it.
- Reason: feedback from the human: in the minigame test world, players want to keep practicing.
- Impact on other modules / phases: none; meetings ignore the flag.

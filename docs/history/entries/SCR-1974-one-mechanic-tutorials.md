## SCR-1974: Each tutorial world teaches one mechanic

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: docs/spec/04-world-format.md (tutorial worlds)
- Change: every "Tutorial: …" world is one day with one mechanic and one simple objective, and ends
  once it is met (Leaving Work Early and Endings end with Leave Work). Names, tasks and descriptions
  are plain. Work talks remain only in Social Capital, Reputation and Minimum Reputation. The
  Minigames tutorial is now objects with repeatable games and practice, and the separate Object
  games tutorial is gone. Engine tests that need richer worlds use `test/fixtures/worlds/`.
- Reason: human asked.
- Impact on other modules / phases: `preset/tutorial-object-games` no longer exists.

## SCR-1991: The difficulty check plays with perks and reports Completion

- Date / milestone: 2026-12-27, groundwork for the story worlds.
- Status: implemented (docs/engineering/simulated-playtesting.md updated).
- Spec sections affected: none of the game's; the measuring tool only.
- Change: `npm run difficulty` takes `--all` (auto play takes up all work) and `--perks <ids>`, and
  prints the idle share of the week and Completion. It also stops after the world's last day.
- Reason: hard and extreme scenarios must need well-chosen perks to reach 100 % Completion.
- Impact: the planner has an `all` option that only the tool sets.

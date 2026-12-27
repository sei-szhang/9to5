## SCR-1972: A day can end by itself; collectible and game goals

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: docs/spec/04-world-format.md (objectives), scenarios v3 schema
- Change: `goHome.auto` ends the day once it could be left, after the player has closed what was
  open (on the last day the week ends with it). It needs a goal or a main task. Two new kinds of
  goal and bonus goal: `collectibles` (picked up in this run) and `games` (today's object games
  won, practice aside). Auto play plays object games for a `games` goal and leaves collectibles to
  the player.
- Reason: tutorial worlds end when their one objective is met.
- Impact on other modules / phases: optional fields; existing worlds are unchanged.

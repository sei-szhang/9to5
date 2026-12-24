## SCR-1620: The user manual is a short player's guide

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 06 §1
- Change: the manual says only what a player needs in order to play, and lists no worlds or other
  content. The world-making pages moved to `docs/manual/world-making.md`, which the app does not
  show, and the manual no longer pulls in the world map. It has seven pictures of the game and no
  diagrams of its own beyond those of the Help! pages' text it includes.
- Reason: human: make it far shorter, like a video game's manual for the player.
- Impact: `src/app/manual`, `tools/pictures.mjs`, `tools/screenshots.mjs`, the Manual line of the
  main menu.

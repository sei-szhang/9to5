## D-2573: one file per window, and one list of the game's styles

- Date: 2027-01-02
- Decision: the four largest screen files (`WorkWeekLayer.tsx`, `WorkWeekUi.tsx`,
  `QuestionDialog.tsx` and `SettingsScreen.tsx`, about 3,100 lines) are now the folders `game/layer/`,
  `game/tasks/`, `game/questions/` and `app/settings/`, with one file per window or section.
  `play.css` and `workweek.css` are the files of `game/styles/`. `game/game.css` lists every style of
  the game in order, and components no longer import their own.
- Reason: most features touched the same few files, so parallel work kept colliding there. The
  order of the styles used to follow from which component happened to load first: moving a component
  could change which of two equal rules won.
- Check: code was moved as it was, and the stylesheet in the built game is the same, byte for byte.

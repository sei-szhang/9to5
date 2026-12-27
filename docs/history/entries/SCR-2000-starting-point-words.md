## SCR-2000: A world's own starting point

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 04, 05 §3
- Change: an optional `startingPoint` in `.world` names what stands where the computer does: the
  object, its desktop, its mark, and the name and icon of each app, the AI chat included. Every
  text that named the computer or an app uses these words; what is left out keeps the computer's.
  The World Editor edits them, its checks warn about world texts that keep a replaced word, and a
  renamed mark also replaces the computer icon of Back to Work, Remote Work and the mail button.
- Reason: feedback; each new world should feel like its own place. Tied to the world, not the
  rendering style, because a player can switch styles in Settings.
- Impact on other modules / phases: the seven new story worlds use it. Pictures in the Help! pages
  still show a computer.

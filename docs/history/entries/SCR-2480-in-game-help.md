## SCR-2480: In-game help, with a setting and a dialog for each first

- Date / milestone: 2026-12-29
- Status: implemented
- Spec sections affected: 03 (settings, world progress), 05 (start popups), 06 (Settings → Game)
- Change: a new setting, Settings → Game → **Show in-game help** (`game.inGameHelp`, default on).
  With it on, the basic controls show at the start of every run, and a short dialog with a picture
  explains, once per run, the first task, collectible, EP, PP, Reputation change, social capital
  change and primary objective met. Each has the setting's switch. The clock waits under them,
  they open one at a time once no other window is up, and they never show under auto play.
  World progress no longer keeps `controlsSeen`. Replaces the once-per-world overlay of SCR-2410.
- Reason: human feedback.
- Impact on other modules / phases: none. An old `controlsSeen` in a progress file is ignored.

## SCR-1521: scenarios of a world share config files

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 04-world-format (setup, picture layout, endings)
- Change: days of a colleague or of an object task, minigame texts, pictures, ending headlines and
  ending lines may name the scenarios that use them, as bank entries already could (SCR-1520). A list
  of days may hold more than five entries, one per weekday and scenario. Topple & Co.'s two
  scenarios now share one setup, one picture layout and one endings file.
- Reason: human asked for less repeated config between the two scenarios.
- Impact on other modules / phases: setup, picture layout and endings schemas; loading and checking
  a world. What each scenario plays is unchanged.

## SCR-1500: The start popup waits for the office

- Date: 2026-12-23
- Status: implemented
- Spec sections affected: doc 05 (days and objectives)
- Change: the popup that starts a run or a day opens only once the 3D world is loaded and drawn (and,
  for a later or reloaded day, has faded in). From the start until it is closed the clock stands at
  9:00:00, the day's mail and meetings are not delivered, auto play presses nothing and no key or
  click reaches the game. Floor music plays as before.
- Reason: human request.
- Impact on other modules / phases: none for data.

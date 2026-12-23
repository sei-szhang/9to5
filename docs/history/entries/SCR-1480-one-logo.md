## SCR-1480: One logo for the game

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: doc 09 §3 and §8
- Change: the game has one logo, `src/ui/brand/logo.svg` (a white clock on a purple square), shown
  on the main menu, About, README, as the tab and home screen icon, as the company logo of the two
  test scenarios that have one, and on the computer desktop of a scenario without its own picture
  (before: the text "9to5"). The web build also publishes `apple-touch-icon.png` beside the page.
- Reason: human request. The only logo was the test scenarios' yellow one.
- Impact on other modules / phases: build (icons are put into the single file), no data format
  change.

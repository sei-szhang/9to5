## SCR-2160: Credits that scroll, as a game's do

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 06 §1 (About).
- Change: About's "AI credits" list is replaced by a **Credits** button. It opens a dialog whose
  credits climb by themselves, grouped by role: direction and design (the human, by name, as the
  human asked), programming and content, music song by song with its maker (the menu tracks and each
  world's audio bank), greeting voices with the elevenlabs.io link, playtesting, test data, fonts and
  libraries. Holding it stops it, it can be scrolled by hand, and with reduced motion it stands
  still.
- Reason: human request.
- Impact on other modules / phases: a world's music with a `credit` in its audio bank is listed with
  no further change.

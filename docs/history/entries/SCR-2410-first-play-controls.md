## SCR-2410: Basic controls at first play, and Help! for new players

- Date / milestone: 2026-12-28
- Status: implemented
- Spec sections affected: 03 (world progress), 05 (start popups), 06 (Settings → Controls)
- Change: the first time each world is played, an overlay shows the basic mouse or touch controls
  after the start popup. World progress gains `controlsSeen`. Settings → Controls shows the same
  picture for both. Help! pages are rewritten for new players (EP and PP spelled out, touch
  controls), and Help! and Manual pictures have a zoom button.
- Reason: feedback from the first outside player; human asked for the overlay in every world.
- Impact on other modules / phases: none. Older progress files have no `controlsSeen`, so each
  world shows the overlay once.

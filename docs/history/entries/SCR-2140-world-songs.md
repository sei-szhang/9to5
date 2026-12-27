## SCR-2140: Each story world ships its own song

- Date / milestone: 2026-12-27.
- Status: implemented-pending-spec
- Spec sections affected: none of the formats; the story world designs' music.
- Change: each story world plays its own song from its audio bank instead of a built-in menu track.
  Topple & Co. keeps its two songs for Ep. 1 and 2 and gets a third for Ep. 3, so it alone has music
  per scenario. The songs are credited to Claude.
- Reason: human liked the eight sample clips and asked for full songs in the worlds.
- Impact on other modules / phases: the world builder keeps `lib/audio/` and writes the audio bank.
  The single file grows by about 9 MB.

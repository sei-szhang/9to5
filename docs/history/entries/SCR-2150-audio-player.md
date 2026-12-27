## SCR-2150: The audio preview is a media player

- Date: 2026-12-27.
- Status: implemented; spec updated.
- Spec sections affected: doc 06 §5 (Audio preview).
- Change: the World Editor's Audio preview lists every sound in one panel, filtered by kind and
  search, and plays them from a second panel with a position slider, previous, play or pause, stop,
  next, repeat, shuffle, mute and volume. Each sound says where the world uses it. The menu's little
  player is hidden while the preview is open, instead of grayed out.
- Reason: the human asked for a more robust audio editor, laid out as a media player, now that
  there is much more media.
- Impact: editor only. No data format changes.

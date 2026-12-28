## SCR-2441: Reset everything gives a first run

- Date: 2026-12-28.
- Status: implemented.
- Spec sections affected: doc 03 (stored data), doc 06 §2.
- Change: Reset everything empties every store of the browser, not only the listed categories, and
  loads the game again from the welcome screen. The per-kind resets are unchanged.
- Reason: asked for by human: the first-play controls and the New marks did not come back.
- Impact: the storage port gains `clear()`.

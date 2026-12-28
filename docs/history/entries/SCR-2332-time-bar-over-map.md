## SCR-2332: The time bar stays unfaded under the map

- Date / milestone: 2026-12-27, human feedback
- Status: implemented-pending-spec
- Spec sections affected: 05 (clock)
- Change: while the map opened from the game is up, the time bar stands in front of its backdrop, as
  it looks when time is running. Windows that stop the clock still fade it.
- Reason: the map is the one window that does not stop time, and the faded bar said otherwise.
- Impact on other modules / phases: none.

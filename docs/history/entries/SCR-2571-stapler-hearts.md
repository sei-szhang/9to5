## SCR-2571: Stapler Timing's hearts and triangles swap meanings

- Date / milestone: 2027-01-02, feedback wave of 01-01
- Status: implemented
- Spec sections affected: doc 05 §7
- Change: triangles are the staples still to land and hearts are the misses left. The game ends when
  the last heart goes, instead of after a fixed number of presses.
- Reason: the human asked for a hit to take a triangle and a miss to take a heart.
- Impact: a level that can no longer be won ends at once, so presses left over earn no partial hits.

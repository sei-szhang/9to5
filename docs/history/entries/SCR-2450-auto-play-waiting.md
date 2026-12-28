## SCR-2450: auto play runs the clock while it waits

- **Date / milestone:** 2026-12-28
- **Status:** done
- **Spec sections affected:** autoplay
- **Change:** with nothing to do until a later time (including a meeting's start and 5:00 PM), auto
  play shows "Waiting" and the clock runs there in 2 seconds instead of jumping. Stopping it on the
  way leaves the clock where it got to. The clock stands still while a window is open or the page is
  hidden.
- **Reason:** human feedback: the player should have time to interrupt while time advances.
- **Impact:** live play only. Coworkers now set off and walk during the wait instead of appearing
  where the jump would have put them. The clock jumps after a finished meeting or leaving work are
  unchanged.

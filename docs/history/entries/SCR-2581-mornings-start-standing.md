## SCR-2581: A day starts standing

- Date: 2027-01-02.
- Status: implemented.
- Spec sections affected: 05 (the run).
- Change: a new day puts the player at the starting point standing still, and drops held keys, the
  mouse, the joystick and any walk ordered but not begun.
- Reason: human feedback: after a day that ended in mid walk, the player stood there in a walking
  pose.
- Impact: `Simulation.respawn` also resets the animation (teleports use it too);
  `CommandQueue.clear`.

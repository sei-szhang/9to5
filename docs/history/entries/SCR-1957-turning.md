## SCR-1957: Turning to someone happens once; strafing never turns

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 07, 08
- Change: the turn to what is used is drawn at once, while its dialog holds time, and nothing turns
  after the dialog closes. In first person, strafing and backing up never change the facing, also
  while coming to a stop.
- Reason: feedback (two bugs).
- Impact on other modules / phases: `Simulation.setPlayerFacing` also updates the snapshots.

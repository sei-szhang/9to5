## SCR-2593: Story world collectibles lie mostly by walls

- Date / milestone: 2027-01-01 wave, point 2
- Status: implemented
- Spec sections affected: doc 05 §12
- Change: human decision. In each of the eight story worlds about six of the eight collectibles lie within
  half a meter or so of a wall, on varied sides of the room, so that the camera must be turned. The
  Challenge and tutorial worlds are unchanged.
- Reason: they were too easy to spot in the middle of rooms.
- Impact on other modules / phases: `collectibles.json` and the world builders only; a test holds the share.

## SCR-2051: The world builder takes several floors, odd shapes and a choice without a meeting

- Date / milestone: 2026-12-27, The Millwheel Bakery
- Status: implemented
- Spec sections affected: none (tooling, `tools/worlds/kit.mjs`)
- Change: a room may say its `level`, and a world may bring its own `blueprint`. A scenario may lock
  floors (`floorLocks`) and ask its week's choice in a work talk on one day (`choice`). Object games
  are offered on the world's own days only.
- Reason: the Millwheel Bakery has three floors, round walls, three days and no meetings.
- Impact: Two Names on the Door builds unchanged.

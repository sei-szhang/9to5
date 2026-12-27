## SCR-2080: The Harbor Gazette is built

- Date / milestone: 2026-12-27, the fifth of the new story worlds.
- Status: implemented.
- Spec sections affected: none. Formats and rules are unchanged.
- Change: the shipped world `content/story/harbor-gazette/` (three weeks, three floors, a wedge-shaped
  newspaper building, the copy desk as its starting point, Noir style), written by
  `node tools/build-world.mjs harbor-gazette` from `tools/worlds/harbor-gazette/`.
- Reason: the approved story world designs.
- Impact: none on the app or on `tools/worlds/kit.mjs`. The building uses the polygon floor writer in
  `tools/worlds/millwheel-bakery/geometry.mjs`.

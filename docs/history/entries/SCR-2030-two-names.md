## SCR-2030: Two Names on the Door is built, from a world builder

- Date / milestone: 2026-12-27, the first of the seven new story worlds.
- Status: implemented.
- Spec sections affected: none. Formats and rules are unchanged.
- Change: the shipped world `content/story/two-names/` (three weeks, one floor, its own starting
  point). Its files are written by `node tools/build-world.mjs two-names` from
  `tools/worlds/two-names/`; the low-poly model writer moved to `tools/worlds/glb.mjs`, shared with
  `tools/make-game-props.mjs`.
- Reason: the approved story world designs. Writing a world once, as rooms, people and a day table,
  keeps its many files consistent and gives the next worlds a pattern.
- Impact: none on the app. Shared furniture models are copied from Topple & Co. at build time.

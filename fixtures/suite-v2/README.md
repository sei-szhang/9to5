# Building editor fixture handoff

This revision supersedes cases 02 and 11–13, including every scale and raster scenario. Replace earlier copies of these cases when importing the suite.

Use straight strokes for ordinary wall runs. Model sloped facades with straight segments, changes of direction with corners, and localized curved features with a single smooth arc. Repeated undulations along a wall are outside the fixture vocabulary.

Start with `floor-plan-notation-and-fixtures.md` for the notation and room semantics and `fixture-guide.md` for scoring the ten synthetic floor plans. Each PNG in `inputs/` has an editable SVG in `source/` and a matching ground-truth record in `expected/`.

Use `regression-controls/` to isolate failures on the compact synthetic floor. The five cases cover the baseline, removal of swing arcs, reduced scale, adjacent openings and a deliberately sealed doorway. Read the local guide and expected door midpoints. In every control, room 102 is a bathroom across its entire enclosure. The notation sheet in the main specification is a glyph catalog.

Check door endpoints and traversal as well as room counts. Report which synthetic fixture and object failed, and whether the discrepancy occurred during extraction or in the playable world.

**Contents:** [Full-floor extension](#full-floor-extension) ·
[Opening and room-size extension](#opening-and-room-size-extension) ·
[Stair and concourse extension](#stair-and-concourse-extension)

## Full-floor extension

Start with `full-floor-guide.md` for the eleven larger and scale-matched inputs, their expected counts and the suggested run order. The first three suites contain 26 raster test inputs.

## Opening and room-size extension

Use `room-opening-guide.md` for cases 14 through 22. Through case 22 the suite contains 35 raster test inputs.

## Stair and concourse extension

Use `stair-concourse-guide.md` for cases 23 through 28. This cumulative suite contains 41 synthetic raster test inputs.

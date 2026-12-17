/**
 * Instructions for any AI that writes a floorplan spec from real floor plans (SCR-028). Shown on
 * the Floor Plans screen and repeated in `docs/floorplan-spec/README.md`. Keep the two in step.
 */
export const AUTHORING_PROMPT = `You are writing a 9to5 floorplan spec: one JSON document that describes a building's floors for the 9to5 game.
Inputs: the floor plan images or PDFs, the JSON Schema "9to5-floorplan.v1.schema.json" and the example "example-two-floor.json".
Output: only the JSON document. It must validate against the schema ("format": "9to5-floorplan", "version": 1).

Coordinates
- Units are meters. One frame for all floors: origin at the building's top-left corner as drawn, x to the right, y down.
- Anything stacked between floors (stairs, elevators, shafts) has the same x, y on every floor.

Scale
- Calibrate from a drawn dimension or a scale bar, and cross-check with a second one. Check scans and photos for distortion.
- Record it in building.scale: method is "dimension", "scale-bar", "cad", "known-measurement" or "door-width". If only door widths were available, use "door-width" and set estimated to true.

What to list, per floor
- walls: wall centerlines as polylines ("exterior" or "interior", optional thicknessM). Keep a wall continuous across its doors.
- spaces: every walkable area as a polygon, not only rooms: kind "room", "corridor", "lobby" or "open". Room number in label, room name in name, optional type (office, conference, restroom, kitchen, stair, ...). restricted: true for badge-only rooms. Spaces must not overlap.
- connections: every door ("door", "double-door") and every open passage with no door ("opening"). at = center of the gap on the wall line; width = clear width in meters; connects = the ids of the two spaces it joins, or "outside".
- obstacles (column, shaft, fixture, other) and voids (areas open to the floor below) as polygons; pois (restroom, water, printer, ...) as points.

Building-wide
- connectors: each stair or elevator, one stop per floor, placed at the landing inside a space.
- starts: at least one start point inside a space.
- uncertain: a list of anything you are not sure about, in plain words.

Rules
- Every id is unique across the file. Never use the id "outside".
- A door must sit on a wall and touch both spaces it connects.
- Every space should be reachable from a start through connections and stairs.

When 9to5 reports problems, each line names the floor and the element ids. Fix each one and return the full corrected JSON only.`;

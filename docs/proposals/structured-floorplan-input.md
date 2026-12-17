# Proposal: structured floor-plan input (replaces the image parser)

Status: **proposed, revision 2, for the human's review**. No code changes yet. Becomes SCR-028
once approved. Revision 2 folds in the human's design review (meters only, explicit navigation,
image-free tests).

## Why

Tuning the offline image parser costs far more than it returns. The human shares the real plans
with another AI (ChatGPT), which cannot be done with Claude. So parsing moves **upstream**: ChatGPT
reads the plans and writes a `9to5-floorplan` JSON file in meters. 9to5 validates it, compiles it
deterministically into the internal `BuildingSpec`, and can play it from the JSON alone. Claude
builds the schema, compiler and editor from the format contract and synthetic examples, never from
the real plans.

## 1. Format: `9to5-floorplan` v1 (JSON, meters only)

`BuildingSpec` stays the internal, persisted format (unchanged shape). The public file is smaller
and carries no parser-only fields (image hash, OCR texts, confidence, host-wall ids, angles).

- **Units and frame.** Meters only. One building frame shared by all floors: origin at a building
  corner the author picks, x to the right and y down as the plan is drawn, so a stair at (30, 12)
  on floor 1 is directly above the one at (30, 12) on floor 2. The same geometry compiles the same
  way whether it was traced from a scan, read from a PDF or CAD file, or typed by hand.
- **Scale record.** `building.scale = { method, estimated, notes }`, method one of `dimension`,
  `scale-bar`, `cad`, `known-measurement`, `door-width`. The guide asks for a second measurement as
  a cross-check and a distortion check on scans or photos. `door-width` sets `estimated: true`,
  which the editor shows as a review item. A source with no usable reference needs one known
  measurement.
- **Geometry.** Per floor: `walls` (polylines, exterior/interior), `obstacles` (columns, shafts),
  `voids` (open to below; not walkable), `pois`.
- **Navigation, explicit.** `spaces` covers every walkable area: rooms and also corridors, lobbies
  and open areas (`kind: room | corridor | lobby | open`, polygon, label, name, type, restricted).
  `connections` lists every way between spaces: `{ id, kind: door | double-door | opening, at,
width, connects: [spaceA, spaceB | "outside"], restricted }`. Open passages are connections too.
- **Vertical links.** `connectors` (stairs, elevators) with one stop per floor placed at the real
  landing, inside a walkable space.
- **Starts.** `starts: [{ floor, at, name }]`.
- Published as a JSON Schema file generated from the zod schema.

## 2. Validation: connectivity is checked against geometry

One checker for the loader, the editor and tests. Each issue has a code and points at the element,
so the editor can jump to it.

- **Errors:** schema shape; duplicate or dangling ids; bad polygons; a connection that does not lie
  on a wall gap or space boundary, or whose `connects` names a space it does not touch; a connector
  stop outside every walkable space; a start outside every walkable space; no start.
- **Warnings:** a space with no connection (kept as a valid room); a space not reachable from any
  start, using the connection graph plus stairs (a start in such a space is flagged, not moved);
  ambiguous connection placement (touches three or more spaces); overlapping spaces; duplicate
  labels; `scale.estimated`; door width outside 0.7–2.0 m.
- This replaces SCR-025's "a room with no door becomes solid": rooms are kept, and reachability is
  reported instead of hidden.

## 3. Authoring guide for ChatGPT (`docs/floorplan-authoring-guide.md`)

What the file is for; the building frame and axes; scale calibration (dimensions or scale bar,
second measurement, distortion check, `estimated`); order of work (frame and scale → walls → spaces
→ connections → stairs at landings → starts); conventions (double doors, open passages, voids,
columns); a worked two-floor example; common mistakes; a self-check list matching section 2; and a
copy-paste prompt asking for JSON only.

## 4. Editor changes

1. **Open floor-plan file**; **issues panel** that jumps to each issue.
2. **Optional image underlay per floor**, with its own image-to-plan transform: match two points to
   place, rotate and uniformly scale the image; a third point reports the fit error. Moving the
   underlay **never changes the geometry**.
3. **Rescale geometry** is a separate, deliberate, undoable command: pick two points, enter the
   measured distance, and every floor scales about the origin.
4. **Edit tools**: walls and vertices; spaces (draw, reshape, label, kind); connections (click a
   boundary to add, drag, set width/kind/`connects`); stairs and starts reuse the Link and Start steps.
5. **Export floor-plan JSON** (round trip back to ChatGPT) and **Save and play**.

## 5. The image importer

Parsing is now upstream, so the importer, its OCR worker and Tesseract leave the default build in
the last phase (the code stays in git history). That also cuts the single-file build size.

## 6. Tests

- **Retire** the 41-case image-parser suite (`fixtures/suite-v2`, its ratchet test and baseline)
  from active tests and CI gates. It measures image extraction, which is no longer the app's job.
- New suite of small hand-checked JSON fixtures: schema validation, compilation, editor export and
  reimport, in-game navigation.
- **First acceptance test (image-free):** a synthetic two-floor file with a main corridor, an open
  passage, a few doors and a stair. It must compile; geometry must survive an export/reimport round
  trip; the player must start in a room, pass through the opening into the corridor and reach
  floor 2 by the stairs (via the sim). A copy with one deliberately wrong `connects` must produce
  exactly that connection's issue code.

## 7. Spec and module impact (SCR-028)

- **Docs:** 01 (import requirements), 02 §3 (modules), 03 (new format beside `BuildingSpec`),
  05 (importer retired), 06 (editor flow), 07 §1 and 08 §8 (SCR-025 replaced), 10 and 12
  (test sets), 14 (authoring guide).
- **Modules:** new `plan` module (`plan → core`, DOM-free): schema, compiler, validator, and
  `BuildingSpec` → floor-plan exporter. `editor → plan`; the `editor → importer` edge goes away.
  `world` drops the solid-room rule; `sim`, `render`, `game` are otherwise unchanged.

## 8. Phases and rough size

| Phase | Delivers                                                                                                     | Size    |
| ----- | ------------------------------------------------------------------------------------------------------------ | ------- |
| A     | `plan` module, JSON Schema, two-floor fixture and acceptance test, "Open file → Play"; suite retired from CI | 1–2 PRs |
| B     | Authoring guide with the worked example                                                                      | 1 PR    |
| C     | Editor: open file, issues panel, underlay with 2+1 point alignment, rescale, export                          | 1 PR    |
| D     | Editor edit tools (walls, spaces, connections)                                                               | 1–2 PRs |
| E     | Importer and Tesseract removed from the build                                                                | 1 PR    |

After phase A the human can play a building straight from a ChatGPT file.

## Open question for the human

Origin and axes: building corner with y down as drawn (proposed), or y up (CAD convention)?

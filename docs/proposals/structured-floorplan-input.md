# Proposal: structured floor-plan input (replaces the image parser as the main path)

Status: **proposed, for the human's review**. No code changes yet. Becomes SCR-028 once approved.

## Why

Tuning the offline image parser costs far more than it returns. The human already has another
AI that can read real plans. So 9to5 should take a **structured file** describing every floor,
with a published schema, an authoring guide for that AI, and an editor to fix what it gets wrong.
Parsing moves out of the app; the app spends its effort on the game.

## 1. Input format: `9to5-floorplan` v1 (JSON)

A small authoring format, separate from `BuildingSpec`. `BuildingSpec` stays the internal,
persisted format; a deterministic **compiler** turns a floor-plan file into a `BuildingSpec`.
Reason: `BuildingSpec` carries parser-only fields (image hash, OCR texts, confidence, origin,
scale estimate, host-wall ids, wall angles) that an AI should not have to invent.

```jsonc
{
  "format": "9to5-floorplan", "version": 1,
  "building": { "name": "HQ", "units": "px", "metersPerUnit": 0.025 },
  "floors": [{
    "id": "f1", "name": "Floor 1", "level": 1,
    "image": { "file": "floor1.png", "width": 2400, "height": 1600 },   // optional underlay
    "walls":  [{ "id": "w1", "points": [[100,100],[900,100],[900,600]], "kind": "exterior" }],
    "doors":  [{ "id": "d1", "at": [400,100], "width": 36, "kind": "single",
                 "connects": ["r101", "corridor"], "restricted": false }],
    "rooms":  [{ "id": "r101", "label": "101", "name": "Office", "type": "office",
                 "polygon": [[100,100],[400,100],[400,300],[100,300]], "restricted": false }],
    "areas":  [{ "id": "corridor", "kind": "open", "polygon": [[...]] }],   // corridors, lobbies
    "obstacles": [{ "kind": "column", "polygon": [[...]] }],
    "pois":   [{ "kind": "computer", "at": [150,150], "room": "r101" }],
    "voids":  [{ "label": "Open to below", "polygon": [[...]] }]
  }],
  "connectors": [{ "id": "s1", "kind": "stairs", "name": "Stair A",
                   "stops": [{ "floor": "f1", "at": [880,580] }, { "floor": "f2", "at": [880,580] }] }],
  "starts": [{ "floor": "f1", "at": [500,400], "name": "Lobby" }]
}
```

- Coordinates are in **image pixels** by default (`units: "px"`), so the file lines up with the
  real plan without any alignment step and the AI can read positions straight off the image.
  `units: "m"` is also accepted.
- Walls are polylines; doors are a center plus width on a wall (the compiler finds the host wall
  and cuts the gap, reusing the D-070 door repair). `connects` names the two spaces a door joins.
- `restricted` on a door or room replaces separate restricted areas for the common case.
- Shipped as a JSON Schema file (`schema/9to5-floorplan.v1.json`, generated from the zod schema)
  so the AI and other tools can validate against it.

## 2. Validation (one checker, used by the loader, the editor and tests)

Errors block play; warnings are listed. Each issue points at the element so the editor can zoom to it.

- **Errors:** schema shape; duplicate or dangling ids; self-intersecting or zero-area polygons;
  door not on a wall (within ½ door width); door `connects` a space it does not touch; connector
  with fewer than two floors; start point outside every walkable space; no start point.
- **Warnings:** room with no door (it becomes solid, SCR-025); space not reachable from a start;
  overlapping rooms; duplicate labels on a floor; door width outside 0.7–2.0 m (likely wrong scale);
  wall gaps under one person width.

## 3. Authoring guide for the AI (`docs/floorplan-authoring-guide.md`)

Outline: what the file is for; coordinate system and scale (measure one door leaf); order of work
(scale → walls → doors → rooms and open areas → stairs/elevators → starts); conventions (one door
per opening, double doors, openings without leaves, voids, columns); a worked example (small plan
image plus its full JSON); common mistakes; a self-check list matching section 2; and a copy-paste
prompt that asks for JSON only. The 41-case suite's notation notes (doc 04, SCR-024) fold in here.

## 4. Editor changes

1. **Open floor-plan file** (JSON, optionally with the plan images) next to the current entry points.
2. **Issues panel** from the validator; click an issue to zoom to it.
3. **Underlay**: the real plan per floor, opacity slider; two-point alignment only if units differ.
4. **Edit tools**: move/add/delete wall vertices and walls; click a wall to add a door, drag to move,
   set width/kind/restricted; draw or reshape room polygons; edit labels, names, types. Stair links
   and start points reuse today's Link and Start steps.
5. **Export floor-plan JSON** (round trip, so the human can hand it back to the AI) and **Save and play**.

## 5. The image importer

**Recommended: freeze it.** Keep the code, stop tuning, move it behind an "Rough draft from image
(experimental)" button that outputs a floor-plan file for the editor. Tesseract and the importer load
only when that button is used. Removing it entirely later is a one-PR follow-up and would cut the
single-file build size substantially.

## 6. Tests: reuse the 41-case suite

- The suite's `expected/*.json` (room seeds, door jambs, `connects`) become **authoring benchmarks**:
  ask the AI for floor-plan files from the suite images, then score them with the existing suite
  scorer (room seeds inside the right polygons, doors and `connects` found). This measures the guide.
- A few hand-checked suite cases are converted to floor-plan files and kept as golden compiler tests.
- The importer ratchet (`baseline.json`) stops blocking CI once the importer is frozen.

## 7. Spec and module impact (SCR-028)

- **Docs:** 01 (import requirements), 02 §3 (modules), 03 (new format beside `BuildingSpec`),
  05 (importer becomes optional), 06 (editor flow), 10 and 12 (validation sets), 14 (authoring guide).
- **Modules:** new `plan` module (`plan → core`, DOM-free): schema, compiler, validator,
  `BuildingSpec` → floor-plan exporter. `editor → plan`; `editor → importer` becomes a lazy, optional
  edge. `world`, `sim`, `render`, `game` are unchanged. `BuildingSpec` shape is unchanged.

## 8. Phases and rough size

| Phase | Delivers                                                                                                             | Size       |
| ----- | -------------------------------------------------------------------------------------------------------------------- | ---------- |
| A     | `plan` module: schema + JSON Schema, compiler, validator, example file; "Open floor-plan file → Play" with no editor | 1–2 PRs    |
| B     | Authoring guide + worked example; score the AI on ~5 suite cases                                                     | 1 PR       |
| C     | Editor: open file, issues panel, underlay, export JSON                                                               | 1 PR       |
| D     | Editor edit tools (walls, doors, room polygons, labels)                                                              | 1–2 PRs    |
| E     | Freeze importer behind the rough-draft button; suite ratchet non-blocking                                            | 1 small PR |

After phase A the human can already play a building from an AI-made file; B–D make fixing it quick.

## Open questions for the human

1. Separate authoring format plus compiler (recommended) or publish `BuildingSpec` itself?
2. Freeze the importer (recommended) or remove it now?
3. Pixel coordinates by default (recommended) or meters?

# 9to5 floorplan authoring handoff

This package defines the revised v1 floorplan contract. Use the schema, synthetic example, and authoring instructions together. Keep the format identifier `9to5-floorplan` and version `1`.

## Package contents

| File | Purpose |
| --- | --- |
| `9to5-floorplan.v1.schema.json` | Revised JSON Schema for import and authoring. |
| `schema-example.json` | Minimal synthetic schema example. It uses every kind and type value of the schema at least once: stairs in a stairwell, an elevator car with an elevator door, a restricted room, an exterior door, an opening, a void and aligned cross-floor stops. |
| `9to5-floorplan-handoff.md` | Replacement instructions and implementation requirements. |

## Data boundary and workflow

**The implementation handoff uses only synthetic data.** The attached example uses fictional geometry, names, and space identifiers. Use this example or new synthetic fixtures when developing and testing the schema, importer, validator, access logic, and rendering.

A separate authoring assistant receives the real source plans and generates building JSON for the user. The user imports that JSON into their local copy of 9to5. Claude does not receive the source plans, the generated building JSON, or excerpts, screenshots, identifiers, dimensions, or issue reports that reveal real layout details. The instructions below are for the separate authoring assistant. This section is part of the implementation handoff so the two roles stay clear.

## AI instructions

Use the following text with the source plans, the revised schema and example, and any confirmed corrections. If revising an existing building, also provide its latest JSON.

### Deliverable and precedence

Write one complete JSON document for the 9to5 game. Use `"format": "9to5-floorplan"` and `"version": 1`. Return only the full JSON. Validate it against the supplied schema.

Use confirmed corrections to interpret ambiguous or erroneous parts of the drawing. Preserve stable IDs and unrelated geometry when revising an existing file. If an ID changes, update every reference to it. Record a confirmed or inferred interpretation in the affected element’s `note`. Use `uncertain` for unresolved building-wide questions. If evidence is missing, describe the assumption and its limits. Do not invent room numbers, floors, stairs, or doors to clear a validator message.

### Coordinates and scale

Use meters in one shared building coordinate frame. Place the origin at the building’s top-left as drawn, with x increasing right and y increasing down. Register the floors using repeated structural landmarks. Place vertically stacked features at matching x and y coordinates. Model stops at the actual landings, including an offset where the source shows a stair landing shifts between floors.

Calibrate from CAD, a drawn dimension, a scale bar, or a known measurement, and cross-check with an independent reference when available. Inspect scan proportions and record any material registration or scale uncertainty. In `building.scale`, use the supported method and document the basis in `notes`. When measurements from a single room provide a provisional calibration, use `known-measurement` and keep `estimated: true` until independently checked. If door widths are the only reference, use `door-width` with `estimated: true`. Apply scale consistently across all registered floors.

### Walls, spaces, and openings

- Trace the actual interior profile. Where two drawn strokes represent one wall or enclose a non-walkable perimeter band, preserve the inner outline and represent one effective boundary. Keep recesses, curves, stepped returns, and trapezoidal profiles. Omit the closed gap between strokes as a walkable space.
- Draw explicit wall centerlines as `exterior` or `interior` polylines. Keep a wall continuous across its doors so the importer can cut the opening. Door leaves and swing arcs identify thresholds. Preserve the underlying wall’s alignment. A dashed line may be a physical wall. A colored security line may overlay a physical wall or mark only an access zone. Interpret it from the surrounding linework and any confirmed corrections.
- Model all walkable areas as non-overlapping `room`, `corridor`, `lobby`, or `open` polygons. Give each physical foyer or landing its own space when the plan shows one. Merge meaningless slivers created by tracing offsets or subdivision. Where multiple polygons represent a continuous open area, use wall-free `opening` connections across their shared seams.
- Model each actual threshold as `door`, `double-door`, `elevator-door`, or `opening` according to the source. Use `elevator-door` for the door of an elevator car: it connects the car and the foyer or corridor on the same floor (never `outside`), exactly one of the two spaces holds an elevator connector stop, and it lies on a modeled wall like any door. Use `door` or `double-door` for every other door, including the foyer doors. Set `at` to the threshold center and `width` to the positive clear width in meters. A door lies on a modeled wall. A wall-free opening lies on the shared boundary of the spaces it connects. Each threshold should touch exactly its intended pair within the importer's boundary tolerance. If an extra space touches it, correct the subdivision or recheck the source threshold.
- Use `"outside"` as the second endpoint of a door that opens directly outdoors. An exterior stair court does not need an indoor corridor polygon. Use a physical obstacle for a column, shaft, or fixture, and a void for an area open to the floor below. A map icon that indicates a location or capability is a POI. Add an obstacle for the icon only when the drawing independently depicts a physical obstruction.

### IDs, names, and security

- Every ID is unique throughout the document and starts with `fb-` or `f#-`, where `#` is the floor number. Floor elements use their owning floor’s prefix. Use the first served floor’s prefix for a cross-floor connector. Use a stable, prefixed building ID. Reserve `outside` for exterior connection endpoints.
- Every space has a readable `name` that is unique on its floor, ignoring case and extra whitespace. Put every numbered space’s room number in its visible `name` as well as its `label`. For example, use `Workshop X-742` with the fictional label `X-742`. For spaces with multiple printed numbers, include all the displayed identifiers. Use location-specific names for split corridors. Keep descriptive names when a room number is unavailable.
- Mark badge-only rooms and circulation spaces with `restricted: true`. 9to5 derives a door’s secure status from its connected spaces. If either connected space is restricted, the door is secure. Store security on spaces. Use a door’s `note` to record source evidence or the author’s interpretation of an ambiguous threshold.

### Connectors and starts

Define a connector for each stair or elevator that links at least two modeled floors. Give it one stop on each served floor, inside the modeled landing or elevator car. Reference each floor by its exact ID. With only one modeled floor, trace the local stair or elevator and optionally mark its capability with a POI. Add a cross-floor connector after a second served floor is modeled. Model each stair as a space of type "stair" (the stairwell) and put each stop inside it, on the landing next to its door. The game draws the treads and the up or down badge from the stop, so do not model steps as obstacles.

Provide at least one start inside a walkable space. Check that every intended walkable space is reachable in the topology, including paths through secure doors under authorized access. Keep this check separate from gameplay access for an unauthorized player.

### Validation and revision

Check schema conformance, global ID uniqueness, local reference resolution, per-floor display-name uniqueness, room numbers in names, valid non-overlapping polygons, threshold alignment and reachability. Check that stairs and lifts land in the expected spaces. Investigate missing access rather than adding a door through solid linework.

Compare the generated geometry against each source drawing. When available, review both the JSON viewer and gameplay. Inspect wall-free openings, solid walls at corridor seams, exits, security transitions, and stacked landings. If a wall is present in the spec but missing during play, check the runtime import or mesh generation before editing the source geometry. When 9to5 reports a problem, use the floor and element IDs to revise the affected geometry or data. Return the complete corrected JSON.

## Implementation details for Claude

### Schema and semantic validation

The revised JSON Schema requires a nonblank space name, floor-prefixed IDs and references, a positive connection width, distinct entries in each connection’s endpoint list, at least one start, and at least two connector stops. It keeps the existing object fields. There is no new per-door access field.

Implement checks that compare values across objects in the importer or existing floorplan validator. JSON Schema alone does not enforce these relationships:

- Check global ID uniqueness, floor ownership prefixes, floor references, and same-floor space references. Accept the literal `outside` only as a connection endpoint. Reject a connection whose two endpoints are both exterior.
- Normalize space names for case and whitespace when checking uniqueness per floor. Check that each room number from a numbered label appears in the visible name as an identifier, so `341` does not match `3410`. Accept letter suffixes and grouped labels.
- Validate polygon geometry, overlap, positive dimensions, and start and stop placement. Require connector stops on distinct floors with at most one stop per floor. Check matching coordinates where the source specifies a stacked same-position feature.
- Validate that a door is centered on its supporting wall and touches exactly its declared spaces, or its indoor space and the exterior boundary. A wall-free opening should meet the intended shared boundary without requiring a wall. Reuse the existing geometric tolerance and report the relevant floor, connection, and space IDs when a third space is detected.
- Check topological reachability with authorized access. Evaluate gameplay access separately against the derived secure status.

### Security and rendering

Resolve each door’s connected space IDs on its own floor. Treat the door as secure if either connected space has `restricted: true`. The `outside` endpoint adds no restriction. Use 9to5’s existing authorization behavior for secure doors. Notes are authoring context and do not participate in access decisions.

Render full-height walls from explicit wall geometry, including at adjacent corridor seams. Cut the local passage for doors on a wall. A wall-free opening should not acquire a header merely because two space polygons touch. Keep preview markers for POIs and connector stops separate from solid gameplay objects. A printer POI indicates a location or capability. A separately modeled fixture or obstacle provides physical geometry.

### Regression cases

| Fixture | Check |
| --- | --- |
| Schema example, Floor 1 and 2 stairwell | The stairs stop lies in a room of type `stair` on both floors. The game draws the treads and the up or down badge there. |
| Schema example, elevator car | The `elevator-door` connects the car to the corridor. The car stops align across floors. |
| Schema example, Floor 1 storage door | The door is secure solely because it connects a restricted space. Compare with the ordinary doors. |
| Schema example, Floor 1 lobby exit | The double door leads to `outside`. |
| Schema example, Floor 2 open workspace | The opening into the corridor has no wall or overhead header. |
| Schema example, Floor 2 void | The area above the Floor 1 copy room is a void, with no walkable polygon inside it. |
| Schema example, POIs | A POI is shown as a marker without creating a collision object. |

Keep implementation scoped to the floorplan schema, validator, secure-door derivation, and rendering checks described here. For additional regression tests, create synthetic fixtures that reproduce the relevant geometry or access rule.

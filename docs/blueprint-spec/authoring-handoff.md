# 9to5 blueprint authoring handoff

This package defines the blueprint contract. Use the schema, synthetic example, and authoring instructions together. Keep the format identifier `9to5-blueprint` and the version the schema names.

**Contents:** [Package contents](#package-contents) ·
[Data boundary and workflow](#data-boundary-and-workflow) · [AI instructions](#ai-instructions) ·
[Implementation details](#implementation-details)

## Package contents

| File | Purpose |
| --- | --- |
| `9to5-blueprint.v3.schema.json` | JSON Schema (v2) for import and authoring. |
| `schema-example.json` | Minimal synthetic schema example. It uses every kind and type value of the schema at least once: stairs in a stairwell, an elevator car with an elevator door, an exterior door, an opening, a void and aligned cross-floor stops. |
| `authoring-handoff.md` | Instructions and implementation requirements (this file). |

## Data boundary and workflow

**Implementation uses only synthetic data.** The attached example uses fictional geometry, names, and space identifiers. Use this example or new synthetic fixtures when developing and testing the schema, importer, validator, access logic, and rendering.

A separate authoring assistant receives the real source plans and generates building JSON for the user. The user imports that JSON into their local copy of 9to5. The AI that builds the game does not receive the source plans, the generated building JSON, or excerpts, screenshots, identifiers, dimensions, or issue reports that reveal real layout details. The instructions below are for the separate authoring assistant. This section is part of the implementation handoff so the two roles stay clear.

## AI instructions

The instructions an authoring assistant gets are the ones 9to5 copies from **Create from AI**
(`src/app/worlds/ai-prompts.ts`, SCR-380), used with the schema, the example and the source plans.

## Implementation details

### Schema and semantic validation

The revised JSON Schema requires a `simplename`, a nonblank `label` on every floor and space, floor-prefixed IDs and references, a positive connection width, distinct entries in each connection’s endpoint list, at least one start, and at least two connector stops. It keeps the existing object fields. There is no new per-door access field.

Implement checks that compare values across objects in the importer or existing blueprint validator. JSON Schema alone does not enforce these relationships:

- Check global ID uniqueness, floor ownership prefixes, floor references, and same-floor space references. Accept the literal `outside` only as a connection endpoint. Reject a connection whose two endpoints are both exterior.
- A space has a `label` (its number, else what it is called) and may add a `description` that does not repeat it. Both are in title case. Normalize case and whitespace when checking that no two spaces of a floor share both.
- Validate polygon geometry, overlap, positive dimensions, and start and stop placement. Require connector stops on distinct floors with at most one stop per floor. Check matching coordinates where the source specifies a stacked same-position feature.
- Validate that a door is centered on its supporting wall and touches exactly its declared spaces, or its indoor space and the exterior boundary. A wall-free opening should meet the intended shared boundary without requiring a wall. Reuse the existing geometric tolerance and report the relevant floor, connection, and space IDs when a third space is detected.
- Check topological reachability with every door open. Locks belong to the world's Access file and are checked with the world.

### Rendering

Render full-height walls from explicit wall geometry, including at adjacent corridor seams. Cut the local passage for doors on a wall. A wall-free opening should not acquire a header merely because two space polygons touch. Keep preview markers for POIs and connector stops separate from solid gameplay objects. A printer POI indicates a location or capability. A separately modeled fixture or obstacle provides physical geometry.

### Regression cases

| Fixture | Check |
| --- | --- |
| Schema example, Floor 1 and 2 stairwell | The stairs stop lies in a room of type `stair` on both floors. The game draws the treads and the up or down badge there. |
| Schema example, elevator car | The `elevator-door` connects the car to the corridor. The car stops align across floors. |
| Schema example, Floor 1 lobby exit | The double door leads to `outside`. |
| Schema example, Floor 2 open workspace | The opening into the corridor has no wall or overhead header. |
| Schema example, Floor 2 void | The area above the Floor 1 copy room is a void, with no walkable polygon inside it. |
| Schema example, POIs | A POI is shown as a marker without creating a collision object. |

Keep implementation scoped to the blueprint schema, validator, and rendering checks described here. For additional regression tests, create synthetic fixtures that reproduce the relevant geometry or access rule.

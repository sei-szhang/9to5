# Floorplan spec

A **floorplan spec** is the JSON file 9to5 builds a playable building from (`9to5-floorplan`
v1, SCR-028). Any AI that can read floor plans can write one; 9to5 checks it, lists problems,
and plays it. Real plans and specs derived from them stay local: only synthetic fixtures go into
this repo.

| File                                                             | What                                                                                                                                                                                                                     |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`9to5-floorplan.v1.schema.json`](9to5-floorplan.v1.schema.json) | JSON Schema (generated from `src/plan/schema.ts`; `UPDATE_SCHEMA=1 npx vitest run --project unit test/plan` regenerates it, CI checks it is current)                                                                     |
| [`schema-example.json`](schema-example.json)                     | Schema example: a minimal valid plan that uses every kind and type value of the schema at least once (two floors, a stairwell with stairs, an elevator car, a restricted room, a void; also the acceptance test fixture) |
| [`authoring-handoff.md`](authoring-handoff.md)                   | Revised v1 contract (2026-12-18): authoring rules for the AI and the cross-object checks 9to5 enforces (prefixed IDs, names, secure doors from restricted spaces)                                                        |
| [`../scenario-folders.md`](../scenario-folders.md)               | Where a floorplan spec goes: one folder per scenario with a `scenario.json` metadata file (SCR-041)                                                                                                                      |
| [`../../src/plan/authoring.ts`](../../src/plan/authoring.ts)     | The instructions for the AI (`AUTHORING_PROMPT`), also shown and copyable on the Floor Plans screen                                                                                                                      |

## Workflow

1. Give the AI the floor plans, the schema, the example and the instructions.
2. In 9to5 open **Floor Plans** and open or paste the spec it returns.
3. If there are problems, **Copy problem list** and paste it back to the AI; load the corrected spec.
4. With no errors, **Play** or **Free Play**. Keep the final spec in Git; it is the source of truth.

## Format in short

IDs start with `fb-` or `f<n>-` (the owning floor's prefix); every space has a name unique on
its floor, and a door is secure when a space it connects is `restricted`. Meters, one frame for all floors (origin at the top-left building corner, x right, y down).
Per floor: `walls` (polylines), `spaces` (every walkable area: room, corridor, lobby, open),
`connections` (door, double-door, elevator-door, opening; `at`, `width`, the two spaces it `connects` or
`outside`), `obstacles`, `voids`, `pois`. Building-wide: `scale` (method, estimated),
`connectors` (stairs and elevators, one stop per floor at the landing), `starts`, `uncertain`.
Problem codes and the validator are described in [`src/plan/README.md`](../../src/plan/README.md).

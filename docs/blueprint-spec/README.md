# Blueprint spec

A **blueprint** is the JSON file 9to5 builds a playable building from (`9to5-blueprint`
v2). Any AI that can read floor plans can write one; 9to5 checks it, lists problems,
and plays it. Real plans and specs derived from them stay local: only synthetic fixtures go into
this repo.

| File                                                                             | What                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`9to5-blueprint.v2.schema.json`](9to5-blueprint.v2.schema.json)                 | JSON Schema (generated from `src/plan/schema.ts`; `UPDATE_SCHEMA=1 npx vitest run --project unit test/plan` regenerates it, CI checks it is current)                                                  |
| [`schema-example.json`](schema-example.json)                                     | Schema example: a minimal valid plan that uses every kind and type value of the schema at least once (two floors, a stairwell with stairs, an elevator car, a void; also the acceptance test fixture) |
| [`authoring-handoff.md`](authoring-handoff.md)                                   | Contract: authoring rules for the AI and the cross-object checks 9to5 enforces (prefixed IDs, names)                                                                                                  |
| [`../04-scenario-format.md`](../spec/04-scenario-format.md)                      | Where a blueprint goes: one folder per scenario with a `.scnr` package file                                                                                                                           |
| [`../../src/app/scenarios/ai-prompts.ts`](../../src/app/scenarios/ai-prompts.ts) | The instructions for the AI, copied from Create from AI                                                                                                                                               |

## Workflow

1. Give the AI the floor plans, the schema, the example and the instructions (Create from AI packs them).
2. In the Scenario Editor, paste the result into the Blueprint tab and Validate.
3. If there are problems, **Copy problem list**, paste it back to the AI and load the corrected file.
4. With no errors, **Test in Play** from the **Test** tab. Keep the final file; it is the source of truth.

## Format in short

IDs start with `fb-` or `f<n>-` (the owning floor's prefix); every space has a name unique on
its floor. Locks are not in the blueprint: a scenario's Access file has them. Meters, one frame for all floors (origin at the top-left building corner, x right, y down).
Per floor: `walls` (polylines), `spaces` (every walkable area: room, corridor, lobby, open),
`connections` (door, double-door, window-door, elevator-door, opening; `at`, `width`, the two spaces it `connects` or
`outside`), `obstacles`, `voids`, `pois`. Building-wide: `scale` (method, estimated),
`connectors` (stairs and elevators, one stop per floor at the landing), `starts`, `uncertain`.
Problem codes and the validator are described in [`src/plan/README.md`](../../src/plan/README.md).

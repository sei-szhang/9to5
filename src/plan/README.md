# plan

Structured floor-plan input (SCR-028, `docs/proposals/structured-floorplan-input.md`): the
`9to5-floorplan` v1 JSON format, its validator and the compiler into `BuildingSpec`. Pure and
DOM-free. Area: **Editor** (shared with Shell).

- **Public API** (`index.ts`): `floorPlanSchema` / `FloorPlan`; `validateFloorPlanText(text)` and
  `validateFloorPlan(json)` → `{ plan?, problems, playable }`; `formatProblem`,
  `formatProblemList` (the text the human pastes back to the authoring AI);
  `compileFloorPlan(plan, { now, appVersion })` → `BuildingSpec`; `serializeFloorPlan`.
- **Imports**: `core` only.
- **Format**: meters, building frame (origin at a corner, x right, y down). Compiled at
  1 px = 1 cm with a 2 m margin (`translateM = [-2, -2]`, so plan meters = file meters). Walls
  stay closed across doors; the game carves doors into their host walls.
- **Revised contract** (SCR-030, `validate-contract.ts`): ID prefixes, names, room numbers,
  overlaps, elevator stacks, exits, gameplay access; `isSecureConnection` derives secure doors,
  which compile to `DoorSpec.secure`, and car doors get `DoorSpec.elevatorId`.
- **Problem codes** are stable kebab-case (`connection-space-mismatch`, `space-no-connection`,
  …); `build-*` codes come from `checkBuildingInvariants` on the compiled spec.
- **Tests**: `npx vitest run --project unit test/plan` on `docs/floorplan-spec/example-two-floor.json`
  (the handoff example, kept as delivered; acceptance: no problems, lossless round trip, valid spec, walk room → corridor → stairs → floor 2,
  wrong `connects` → one error). Regenerate the fixture only through `serializeFloorPlan`.

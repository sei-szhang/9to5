# core

Shared foundation (doc 02 §3, doc 03). Every module may import it; it imports nothing else.

- **Public API** (`index.ts`): `Result`; app and importer config (`APP_CONFIG`,
  `BUILDING_DEFAULTS`, `ImporterConfig`); **schemas** (`schema/`: `BuildingSpec` and its
  element types, `ImportProfile`, settings, `SaveGame`, export files, migrations,
  `checkBuildingInvariants`, `parseBuilding`); geometry (`Vec2`, polygons, segments,
  `pixelToPlan`); grids (`FlagGrid`, `CellFlag`, `BLOCKED_MASK`); A* (`path/`); seeded `Rng`;
  `EventBus` and `CoreEvents`; `Logger`; **port interfaces** (`ports/`: clock, storage, LLM,
  files, blueprint folder, code runner, grader, text recognizer).
- **Owns**: every persisted data format. A change to `schema/` that alters what is stored is an
  SCR, and usually needs a migration in `schema/migrations.ts`.
- **Must not**: touch the DOM, Three.js, Preact or workers.
- **Tests**: `npx vitest run --project unit src/core`; A* is also checked against
  `test/helpers/reference-astar.ts`; perf in `test/perf/astar.perf.test.ts`.
- **Gotchas**: plan coordinates are meters (x east, z south); spec geometry is image pixels,
  converted with the floor's `transform` (`pixelToPlan`). Polygons are positive-area in y-down
  image space (D-019). IDs follow doc 03 §2 (`f1-room-0003`).

# workweek

Work Week content (docs/workweek, SCR-033): loading, validation and, from Work Week 1.1, the run
rules. Pure and DOM-free. Area: **Simulation**.

- **Public API** (`index.ts`): `loadPackage(reader, "<name>.scnr", { variantId, asset, now,
appVersion })` reads the `.scnr` package (`package.ts`, SCR-050) and loads one variant;
  `loadScenario(reader, manifest, options)` loads the files a manifest names. Both give
  `{ scenario?, problems }`; a `Scenario` holds the schema-checked files, the floor plan, the
  playable `ScenarioWorld` (spec with footprints, furnishings and coworkers in game meters,
  eligible start computers) and resolved `Finishes`. Also the content types (`types.ts`),
  `formatScenarioProblem`, Sudoku rules (`sudoku.ts`) and week-time helpers (`time.ts`).
- **Imports**: `core`, `plan`, `world`.
- **Validation layers**: (1) each file against its JSON schema in `docs/workweek/schemas`
  (embedded and converted with `z.fromJSONSchema`; two keyword forms Zod cannot read are checked by
  hand in `check.ts`), (2) the floorplan validator, (3) cross-file rules in `check.ts`
  (references, answer keys, Sudoku grids, pool sizes, deadlines, meeting pools), (4) GLB assets
  and palettes, (5) furnishing fit in plan meters (`furnish.ts`: room polygon, overlaps, door
  clearance 0.75 m), (6) approaches and reachability from every start computer with the game's
  own navigator (`world.ts`).
- **World**: solid furnishings and coworkers become `ObstacleSpec` of kind `furnishing` at their
  native size (the world scale moves centers, not sizes) and the world scale is pinned so the
  footprints cannot change it. The renderer draws them from the scenario, not as boxes.
- **Run** (`run.ts`, Work Week 1.1): `WorkWeekRun(files, seed)`; call `advance(day, minute)` as
  the clock moves (returns new mail). Offers, attempts, coworker `badge`/`view`/`nextAmbient`,
  `answerPrompt`, `confirmTalk`, trivia `answer`, Sudoku `setBoard`/`submitSudoku`, `abandon`.
  `subscribe` notifies the UI after each change. Every draw uses `hashString(seed:event)`.
- **Tests**: `npx vitest run --project unit test/workweek` loads the bundled example and checks
  the rejections listed in docs/workweek/acceptance-checks.md ("Ingest", "Furnishings");
  `test/workweek/run.test.ts` covers the "Work Week 1.1" row.

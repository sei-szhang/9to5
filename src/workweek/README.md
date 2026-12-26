# workweek

Work Week content (docs/spec/04-world-format.md): loading, validation and, from Work Week 1.1, the run
rules. Pure and DOM-free. Area: **Simulation**.

- **Public API** (`index.ts`): `loadPackage(reader, "<name>.world", { scenarioId, asset, now,
appVersion })` reads the `.world` package (`package.ts`, SCR-050) and loads one scenario;
  `loadWorld(reader, list, options)` loads the files a file list names. Both give
  `{ world?, problems }`; a `World` holds the schema-checked files, the floor plan, the
  playable `BuiltOffice` (spec with footprints, furnishings and NPCs in game meters,
  eligible start computers) and resolved `Finishes`. Also the content types (`types.ts`),
  `formatWorldProblem`, Sudoku rules (`sudoku.ts`) and week-time helpers (`time.ts`).
- **Imports**: `core`, `plan`, `office`.
- **Validation layers**: (1) each file against its JSON schema in `docs/schemas`
  (embedded and converted with `z.fromJSONSchema`; two keyword forms Zod cannot read are checked by
  hand in `check/`), (2) the blueprint validator, (3) cross-file rules in `check.ts` and `check/`
  (references, answer keys, Sudoku grids, pool sizes, deadlines, meeting pools), (4) GLB assets
  and palettes, (5) furnishing fit in plan meters (`furnish.ts`: room polygon, overlaps, door
  clearance 0.75 m), (6) approaches and reachability from every start computer with the game's
  own navigator (`office.ts`).
- **World**: solid furnishings and NPCs become `ObstacleSpec` of kind `furnishing` at their
  native size (the world scale moves centers, not sizes) and the world scale is pinned so the
  footprints cannot change it. The renderer draws them from the world, not as boxes.
- **Run** (`run.ts` and one file per feature in `run/`, Work Week 1.1): `WorkWeekRun(files, seed)`; call `advance(day, minute)` as
  the clock moves (returns new mail). Offers, attempts, NPC `badge`/`view`/`nextAmbient`,
  `answerPrompt`, `confirmTalk`, trivia `answer`, Sudoku `setBoard`/`submitSudoku`, `abandon`.
  `subscribe` notifies the UI after each change. Every draw uses `hashString(seed:event)`.
- **Tests**: `npx vitest run --project unit test/workweek` loads the bundled example and checks
  the rejections listed in docs/spec/10-quality-testing-ci.md ("Ingest", "Furnishings");
  `test/workweek/run.test.ts` covers the "Work Week 1.1" row.

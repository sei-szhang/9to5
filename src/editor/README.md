# editor

Building editor (doc 06): turns imported floors into a saved `BuildingSpec`. Area: **Editor**.

- **Public API** (`index.ts`): the draft model (`BuildingDraft`, `EditorFloor`, `createDraft`,
  `newFloor`, `applyExtraction` which keeps user edits unless told to discard them, `specToDraft`
  for "Copy preset into the editor"); `Command` + `applyCommand` (plain-data commands that return
  their inverse) and `CommandStack` (undo/redo); edit tools (`addWall`, `insertDoor`, `flipDoor`,
  `splitRoom`, `mergeRooms`, `addPoi`, `labelRoom`, `moveElements`, `deleteElements`);
  `draftToSpec` and `validateDraft`; Align & Link (`alignFloors`, `alignByPoints`,
  `suggestConnectors`), `prefillStartDesks`, `readiness`; plan clicks (`toggleStartPoint`,
  `pickConnector`, `linkPicks`, drawn by `ui/PlanView.tsx` in the Link floors step, D-064).
- **Screen**: `EditorStore` (signals: draft, step, floor, progress, overlays, undo labels) and
  `EditorScreen` (start panel + steps Floors, Extract and scale, Rooms, Link floors, Save and
  play; D-061). `ImportService` owns the importer worker (`createImporterWorker`, classic worker
  inlined with `?worker&inline`) and runs OCR between analyze and assemble. `app/editor/
EditorRoute.tsx` wires storage, OCR, presets and the blueprint folder.
- **Imports**: `core`, `importer`, `world`, `render`, `ui`. Not `game` or `sim`. `model/` is
  DOM-free.
- **Owns**: no stored format; the draft lives in memory and is saved as a `BuildingSpec`.
- **Tests**: `npx vitest run --project unit test/editor` (`model.test.ts`: every command does and
  undoes; `editor-e2e.test.ts`: both fixtures imported, labeled, aligned, linked, saved, reloaded;
  `store.test.ts`: the store with an in-process fake worker). Browser check: `npm run build`, open
  `dist/9to5.html#/editor` from `file://` with Playwright, add `fixtures/png/floor1.png` and
  `floor2.png`, extract, link, save, Play.
- **Gotchas**: commands never mutate; tools return `{ refused }` with a user-facing reason instead
  of throwing. Module workers fail on `file://`, so keep `worker.format: "iife"`. Not on screen
  yet: Legend step, plan canvas tools, manual alignment, other markers, 3D preview (D-061).
  Decisions D-060, D-061, SCR-023.

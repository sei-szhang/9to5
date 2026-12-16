# editor

Building editor (doc 06): turns imported floors into a saved `BuildingSpec`. Area: **Editor**.

- **Public API** (`index.ts`): the draft model (`BuildingDraft`, `EditorFloor`, `createDraft`,
  `newFloor`, `applyExtraction` which keeps user edits unless told to discard them, `specToDraft`
  for "Copy preset into the editor"); `Command` + `applyCommand` (plain-data commands that return
  their inverse) and `CommandStack` (undo/redo); edit tools (`addWall`, `insertDoor`, `flipDoor`,
  `splitRoom`, `mergeRooms`, `addPoi`, `labelRoom`, `moveElements`, `deleteElements`);
  `draftToSpec` and `validateDraft`; Align & Link (`alignFloors`, `alignByPoints`,
  `suggestConnectors`), `prefillStartDesks`, `readiness`.
- **Imports**: `core`, `importer`, `world`, `render`, `ui`. Not `game` or `sim`. `model/` is
  DOM-free.
- **Owns**: no stored format; the draft lives in memory and is saved as a `BuildingSpec`.
- **Tests**: `npx vitest run --project unit test/editor` (`model.test.ts`: every command does and
  undoes; `editor-e2e.test.ts`: both fixtures imported, labeled, aligned, linked, saved, reloaded).
- **Gotchas**: commands never mutate; tools return `{ refused }` with a user-facing reason instead
  of throwing. Decisions D-059, SCR-023.

# app

Shell, routing, screens and the composition root. Area: **Shell**.

- **Entry**: `main.tsx` → `App.tsx`. `composition-root.ts` creates the platform adapters and
  injects them as `AppServices` (only `app` may import everything).
- **Routing**: hash routes (`router.ts`, works from `file://`): menu, `#/play` lobby,
  `#/play/<id>` (D-041), settings (tabs, D-032), diagnostics (spikes), about.
- **World Inspector**: `plans/` + `worlds/WorldPanel.tsx` (`#/plans`, `#/plans/<buildingId>`):
  a World tab (which elements a world has or misses, read-only contents, SCR-036) and the
  blueprint viewer: open, edit, check, save and test blueprints (SCR-028, D-081); spec text is
  kept in the storage blob store.
- **Build info**: `build-info.ts` (`BUILD`, `buildLabel`) from Vite defines `__APP_VERSION__`,
  `__BUILD_HASH__`, `__BUILD_DATE__` (build time in UTC; "dev" and "" without git, D-080).
- **Studio**: `studio/` (`#/studio`, SCR-2611) lists every world's sounds beside the World Editor's
  audio player. `ui-sound.ts` plays an interface sound outside a run.
- **Worlds**: `worlds/` (SCR-036, SCR-042). `analyze.ts` works out present/missing elements
  from a world's files; `meta.ts` reads the `.world` metadata; `bundled.ts` has the
  shipped folders (`preset/<name>`; files keyed by path, SCR-050), from `shipped.ts` (in the single
  file) or `shipped.web.ts` (hosted: call `loadFolder` before reading more than the lists show,
  SCR-2550);
  `user-folder.ts` reads and writes the connected `content/user/` folder (File System Access, grant
  kept in IndexedDB) and holds the storage status; `store.ts` saves, creates, imports and deletes
  (connected folder, else `browser.ts` browser storage); `import.ts` imports a `.world` (or a .zip);
  `open.ts` loads a folder through its `.world` as a world scenario or a lone blueprint; `WorldTable`, `WorldToolbar` and `WorldViewer` (parts in `viewer/`;
  Blueprint / Manifest / Library tabs with Save and
  Discard, `JsonFile`, `zip.ts` for Export zip) are the shared UI.
- **Play lobby**: `play/PlayLobby.tsx` is the table, with a Play button for every
  world. `play/building-catalog.ts` loads a building saved in the browser.
- **Welcome**: `welcome/` shows before the main menu, once per load (SCR-1380).
- **Main menu**: `menu/MainMenu.tsx`, with the GitHub link and a locally drawn QR code (`menu/qr.ts`).
- **Tests**: `npx vitest run --project unit src/app`.
- **Gotchas**: settings edits are a draft until "Save settings"; the Files tab acts immediately.

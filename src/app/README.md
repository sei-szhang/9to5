# app

Shell, routing, screens and the composition root. Area: **Shell**.

- **Entry**: `main.tsx` → `App.tsx`. `composition-root.ts` creates the platform adapters and
  injects them as `AppServices` (only `app` may import everything).
- **Routing**: hash routes (`router.ts`, works from `file://`): menu, `#/play` lobby,
  `#/play/<id>` (D-041), settings (tabs, D-032), diagnostics (spikes), about.
- **Scenario Inspector**: `plans/` + `scenarios/ScenarioPanel.tsx` (`#/plans`, `#/plans/<buildingId>`):
  a Scenario tab (which elements a scenario has or misses, read-only contents, SCR-036) and the
  blueprint viewer: open, edit, check, save and test blueprints (SCR-028, D-081); spec text is
  kept in the storage blob store.
- **Build info**: `build-info.ts` (`BUILD`, `buildLabel`) from Vite defines `__APP_VERSION__`,
  `__BUILD_HASH__`, `__BUILD_DATE__` (build time in UTC; "dev" and "" without git, D-080).
- **Scenarios**: `scenarios/` (SCR-036, SCR-042). `analyze.ts` works out present/missing elements
  from a scenario's files; `meta.ts` reads the `.scnr` metadata; `bundled.ts` groups
  `content/test/<name>/**` and `content/premade/<name>/**` into folders (`preset/<name>`; files keyed by path, SCR-050);
  `user-folder.ts` reads and writes the connected `content/user/` folder (File System Access, grant
  kept in IndexedDB) and holds the storage status; `store.ts` saves, creates, imports and deletes
  (connected folder, else `browser.ts` browser storage); `import.ts` imports a `.scnr` (or a .zip);
  `open.ts` loads a folder through its `.scnr` as a scenario variant or a lone blueprint; `ScenarioTable`, `ScenarioToolbar` and `ScenarioViewer` (Blueprint / Manifest / Library tabs with Save and
  Discard, `JsonFile`, `zip.ts` for Export zip) are the shared UI.
- **Play lobby**: `play/PlayLobby.tsx` is the table, with a Play button for every
  scenario. `play/building-catalog.ts` only lists buildings saved in the browser.
- **Welcome**: `welcome/` shows before the main menu, once per load (SCR-1380).
- **Main menu**: `menu/MainMenu.tsx`, with the GitHub link and a locally drawn QR code (`menu/qr.ts`).
- **Tests**: `npx vitest run --project unit src/app`.
- **Gotchas**: settings edits are a draft until "Save settings"; the Files tab acts immediately.

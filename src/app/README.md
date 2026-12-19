# app

Shell, routing, screens and the composition root. Area: **Shell**.

- **Entry**: `main.tsx` → `App.tsx`. `composition-root.ts` creates the platform adapters and
  injects them as `AppServices` (only `app` may import everything).
- **Routing**: hash routes (`router.ts`, works from `file://`): menu, `#/play` lobby,
  `#/play/<id>` (D-041), settings (tabs, D-032), diagnostics (spikes), about.
- **Scenario Editor**: `plans/` + `scenarios/ScenarioPanel.tsx` (`#/plans`, `#/plans/<buildingId>`):
  a Scenario tab (which elements a scenario has or misses, read-only contents, SCR-036) and the
  floor spec viewer: open, edit, check, save and test floorplan specs (SCR-028, D-081); spec text is
  kept in the storage blob store.
- **Build info**: `build-info.ts` (`BUILD`, `buildLabel`) from Vite defines `__APP_VERSION__`,
  `__BUILD_HASH__`, `__BUILD_DATE__` (build time in UTC; "dev" and "" without git, D-080).
- **Scenarios**: `scenarios/` (SCR-036, SCR-042). `analyze.ts` works out present/missing elements
  from a scenario's files; `meta.ts` reads `scenario.json`; `bundled.ts` groups
  `content/{preset,user}/<name>/` into folders (`preset/<name>`, `user/<name>`); `live.ts` talks to
  the optional local server (`tools/scenario-api.mjs`: Refresh, Save, Delete) and hides
  deleted scenarios; `store.ts` saves, creates, imports and deletes (local server, else
  `browser.ts` browser storage, SCR-045); `open.ts` loads a folder as a Work Week scenario, a preset building or a lone
  floor plan; `ScenarioTable`, `ScenarioToolbar` and `ScenarioViewer` (Setup / Floor Spec / Library tabs with Save and
  Discard, `JsonFile`, `zip.ts` for Export zip) are the shared UI.
- **Play lobby**: `play/PlayLobby.tsx` is the table, with Timed Play and Free Play for every
  scenario. `play/building-catalog.ts` only lists buildings saved in the browser.
- **Main menu**: `menu/MainMenu.tsx`, with the GitHub link and a locally drawn QR code (`menu/qr.ts`).
- **Tests**: `npx vitest run --project unit src/app`.
- **Gotchas**: settings edits are a draft until "Save settings"; the Files tab acts immediately.

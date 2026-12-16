# importer

Turns a floor-plan screenshot into a `FloorDraft` (doc 05, doc 12). Pure functions, run in a
worker. Area: **Importer**.

- **Public API** (`index.ts`): stages `s00`–`s11` (`normalize`, `classifyColors`,
  `detectBadges`, `detectOverlays`, `detectText`, `extractInk`, `detectDoors`, `estimateScale`,
  `occupancy`, `detectRooms`, `recognizeCrops`, `assemble`); `analyze` (runner);
  `ImportSession` (analyze → OCR crops → re-run from S5/S7 with overrides →
  `assemble(ocr, floorId)` → `{ draft, overlay }`); `renderDiagnostics`; `DEFAULT_PROFILE`;
  worker messages `ImporterRequest` / `ImporterResponse` (`protocol.ts`, `worker.ts`).
- **Imports**: `core` only. DOM only in `worker.ts`.
- **Owns**: `FloorDraft` (D-052, in memory only), the default `ImportProfile` values and glyph
  icons (`default-icons.ts`).
- **Wired by the editor**: `editor/import` starts the worker (classic worker, `?worker&inline`)
  and runs Tesseract through `recognizeCrops` between analyze and assemble (D-061).
- **Tests**: `npx vitest run --project unit test/importer` (stages, session, icons, golden
  tests on `fixtures/` PNG and WebP); perf `test/perf/importer.perf.test.ts` (~1.9 s for
  1600 × 1100).
- **Gotchas**: no `performance` (stage timings use an injected `ClockPort`, D-053). Regenerate
  `default-icons.ts` with `UPDATE_ICONS=1` (prettier-ignored). Floor 1 `door-lower-east` is
  undetectable by construction; golden door recall is pooled over both floors (D-049).
  Decisions D-043..D-055, D-062, SCR-018, SCR-024. Door gaps can end on a corner or the side of a
  partition (S6 `jambAcross`); leaves need a free tip. Scratch debugging tests go in `test/zz-*.test.ts` (keep them
  out of commits).

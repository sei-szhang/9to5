# render

Three.js view of a `FloorModel` (doc 07 §2–§9, ADR-003, ADR-011). Area: **World and rendering**.

- **Public API** (`index.ts`): `createRenderer(canvas, options)` → `RenderHandle`
  (`loadFloor`, `update(frame)`, `pick`, quality, low walls, zoom, camera yaw, stats);
  camera math (`CAMERA_CONFIG`, `cameraOffset`, `screenToPlanDirection`, `springStep`,
  `rayPlaneY`); cutaway (`cutTargets`, `animateCuts`); minimap drawing and transform;
  `PALETTE`.
- **Imports**: `core`, `world`. No Preact; reads `sim` only through snapshots passed in by
  `game`.
- **Tests**: `npx vitest run --project unit src/render` covers the pure parts (camera math,
  cutaway, minimap). WebGL files are excluded from coverage (D-037); check them in headless
  Chrome (SwiftShader): `npm run build`, then open `dist/9to5.html#/play/<presetId>` with
  Playwright and screenshot.
- **Gotchas**: `pick` (`picking.ts`, D-059) raycasts walls at their cut height, door boxes and props before the floor; a wall in front returns no `objectPoint`.
  Props are one instanced mesh per `PropKind`; POI kinds without their own prop get the
  generic `marker` sign post.

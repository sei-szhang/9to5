# render

Three.js view of a `FloorModel` (doc 07 §2–§9, ADR-003, ADR-011). Area: **World and rendering**.

- **Public API** (`index.ts`): `createRenderer(canvas, options)` → `RenderHandle`
  (`loadFloor`, `update(frame)`, `pick`, quality, low walls, zoom, camera yaw, stats);
  camera math (`CAMERA_CONFIG`, `cameraOffset`, `screenToPlanDirection`, `springStep`,
  `rayPlaneY`); cutaway (`cutTargets`, `animateCuts`); minimap drawing and transform;
  `PALETTE`. Work Week (SCR-033): `setDecor(SceneDecor)` before the first floor loads draws
  furnishings (`furnishings.ts`: GLBs via `GLTFLoader` with `KHR_materials_variants` palettes per
  instance, built-in shapes otherwise), NPCs (a `Character` with a personality ring and a
  badge sprite from `badge.ts`; in first person the labels show only while `sight.ts` finds the
  NPC in view, SCR-630) and finishes (slab colors per room; each long wall face takes the
  room it looks into, `WallPiece.sides`). `setNpcBadges` changes the badges. All of them hide
  with their room (SCR-031).
- **Files**: `renderer.ts` completes the class built up in `renderer/`. `styles/` is what differs
  between rendering styles (spec 07 §10): `skin.ts` for the drawn details, `scene.ts` for lights
  and materials, and each style's figure.
- **Imports**: `core`, `world`. No Preact; reads `sim` only through snapshots passed in by
  `game`.
- **Tests**: `npx vitest run --project unit src/render` covers the pure parts (camera math,
  cutaway, minimap). WebGL files are excluded from coverage (D-037); check them in headless
  Chrome (SwiftShader): `npm run build`, then open `dist/9to5.html#/play/<presetId>` with
  Playwright and screenshot.
- **Gotchas**: `pick` (`picking.ts`, D-059) raycasts walls at their cut height, door boxes and props before the floor; a wall in front returns no `objectPoint`.
  Props are one instanced mesh per `PropKind`; POI kinds without their own prop get the
  generic `marker` sign post.

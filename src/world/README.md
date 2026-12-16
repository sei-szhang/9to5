# world

Derived, never-persisted models of a `BuildingSpec` (doc 07 §1, doc 03 §8, ADR-006). Area:
**World and rendering**.

- **Public API** (`index.ts`): `buildFloorModel` → `FloorModel` (nav grid with `CellFlag`s,
  room index, clearance, exact `CollisionGeometry`, `rooms`, `pois`, `doors` (`DoorInfo`, SCR-020), `connectors` zones with
  arrival points, `geometry` for the renderer); `FloorModelCache`; `Navigator` (A* with
  smoothing); queries (`roomAt`, `roomsWhere`, `poisWhere`, `nearestPoi`, `pathDistance`);
  `chooseSpawn`; `triangulate`; `WORLD_CONFIG`.
- **Imports**: `core` only. DOM-free.
- **Owns**: no stored format. `GeometryDescription` (walls split at doors, boxes, props,
  plaques, slabs) is plain data for `render` (D-038).
- **Tests**: `npx vitest run --project unit src/world test/presets` (uses the presets as
  fixtures, `test/helpers/presets.ts`).
- **Gotchas**: clearance and collision use exact geometry, not cells (SCR-016, D-035). Doors
  into restricted rooms stay closed. Obstacles of every kind except stair treads render as
  full-height boxes. Doors leading outside get a bar so players can't walk off the building.
- **Game spec** (`scale.ts`, `closed-rooms.ts`): `toGameSpec` applies one world scale `k` to the whole building (SCR-021, D-063) and turns doorless rooms into solid obstacles (SCR-025). Spawn uses only the floor's `mainRegion`. Tests: `loadPreset(id)` pins `k = 1`; pass `"derived"` for the real scale.

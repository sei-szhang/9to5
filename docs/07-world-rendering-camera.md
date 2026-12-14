# 07 — World Generation, Rendering and Camera

## 1. World model (`world` module, pure)

`world.buildFloorModel(spec: BuildingSpec, floorId: string, config: WorldConfig): FloorModel` converts one `FloorSpec` (image pixels) into plan-space meters through the floor transform, then derives:

| Output | Details |
|---|---|
| `NavGrid` | Cell size `navCellM = 0.15`. Flags per cell: `WALKABLE`, `WALL`, `OBSTACLE`, `RESTRICTED`, `OUTSIDE`, `DOOR`, `CONNECTOR`. Walls are rasterized at max(thickness, `minWallM = 0.12`). Doors carve `DOOR` cells through their host walls, except doors into restricted rooms. Restricted room interiors are `RESTRICTED`. Outside is flood-filled from the bounding border. |
| `RoomIndex` | A `Uint16Array` of the grid with a room index per cell, for "which room am I in" lookups |
| `ConnectorZones` | For each connector stop on this floor: an interaction circle (radius 1.2 m) and an arrival point (the nearest walkable cell ≥ 0.8 m from the badge position, toward the room interior) |
| `GeometryDescription` | Plain data for rendering (§2). No Three.js types. |

All derivations are deterministic and unit-tested (grid flags at known fixture points, connector arrival points walkable, every room reachable from spawn except restricted ones).

## 2. Geometry description

| Element | Generation rule |
|---|---|
| **Floor slab** | One polygon per room, triangulated (earcut), material by room type (§4). Corridors and unknown rooms use the base floor material. A thin footprint slab (outer contour of all non-outside cells) sits 1 cm below. |
| **Walls** | One box per wall segment: length = segment length, thickness = max(thickness, 0.12 m) capped at 0.45 m, height = `wallHeightM`. Door gaps are cut out by splitting the host wall at the gap. |
| **Lintels** | Above each door and opening: a box from 2.1 m to wall height. |
| **Door leaves** | Single: a 4 cm thick panel, hinge at the hinge end, opened 80° toward `swingSide`. Double: two half panels. Doors into restricted rooms: closed (0°), with a neutral "Closed Area" plaque. |
| **Exterior** | Exterior walls 1.5× interior thickness with a darker cap color. |
| **Obstacles** | Columns: boxes to full height. Shafts: closed boxes. Stair treads: a stepped block (8 steps) inside the obstacle polygon, rising toward the stairs badge direction if known. |
| **Props** | At each POI (positions converted to meters), a procedural low-poly prop (§3). |
| **Plaques** | For rooms with labels: a small plaque at the wall beside the main door, showing the label (and name) as a canvas-texture sprite. |
| **Bookable areas** | A floor decal (slight tint plus outline) in a neutral teal. Booking color is not shown. |

The geometry description is a list of typed batches:

```ts
interface GeometryDescription {
  floors: { material: FloorMaterial; positions: Float32Array; indices: Uint32Array }[];
  boxes: { kind: BoxKind; transforms: Float32Array /* 16 per instance */; colors?: Float32Array }[];
  props: { kind: PropKind; position: Vec3; rotationY: number }[];
  plaques: { text: string; subtext?: string; position: Vec3; rotationY: number }[];
  decals: { polygon: Vec2[]; tint: string }[];
}
```

## 3. Props (procedural, no external assets)

| POI kind | Prop |
|---|---|
| `workstation` | Desk (box) + monitor (thin box) + chair (box seat + cylinder) |
| `printer` | Box with a lighter top tray |
| `water` | Cylinder water cooler with a bottle |
| `food`, `appliance` | Counter block; tall fridge box |
| `restroom` | Wall sign plate with a pictogram |
| `mail` | Shelving with cubbies (instanced boxes) |
| `recycling` | Three colored bins |
| `seating` | Low sofa block |
| `elevator` | Elevator doors panel in the nearest wall, plus a call button panel |
| `stairs-up`, `stairs-down` | Floor arrow decal at the stair entry |
| `exit` | Green exit sign above the door |
| vendor marker (`vending`) | Vending machine (box with a lit front panel); `cafe`: a small counter |
| start desks | Same as `workstation`, with a chair turned toward the desk |
| others | No prop (badge-only info shown on the minimap) |

Props are built once per kind and drawn with instancing.

## 4. Visual style

- Clean low-poly office, flat shading, no textures except plaque text and the minimap.
- Palette (CSS tokens shared with the UI theme, defined in `ui/theme.css` and mirrored in `render/materials.ts`):

| Token | Use | Value |
|---|---|---|
| `--floor-base` | Corridors, unknown | `#D9D6CF` |
| `--floor-office` | Offices | `#C9CED6` (carpet blue-gray) |
| `--floor-conference` | Conference | `#C6D3CB` |
| `--floor-kitchen` | Kitchen, break | `#E3D7C1` |
| `--floor-restroom` | Restroom | `#DDE3E6` (tile) |
| `--wall` | Walls | `#F2F1ED` |
| `--wall-cap` | Wall tops | `#3A3F47` |
| `--accent` | Interactables, highlights | `#2F80ED` |
| `--restricted` | Closed-area plaque | `#8A8F98` (neutral gray) |

- Lighting: a hemisphere light plus one directional "sun" from the camera's upper left. Shadows only on the High preset (one 2048 shadow map, tight frustum around the player).
- Interactable highlight: an outline-glow (inverted hull) in the accent color when hovered or in range.

## 5. Camera (ADR-011)

| Parameter | Default |
|---|---|
| Projection | Perspective, vertical FOV 30° |
| Yaw | 45° (fixed) |
| Pitch | 55° below horizontal (fixed) |
| Distance | 22 m; zoom range 12–34 m (mouse wheel, smoothed) |
| Follow | Critically damped spring on the target (time constant 0.15 s); look-ahead 1.0 m in the movement direction |
| Floor change | Cut during the fade (no animated travel) |

- Screen-to-world picking: raycast against the current floor plane (y = elevation), then against interactable props and plaques.
- WASD directions are camera-relative: W = screen up = world direction (−sin yaw, 0, −cos yaw) projected on the floor.

## 6. Wall cutaway (FR-WLD-03)

Walls are drawn as instanced boxes with a per-instance attribute `aCut ∈ [0, 1]`:
- `height = mix(fullHeight, cutHeight = 0.9 m, aCut)`, done in the vertex shader by scaling the instance's Y from its base.
- `opacity = mix(1.0, 0.35, aCut × fadeOnly)` for walls that should fade instead of drop (exterior walls on the High preset).

Each sim tick (not each frame), compute the cut target for walls near the player:

1. **Occluders:** walls intersecting the segment from the camera to the player's head, chest and feet points → target 1.
2. **Camera-side neighborhood:** walls whose closest point to the player is within `cutRadiusM = 7` **and** lies on the camera side of the player (dot product with the camera's horizontal forward < 0) → target 1.
3. Otherwise → target 0.

`aCut` animates toward its target over 0.2 s. With "Low walls" enabled, all walls use `aCut = 1`. The editor preview uses no cutaway (free orbit).

## 7. Minimap (FR-WLD-04)

- A Canvas2D panel (200 × 200 px, top-right, toggled with M) drawn from `FloorModel`: room fills (by type, desaturated), walls, doors, connector icons, POI dots, the player arrow, and the camera view cone.
- Redrawn only when the floor changes. The player layer is redrawn every tick.
- Click on the minimap → click-to-move target (if walkable).

## 8. Render module API

```ts
/** Creates the Three.js renderer bound to a canvas. */
export function createRenderer(canvas: HTMLCanvasElement, options: RenderOptions): RenderHandle;

export interface RenderHandle {
  loadFloor(model: FloorModelForRender): void;      // replaces scene content; disposes old GPU resources
  update(frame: FrameInput): void;                   // snapshots + interpolation alpha + dt
  pick(screenX: number, screenY: number): PickResult;
  setQuality(q: QualityPreset): void;
  setLowWalls(on: boolean): void;
  resize(width: number, height: number, pixelRatio: number): void;
  stats(): RenderStats;                              // draw calls, triangles, frame ms
  dispose(): void;
}
```

`render` reads `EntitySnapshot { id, kind, position, facing, anim, highlight }[]` produced by `sim`. It never mutates simulation state.

## 9. Performance budgets (NFR-PERF-01)

| Budget | Low | Medium (default) | High |
|---|---|---|---|
| Pixel ratio cap | 1.0 | 1.5 | 2.0 |
| Shadows | off | off | on (1 map) |
| Antialiasing | off | MSAA (if available) | MSAA |
| Draw calls per frame | ≤ 80 | ≤ 120 | ≤ 160 |
| Triangles | ≤ 150 k | ≤ 250 k | ≤ 400 k |

- Static geometry is merged per material per floor. Walls are one `InstancedMesh`; props are one `InstancedMesh` per prop kind.
- Floor load (geometry + GPU upload) < 500 ms for a 1,600 × 1,100 px source floor.
- F3 toggles a debug overlay: FPS, frame ms, draw calls, triangles, sim tick ms, current room, cell flags under the cursor.
- **Auto quality:** if average FPS stays below 40 for 5 s on Medium, suggest Low (toast; no automatic switch).

## 10. Testing requirements
- `world`: unit tests on fixtures (nav flags at truth door centers = `DOOR`; restricted room interior = `RESTRICTED`; outside = `OUTSIDE`; all labeled non-restricted rooms reachable from the spawn point).
- Geometry description: counts of wall boxes, lintels, door leaves and props match the fixture truth; all positions finite; no zero-length walls.
- `render`: smoke test in a browser (manual checklist in doc 10). Pure helpers (camera math, cutaway selection, picking math) are unit-tested in Node.

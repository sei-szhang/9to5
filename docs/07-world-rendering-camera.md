# 07 — World Generation, Rendering and Camera

## 1. World model (`world` module, pure)

`world.buildFloorModel(spec: BuildingSpec, floorId: string, config: WorldConfig): FloorModel` converts one `FloorSpec` (image pixels) into plan-space meters through the floor transform, multiplies x and z by the building's **world scale** `k` (§1a), and then derives everything below in these scaled "game meters":

| Output | Details |
|---|---|
| `NavGrid` | Cell size `navCellM = 0.15`. Flags per cell: `WALKABLE`, `WALL`, `OBSTACLE`, `RESTRICTED`, `OUTSIDE`, `DOOR`, `CONNECTOR`. Walls are rasterized at max(thickness, `minWallM = 0.12`). Doors carve `DOOR` cells through their host walls, except doors into restricted rooms. Restricted room interiors are `RESTRICTED`. Outside is flood-filled from the bounding border. |
| `RoomIndex` | A `Uint16Array` of the grid with a room index per cell, for "which room am I in" lookups |
| `ConnectorZones` | For each connector stop on this floor: an interaction circle (radius 1.2 m) and an arrival point (the nearest walkable cell ≥ 0.8 m from the badge position, toward the room interior) |
| `CollisionGeometry` | Exact blocking shapes in game meters: wall segments as capsules (half the rendered thickness), obstacle polygons, restricted polygons, closed doors, and bars across doors that lead outside. Offers a signed-distance query. Used for clearance and movement collision (doc 08 §4–5). |
| `clearance`, `reach` | `Float32Array`s over the nav grid: distance from each cell center to `CollisionGeometry` (`clearance`), and the best distance among 3 × 3 samples inside the cell (`reach`). |
| `doors` | `DoorInfo[]`: `kind` (`single`, `double`, `opening`), position, width (after widening, §1a), `closed` (into a restricted room), `leadsOutside`, and the ids of the rooms on both sides (or outside). Used by picking and the object menu (doc 08 §3a). |
| `GeometryDescription` | Plain data for rendering (§2). No Three.js types. |

All derivations are deterministic and unit-tested (grid flags at known fixture points, connector arrival points walkable, every room reachable from spawn except restricted ones). Building one floor model stays within NFR-PERF-03 (about 0.2 s per preset floor in Node).

### 1a. World scale (FR-WLD-05)

Real plans are drawn at real size, but a third-person game feels cramped at real size: the character's collider is 0.56 m wide (`personWidthM = 2 × collider radius`), a standard door is 0.91 m (1.6 person widths) and many corridors are about 1.5 m (2.7 person widths). The game therefore shows each building **uniformly enlarged** by one factor `k`, so the plan's proportions are kept.

- **Targets:** corridors ≥ `corridorPersonWidths = 3` person widths; doors ≥ `doorPersonWidths = 1.8` person widths.
- **Derivation** (`world.resolveWorldScale(spec, config)`, pure, deterministic, one value per building so that connectors and floor alignment still line up):
  - `corridorWidthM` = the 10th percentile, over every room of type `corridor` on every floor, of the room's typical width (2 × the median distance-transform value along its medial axis, in plan meters). Pinch points beside a single column do not drive the result.
  - `doorWidthM` = the median width of single doors in the building (or `BuildingSpec.doorWidthM` when there are none).
  - `k = clamp(max(1, corridorPersonWidths × personWidthM / corridorWidthM, doorPersonWidths × personWidthM / doorWidthM), 1, maxWorldScale = 1.6)`. Without corridor rooms, only the door term is used.
  - `BuildingSpec.worldScale` (doc 03), when set to a number, replaces the derived value (still clamped to [1, `maxWorldScale`]).
- **What scales:** all horizontal positions and lengths (walls, doors, rooms, POIs, connectors, markers, alignment translations). **What does not:** heights (`wallHeightM`, floor-to-floor, lintels, character), wall thickness, prop sizes, the nav cell size and every movement parameter in doc 08. Because walls keep their thickness, rooms and corridors gain slightly more than `k` in clear width.
- **Door widening:** after scaling, any door or opening still narrower than `doorPersonWidths × personWidthM` is widened in place to that width, symmetrically about its center along the host wall. The gap never extends past the host wall's ends (minus wall thickness) or into a neighboring door; if it cannot reach the target, it uses the largest width that fits. Door leaves, frames and lintels use the widened width. This is derived only: `BuildingSpec` keeps the extracted width.
- **Editor:** plan space stays real meters (Scale step, alignment, the 6-ft silhouette). The Preview step and Play use game meters. The Preview step shows "World scale ×1.18 (auto)" with an override field that writes `worldScale`.
- **Displayed distances** in Play (minimap scale bar, "Nearest water: 12 m", F3 travel costs) are in game meters.
- **Tests:** `k` for each preset is reported and pinned in a unit test; after scaling, every preset corridor's typical width ≥ 3 person widths and every door ≥ 1.8 person widths (or as wide as its wall allows); scaling by `k` then measuring returns the same proportions (room area ratios unchanged within 1 %).

## 2. Geometry description

| Element | Generation rule |
|---|---|
| **Floor slab** | One polygon per room, triangulated (earcut), material by room type (§4). Corridors and unknown rooms use the base floor material. A thin footprint slab (outer contour of all non-outside cells) sits 1 cm below. |
| **Walls** | One box per wall segment: length = segment length, thickness = max(thickness, 0.12 m) capped at 0.45 m, height = `wallHeightM`. Door gaps are cut out by splitting the host wall at the gap. Piece ends at corners extend by half the thickness so pieces meet; ends at a door gap do not, so they never overlap the lintel (no z-fighting, SCR-031). |
| **Lintels** | Above each door (not openings): a box from 2.1 m to wall height, a few millimeters narrower and thinner than the gap and wall so no faces coincide. |
| **Door leaves** | Single: a 4 cm thick panel, hinge at the hinge end, swinging up to 80° toward `swingSide`. Double: two half panels. Every door starts **closed** (SCR-031): the player opens or closes it with a click (or E) within 1.8 m, and a closed door blocks movement. A door does not close on a player standing in it. A path the player clicked opens the closed ordinary doors it reaches. **Secure doors** (a connected space is restricted, SCR-030) never open and keep the red frame and "Closed Area" plaque. |
| **Elevator assembly** | At each car door (`DoorSpec.elevatorId`, a door into a space holding an elevator connector stop): a dark frame (two jamb posts and a header) and two metal panels that slide apart. Car doors start closed; a click opens them (a call), the arrival car's doors open when the player arrives on a floor, and they close by themselves after 4 s unless the player stands in them. |
| **Room contents** | No ceilings. A closed room (not a corridor, lobby or open area) hides its contents (props, furnishings, people) and shows a dark tint over its floor unless the player is inside or one of its doors is open (SCR-031). |
| **Exterior** | Exterior walls 1.5× interior thickness with a darker cap color. |
| **Obstacles** | Columns: boxes to full height. Shafts: closed boxes. Stair treads: a stepped block (8 steps) inside the obstacle polygon, rising toward the stairs badge direction if known. |
| **Props** | POIs are map markers only and get no 3D object (SCR-031). Physical furnishings come from an authored furnishing layout (Work Week). The procedural props of §3 remain for the session's computer station and legacy vendor markers. |
| **Plaques** | For rooms with labels: one plaque per door, outside the room, at the nearest place beside the door where the whole plaque fits on a single flat wall piece, clear of door gaps, corners and walls joining that face (SCR-031). A door with no such place gets no plaque. |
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

### Procedural exterior windows (Work Week 1.4)

This is the separate renderer follow-up. Enable it with `proceduralWindows: true` in the building finishes file. Use one neutral default window appearance. Rooms with `windows: false` in their finishes override are skipped.

Use boundaries of floorplan spaces with kind `room` and the rendered exterior wall segments to find overlapping exterior sides in game coordinates. Consider only side spans with an exterior wall. Interior sides and rooms with no qualifying exterior span get no windows. On each eligible side, subtract door and opening extents and choose the longest clear span, breaking ties by plan edge order. Center one basic framed window on that span. The baseline dimensions are 1.2 m wide, 0.9 m high and a 1.0 m sill in game space, with at least 0.2 m horizontal clearance at either end of its clear span. Skip the side if the window cannot fit inside the remaining wall height or span. A corner room can qualify on both exterior sides.

Render windows as visual details that follow the host wall’s cutaway. Preserve the host wall’s collision and the navigation grid. Windows in this mode are inferred visuals. Exact authored glazing remains a separate feature.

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

Work Week can supply floor and wall colors through [building finishes](workweek/content-formats.md#building-finishes). Color precedence is room preset, building default preset, then the existing renderer material. Use a shared wall’s adjacent room color on each room-facing side. These finishes leave collision, camera and cutaway geometry unchanged.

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
| Yaw | 45° by default; turned by right-drag (0.008 rad per pixel, dragging right turns the view right); Home eases back to 45° |
| Pitch | 55° below horizontal (fixed) |
| Distance | 22 m; zoom range 12–34 m (mouse wheel, smoothed) |
| Follow | Critically damped spring on the target (time constant 0.15 s); look-ahead 1.0 m in the movement direction |
| Floor change | Cut during the fade (no animated travel) |

- Screen-to-world picking: raycast against the current floor plane (y = elevation), then against interactable props and plaques.
- WASD directions are camera-relative: W = screen up = world direction (−sin yaw, 0, −cos yaw) projected on the floor, using the **current** yaw. Held WASD input is re-applied while the camera turns.
- The browser context menu is suppressed on the Play canvas. The sun keeps its place relative to the camera, so lighting looks the same at any yaw. Pitch and zoom are not changed by the drag. The controls hint lists "Right-drag turn · Home reset". Settings MAY later expose rotation speed and an inverted drag.

## 6. Wall see-through (FR-WLD-03, SCR-031)

Walls are drawn as instanced boxes with a per-instance attribute `aCut ∈ [0, 1]` (how far a wall is out of the way):

- **Default (see-through):** walls keep their full height. A wall with `aCut > 0` is drawn by a second, transparent instanced mesh with `opacity = mix(1.0, 0.22, aCut)` and no depth writes; the opaque mesh skips it. Room contents stay hidden by §2's rule, so seeing through a wall does not reveal a closed room.
- **Low walls:** `height = mix(fullHeight, 0.9 m, aCut)` in the vertex shader, and every wall has `aCut = 1` (the earlier cutaway).

The target per wall:

1. **Occluders:** walls intersecting the segment from the camera to the player (seen from above) → target 1.
2. **Camera-side neighborhood:** walls whose closest point to the player is within `cutRadiusM = 7` **and** lies on the camera side of the player (dot product with the camera's horizontal forward < 0) → target 1.
3. Otherwise → target 0.

Both rules use the current camera position, so they work at any yaw (§5). `aCut` animates toward its target over 0.2 s. A see-through wall does not take clicks.

## 7. Minimap (FR-WLD-04)

- A Canvas2D panel (200 × 200 px, bottom-right, toggled with M) drawn from `FloorModel`: room fills (by type, desaturated), walls, doors, connector icons, POI dots, the player arrow, and the camera view cone. The minimap stays **north-up**; the view cone follows the camera yaw.
- Directly above the minimap, one dark block shows the floor name and the name of the room the player is in (same 200 px column; long names wrap). It stays in the corner when the minimap is hidden.
- Redrawn only when the floor changes. The player layer is redrawn every tick.
- Click on the minimap → click-to-move target (if walkable); if it lands on a connector, the player uses it on arrival. Minimap clicks do not open the object menu.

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
  rotateByDrag(dxPx: number): void;                  // right-drag yaw (§5)
  resetYaw(): void;                                  // Home: ease back to 45°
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

# 03 — Data Model

## 1. Coordinate systems and units

| Space | Units | Origin / axes | Used by |
|---|---|---|---|
| **Image space** | pixels | Top-left of the source screenshot; +x right, +y down | Importer, editor overlays, everything stored in `FloorSpec` |
| **Plan space** | meters | Building-wide 2D plane shared by all floors; +x east (right), +z south (down on the plan) | Alignment, `world`, `sim` |
| **Game space** | game meters | Plan space with x and z multiplied by the building's world scale `k` ≥ 1 (doc 07 §1a); heights unchanged | `world` outputs, `sim`, distances shown in Play |
| **World space** | game meters | Three.js, Y-up; ground plane XZ (game space); floor N at `y = elevationM` | `render` |

- Each floor stores geometry **in its own image space** plus a **similarity transform** to plan space: `plan = s · R(θ) · px + t`, where `s` = meters per pixel. Changing scale or alignment never requires re-extraction.
- Floor 1 (the lowest imported floor) is the reference: `θ = 0`, and `t` places the building's minimum corner near the plan origin.
- Plan space is real-world size and is what the editor shows. The game enlarges it uniformly (FR-WLD-05) so that corridors and doors feel roomy for a third-person character; that factor is never baked into stored geometry.
- Internal units are **meters**. The UI displays feet and inches when `Settings.ui.units = 'imperial'` (the default).
- Angles are radians internally, degrees in the UI.

## 2. Element metadata

Every editable element carries:

```ts
/** Provenance and quality of an extracted or edited element. */
interface ElementMeta {
  id: string;                 // stable, e.g. "f1-door-0007"
  origin: 'auto' | 'edited' | 'manual';
  confidence: number;         // 0..1; 1 for manual elements
}
```

IDs are generated deterministically by the importer: elements are sorted by (y, then x) of their anchor point and numbered. User-created elements get the next free number.

## 3. `BuildingSpec` (persisted source of truth)

```ts
/** Complete, persisted description of an imported building. */
interface BuildingSpec {
  schemaVersion: 2;                   // v1 → v2 migration: no data change (worldScale absent = auto)
  id: string;                         // UUID
  name: string;
  createdAt: string;                  // ISO 8601
  updatedAt: string;
  generator: { app: '9to5'; version: string };
  profileId: string;                  // ImportProfile used
  doorWidthM: number;                 // default 0.9144 (36 in)
  defaults: { wallHeightM: number; floorToFloorM: number };  // 2.75, 4.0
  worldScale?: number;                // optional override of the derived world scale, 1–1.6 (doc 07 §1a); absent = auto
  floors: FloorSpec[];                // sorted by level ascending
  connectors: ConnectorSpec[];
  markers: GameplayMarkers;
}

/** One floor: geometry in image pixels plus the transform to plan meters. */
interface FloorSpec {
  id: string;                         // "f1", "f2", …
  name: string;                       // "Floor 3"
  level: number;                      // integer, unique
  elevationM: number;
  wallHeightM: number;
  source: { imageHash: string; widthPx: number; heightPx: number; fileName?: string; crop?: RectPx };
  transform: { metersPerPixel: number; rotationRad: number; translateM: [number, number] };
  scaleEstimate: ScaleEstimate;
  walls: WallSpec[];
  doors: DoorSpec[];
  rooms: RoomSpec[];
  pois: PoiSpec[];
  obstacles: ObstacleSpec[];
  bookableAreas: BookableAreaSpec[];
  restrictedAreas: RestrictedAreaSpec[];
  texts: TextItem[];                  // OCR results kept for re-labeling
}

interface ScaleEstimate {
  method: 'door-leaf' | 'reference' | 'manual';
  metersPerPixel: number;
  confidence: number;                 // 0..1 (from sample spread)
  samples: number;                    // doors used
}

interface WallSpec extends ElementMeta {
  a: Vec2Px; b: Vec2Px;               // centerline endpoints
  thicknessPx: number;
  kind: 'exterior' | 'interior';
}

interface DoorSpec extends ElementMeta {
  kind: 'single' | 'double' | 'opening';
  center: Vec2Px;
  widthPx: number;                    // clear opening
  wallAngleRad: number;               // direction of the host wall, [0, π)
  swingSide: 1 | -1 | 0;              // side of the wall normal the leaf opens toward; 0 for openings
  hinge?: 'start' | 'end';            // for single doors, relative to wall direction
  leafLengthPx?: number;
  hostWallIds: string[];
  leadsOutside: boolean;
}

interface RoomSpec extends ElementMeta {
  polygon: Vec2Px[];                  // simple polygon, positive signed area (shoelace) in image coordinates
  label?: string;                     // room number, e.g. "4102A"
  name?: string;                      // overlay caption or user name
  type: RoomType;
  bookable: boolean;
  restricted: boolean;                // restricted rooms are not enterable
  labelSource?: 'ocr' | 'user';
}

type RoomType =
  | 'office' | 'conference' | 'hoteling' | 'open-work' | 'restroom' | 'kitchen' | 'break'
  | 'copy' | 'mail' | 'it' | 'storage' | 'lobby' | 'corridor' | 'stair' | 'elevator'
  | 'utility' | 'unknown';

interface PoiSpec extends ElementMeta {
  kind: PoiKind;
  position: Vec2Px;                   // badge center
  roomId?: string;
}

type PoiKind =
  | 'restroom' | 'water' | 'food' | 'appliance' | 'printer' | 'mail' | 'recycling' | 'seating'
  | 'workstation' | 'elevator' | 'stairs-up' | 'stairs-down' | 'exit' | 'information'
  | 'security' | 'credential' | 'warning' | 'bicycle' | 'service' | 'path' | 'unknown';

interface ObstacleSpec extends ElementMeta {
  kind: 'column' | 'shaft' | 'stair-treads' | 'fixture' | 'other';
  polygon: Vec2Px[];
}

interface BookableAreaSpec extends ElementMeta {
  polygon: Vec2Px[];
  statusAtCapture: 'available' | 'booked';  // green / raspberry; informational only
  caption?: string;
  captionTruncated: boolean;
  roomId?: string;
}

interface RestrictedAreaSpec extends ElementMeta {
  polygon: Vec2Px[];
}

interface TextItem extends ElementMeta {
  bbox: RectPx;
  style: 'base' | 'overlay';           // dark base label or white overlay caption
  text: string;                        // normalized OCR result ("" if not recognized)
  rawText: string;
  ocrConfidence: number;
  pattern?: 'room-number' | 'prefixed-number' | 'word' | 'area' | 'other';
}
```

### Connectors and markers

```ts
/** A vertical link (stairwell or elevator) across floors. */
interface ConnectorSpec {
  id: string;                         // "stair-a", "elevator-1"
  kind: 'stairs' | 'elevator';
  name: string;
  stops: { floorId: string; position: Vec2Px; poiId?: string }[];  // sorted by floor level
}

/** Legacy gameplay anchors; Work Week uses its authored setup and furnishing layout. */
interface GameplayMarkers {
  spawn?: { floorId: string; position: Vec2Px };            // optional; default = first start desk
  startDesks: { floorId: string; poiId?: string; position: Vec2Px }[];   // random morning start points (≥ 3 recommended)
  npcHomes: Record<string, { floorId: string; position: Vec2Px }>;      // key referenced by content packs (doc 13 §5)
  vendors: { floorId: string; position: Vec2Px; kind: 'vending' | 'cafe' }[];
  itRoom?: { floorId: string; roomId: string };
  trainingRoom?: { floorId: string; roomId: string };
  extra: Record<string, { floorId: string; position?: Vec2Px; roomId?: string; poiId?: string }>;
  // Reserved `extra` keys: `managerOffice` (Phase 2, SCR-015; a room or position).
}
```

Rules:
- Stairs connect only **adjacent** stops (by level). Elevators connect any pair of stops.
- The editor proposes `startDesks` from all `workstation` POIs (hoteling desks) and lets the user add or remove desks.
- A floor may have no stop for a connector (e.g., a stair that does not reach the roof).

## 4. `ImportProfile` (reusable per building or organization)

```ts
/** Legend colors, icon library and tuning for one floor plan style. */
interface ImportProfile {
  schemaVersion: 1;
  id: string;
  name: string;                       // "Zoom Workplace (default)"
  layers: Record<LayerName, ColorRule>;
  icons: IconTemplate[];
  doorWidthM: number;
  ocr: { whitelist: string; labelPatterns: string[] };   // regex sources
  overrides: Partial<ImporterConfig>;   // any default threshold (doc 05 §10)
}

type LayerName = 'ink' | 'badgePurple' | 'badgeGreen' | 'overlayGreen' | 'overlayRaspberry'
               | 'restricted' | 'baseGray' | 'white';

interface ColorRule {
  samples: [number, number, number][];  // sRGB samples (eyedropper or defaults)
  maxDeltaE: number;                    // CIEDE2000 tolerance to the nearest sample
  maxLightness?: number;                // used by 'ink' (L* ceiling)
}

interface IconTemplate {
  kind: PoiKind;
  size: 24;                              // template is 24×24
  bits: string;                          // base64 of 576 bits (white glyph mask, row-major)
  source: 'default' | 'user';
}
```

A **default profile** ships with the app, built from doc 04 and from the glyphs in `fixtures/png/notation_sheet.png`.

## 5. `Settings`

The interface below describes existing settings. Work Week mechanics load their authored [gameplay rules](workweek/content-formats.md). Legacy decision speed and presentation settings are outside Work Week.

```ts
interface Settings {
  schemaVersion: 1;
  llm: { endpoint: string; model: string; apiKey: string; timeoutMs: number; replayMode: 'off' | 'record' | 'replay' };  // apiKey never exported
  graphics: { quality: 'low' | 'medium' | 'high'; lowWalls: boolean; minimap: boolean };
  game: {
    dayLengthMinutes: number;          // default 6 (≈ 30-minute run)
    decisionTimeScale: number;         // default 0.25 (doc 09 §3)
    seed?: number;
    presenterTools: boolean;           // default false
    savesAtDayStartOnly: boolean;      // default false
  };
  content: { activePackId: string };   // default 'sample-engineering'
  ui: { units: 'imperial' | 'metric' };
}
```

## 5a. Legacy `SaveGame` proposal

The Work Week MVP resumes from a saved morning with the same authored inputs and resolved selections. See [clock and daily state](workweek/gameplay-design.md#clock-and-daily-state) for checkpoint behavior and [building finishes](workweek/content-formats.md#building-finishes) for the independently loaded appearance data. The gameplay checkpoint retains the run’s LLM-use count.

```ts
/** Complete, versioned run state. A load reproduces the exact situation. */
interface SaveGame {
  schemaVersion: 1;
  slot: 'auto' | 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6';
  savedAt: string;                       // ISO 8601 (real time)
  label: string;                         // "Wed 13:55 — 142 PP"
  buildingId: string; buildingUpdatedAt: string;
  pack: { id: string; version: string };
  seed: number; rngState: number[];
  day: 1 | 2 | 3 | 4 | 5; gameMinute: number;      // minutes since 09:00
  player: { floorId: string; pos: [number, number]; facing: number; startDeskIndex: number };
  meters: Record<'thirst' | 'hunger' | 'bladder' | 'happiness', number>;
  ep: number; pp: number;
  skills: string[]; items: Record<string, number>; buffs: { effect: unknown; untilMinute: number; day: number }[];
  talkingPoints: string[];
  quests: Record<string, { state: string; objectiveIndex: number; boundRooms: Record<string, string>; startedAt?: number }>;
  flags: string[];
  trainings: Record<string, { state: 'notTaken' | 'passed' | 'failed'; score?: number }>;
  inbox: { emailId: string; arrivedAt: number; read: boolean; actedOn?: string }[];
  npcs: Record<string, { floorId: string; pos: [number, number]; state: string; cooldownUntil?: number }>;
  history: { day: number; minute: number; event: string; ep?: number; pp?: number }[];   // for recaps
  dailyOffers: Record<number, string[]>;
}
```

Saves are stored in IndexedDB (`StoragePort.saveGame/loadGame/listSaves`). They are validated like other persisted data, and refused if the building or pack version changed.

## 6. Export file format (`.9to5.json`)

```json
{
  "format": "9to5-building",
  "formatVersion": 1,
  "building": { "...": "BuildingSpec" },
  "profile": { "...": "ImportProfile" },
  "images": { "<sha256>": "data:image/webp;base64,..." }
}
```

`images` is present only if the user opts in (NFR-PRIV-01). Settings are never exported.

## 7. Validation and versioning

- Zod schemas in `core/schema` define every persisted type. TypeScript types are inferred from them; there are no duplicate hand-written types.
- Loading runs: parse JSON → detect `schemaVersion` → apply migrations in order → validate → check invariants.
- Invariants (checked on save and load; violations reported with element IDs):
  1. Room polygons are simple, with **positive signed area (shoelace formula) in image coordinates**. (Image space is y-down, so "counter-clockwise" would be ambiguous.)
  2. Every door lies within `2 × thicknessPx` of each host wall.
  3. Connector stops reference existing floors; no floor appears twice in one connector.
  4. Markers reference existing floors, rooms and POIs; start desks and vendor spots lie on walkable cells.
  5. Floor levels are unique; `elevationM` increases with level.
- Unknown fields are rejected (strict schemas), except inside `markers.extra`.

## 8. Derived models (never persisted)

| Model | Built by | Contents |
|---|---|---|
| `FloorModel` | `world.buildFloorModel(spec, floorId, config)` | Nav grid, room lookup grid, connector trigger zones, spawn points, geometry descriptions, `CollisionGeometry` with `clearance`/`reach` maps (doc 08 §4–5), `doors: DoorInfo[]` (doc 07 §1) |
| `NavGrid` | `world` | `Uint8Array` cell flags (`WALKABLE`, `WALL`, `OBSTACLE`, `RESTRICTED`, `OUTSIDE`, `DOOR`), cell size (default 0.15 m), origin |
| `GeometryDescription` | `world` | Typed arrays for wall boxes, door frames, floor polygons by material, prop placements. Consumed by `render`. |

All derived models are deterministic functions of `BuildingSpec` + config.

## 9. Preset buildings

Presets are ordinary `BuildingSpec`s bundled into `9to5.html` so the game can be played without importing a plan (FR-APP-02).

- They live in `presets/` as `<id>.building.json` and are listed in `presets/catalog.json` (`id`, `name`, `description`, `file`, `floors`). Ids start with `preset-`.
- `preset-floor-1`, `preset-floor-2` and `preset-demo-office` (both floors, linked by Stair A and Elevator 1, three start desks on floor 2) are generated from the fixture truth files (`fixtures/truth/`, which come from the SVG sources) by `npm run presets` (`tools/make-presets.mjs`). `preset-loop-office` (3 floors, looping corridor, every notation element of doc 04, all marker kinds including `markers.extra.managerOffice`) is generated by `tools/preset-loop-office.mjs`.
- `npm run presets -- --check` and a unit test fail when a committed preset differs from what the generator produces, or fails validation (§7).
- Presets carry the current `schemaVersion`; when the schema changes they are regenerated, not migrated.
- Presets are read-only in the app. The editor offers "Copy preset into the editor", which saves a copy with a new `id` as a user building (FR-EDT-11).

## 10. Example (abridged)

```json
{
  "schemaVersion": 2,
  "id": "6f1d…",
  "name": "Demo Building",
  "doorWidthM": 0.9144,
  "defaults": { "wallHeightM": 2.75, "floorToFloorM": 4.0 },
  "floors": [{
    "id": "f1", "name": "Floor 1", "level": 1, "elevationM": 0, "wallHeightM": 2.75,
    "source": { "imageHash": "sha256:…", "widthPx": 720, "heightPx": 510 },
    "transform": { "metersPerPixel": 0.0381, "rotationRad": 0, "translateM": [0, 0] },
    "scaleEstimate": { "method": "door-leaf", "metersPerPixel": 0.0381, "confidence": 0.93, "samples": 7 },
    "walls": [{ "id": "f1-wall-0001", "origin": "auto", "confidence": 0.98,
                "a": [36, 70], "b": [264, 70], "thicknessPx": 6, "kind": "exterior" }],
    "doors": [{ "id": "f1-door-0003", "origin": "auto", "confidence": 0.9, "kind": "single",
                "center": [264, 148], "widthPx": 24, "wallAngleRad": 1.5708, "swingSide": -1,
                "hinge": "end", "leafLengthPx": 24, "hostWallIds": ["f1-wall-0004"], "leadsOutside": false }],
    "rooms": [{ "id": "f1-room-0001", "origin": "edited", "confidence": 1, "polygon": [[36,70],[264,70],[264,218],[36,218]],
                "label": "101", "name": "CONF", "type": "conference", "bookable": true, "restricted": false, "labelSource": "ocr" }],
    "pois": [], "obstacles": [], "bookableAreas": [], "restrictedAreas": [], "texts": []
  }],
  "connectors": [{ "id": "stair-a", "kind": "stairs", "name": "Stair A",
                   "stops": [{ "floorId": "f1", "position": [253, 245] }, { "floorId": "f2", "position": [331, 307] }] }],
  "markers": { "startDesks": [{ "floorId": "f2", "position": [385, 474] }], "npcHomes": {}, "vendors": [], "extra": {} }
}
```

# 06 — Building Editor (Import Wizard)

## 1. Purpose

The editor turns screenshots into a validated `BuildingSpec`. Automatic extraction does most of the work. The user confirms, corrects, and adds what the plan cannot show: floor order, scale confirmation, connectors and gameplay markers.

Target effort (AC-3): ≤ 15 min for the first floor (including one-time legend setup), ≤ 5 min for each additional floor.

## 2. Layout

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ◀ Back   Building: "HQ"   [1 Floors][2 Legend][3 Scale][4 Extract][5 Review][6 Align & Link][7 Preview] │
├───────────────┬──────────────────────────────────────────┬───────────────┤
│ Step panel    │ Canvas (2D plan view: source image +     │ Inspector     │
│ (instructions,│ layers; pan/zoom; tools)                  │ (selected     │
│ controls)     │                                           │ element props)│
├───────────────┴──────────────────────────────────────────┴───────────────┤
│ Status bar: progress · warnings (click to jump) · undo/redo · Save       │
└──────────────────────────────────────────────────────────────────────────┘
```

- **Canvas:** a 2D WebGL or Canvas2D view of the source image with toggleable layers (doc 05 diagnostic layers). Mouse wheel zooms, right-drag or Space+drag pans. Selection highlights elements; hovering shows a tooltip (kind, ID, confidence).
- The step tabs show completion state (✓, ⚠ warnings, ● current). Steps are always navigable; later steps show "needs update" when an earlier step changes.

## 3. Steps

### Step 1 — Floors
- Add screenshots (drop, paste, file picker, or pick from the **blueprint folder** list: the PNG, WebP and JPEG files of the folder chosen in Settings → Files, FR-PLT-05). One image per floor. Listing the folder may ask for read access again, so it runs from a click.
- **Start from a preset:** "Copy preset into the editor" (FR-EDT-11) creates a new user building from a bundled preset (doc 03 §9). It opens at the Review step with all elements marked `auto`; presets themselves stay read-only.
- For each floor: name, level (integer), floor-to-floor height (default 13 ft), optional crop rectangle.
- Reorder floors by drag. Levels auto-number from the order.
- Images are stored in IndexedDB by hash (`StoragePort.putImage`).

### Step 2 — Legend (once per profile)
- Select an existing `ImportProfile` or "Zoom Workplace (default)". Create a copy to modify.
- **Color layers:** for each layer (ink, purple badge, green badge, green overlay, raspberry overlay, restricted, base gray), show the current samples as swatches. The eyedropper adds a sample from the image (3×3 median). The tolerance slider shows a live preview: matching pixels tinted on the canvas.
- **Icon library:** after running S1–S2 on the first floor, show a grid of **unique detected glyphs** (clustered by template similarity), each with its auto-classified kind and match score. The user confirms or reassigns each cluster's kind with a dropdown. Confirmed clusters are added to the profile as `user` templates.
- Door width (default 36 in).
- Changes re-run S1 onward for all floors (debounced, in the worker).

### Step 3 — Scale
- Per floor: the automatic estimate (method, px/ft, confidence, sample count) and a histogram of door samples.
- Overlay: a 1-ft grid and a 6-ft person silhouette that follows the cursor.
- Overrides:
  - **Reference line:** click two points and type a distance (ft/in or m).
  - **Manual:** type px per foot.
- If confidence < 0.5, the step shows ⚠ and requires explicit confirmation.
- Optional: "Apply this floor's scale to all floors" (when screenshots share a zoom level).

### Step 4 — Extract
- "Run extraction" on all floors (S0–S11), with per-floor, per-stage progress.
- Afterwards: summary cards per floor (counts, warnings, mean confidence) and a **diagnostic overlay export** button (PNG + JSON report) per floor (FR-IMP-15).
- Re-running keeps `edited`/`manual` elements unless the user confirms "discard edits" (FR-EDT-09).

### Step 5 — Review & Label
Tools (keyboard shortcut in brackets):

| Tool | Behavior |
|---|---|
| Select [V] | Click selects; Shift adds to the selection; drag draws a marquee; Delete removes |
| Wall [W] | Click-click draws a wall; Shift constrains to 0/45/90°; snaps to endpoints (8 px) |
| Door [D] | Click on a wall to insert a door of the standard width; drag to adjust width; F flips swing; H flips hinge |
| Opening [O] | Like door, without a leaf |
| Room split [S] | Draw a line across a room to split it (adds a wall with `kind: 'interior'`, flagged virtual if no ink) |
| Room merge [M] | Click two adjacent rooms |
| POI [P] | Click to add a POI; choose kind from a palette |
| Marker [K] | Place start desks, NPC home points (named keys), vendor spots, training room, IT room, optional spawn |
| Eraser mask [E] | Paint areas to ignore (e.g., stray UI, legends); re-runs S5+ |

- **Room list** (side panel): label, name, type, bookable, restricted, POI count, and OCR confidence, sorted by "needs attention" (no label, low OCR confidence, type unknown). Inline editing; pressing Enter moves to the next room. This is the fast OCR confirmation path.
- **Warnings list:** click to zoom to the location.
- **Undo/redo:** a command stack (≥ 50 steps). Every edit is a `Command` with `do`/`undo`, serializable for tests.
- Edited elements get `origin: 'edited'` and `confidence: 1`.
- **Start desks** are pre-filled from every `workstation` POI (hoteling desk badges). The user removes unsuitable ones or adds more (≥ 3 recommended).
- **Gameplay readiness panel** (FR-EDT-10): per floor, shows ✓/⚠ for water, restroom, kitchen, conference room, start desks and exit; click to jump to the floor.

### Step 6 — Align & Link
- **Alignment (auto):** match connector badges (elevator, stairs) across floors by kind and relative layout. Estimate a similarity transform (scale, rotation, translation) for each floor relative to floor 1 using ≥ 2 matched badges (least squares; RANSAC when ≥ 4 matches). Show matched pairs with lines.
- **Alignment (manual):** pick two corresponding points on this floor and the reference floor.
- **Check view:** onion-skin the current floor over the reference floor with an opacity slider.
- **Connectors:** auto-proposed from connector candidates (doc 05 S11), grouped across floors by aligned position (≤ 2 m apart after alignment) and kind. Each group becomes a connector with an editable name ("Stair A", "Elevator 1"). The user can:
  - confirm, rename, or delete a connector,
  - add or remove a floor stop,
  - add a connector manually by clicking a position on each floor.
- Validation: every floor except one-floor buildings must be reachable from the spawn floor through connectors (warning otherwise).

### Step 7 — Preview & Save
- A 3D fly-through using the game renderer (doc 07) with a free orbit camera and a floor selector.
- "Walk test": drop a player at the spawn point with Play-mode controls (no gameplay systems).
- **Save** validates the `BuildingSpec` (doc 03 §7). Errors block saving and link to the offending element; warnings don't block.
- Export `.9to5.json` (images optional, off by default).

## 4. Editor architecture

| Part | Responsibility |
|---|---|
| `ImportService` | Owns the importer worker; runs stages; orchestrates OCR through `TextRecognizerPort`; caches stage outputs per floor by (image hash, profile hash, stage). |
| `EditorStore` | Signals for the current building draft, selection, active tool, step states. |
| `CommandStack` | Undo/redo; commands operate on the draft only. |
| `DraftValidator` | Runs doc 03 invariants live; feeds the warnings list. |
| Step components | Preact components per step; no domain logic inside components. |
| `PlanCanvas` | Draws image + layers + interactive handles; converts screen ↔ image pixels. |

`FloorDraft` → `FloorSpec` conversion happens only on save (`draftToSpec`) and is a pure, tested function.

## 5. Testing requirements
- `draftToSpec` and every `Command` have unit tests (do → undo → equals original).
- Alignment estimation: unit tests with the fixture truth (`alignmentToFloor1`), with recovery within the tolerances in `fixtures/README.md`.
- Connector grouping: floor1 + floor2 fixtures produce exactly one stairs connector and one elevator connector, both with two stops.
- A scripted end-to-end test (Vitest + the stores, no browser) imports both fixtures, applies the truth labels, links connectors, saves, reloads and validates.
- The demo buildings are the bundled presets (doc 03 §9); the editor adds no separate `demo:build` script.

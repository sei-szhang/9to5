# 01 — Requirements

## 1. Goals

| ID | Goal |
|---|---|
| G1 | Turn real office floor plan screenshots into a playable multi-floor 3D building with minimal manual work. |
| G2 | Provide a workplace-training roguelite: one Work Week run, Monday–Friday, with workplace knowledge from authored content and a final PP score. See the [Work Week MVP requirements](workweek/requirements.md). |
| G3 | Be a showcase of software engineering practice: documented architecture, enforced module boundaries, automated tests against golden fixtures, CI, and a user manual. |
| G4 | Run on a locked-down work laptop: Chrome only, no installs, no executables, integrated graphics, possibly offline. |

## 2. Non-goals

- Photorealism. The look is clean low-poly.
- Multiplayer or any network service other than the optional LLM endpoint.
- Server-side code of any kind.
- Reading architectural CAD drawings. The input format is Zoom Workplace–style floor plan screenshots.
- Representing real people. All characters are fictional.

## 3. Operating environment

| Item | Constraint |
|---|---|
| Browser | Current Chrome (Chromium-based Edge SHOULD also work). |
| Hardware | Integrated GPU (WebGL 2). MUST remain usable with Chrome's software renderer, at reduced frame rate. |
| Delivery | One self-contained file, `9to5.html`, opened by double-clicking (`file://`). An optional `npm run serve` provides a local HTTP origin. |
| Network | None required. The optional LLM endpoint is OpenAI-compatible (e.g., Open WebUI), on the internal network. |
| Data sensitivity | Real floor plans are sensitive. They stay on the user's machine: only in browser storage (IndexedDB) and files the user exports. The app never uploads them anywhere. |

## 4. Phases

| Phase | Name | Scope | Detail level in this package |
|---|---|---|---|
| 1 | Walk my building | App shell, import wizard, importer pipeline, `BuildingSpec` storage, 3D level generation, isometric camera with cutaway, character movement, multi-floor transitions, diagnostics, settings, CI | **Full** |
| 2 | Work week | See [Work Week subphases](workweek/requirements.md) for interactions and Sudoku (1.1), full-week scoring and local LLM use (1.2), Calendar and meetings (1.3), and the separately scoped window renderer follow-up (1.4). | MVP design and acceptance cases |
| 3 | Original backlog | Historical list in doc 09 §20. The current Work Week minigame scope is in the [minigames guide](workweek/minigames.md). | Backlog |

The extension points in §5.8 support Work Week. “Phase 1” in the building requirements below refers to the building walker. The [Work Week roadmap](workweek/requirements.md) numbers its increments separately. The image importer and wizard requirements in this document describe the original building-walker workflow. Work Week uses the current structured floorplan input and the synthetic demo.

## 5. Functional requirements — Phase 1

### 5.1 App shell (APP)

| ID | Requirement |
|---|---|
| FR-APP-01 | Main menu with: **Play**, **Building Editor**, **Settings**, **About**. |
| FR-APP-02 | Play (`#/play`) lists the bundled **preset buildings** first (doc 03 §9: `preset-demo-office`, `preset-floor-1`, `preset-floor-2`, `preset-loop-office`), then the user's saved buildings, and starts one (`#/play/<id>`). Presets are read-only. With no saved buildings it also offers the editor. |
| FR-APP-03 | The editor is loaded only when opened (code splitting, or deferred initialization in the single-file build). |
| FR-APP-04 | A persistent, unobtrusive status area shows errors and long-running task progress. There are no blocking browser alerts or dialogs. |
| FR-APP-05 | The app shows its version and build hash in About. |

### 5.2 Importer (IMP): see doc 05

| ID | Requirement |
|---|---|
| FR-IMP-01 | Accepts PNG, JPEG and WebP images (paste, drag-and-drop, file picker, or the remembered blueprint folder, FR-PLT-05). |
| FR-IMP-02 | Separates the image into semantic layers: ink, purple badge, green badge, green overlay, raspberry overlay, restricted crimson, base gray, white. |
| FR-IMP-03 | Detects badges, classifies their glyph against an icon library, and masks badge plus rim before wall extraction. |
| FR-IMP-04 | Detects text regions. It OCRs dark base labels and white overlay captions separately. |
| FR-IMP-05 | Extracts walls as vector segments, bridging gaps hidden under badges. |
| FR-IMP-06 | Detects doors (gap plus diagonal leaf), double doors (two leaves) and leafless openings, with swing side. |
| FR-IMP-07 | Distinguishes and excludes non-walls: stair treads, dashed dividers, thin detail contours, text, legend swatches. |
| FR-IMP-08 | Detects restricted areas (thick crimson outline) and excludes the legend swatch. |
| FR-IMP-09 | Detects bookable areas (green or raspberry translucent overlays) and their captions. Overlay color MUST NOT determine room type. It is booking status at screenshot time. |
| FR-IMP-10 | Estimates scale from the median door-leaf length, assuming a configurable standard door width (default 36 in), and reports a confidence value. |
| FR-IMP-11 | Builds an occupancy grid and segments rooms. Doorways are closed during segmentation. |
| FR-IMP-12 | Assigns room labels and names from OCR, and assigns POIs to rooms by position. |
| FR-IMP-13 | Runs in a Web Worker. The UI stays responsive and shows per-stage progress. |
| FR-IMP-14 | Is deterministic: the same image and profile always produce the same output. |
| FR-IMP-15 | Exports a **diagnostic overlay** PNG (detections drawn over the source) and a JSON report of counts, confidences and warnings. |
| FR-IMP-16 | Every pipeline stage is a pure function, testable outside the browser (Node + Vitest), with OCR replaced by a stub. |

### 5.3 Building editor (EDT): see doc 06

| ID | Requirement |
|---|---|
| FR-EDT-01 | A wizard with these steps: Floors → Legend → Scale → Extract → Review & Label → Align & Link → Preview & Save. |
| FR-EDT-02 | Each step saves its result. The user can return to any step, and later steps update without redoing unrelated work. |
| FR-EDT-03 | Legend step: eyedropper color picking per layer, and labeling one example of each icon glyph. Saved as a reusable `ImportProfile`. |
| FR-EDT-04 | Scale step: shows the automatic estimate with confidence, a 1-ft grid and a 6-ft person silhouette overlay. Supports two-point reference-distance and manual overrides. |
| FR-EDT-05 | Review step: toggle layers; add, delete and move walls, doors and openings; merge and split rooms; edit labels and room types; reassign POIs; mark gameplay markers: **start desks** (auto-suggested from workstation badges), **NPC home points**, **vendor spots**, training room, IT room, optional spawn. |
| FR-EDT-10 | Gameplay readiness check: warn when a floor has no water, restroom or kitchen POI, when the building has fewer than 3 start desks or no conference room, or when no exit door exists (needed for "go out to eat"). |
| FR-EDT-06 | Align & Link step: automatic floor alignment from matching connector badges, with manual two-point override. Stairs and elevator suggestions are shown on all floors for the user to confirm. |
| FR-EDT-07 | Preview step: a 3D fly-through of the building using the game renderer. |
| FR-EDT-08 | Undo and redo within the review step (at least 50 steps). |
| FR-EDT-11 | "Copy preset into the editor": saves a copy of a preset building with a new id as a user building, so presets can be a starting point. |
| FR-EDT-09 | Every element records whether it was `auto` or `edited`. Re-running extraction MUST NOT overwrite edited elements without confirmation. |

### 5.4 Building data and storage (BLD): see doc 03

| ID | Requirement |
|---|---|
| FR-BLD-01 | Buildings, import profiles and source images are stored in IndexedDB. |
| FR-BLD-02 | Export and import a building as a single `.9to5.json` file, with source images optionally embedded. Exporting without images is the default. |
| FR-BLD-03 | All persisted data is validated against a versioned schema on load, with migrations for older versions. |
| FR-BLD-04 | The derived navigation grid and meshes are never persisted. They are regenerated deterministically from `BuildingSpec`. |

### 5.5 World and camera (WLD): see doc 07

| ID | Requirement |
|---|---|
| FR-WLD-01 | Generates a low-poly 3D level for a floor: floor slabs per room type, extruded walls, door frames and open door leaves, restricted rooms shown closed with a neutral "Closed Area" sign, props at POIs, and room number plaques. |
| FR-WLD-02 | Diablo-style camera: perspective with narrow FOV, default yaw 45° that the player can turn by dragging with the right mouse button (Home resets it), fixed pitch of about 55°, follows the player smoothly, with limited zoom. |
| FR-WLD-03 | Wall cutaway: walls between the camera and the player fade or drop to knee height; a "low walls" toggle is provided. |
| FR-WLD-04 | A north-up minimap shows the current floor plan, the player, connectors and the camera's view cone, with the floor and room name above it. |
| FR-WLD-05 | Each building is shown **uniformly enlarged** by a world scale `k` ≥ 1 (derived per building, overridable) so that corridors are at least 3 person widths and doors at least 1.8 person widths, keeping the plan's proportions. Doors still too narrow after scaling are widened in place. Heights are not scaled (doc 07 §1a). |

### 5.6 Simulation and movement (MOV): see doc 08

| ID | Requirement |
|---|---|
| FR-MOV-01 | Click-to-move (A* on the nav grid, with path smoothing) and WASD movement relative to the camera. Keyboard input cancels a click path. |
| FR-MOV-02 | Collision against the exact wall, obstacle and restricted geometry (not grid cells). The player cannot enter walls, restricted rooms, obstacles, or outside the building. |
| FR-MOV-03 | Interact (E key, or an action in the object menu) with connectors: stairs move one floor up or down; elevators show a floor picker. The transition fades out and in and places the player at the linked connector. |
| FR-MOV-04 | Fixed-timestep simulation (default 30 Hz) with interpolated rendering, and a seeded random number generator. |
| FR-MOV-06 | Clicking an object (POI, connector stop, door or opening) opens a menu that describes it (what it is, its room, its state) and lists actions (doc 08 §3a). |
| FR-MOV-05 | A procedural low-poly character (no external art assets) with walk and idle animations. |

### 5.7 Platform and settings (PLT)

| ID | Requirement |
|---|---|
| FR-PLT-01 | Settings: LLM endpoint URL, model name, API key (stored locally, masked), a "test connection" button, graphics quality, low walls, minimap and units. Work Week gameplay settings are defined by its [rules file](workweek/content-formats.md), with the configured local endpoint used for workstation Chat and Work Week 1.2 in-task Chat and Ask for help. |
| FR-PLT-02 | An LLM client interface for OpenAI-compatible chat completions. Existing connection testing, Work Week workstation Chat and 1.2 in-task assistance use the configured local endpoint. The app grades tasks using authored answers and game rules. |
| FR-PLT-03 | A storage interface over IndexedDB, with an in-memory implementation for tests. |
| FR-PLT-04 | A capability check at startup (WebGL 2, IndexedDB, workers, OCR availability) shown in About, with clear fallbacks. |
| FR-PLT-05 | Settings → Files: the user can choose a folder of floor plan screenshots once. The app remembers it in the browser, and the editor's Floors step lists its PNG, WebP and JPEG files in addition to paste, drag-and-drop and the file picker. The folder is read only; nothing is uploaded or written. Where the browser has no folder picker, the file picker is used. The folder is browser-local state, not part of `Settings`, `BuildingSpec` or any export (doc 02 §4 `BlueprintFolderPort`). |

### 5.8 Content and Work Week extension points (CNT, EXT)

| ID | Requirement |
|---|---|
| FR-CNT-01 | Validate versioned Work Week banks and setup against the [schemas and reference rules](workweek/content-formats.md). The rules and fixtures use authored data. |
| FR-CNT-02 | Load the Work Week [sample setup](../content/preset/full-scenario-test/full-scenario-test.scnr) with useful validation diagnostics. Existing legacy pack workflows, where present, are separate from the MVP entry point. |
| FR-EXT-01 | Sim/ECS: new component types and systems can be registered without editing existing ones (doc 08 §1–2). |
| FR-EXT-02 | Typed event bus with `FloorChanged`, `PlayerInteracted`, `RoomEntered` emitted in Phase 1. |
| FR-EXT-03 | Interactable kinds are an open registry. |
| FR-EXT-04 | `world` queries: `roomAt`, `roomsWhere(selector)`, `poisWhere(selector)`, `nearestPoi(kind, from)`, `pathDistance(a, b)`. |
| FR-EXT-05 | Game clock separate from physics steps, with a time-scale hook (doc 08 §2a). |
| FR-EXT-06 | `ui` modal host and HUD slots; `StoragePort` supports save slots and content packs. |

## 6. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-PERF-01 | ≥ 50 FPS average on the work laptop's integrated GPU for a floor of 1,600 × 1,100 source pixels. ≥ 20 FPS with Chrome's software renderer. |
| NFR-PERF-02 | Importing one floor (all automatic stages, excluding OCR) completes in under 5 s. OCR completes in under 20 s per floor. |
| NFR-PERF-03 | A floor transition completes in under 1.5 s, including level generation from `BuildingSpec`. |
| NFR-OFFL-01 | No network requests except to the user-configured LLM endpoint. No CDNs, web fonts, or analytics. |
| NFR-OFFL-02 | `9to5.html` works from `file://`. Any feature that cannot (e.g., OCR, if the spike fails) degrades gracefully with a clear message. |
| NFR-SEC-01 | Imported images and building files are treated as untrusted input: decoded only through browser image APIs, and JSON validated against the schema. User text is never inserted as HTML. |
| NFR-SEC-02 | The API key is stored only in local browser storage, never exported in building files, and never logged. |
| NFR-PRIV-01 | Exported building files exclude source images unless the user explicitly opts in. |
| NFR-DET-01 | Importer and simulation are deterministic for a given input and seed. |
| NFR-MAINT-01 | Module boundaries (doc 02) are enforced automatically in CI. |
| NFR-MAINT-02 | TypeScript `strict`, no `any` in exported APIs, lint clean, formatted. |
| NFR-MAINT-03 | Every exported function, class and type has a short TSDoc summary. |
| NFR-SIZE-01 | ≥ 5,000 LOC of TypeScript (excluding comments and blank lines), measured in CI with `scripts/sloc.sh` (same rules as `cloc`). App code and test code are reported separately. App code alone SHOULD exceed 5,000 by the end of Phase 2. |
| NFR-UX-01 | Professional, consistent UI: one design system (CSS custom properties), keyboard accessible, visible focus, no layout shifts. |
| NFR-UX-02 | Office-safe content: fictional names only, no security-evasion themes, no crude humor, neutral wording for bodily needs. Restricted areas are neutral and not part of gameplay. |

## 7. Phase 1 acceptance criteria

| ID | Criterion |
|---|---|
| AC-1 | All golden fixture tests pass within the tolerances in `fixtures/README.md`, for both PNG and WebP inputs. |
| AC-2 | The bundled preset `preset-demo-office` (fixtures floor1 + floor2) can be played from the Play lobby: walk from the floor 1 entry to room 206 on floor 2 using the stairs, and return by elevator. |
| AC-3 | A real Zoom Workplace screenshot imports, and editing to a usable floor takes ≤ 15 minutes for the first floor and ≤ 5 minutes for each additional floor (measured by the user). |
| AC-4 | NFR-PERF-01 is met on the work laptop. |
| AC-5 | `9to5.html` runs from `file://` on the work laptop with no network access. |
| AC-6 | CI (GitHub Actions, doc 10 §4) is green on `main`: every required job, including lint, typecheck, dependency rules, presets check, unit and golden tests, content packs, build with size budget, licenses, audit and the LOC report. |
| AC-7 | The user manual's Phase 1 chapters (doc 11) are complete. |

## 8. Spikes (do first; they can change the plan)

| ID | Question | Pass condition | Fallback |
|---|---|---|---|
| SP-1 | Does Tesseract.js run fully offline inside `9to5.html` from `file://`? | OCR of the fixture labels succeeds with the network disabled. | OCR available only in `npm run serve` mode; manual labeling in `file://` mode. |
| SP-2 | Does IndexedDB persist across sessions for `file://` pages on the work laptop? | Saved building present after restarting Chrome. | Export/import JSON becomes the primary persistence; a warning is shown. |
| SP-3 | Can the browser call the LLM endpoint (CORS, from a null origin)? | "Test connection" succeeds. | Work Week gameplay uses offline authored content. |
| SP-4 | WebGL 2 performance on the work laptop. | 10k instanced boxes at ≥ 50 FPS. | Lower default quality; merge more geometry. |
| SP-5 | Can a blob-URL Web Worker run untrusted challenge code from `file://` with network APIs disabled and a hard timeout (legacy challenge design)? | Sample pack solutions pass; an infinite loop is terminated within 1.5 s. | Run code challenges only in `npm run serve` mode; offline, use predict/bug formats only. |

## 9. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Real screenshots differ from the fixtures | Poor extraction | Configurable thresholds, review UI, the validation loop (doc 12), new fixtures added for each failure |
| OCR misreads small labels | Manual corrections | Preprocessing, character whitelists, pattern validation, a quick review list |
| Integrated GPU too slow | Choppy demo | Merged geometry, instancing, quality settings, SP-4 done early |
| LLM endpoint unavailable on demo day | AI Chat and in-task help are unavailable | Work Week tasks, puzzle banks and scoring work offline. |

# Spec change requests

Proposed changes to the spec package. Implementation work does not edit the spec documents (kickoff rule); the design work folds accepted SCRs into the next spec version.

**Spec v1.2 (2026-12-15)** folds in SCR-001 to SCR-014 and SCR-016 to SCR-021. SCR-015 stays proposed (Phase 2, needs design). See `docs/SPEC-CHANGELOG.md`.

SCR-001 to SCR-012: **folded into spec v1.2**.

| ID | Date | Document | Proposal | Reason |
|---|---|---|---|---|
| SCR-001 | 2026-12-14 | doc 02 §8 (Security) | Replace "plus the configured LLM origin" with "plus `http:`/`https:` for the LLM endpoint configured at run time". | A meta CSP is fixed when the page loads, before Settings are read (D-004). |
| SCR-002 | 2026-12-14 | doc 10 §2 | End module `from` paths with `/` (`'^src/core/'`), and list the rules for `ui`, `render`, `sim`, `world` and `importer`. | `^src/sim` also matches `src/sim-utils.ts`. The doc 02 §3 table has more constraints than the sketch encodes (D-011). |
| SCR-003 | 2026-12-14 | doc 02 §2 | "TypeScript 6.0" (or "the newest version supported by typescript-eslint"). Add the dev-only tools `playwright-core` and `globals` (ADR-016). | D-002, ADR-016. |
| SCR-004 | 2026-12-14 | `fixtures/README.md` (Truth file contents) | State that `rooms[].labelAt` is the horizontal center of the label on its text baseline. | A crop centered on `labelAt` cuts the text in half (D-016). |
| SCR-005 | 2026-12-14 | ADR-009 (Consequences) | Add: "From `file://`, the OCR core and language data must be embedded in the single worker blob; a blob worker cannot load another blob URL." | SP-1 finding (D-005). |
| SCR-006 | 2026-12-14 | `prompts/implementation-kickoff.md` | Bring it in line with the variant sent in chat, or note which is authoritative (SP-5 placement, markers in M4, `content/` protection). | Two different versions exist (D-001). |
| SCR-007 | 2026-12-14 | doc 09 §18 | Replace the single `run` method with doc 02's `runFunction` and `runSnippet`. | Two definitions conflict; `predict` needs snippets (D-018). |
| SCR-008 | 2026-12-14 | doc 03 §7 invariant 1 | Say "positive signed area (shoelace) in image coordinates" instead of "counter-clockwise". | Image space is y-down, so "counter-clockwise" is ambiguous (D-019). |
| SCR-009 | 2026-12-14 | doc 02 §4 `StoragePort` | Add `deletePack`. Store packs as an opaque `StoredPack` record, since `core` cannot reference `ContentPack`. | D-020, D-021. |
| SCR-010 | 2026-12-14 | doc 13 §1, doc 09 | Define `GameBalance` (field names and defaults) or point to its definition. | Referenced but undefined (D-025). |
| SCR-011 | 2026-12-14 | doc 10 §3 (Performance row) | "Vitest timing tests (`npm run test:perf`)" instead of "Vitest bench". | Vitest 5 API change (D-030). |
| SCR-012 | 2026-12-14 | doc 08 §5 | Mention Jump Point Search as the expected way to meet the 10 ms budget on open office floors. | Plain A* misses the budget by 2–4× on 400 × 280 grids (D-028). |

From SCR-013 on, entries use the owner's template (2026-12-15).

## SCR-013: Remembered blueprint folder outside the app
- Date / milestone: 2026-12-15 / M2.1 (owner feedback on M2, item 4)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 01 §5.7 FR-PLT-01 (Settings) and §5.2 FR-IMP-01 (image sources); doc 02 §4 (ports); doc 06 step 1 "Floors"; doc 11 (Settings and editor chapters).
- Change: Add a requirement: "The user can choose a folder of floor plan screenshots once (Settings → Files). The app remembers it in the browser and the editor's Floors step lists PNG, WebP and JPEG files from it, in addition to paste, drag-and-drop and the file picker. The app reads the folder only; nothing is uploaded or written." Add `BlueprintFolderPort` (`supported`, `current`, `choose`, `listImages`, `forget`) to the ports in doc 02 §4. The folder handle is browser-local state: it is not part of `Settings`, `BuildingSpec` or any export, and it is not migrated.
- Reason: The owner rebuilds from each delivered zip in a fresh folder and does not want to copy screenshots into it every time. A browser cannot open a typed file path, so "configured path" is implemented as a remembered folder handle (File System Access API). Verified in Chrome: the picker is available from `file://`, and `file://` pages in different folders share the same IndexedDB, so the folder survives unzipping a new build elsewhere.
- Impact on other modules / phases: `core` (new port type), `platform` (adapter, separate `nine-to-five-handles` database, D-033), `app` (Settings → Files). M4 editor uses `listImages()` in the Floors step. Privacy rules of doc 12 are unchanged: screenshots stay on the laptop and in browser storage. Browsers without the API (Firefox, Safari) fall back to the file picker.

## SCR-014: Preset office maps, playable from the main menu
- Date / milestone: 2026-12-15 / proposed after M2 (owner feedback item 2); implemented in the presets-and-walking milestone (M5 brought forward)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 01 §5.1 FR-APP-01 and FR-APP-02 (menu, demo building), §5.6 acceptance criteria; doc 03 (where preset `BuildingSpec`s live and how they are versioned); doc 06 (M4 `demo:build`); doc 11 (Play chapter); `prompts/implementation-kickoff.md` milestone table (M4 demo building, M5 order); `fixtures/README.md`.
- Change: Preset buildings are ordinary `BuildingSpec`s in `presets/` (`preset-demo-office`: floors 1 and 2 linked by Stair A and Elevator 1, three start desks on floor 2; `preset-floor-1`; `preset-floor-2`), listed in `presets/catalog.json` and embedded in the single HTML file. They are generated straight from the fixture ground truth (`fixtures/truth/`, derived from the SVG sources) by `npm run presets`; `--check` mode and a unit test keep them in sync and validate them. The Play lobby (`#/play`) lists presets first, then the user's saved buildings; `#/play/<id>` opens Play. Presets are read-only. Milestone order changed with the owner's agreement: presets and M5 (world, render, movement) before M3 (importer) and M4 (editor).
- Reason: Quick testing without loading full real plans, and an HTML file that is immediately demoable.
- Impact on other modules / phases: `app` (Play lobby, routing), the build (bundled JSON, about 60 KB), `world` and `sim` tests (presets are their fixtures). No schema change. Still open: a "copy preset into the editor" action (M4).
- Update (issue #4, human's design decisions): a third preset, `preset-loop-office` ("Loop office (3 floors)"), is **generated** by `tools/preset-loop-office.mjs` rather than drawn as a fixture. Three floors share one shell: an outer ring of rooms, a **looping corridor** split by openings into four sections, and a core with Stair A, Stair B, the elevator lobby and car, restrooms, a restricted riser and storage. Together the floors use every notation element of doc 04 (every `PoiKind` except `unknown`, every `RoomType` except `unknown`, single and double doors, openings, doors leading outside, both overlay statuses with a truncated caption, restricted areas, columns, shafts, stair treads, fixtures, all three label patterns). It has a vending machine and a cafe (`markers.vendors`), a training room (`markers.trainingRoom`), a manager office (`markers.extra.managerOffice`, for SCR-015), a restricted IT room (`markers.itRoom`), 14 start desks and a spawn in the floor 1 main lobby. A unit test asserts that coverage, the corridor loop and reachability from every connector. **The presets replace M4's `npm run demo:build`**: AC-2 and the manual use the bundled presets (`preset-demo-office`) as the demo buildings, and M4 adds no `demo:build` script (doc 06, doc 01 §5.6, kickoff milestone table to update).

## SCR-015: Manager NPC and in-person meetings
- Date / milestone: 2026-12-15 / proposed after M2 (owner feedback item 3)
- Status: proposed (needs design before implementation; not part of spec v1.2)
- Spec sections affected: doc 09 §4 (economy and reward formula), §6 (NPC archetypes), §8 (inbox: invitations), §10 (quests), §14 (end of day), §16 (HUD), §19 (acceptance criteria); doc 13 (content pack schema: NPC role, meetings, quest steps, effects); doc 03 §5a (`SaveGame`: meeting attendance) and markers (manager office, meeting rooms); doc 06 / FR-EDT-05 and FR-EDT-10 (marking the manager's office, readiness check); doc 08 (NPC schedules already list `meeting(room)`).
- Change: (1) A **manager** NPC role: a key NPC who is the target of some quest steps ("visit your manager"), sends briefings, and has an office or home location. (2) **In-person meetings**: scheduled events with a room, start time and duration. Attending means being in the room during the meeting. Attending, arriving late or skipping each have effects on EP, PP and happiness, both positive and negative (for example, skipping costs PP and manager standing but saves time for a quest that pays more). Meetings come from content (fixed per day, or sent as inbox invitations) and are scored by the rules engine.
- Reason: Gives the work week real scheduling tradeoffs and a central character, as the owner requested.
- Impact on other modules / phases: Cross-cutting, Phase 2 only. Content pack schema (new `meetings` section, NPC `role`, quest step and condition kinds, effects), validator rules and the sample pack; `SaveGame` (attendance history, manager relationship if it exists); `rules` (meeting scheduler, lateness, effects); `sim` (NPCs walk to meeting rooms); `world` (room selectors for meeting rooms, manager office marker); `ui` (calendar or next-meeting HUD slot, reminders). Open design questions: whether the manager is one fixed role or a per-pack NPC flag; how lateness is graded (minutes late versus a grace window); whether meetings pause other activities or overlap them; whether skipping can be announced in advance (decline the invitation) with different consequences; how meetings interact with the Wednesday status review and Friday presentation, which are already meeting-like. Nothing to implement in Phase 1; the M2 content schema is unaffected until the design lands.

## SCR-016: Collision and clearance against exact geometry, not grid cells
- Date / milestone: 2026-12-15 / presets and walking (M5)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 08 §4 (collision against the nav grid, invariant), §5 (clearance map, traversability, smoothing); doc 07 §1 (`FloorModel` outputs, wall rasterization width).
- Change: The `FloorModel` gains a `CollisionGeometry` (wall segments as capsules, obstacle and restricted polygons, bars across doors that lead outside; closed doors stay solid) with a signed distance query. (1) The clearance map is the distance from each cell center to this geometry, plus a `reach` map (best distance among 3 × 3 samples in the cell). (2) Traversable means `clearance` ≥ radius; a path search falls back to `reach` ≥ radius when no such path exists (D-035). (3) Movement collision pushes the circle out of the exact geometry (X then Z, diagonal nudge, sidestep along walls) instead of out of blocked cells. The nav grid flags stay as specified and are still used for room lookup, flood fills and the "never inside a blocked cell" check. The property test asserts that the player circle never overlaps the geometry by more than 0.02 m and its center never enters a WALL, OBSTACLE, RESTRICTED or OUTSIDE cell over 10,000 random ticks.
- Reason: Cell-based clearance rounds every gap down to whole 0.15 m cells, which closed real gaps (0.71 m beside the floor 2 stairs) to a 0.56 m player and made walking along walls feel jagged.
- Impact on other modules / phases: `world` (new `collision-geometry.ts`, `clearance`/`reach` arrays in `FloorModel`), `sim` (collision). Phase 2 NPCs use the same navigator and collision. Building a floor model stays within budget (about 0.2 s per preset floor in Node, against the 1.5 s floor-change budget of NFR-PERF-03).


## SCR-017: CI runs on GitHub Actions, with a hosted preview of main
- Date / milestone: 2026-12-15 / CI setup (issue #7)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 10 §4 (CI pipeline as `.gitlab-ci.yml`, job list), AC-6 (CI runs lint, typecheck, dependency rules, tests, build and LOC report), M1 deliverables (CI config).
- Change: The CI platform is GitHub Actions (`.github/workflows/ci.yml`), because the repository lives on GitHub. One job runs the doc 10 §4 verify, test and build jobs (lint, format, typecheck, module boundaries, presets check, unit and golden tests with coverage, content packs, build, size budget) and the SLOC report from `scripts/sloc.sh` instead of `cloc`. Every run uploads `9to5.html` with its SHA-256 as an artifact. New: pushes to `main` deploy `9to5.html` to GitHub Pages (https://sei-szhang.github.io/9to5/) as a playable preview, switched by the repository variable `PAGES_ENABLED`. The licenses, audit, semgrep, SBOM and perf jobs are not ported yet and stay in `.gitlab-ci.yml`, which is kept. Details in D-042.
- Reason: `.gitlab-ci.yml` never ran on GitHub, so nothing checked pull requests; the owner wants hands-off merges gated on green CI and a clickable build.
- Impact on other modules / phases: None on app code. Doc 10 §4 should name GitHub Actions (or allow either), list the Pages preview, and say which of the security and report jobs are required. The repository is public so that Pages works without a paid plan.

## SCR-018: Importer S1 defaults for dark strokes
- Date / milestone: 2026-12-15 / M3 importer (issue #1)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 05 §10 (`inkMaxL` default 42), doc 05 S1 (classification priority: ink before colored layers).
- Change: `inkMaxL` defaults to 46. In S1, a pixel at or below `inkMaxL` with chroma ≥ 40 whose nearest red sample is crimson is classified CRIMSON, not INK. All other dark pixels stay INK, including dark raspberry overlay edges, which S5 removes as overlay edge strokes. Details in D-043 and D-046.
- Reason: gray stair treads (L* ≈ 42.4) were lost at 42, and WebP compression darkens the restricted border below the ink threshold, which broke the restricted outline on floor 1 WebP.
- Impact on other modules / phases: Profiles that override `inkMaxL` are unaffected. The spec's S1 priority list and the §10 table should be updated; the S1 test "each reference color maps to its class" should note that dark overlay edge samples classify as ink.

## SCR-019: Rotate the camera with the right mouse button
- Date / milestone: 2026-12-15 / M6 (issue #10, from the human's laptop test #8)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 07 §5 (camera: yaw fixed at 45°), §6 (cutaway), §7 (minimap view cone); doc 08 §3 (input bindings); doc 11 (controls).
- Change: Holding the right mouse button and dragging horizontally turns the camera yaw around the player (0.008 rad per pixel; dragging right turns the view right). Home eases the yaw back to the default 45°. The browser context menu is suppressed on the Play canvas. Pitch and zoom are unchanged. WASD stays camera-relative at the current yaw and is re-applied while the camera turns. The cutaway already works from the camera position, so it hides the walls between camera and player at any yaw. The minimap stays north-up; its view cone follows the camera. The sun keeps its place relative to the camera. The controls hint lists "Right-drag turn · Home reset".
- Reason: With a fixed yaw, room plaques on walls facing away from the camera could not be read, and the view always faced one way.
- Impact on other modules / phases: `render` (mutable yaw, `RenderHandle.rotateByDrag` and `resetYaw`), `game` (input). No data format change. Settings could later expose the rotation speed or an inverted drag.

## SCR-020: Click an object to open its info menu
- Date / milestone: 2026-12-15 / M6 (issue #11, from the human's laptop test #8)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 08 §3 (input: a left click on an interactable walks to it and interacts on arrival), §8 (HUD); doc 07 §1 (`FloorModel`); doc 11 (controls).
- Change: A left click within 0.75 m of an object (a POI, a stairs or elevator stop, or a door or opening within its half width) no longer walks there. It opens a small menu at the cursor with what the object is (vending machine and cafe come from `markers.vendors`), which room it is in (doors: the rooms on both sides, or "outside"), and its state (doors: open, or closed into a restricted area; stairs and elevator: the floors served; desks: start desk). The menu's entries are actions: "Take Stair A" / "Call the elevator" keep the old walk-and-use behaviour, "Go here" walks to the object, and Close (Esc) dismisses it. Entries are a list, so later actions (open a door, buy from the vending machine) are added as more entries. A click on bare floor still walks, and holding the button still steers. A click on the minimap is unchanged (walks, and uses a connector it lands on). Esc closes the menu before it opens the pause menu. `FloorModel` gains `doors` (`DoorInfo`: kind, plan position, width, closed, leads outside, room ids).
- Reason: The human wants to inspect objects; actions come later.
- Impact on other modules / phases: `world` (`FloorModel.doors`, derived, not persisted), `game` (picking, menu UI). No data format change. Phase 2 interactions (vending, NPCs) should add their actions to this menu.

## SCR-021: World scale: enlarge each building evenly so corridors and doors are roomy
- Date / milestone: 2026-12-15 / spec v1.2 (issue #21, the human chose "scale the whole floor evenly")
- Status: in spec v1.2; implementation pending
- Spec sections affected: doc 01 FR-WLD-05 (new); doc 03 §1 (game space), §3 `BuildingSpec.worldScale`, `schemaVersion` 2; doc 07 §1, §1a (new); doc 08 §9 tests; doc 06 Preview step (override); doc 11 chapter 6.
- Change: Plan geometry is shown uniformly enlarged by one factor `k` per building, derived so the narrowest corridors (10th percentile of corridor typical width) are ≥ 3 person widths and doors ≥ 1.8 person widths (person width = 2 × collider radius = 0.56 m), clamped to [1, 1.6]. Heights, wall thickness, props, nav cell size and movement parameters are not scaled. Doors still narrower than 1.8 person widths after scaling are widened in place (derived only). `BuildingSpec.worldScale` optionally overrides the derived value; `schemaVersion` becomes 2 with a no-op migration.
- Reason: The human found rooms, corridors and doors too cramped for the character, and asked that the floor plan's proportions be kept.
- Impact on other modules / phases: `core` (schema v2, migration, config `personWidthM`, `corridorPersonWidths`, `doorPersonWidths`, `maxWorldScale`), `world` (`resolveWorldScale`, scaling before all derivations, door widening), `render` (consumes game-space geometry; nothing new), `editor` (Preview shows and overrides `k`), presets (regenerated at schema v2), tests (pinned `k` per preset). `sim` is unchanged. Phase 2 travel times grow by about `k`; doc 09 balance numbers are unchanged until playtesting says otherwise.

## SCR-022: Full-floor map for finding rooms
- Date / milestone: 2026-12-15 / M6 (issue #23, split from the human's issue #22)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §8 (Phase 1 HUD), doc 08 key table (§3), doc 07 §7 (minimap); doc 11 (controls).
- Change: Tab, or a Map button next to Menu, opens a large map of one floor over the Play screen: every room with its label and name (the name only where it fits), stairs and elevators, POIs, the player and the camera's view cone (live, on the player's floor). A floor switcher shows any floor. A search box finds rooms on every floor by label, name or type; hovering a result shows it on its floor, Enter or a click walks there. A click on a room walks to the room's interior point; a click outside rooms walks to that point (and uses a stairs or elevator stop it lands on, as the minimap does). A target on another floor is reached one connector at a time: the player walks to the connector that reaches the target floor, or the one that gets closest, nearest first, and the floor is picked automatically; WASD, a click in the view or on the minimap, or "Stay here" cancels the walk. The map does not pause the simulation. Esc and Tab close it. M still toggles the minimap.
- Reason: Once gameplay exists the player needs to find specific rooms (issue #22).
- Impact on other modules / phases: `game` only (map overlay, route following in `GameSession`); reuses `render`'s minimap drawing and `sim`'s `connectorUse`. No data format change. Phase 2 tasks that name a room can open the map on it.

## SCR-023: Door host-wall check allows the gap beside the door
- Date / milestone: 2026-12-16 / M4 (issue #2)
- Status: implemented-pending-spec
- Spec sections affected: doc 03 §7 invariant 2; doc 05 S6 (`hostWallIds` = the two walls whose endpoints form the gap).
- Change: Invariant 2 now reads: the door center lies within `2 × thicknessPx` of each host wall's line, and within `widthPx / 2 + 2 × thicknessPx` of the host wall segment. Before, the center had to be within `2 × thicknessPx` of the segment.
- Reason: S6 names as hosts the two wall pieces that end at the gap, so their nearest point is half a door width from the center. Every extracted door on both fixtures failed the old check, so an imported building could never be saved. Presets were unaffected (their hosts run through the door).
- Impact on other modules / phases: `core` invariants only. More imported buildings validate; no data format change.

## SCR-024: Notation from the floor-plan extraction suite
- Date / milestone: 2026-12-16 / Phase 1 (issue #34)
- Status: implemented-pending-spec
- Spec sections affected: doc 04 (notation: doors, structural marks, stairs, text), doc 05 S4–S9, doc 12 (golden fixtures)
- Change: Doc 04 should also describe the suite's conventions: arc-free door leaves hinged at a partition corner (the gap's far jamb is the side of a wall), paired offices sharing a partition with two leaves in a V, hollow column and pier outlines up to about 40 px (some attached to a wall), fan-shaped stair runs drawn as overlapping tread groups, closed lift-shaft frames with an X, and mixed-case multi-word labels ("Forum · Conference"). Doc 12 gains `fixtures/suite` (inputs, expected JSON, scoring guide) as a second golden set. A closed outline with no door ("Open to below" voids) still becomes a room; #35 makes such rooms solid.
- Reason: The human's real plans did not extract well; the suite (generated for the human) is the new calibration target.
- Impact on other modules / phases: Importer only. The default `ImportProfile` OCR whitelist changes value, not shape.

## SCR-025: A room with no door is solid
- Date / milestone: 2026-12-16 / Phase 1 (issue #35)
- Status: implemented-pending-spec
- Spec sections affected: doc 07 §1 (world build from `FloorSpec`), doc 08 §4 (collision) and §8 (spawn)
- Change: When the game builds a floor, a room with no door or opening within 0.6 m of its outline becomes a solid block: it is drawn and collides like a column (an obstacle of kind `other`) and is not a room in play. The spawn point must lie in the floor's largest connected walkable region; a marker or start desk in an isolated pocket is skipped for the next rule.
- Reason: The human's real plans produced enclosed rooms (and voids such as "Open to below") that the player could spawn in or see as empty floor.
- Impact on other modules / phases: `world` only; the saved `BuildingSpec` is unchanged (the room stays editable). Render shows the block through the existing obstacle path.

## SCR-026: Phase 1 day clock and rollover
- Date / milestone: 2026-12-16 / Phase 1 (issue #29)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §8 (Phase 1 HUD), doc 09 §14 (day timing)
- Change: Phase 1 Play shows a 9-to-5 clock at the bottom (weekday, digital time, progress bar with %). Its real-time length is the existing `game.dayLengthMinutes` setting. At 17:00 the screen fades to dark and the next weekday starts at 9:00 with the player back at the same start point (one start point per session, all week). There is no end-of-day screen and no gameplay.
- Reason: The human's Phase 1 scope: a basic clock and day rollover, the minimal loop off the table.
- Impact on other modules / phases: `sim` gains `dayTime` and `Simulation.respawn`; `game` HUD gains `clock`. Phase 2 rules can replace the rollover with an end-of-day flow. Free Play (#39) runs without the clock.

## SCR-027: Computer station with an AI Chat app
- Date / milestone: 2026-12-16 / Phase 1 (issue #40)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §8 (Play screen, interactions), doc 10 (LLM use in Phase 1)
- Change: Every Play session places a computer station beside the start point. Using it opens a simulated computer screen with apps; "AI Chat" is a plain chat with the configured LLM endpoint and is grayed out without one. No other gameplay is attached.
- Reason: The human wants to test the LLM in game and have a starting point for computer use.
- Impact on other modules / phases: `game` only (UI and session); the LLM is passed in from `app` as a `ChatPort`. Phase 2 can add apps and tie the station to a desk.

## SCR-028: Structured floor-plan input (`9to5-floorplan` v1)
- Date / milestone: 2026-12-17 / Phase 1 (proposal `docs/proposals/structured-floorplan-input.md`, approved by the human, PR #56)
- Status: implemented-pending-spec (phase 1 of the proposal)
- Spec sections affected: doc 01 (import requirements), doc 02 §3 (module map), doc 03 (new public input format beside `BuildingSpec`), doc 05 (importer no longer the main path), doc 06 (editor flow), doc 10 and doc 12 (test sets), doc 14 (authoring guide)
- Change: 9to5 takes a `9to5-floorplan` JSON file as its main building input. It is in meters, in one building frame for all floors (origin at a building corner, x right, y down), and lists walls (polylines), walkable spaces (room, corridor, lobby, open; polygons with label, name, type, restricted), connections (door, double door, opening; position, width, the two spaces it `connects` or `outside`), obstacles, voids, POIs, stairs and elevators with one stop per floor at the landing, start points, a scale record (method, estimated) and an `uncertain` list. A validator checks the schema and checks connectivity against geometry (a connection must touch both spaces it names and a door must sit on a wall; stair stops and starts must lie in a space; reachability from the starts) and returns a problem list (severity, code, floor, element ids, message, fix hint) that can be copied back to the authoring AI. Errors block play, warnings do not. A deterministic compiler turns a valid plan into a `BuildingSpec` (1 px = 1 cm, 2 m margin, `profileId` `floorplan`, walls left closed across doors for the game to carve, first start = spawn). Exports keep schema key order and mm rounding so an unchanged file reproduces exactly.
- Reason: Tuning the image parser cost more than it returned; the human's real plans can be given to another AI, not to 9to5's developers. Parsing moves upstream and 9to5 becomes a viewer and verifier.
- Impact on other modules / phases: new DOM-free `plan` module (`plan → core`). `app` gains a Floor Plans screen (`#/plans`, also linked from Play): open or paste a file, see the problem list (click to zoom, copy, download) and floor drawings, and Play or Free Play once there are no errors (the compiled building is saved like an editor building). `BuildingSpec` shape is unchanged. The 41-case image suite ratchet (`fixtures/suite-v2`) no longer runs in CI; its files stay as examples. Phase 1 keeps SCR-025 (a room with no door is solid in play); the validator now warns about such rooms. Editor features and removing the importer come later, only as needed.

## SCR-029: Remove the building editor and the image importer
- Date / milestone: 2026-12-17 / Phase 1 (human feedback after SCR-028)
- Status: implemented-pending-spec
- Spec sections affected: doc 01 (FR-IMP, FR-EDT requirements), doc 02 §3 (module map), doc 05 (importer pipeline), doc 06 (building editor), doc 10 and doc 12 (importer golden tests, SP-1 OCR spike), doc 11 (manual)
- Change: The floorplan spec (SCR-028) is the only way to make a building. The `editor` and `importer` modules, the `#/editor` route and menu entry, the Settings "Files" tab (blueprint folder), the blueprint-folder port and adapter, Tesseract OCR (dependency, adapter, SP-1 spike) and their tests are removed. Saved buildings' Edit link opens the building's saved spec in Floor Plans.
- Reason: The human confirmed an outside AI writes very good specs and fixes them from the problem list, so the editor and importer are no longer needed.
- Impact on other modules / phases: The single-file build drops from about 8 MB to about 1.1 MB. Persisted formats are unchanged: `ImportProfile`, `BuildingSpec.profileId`, the storage profile methods and the settings fields stay so existing data still loads. Image fixtures stay in `fixtures/` as examples. Editor features, if ever needed, come back as Floor Plans tools for the spec.

## SCR-030: Revised floorplan v1 contract, secure and elevator doors
- Date / milestone: 2026-12-18 / Work Week redesign (human-supplied floorplan handoff)
- Status: implemented-pending-spec
- Spec sections affected: SCR-028 format (`docs/floorplan-spec/`), doc 03 `DoorSpec`, doc 07 §2 (restricted doors)
- Change: The `9to5-floorplan` v1 schema matches the human's revised schema: `fb-`/`f<n>-` ID prefixes on every ID and reference, required nonblank space `name`, two distinct `connects` ends, at least one start, connector stops ≥ 2. The validator adds the handoff's cross-object checks: floor-owned prefixes (`id-wrong-floor-prefix`, `floor-prefix`), per-floor name uniqueness ignoring case and spacing (`duplicate-name`), room numbers from the label shown in the name as whole identifiers (`name-missing-room-number`, warning), overlapping spaces and spaces inside voids (`space-overlap`, `space-in-void`), misaligned elevator stops (`elevator-stops-misaligned`, warning), exits off exterior walls (`exit-not-on-exterior-wall`, warning), non-restricted spaces only reachable through secure doors (`space-needs-badge`, warning); `connection-ambiguous` now names only the extra spaces. `DoorSpec` gains optional `secure` (a connected space is restricted; the game uses it instead of probing geometry) and `elevatorId` (the elevator connector whose car the door opens into: a stop of that connector lies in a connected space). No schema field for elevator doors (human decision). The AI instructions on the Floor Plans screen are the handoff's.
- Reason: Human's revised floorplan handoff (2026-12-18).
- Impact on other modules / phases: Specs with unprefixed IDs or missing names no longer validate; the AI fixes them from the problem list. Older saved buildings without the new door fields keep the geometric restricted-door test. Rendering of elevator assemblies uses `elevatorId` (next PR).

## SCR-031: Usable doors, elevator assemblies, hidden room contents, see-through walls
- Date / milestone: 2026-12-19 / Work Week redesign (human feedback "Rendering and doors", ceiling note of 2026-12-19)
- Status: implemented-pending-spec (doc 07 §2 and §6 updated in the same change)
- Spec sections affected: doc 07 §2 (doors, lintels, props, plaques), §3 (props), §6 (cutaway); doc 08 (movement through doors)
- Change: Every ordinary door starts closed and blocks movement; a click (or E) within 1.8 m opens or closes it; a door does not close on the player; a clicked path opens the closed doors it reaches. Secure doors stay shut. Elevator car doors (`DoorSpec.elevatorId`) render as a frame plus sliding panels, open on a click or on arrival and close by themselves after 4 s. POIs no longer create 3D props (map markers only). No ceilings: a closed room's contents are hidden, with a dark floor tint, unless the player is inside or one of its doors is open. Walls between camera and player turn see-through instead of dropping; Low walls keeps the drop. Plaques sit wholly on one flat wall piece. Wall ends at door gaps are no longer extended into the lintel (z-fighting fix). Door state is per session and resets each morning.
- Reason: Human feedback 2026-12-18 and the 2026-12-19 note replacing the ceiling request.
- Impact on other modules / phases: `world` geometry gains `doors`, room ids on props and slabs, and wall end flags; `sim` gains `DoorStates` and door blockers in collision; `render` gains `setOpenDoors` and `setHiddenRooms`. Work Week furnishings and coworkers must hide with their room the same way (they carry a room id).

## SCR-032: Settings in the pause menu, settings trimmed, HUD layout and controls
- Date / milestone: 2026-12-19 / Work Week redesign (human feedback "Settings and pause menu", "Controls and HUD", "Diagnostics")
- Status: implemented-pending-spec
- Spec sections affected: doc 03 §5 `Settings`; doc 01 FR-PLT-01, §8 spikes; doc 07 §8 (HUD); doc 08 §3 (input)
- Change: `Settings` drops `llm.replayMode`, `game.decisionTimeScale`, `game.presenterTools`, `game.savesAtDayStartOnly` and `content.activePackId` (old stored values are ignored) and adds `llm.enabled` (default on; off keeps the connection and sends nothing), `graphics.cameraRotationSpeed` (0.25–3, default 1) and `graphics.perfStats` (default off; replaces the F3 hotkey). The pause menu has Game, Settings (the same form as the main Settings screen; Day length is disabled during a run) and Controls tabs, and shows the build version. Shift toggles walking and running. A minimap click or Tab opens the floor map (no minimap click-to-move). HUD: EP/PP/needs slot top left, minimap and location top right, Map and Menu bottom left, prompts above the clock. Touch: tap = click, press-drag turns the camera, pinch zooms. Diagnostics: three checks numbered 1–3 with Run all; SP-1 (OCR) was removed with Tesseract (SCR-029) and SP-3 duplicated Test connection (same request from the same page), so it is removed.
- Reason: Human feedback 2026-12-18.
- Impact on other modules / phases: Work Week time pauses fully during choices (no decision time scale); content comes from Work Week setup and banks, not content packs. The legacy content-pack loader remains for its validator only.

## SCR-033: Work Week 1.1 content loading, `workweek` module, furnishing obstacles
- Date / milestone: 2026-12-19 / Work Week 1.1 (docs/workweek/requirements.md WW1.1-01, WW1.1-06)
- Status: implemented-pending-spec
- Spec sections affected: doc 02 §3 (module map), doc 03 `ObstacleSpec`, docs/workweek/content-formats.md (loading and validation)
- Change: New DOM-free module `workweek` (imports `core`, `plan`, `world`) loads a setup v2 with every file it names plus the optional building finishes file, and validates them: the bundled JSON schemas, the floorplan validator, the cross-file rules of content-formats.md, GLB assets and palettes, furnishing fit (room polygon, overlaps, 0.75 m door clearance) and reachability of coworkers, refills, restroom, pickups, computers and meeting entrances from every start computer. `ObstacleSpec.kind` gains `furnishing`: a solid furnishing or coworker footprint that blocks movement and is drawn by the furnishing layer, not as a box. Footprints keep their native size under the world scale, which a scenario pins.
- Reason: Work Week 1.1 needs the synthetic fixture loaded and checked through the normal path.
- Rendering and entry (second PR): Play lists **Work Week Demo**, which loads the bundled synthetic setup, finishes and GLBs with no file picking, starts Monday 09:00 beside a seeded eligible start computer (the same one all week) and uses the rules' day length. GLB furnishings show their palette per instance; definitions without an asset get a built-in shape. Floors and wall faces take the finishes (room preset, then default preset, then palette; a shared wall's faces follow the rooms they face). Coworkers stand at their placements with a personality ring and a label (name and personality, plus an availability badge with icon and text). Furnishings and coworkers hide with their closed room.
- Interactions (third PR): A DOM-free `WorkWeekRun` keeps run state: Inbox delivery by time (each message once), offers with exact EP, PP range and deadline, acceptance only before the deadline and 17:00, expiry, task attempts (active, completed with outcome, abandoned, expired) with their selected questions or puzzle and current entries, coworker badges (task offer, work talk, chat) and work conversations (prompt frozen per coworker and day, retired once answered, follow-up line, Reputation delta). Draws use streams seeded by run seed and event (offer id, coworker/day). The start computer has Inbox, Tasks and AI Chat; coworker panels show the badge text and the personality label beside its color; quiz (five choices, explanation) and 6×6 Sudoku (2×3 boxes, givens fixed, Submit when full, conflicts marked, entries kept on close) panels pause the clock.
- Impact on other modules / phases: The legacy content packs stay for their validator only. Work Week 1.2 adds EP/PP, needs, fetch completion, checkpoints and the week end on top of `WorkWeekRun`.

## SCR-034: Automatic doors, always-run, Q task list, minimap button, click-only interaction
- Date / milestone: 2026-12-19, Work Week 1.1 playtest polish
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §3 (input), SCR-031 (usable doors), doc 07 §5 (camera default), `docs/workweek` UI notes
- Change: Doors can no longer be used by click or E. They open when the player bumps into them, ordinary doors close once the player is 3 m away, elevator doors close on their timer, and all doors close at day end. The Shift walk/run toggle and the E (use) key are removed: the player always runs and interacts by clicking. Q toggles the Work Week task list. The camera starts fully zoomed out. The minimap is shown or hidden with a button on it, not a setting. The day-length setting now applies to scenario runs.
- Reason: Human playtest feedback on the Work Week build.
- Impact on other modules / phases: `Simulation.toggleDoor` is removed; `HeldKeys.hurry` removed; `Settings.graphics.minimap` is no longer read (field kept for stored settings); new toast kinds `mail` and `reward`; `WorkWeekRun.onCompleted` and `roomOf`.

## SCR-035: Task list details, filters and sort
- Date / milestone: 2026-12-19, Work Week 1.1 playtest polish (feedback items 8–10)
- Status: implemented-pending-spec
- Spec sections affected: `docs/workweek` task list UI notes (gameplay-design "Tasks")
- Change: Each task row shows its origin (email sender or coworker name), when it was accepted, type, difficulty (color plus text), the EP reward and PP range, the status, the due time, and for active tasks a bar of the time left between acceptance and deadline (may span days). Quick filters: status (All, Open, Abandoned, Completed; default Open) and type. Quick sort: due time (soonest first), EP, max PP (highest first). Expired tasks count as Abandoned.
- Reason: Human playtest feedback items 8–10.
- Impact on other modules / phases: `Offer.origin` and `TaskAttempt.acceptedAt` added to the run; new pure helpers in `src/workweek/tasklist.ts`. No data-format change.

## SCR-036: `content/` layout, Scenario Editor and scenario table
- Date / milestone: 2026-12-19 / human feedback items 11-14 after Work Week 1.1
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/README.md and content-formats.md (example location), doc 13 (bundled pack), doc 02 §3 (repository layout), FR-APP-02 (Play lobby), FR-CNT-02
- Change: Bundled content lives in `content/`: `work-week-demo/` (the synthetic Work Week example, moved out of `docs/workweek/example/`), `presets/` (moved from `presets/`) and `user/<name>/` (git-ignored, for the player's own scenarios). A scenario is a folder; `setup.json` names its files, and a folder with only a floorplan spec stays playable. The bundled `sample-engineering` content pack is removed (its file is now a test fixture, `test/fixtures/sample.9to5pack.json`, for the legacy pack validator); no pack is bundled. The Floor Plans screen is renamed **Scenario Editor**: a new first tab lists scenarios and shows, read-only, which elements each has or misses (floor plan, furnishings, finishes, people, dialogue, tasks, schedule, rules, quizzes & puzzles) with their file contents; the floor spec viewer stays as the tab for the main piece. The Play lobby is a table of the same scenarios (demos, `content/user/`, chosen folders, presets, saved buildings) with a present/missing cell per element. Only saved buildings can be edited or deleted. "Choose another folder…" loads scenario folders from disk and remembers them in the browser until Forget; `content/two-floor-example/` holds a copy of the floorplan spec example. Play ids are the folder path under `content/` (`work-week-demo`, `user/<name>`) or `folder:<path>`.
- Reason: Human feedback 11-14: organize scenarios, drop unused content, make Play scalable to many scenarios.
- Impact on other modules / phases: `app` only (new `app/scenarios/`); `docs/workweek/tools/check_example.py` default path and doc links follow the move. Other in-flight threads (floor loading, saves, UI) are unaffected. Visual scenario editing is a later step.

## SCR-037: `elevator-door` connection kind, static elevator doors
- Date / milestone: 2026-12-19, Work Week 1.1 playtest (feedback item 15)
- Status: implemented-pending-spec
- Spec sections affected: floorplan v1 schema (`connections[].kind`), `docs/floorplan-spec` README and authoring handoff, AI authoring instructions, SCR-030 (elevator doors), SCR-031 and SCR-034 (elevator door behavior)
- Change: The `9to5-floorplan` v1 connection `kind` enum gains `elevator-door` (the existing wall, width, clearance and secure-access rules apply unchanged). The validator checks that each `elevator-door` connects two spaces of its own floor (`elevator-door-outside`, error) and that exactly one of them is an elevator car, i.e. holds a stop of an elevator connector (`elevator-door-no-car` and `elevator-door-two-cars`, errors). The compiler sets `DoorSpec.elevatorId` only for `elevator-door` connections (an `elevator-door` compiles to a `double` door whose `elevatorId` is the car's connector); the earlier rule "any door into an elevator space is an elevator door" is gone. Elevator doors are static: one frame plus two panels parked open at the authored threshold, no swing or slide animation, no timer, never a blocker; a secure one (a restricted space on either side) stays a closed secure door. The synthetic two-floor example uses `elevator-door` for `f1-lift-1-door` to `f1-lift-3-door` and `f2-lift-1-door` to `f2-lift-3-door`; the foyer doors stay ordinary.
- Reason: Human playtest feedback item 15: elevator doors need an explicit kind, not an inference from geometry, and should not be animated.
- Impact on other modules / phases: Migration: older files stay valid. An ordinary `door` or `double-door` into a car now compiles as an ordinary automatic door and the validator warns `elevator-door-kind` ("set its kind to elevator-door"). `DOOR_CONFIG.elevatorOpenS`, `DoorStates.tick` and the elevator door animation are removed; `GeometryDescription.boxes` gains `elevator-panel`; `DynamicDoor.kind` is only `hinged`. Other floorplan files (the Work Week demo scenario's floorplan, if it has car doors) should switch their car doors to `elevator-door` to keep the elevator look.

## SCR-038: Player chat with nearby coworkers

- Date / milestone: 2026-12-19, Work Week 1.1 playtest feedback (item 18).
- Status: implemented-pending-spec
- Spec sections affected: `docs/workweek/` gameplay design (Coworkers, local Chat; the 1.2 list names "local Chat"), Controls.
- Change: Enter opens a chat input. The line shows in a bubble over the player and in a persistent chat window. If the player is in a room with coworkers, the closest one replies through the configured LLM, in the window and in a bubble over them. With no LLM, the window shows "No one, not even AI, hears you..." in another color. The run counts LLM replies (`aiMessages`).
- Reason: human playtest feedback; gives the LLM endpoint a use outside the computer.
- Impact: renderer gets `setSpeech`; no data-format change. The Work Week run gains a counter that the end-of-day scorecard reads. Replies are not scripted, so tests mock the LLM.

## SCR-039: End-of-day scorecard, EP/PP awards and in-memory run saves
- Date / milestone: 2026-12-19, Work Week 1.1 playtest (human feedback item 26)
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md ("Day and week", 17:00 recap, morning checkpoints, "Rewards"), docs/workweek/requirements.md (recap and checkpoint requirements), doc 08 §8 (Play pause menu), SaveGame (doc 06)
- Change: At 17:00 every timed run (Work Week or plan-only) holds and shows a scorecard instead of fading straight to the next day. It has one row per metric (EP earned, PP earned, tasks completed, tasks accepted, emails received, people talked to, distance walked, rooms visited, floor changes, AI messages, Reputation at day end), a column per weekday (later days blank) and a total; EP and PP are the first rows and highlighted. Plan-only runs show only the session rows. Monday–Thursday the card offers **Save**, **Start <next day>** and **Quit to menu**; Friday's card ("The week is over") ends the run with **Play the week again** and **Quit to menu** (the clock no longer rolls past Friday when the scorecard is shown). A save is a morning checkpoint: the run state (`WorkWeekRun.snapshot()`: inbox, offers, attempts, Reputation, delivered/consumed ids, frozen prompts, earnings), the scorecard counters and the explored rooms (D-089) as of the end of the day, resumed at 9:00 the next morning at the start computer. Saves live only in memory for the run on screen (one per morning; a newer save of the same morning replaces it). The pause menu's Game tab lists them, plus "Start of the run (Monday 9:00 AM)", once any save exists. Quit to menu asks first while saves exist. EP and PP are now awarded (pulled forward from Work Week 1.2, gameplay-design "Rewards"): a submitted task earns its full EP and PP = round-half-up(PP min + quality × (PP max − PP min)); a finished work conversation earns its EP and no PP. The reward notice shows the earned amounts (a failed Sudoku earns EP and PP min, per the spec, instead of "no reward"). AI messages count model replies from workstation AI Chat and coworker chat (SCR-038), per day; the run's `aiMessages` total is saved with the checkpoint. The Enter-chat log is not rolled back by a resume (like AI Chat history, it is a transcript, not run state).
- Reason: Human feedback 26 (scorecard with save and resume, saves tied to the run instance, warning on quit). EP/PP had to be scored for the scorecard to mean anything.
- Impact on other modules / phases: Not persisted: SaveGame storage format unchanged; persisting checkpoints across reloads remains Work Week 1.2+ work. `workweek`: `WorkWeekRun.earnings`, `ep`, `pp`, `snapshot()`, `restore()`, `TaskAttempt.completedAt`, `basePp`. `game`: `RunStats` and `scorecardRows` (`run-stats.ts`, renamed from `scorecard.ts` so it cannot collide with `Scorecard.tsx` on Windows and macOS), `Scorecard.tsx`, `GameSession` options `onDayEnd`/`stats` and methods `nextDay()`/`restartAt(day)`; `Discovery.clear()` so a restore replaces the explored rooms. Needs, skills and meeting rewards stay deferred.

## SCR-040: Floors load on first visit, loading screen between floors
- Date / milestone: 2026-12-19, Work Week 1.1 playtest (human feedback item 25)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §6 (floor transition: FadingOut → load floor → FadingIn), doc 08 §8 (Play loading screen), doc 07 §1 (floor model cache), docs/workweek/content-formats.md (world checks: footprints, approaches, reachability)
- Change: Play builds only the start floor before the first frame, and builds it once (it was built three times for buildings and twice for Work Week scenarios: spawn search, station placement and the session each built their own; the computer station is now added to the built model without a rebuild). Other floors are built the first time a stairs or elevator trip heads to them: the simulation holds at the start of the fade, a loading screen ("Loading <floor>…") paints, the floor is built and the trip continues. Floors already built (the cache keeps the last 3, or every floor of a scenario) change without a loading screen. In Play, a Work Week scenario's world checks run only for the floors that hold start computers; the other floors' checks (approaches, coworker spots, reachability from that floor's start computers) run on the floor's first visit and any problem shows as a notice instead of blocking the load. The Scenario Editor, tests and `loadScenario` without `lazyFloors` still check every floor up front. The perf overlay shows the last floor's load time.
- Reason: Human feedback 25: load the current floor first and the others as they are visited, with a loading screen between floors. Measured on the built HTML (headless Chromium, SwiftShader, median of 6, from clicking Play to the first frame with the HUD): Demo office (2 floors) 1399 → 899 ms (−36%), Loop office (3 floors) 2344 → 1314 ms (−44%), Work Week Demo (1 floor) 1696 → 1135 ms (−33%). A first visit to Floor 2 of the Loop office shows the loading screen for about 0.7 s (0.44 s of building); before, that build froze the fade.
- Impact on other modules / phases: `world`: `FloorModelCache.has`, `put`, `building`; `withBuildingPois(model, building)`. `workweek`: `ScenarioWorld.models`, `deferred`, `checkFloor(floorId)`; `loadScenario(..., { lazyFloors })`. `game`: `SessionScene.models`/`checkFloor`, `HudState.loadingFloor`, `DebugInfo.floorLoadMs`, `PreparedSession.loadMs`. `app`: `openFolder(..., lazyFloors)` (Play passes true). The full floor map still builds a floor when you view it or search rooms (that counts as a visit; the trip there then needs no loading screen). A coworker on a not-yet-checked floor is approached at the nearest standable point.


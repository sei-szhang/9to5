# 03 — Data Model

Authored files (blueprint and world) are in doc 04. This document covers what the app derives,
runs and stores.

**Contents:** [1. Coordinates and units](#1-coordinates-and-units) ·
[2. `BuildingSpec` (compiled building)](#2-buildingspec-compiled-building) ·
[3. Derived models (never persisted)](#3-derived-models-never-persisted) ·
[4. Settings](#4-settings) · [5. Run state (in memory)](#5-run-state-in-memory) ·
[6. What is stored](#6-what-is-stored)

## 1. Coordinates and units

| Space | Units and axes | Used by |
|---|---|---|
| Blueprint (plan) space | meters, one frame for all floors, origin at the top-left building corner, x right, y down | authored files |
| Spec space | pixels at 1 px = 1 cm with a 2 m margin, plus a per-floor transform back to plan meters | `BuildingSpec` |
| Game space | plan meters × world scale `k` on x and y; heights unscaled | `world`, `sim`, distances shown |
| Render space | Three.js, Y up, ground plane = game x/y | `render` |

There is no units setting.

## 2. `BuildingSpec` (compiled building)

Schema version 3, defined with Zod in `core/schema/building.ts` (the source of truth). It is
compiled from the blueprint on load and never authored by hand.

| Part | Contents |
|---|---|
| building | `id`, `name`, door width, default wall height (2.75 m) and floor-to-floor (4.0 m), optional `worldScale` |
| floor | `id`, `name`, `level`, `elevationM`, `transform`, `walls` (segments, thickness, exterior/interior), `doors` (`single`, `double`, `opening`; center, width, host walls, swing, `leadsOutside`, `elevatorId`), `rooms` (polygon, label, name, type), `pois`, `obstacles` (`column`, `shaft`, `stair-treads`, `fixture`, `furnishing`, `other`), `bookableAreas`, `texts` |
| connector | `id`, `kind` `stairs` or `elevator`, stops (floor, position). Stairs link adjacent levels; elevators any. |
| markers | spawn, start desks, vendors and other named points |

Older versions migrate on load (version 2 drops `restricted` flags). Invariants (simple rooms with
positive area, doors on their walls, valid references, unique rising floor levels) are checked
after compiling and reported as `build-*` problems.

### Compile rules

- Walls stay closed across doors; the game cuts each door out of its host wall.
- An `elevator-door` becomes a double door whose `elevatorId` is the car's connector.
- Each `stairs` stop inside a space becomes a `stair-treads` obstacle along the stairwell's longer
  side (1.5 m landing at the stop, 0.3 m margin), trimmed where needed to lie inside a stairwell of
  any shape, plus a `stairs-up`/`stairs-down` POI if missing.
- A room with no door or opening within 0.6 m of its outline becomes a solid obstacle.
- The first blueprint start is the spawn.

## 3. Derived models (never persisted)

`world.buildFloorModel(spec, floorId)` gives the nav grid (0.15 m cells), room index, exact
collision geometry with clearance maps, door list, connector zones with arrival points, windows,
wall pictures and a renderer description. Every floor of the building stays cached; Play builds
them all before the first frame.

## 4. Settings

Version 2, validated with Zod; unknown old keys are ignored and missing keys take defaults. A
version 1 store moves a `medium` graphics quality, the old default, to `high`.

| Key | Default | Range |
|---|---|---|
| `llm.endpoint`, `model`, `apiKey` | empty | http(s) URL |
| `llm.timeoutMs`, `llm.enabled` | app config; `true` | |
| `llm.rememberKey` | `false` | Off: `apiKey` is not stored and lasts until the page closes. A key stored before the choice existed counts as remembered. |
| `graphics.quality` | `high` | low, medium, high |
| `graphics.lowWalls`, `minimap`, `perfStats` | false, true, false | |
| `graphics.styleChoice` | unset (the world's style) | one of the eight styles |
| `graphics.fpsCap` | off | off, 60, 30, auto |
| `graphics.cameraRotationSpeed` | 1 | 0.25–3 |
| `game.speed` | `normal` | very-slow, slow, normal, fast, very-fast |
| `game.seed` | unset (random) | integer ≥ 0 |
| `game.textSpeed` | `normal` | slow, normal, fast, instant |
| `game.inGameHelp` | `true` | The controls overlay as a run starts and the help dialog of each first (doc 05 §10) |
| `game.vibrate` | `true` | A buzz on a reward or loss, where the device can (doc 05 §10) |
| `ui.scale` | `100` | auto, 60–140 in tens |
| `ui.areas` | `auto` each | a scale per screen area (doc 09 §6) |
| `audio.muted` | false | |
| `audio.music`, `effects`, `voices` | 0.5, 0.8, 0.8 | volume 0–1 |
| `audio.menu.muted`, `repeat`, `shuffle` | false | the music player outside a run |

## 5. Run state (in memory)

The run holds: seed, day and minute, starting point id, delivered and consumed mail and offer ids, task
attempts with their drawn questions or levels and progress, carried items and inventory log,
Reputation, social capital and awards per NPC, people seen, prompts frozen and answered, meetings with
accepted/attended state, unlocked doors and floors, EP and PP per day, hint cooldown, AI message
count, NPC interaction log, collectibles picked up, explored rooms and encountered locks. A snapshot is taken each morning
so the Saves tab can return to it. Nothing of a run survives leaving the world.

## 6. What is stored

| Data | Where |
|---|---|
| Settings | IndexedDB |
| Progress per world: EP bank, best EP banked per scenario and day, best PP with its date and character, and furthest day per scenario, last played, collectibles ever found (`found`), people ever networked (`networked`), perks enabled with their EP price and those equipped (`perks`), finish bonus banked per scenario, real time played per scenario in milliseconds (`playedMs`) | `content/user/<name>/.progress.json` for a connected user folder, else browser storage `progress:<world id>` |
| The end of the log and the loading step, for the page after a crash | `localStorage`, key `9to5-last-page` |
| User worlds | the connected `content/user/` folder, else browser storage |
| Folder grant | IndexedDB (File System Access handle) |

Settings → Data lists each kind with a reset, and **Reset everything** leaves nothing of the above
or anything added later (a test lists the places that may keep something). Files on disk are never
deleted by a reset.

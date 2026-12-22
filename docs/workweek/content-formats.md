# Work Week content formats

The [schema files](schemas) define structure. The rules below define cross-file and gameplay semantics. The [example setup](../../content/preset/full-scenario-test/full-scenario-test.scnr) is the bundle root. Each document has a format discriminator, schema version and stable document ID, except blueprint v1, which keeps its original structure.

## Files and ownership

| File | Owns | Resolves to |
|---|---|---|
| example-floor.9to5.json | Building geometry, spaces, connections and plan-only start points | Existing blueprint v1 |
| setup.json | Gameplay bundle references, coworker placements and weekday offers, room/person/object aliases | Blueprint, furnishing layout, gameplay banks and player schedule |
| furnishing-bank.json | Reusable furnishing types, metric footprints, collision and interaction metadata, and optional GLB paths | Bundled assets relative to the bank, or existing built-in visuals |
| furnishing-layout.json | Fixed meter or percentage placements, yaw, optional scale and palette, approach overrides, eligible computer instances | Plan IDs and furnishing definitions |
| decoration-bank.json | Reusable floor and wall color presets, with at least one color per preset | Loaded through the optional building finishes file |
| building-finishes.json | Optional building-wide default preset, room preset overrides and procedural window opt-in | Blueprint building/floor/space IDs and the optional decoration bank |
| access.json | Optional (SCR-201). Per door: `open`/`closed` and `locked`/`unlocked` at the start; per floor: accessible or not; an optional weekday and time when it unlocks. A task's `reward.unlock` (fully right result, SCR-330) or a dialogue choice's `reward.unlock` (when it pays off, SCR-331) can open them too | Blueprint connection and floor IDs |
| social-question-bank.json | Optional. Questions for the offline social test, each with exactly three answers (`id`, `text`); a coworker's three preset ranges are mapped to the three answers at random; fewer than three questions repeat (SCR-160) | None |
| people-bank.json | Fictional people, personality display metadata, optional looks (`person`: height, size, skin, clothing and hair colors, hair, face; SCR-052) and optional social capital ranges (`socialCapital`: for each of competence, warmth, assertiveness, conventionality, exactly three `{min, max}` ranges of whole numbers -10..10; without an LLM "Test social interaction" asks a question from social-question-bank.json and the chosen answer rolls from one of the three ranges, mapped to the answers at random on the run seed (SCR-160); the LLM scorer reads them as leanings; SCR-090) | Personality IDs |
| dialogue-bank.json | Ambient and follow-up pools, work prompts, signed Reputation choices | Personality IDs and follow-up pool IDs |
| trivia-bank.json | Category/subcategory taxonomy, five-choice questions, answer IDs and explanations | Local taxonomy and optional source URLs |
| sudoku-puzzles-bank.json | Four prebuilt 4×4 Sudoku levels (4–6 blanks; the `sudoku-6x6` game type is still accepted) with givens and completed grids | Shared puzzle-bank envelope and sudoku-6x6 module |
| task-bank.json | Reusable task activities, difficulty, EP, PP range and trivia/puzzle selection rules | Logical setup aliases, question/puzzle IDs and pools |
| schedule-bank.json | Reusable email text and meeting definitions, including ordered tasks | Task IDs for meeting activities |
| player-schedule-setup.json | Weekday email occurrences, task offer deadlines, meeting candidates and per-day counts | Schedule templates, task definitions, setup room aliases |
| gameplay-rules.json | Shared system constants and tunable defaults | Engine rules described in the gameplay guide |

## Pictures, endings and minigames

| File | Owns | Resolves to |
|---|---|---|
| image-bank.json | Optional (SCR-550). `9to5-image-bank`: pictures as SVG text (`svg`) or `.svg`, `.png`, `.jpg` files next to the bank (`file`, at most 2 MB). SVG with scripts, event handlers or outside links is refused | Named by `library.imageBank` |
| pictures.json | Optional (SCR-550). `9to5-picture-layout`: each picture on a side of a room (`on: "wall"`, `side`, `offsetM`, `bottomM`) or on its floor (`at` or `atPct`, `yawDeg`), with `widthM`, `heightM` and an optional `popup` (title, text) | Images and blueprint spaces. A wall picture fits one stretch of wall, clear of doors, windows and other pictures |
| endings.json | Optional (SCR-572). `9to5-endings` v1: `headlines` (first match, the last is the default) and `lines` (every match), see [scenario folders](../scenario-folders.md) | Task, dialogue prompt and choice IDs |
| `<gameType>-puzzles-bank.json` | Levels of one minigame (SCR-500). Every level must be winnable; the schema is `schemas/<gameType>-puzzles-bank.v1.schema.json` | Shared puzzle-bank envelope; tasks pick by `gameType` |

A `trivia` or `minigame` task may set `placeKey`, an `objectBindings` key of the setup, to be played at that object (SCR-570).

## EP and local LLM (Work Week 1.2)

Use the existing `task.reward.ep` and coworker conversation `offer.ep` fields for EP awards. PP remains the Friday score. The LLM-use count is run state, persisted at the morning checkpoint.

Ask for help assembles the prompt from the current trivia question and choices or the current Sudoku givens and entries. Chat uses the player’s message. Both use the configured local endpoint. The authored formats have no new LLM fields.

## Building finishes

The new sample uses [setup v2](schemas/setup.v2.schema.json) and [decoration bank v2](schemas/decoration-bank.v2.schema.json). Setup v2 moves appearance assignments out of gameplay, and decoration bank v2 carries floor and wall colors. The original v1 schemas remain available for existing files. If the current checkout already imports v1, preserve that import path alongside the v2 demo. The separate [building finishes format](schemas/building-finishes.v1.schema.json) starts at v1.

Supply the optional finishes file separately to Play. The bundled demo loads the provided appearance file beside its setup. Custom play can load the blueprint with an explicit matching appearance file or use renderer defaults. The 1.1 demo uses bundled paths and requires no new file-picker UI. The appearance file’s `buildingId` must equal the blueprint’s building ID. Its optional decoration-bank basename resolves relative to the appearance file. A default or room preset requires that bank. Reject duplicate or unknown floor/space overrides and unresolved preset IDs when validating an explicitly supplied appearance file.

For each surface color use the room preset’s field, then the building default preset’s field, then the existing renderer default. For a wall shared by rooms, each face uses the space it faces. One-sided or unassigned faces fall back to the building or renderer default. Furniture and physical decor remain explicit placements in the furnishing layout.

`proceduralWindows` defaults to false. A room override may set `windows: false` to opt out when enabled. A top-level `windows` array places windows by hand (SCR-180): each has an `id`, `floorId`, `spaceId`, a compass `side` of the room (`north` is the top of the plan) and optional `offsetM` (game meters from the room's west edge for north and south sides, north edge for east and west sides; default centered on the longest wall stretch), `widthM` (1.2), `heightM` (0.9) and `sillM` (1.0). Manual windows must be on an exterior wall, wholly inside a stretch between doors and corners, and a side with one gets no procedural window. Window placement and visuals are defined in [the renderer follow-up](../07-world-rendering-camera.md#procedural-exterior-windows-work-week-14). The 1.1 sample renders authored floor and wall colors and keeps procedural windows off.

## References and coordinates

- Setup file references are JSON basenames, resolved relative to the setup. Packaged files are loaded as data. IDs for new content use lowercase kebab case. IDs from blueprint v1 are opaque and case-sensitive. Duplicate display labels are allowed.
- A concrete space reference uses the setup building ID, floor ID and space ID. The same floor ID scopes entrance connection references. Layout and setup building IDs must equal the selected plan building ID. Preserve IDs during compile and rendering, including original IDs where runtime IDs differ. A setup requires a plan building ID even though blueprint v1 can support other plan-only inputs.
- Blueprint coordinates use meters, x right and y down. Convert placement centers and explicit approaches with the same plan-to-world transform used by the associated space. [Furnishing placement](#furnishing-placement) defines the room-relative option and asset alignment.
- The furnishing layout places every object explicitly, including plants. The separate appearance file applies color presets to surfaces.
- A proposed future editor loads and saves the furnishing layout, preserving instance IDs when moving or rotating an existing item. The floor plan continues to describe built geometry. Game content remains in the respective banks and setup.
- A task can use a logical room, coworker or pickup key independently of the building. These aliases are resolved once against setup. Unknown targets are errors, with no silent substitute room.
- A task may list `requires` (task ids finished first; no cycles, not on meeting tasks) and an `epicId`. Epics are declared in the task bank (`epics`: id, name, description, optional `reward` with `ep`, `pp`, `unlock`), paid once when all their tasks are finished. A finished task only makes the next offer available: each step still needs a mail or coworker offer that comes late enough (SCR-240, SCR-241).
- All weekday arrays contain five unique entries, Monday through Friday. A coworker's omitted daily offer is ambient only. Exactly one offer may exist for a single coworker and day. The authored schedule allows zero or more fixed-time email records and a meeting candidate pool with an explicit draw count.
- All content IDs are unique within their collection. Question choice IDs and line IDs are local to their parent. Meeting candidate and email/offer occurrence IDs in the player schedule are unique across the week. Coworker offer IDs are derived deterministically from coworker instance ID and weekday. Meeting task instance IDs use occurrence ID plus task index. Reusing a task template produces a distinct attempt for each offer.

## Furnishing placement

The synthetic demo uses [furnishing bank v2](schemas/furnishing-bank.v2.schema.json) and [furnishing layout v2](schemas/furnishing-layout.v2.schema.json). The existing v1 schemas and meter-based behavior still apply to v1 files. A v2 placement also accepts the original meter coordinates.

**Bank.** `assetPath` references a bundled glTF 2.0 binary file relative to the bank. Resolve it locally. The seven supplied GLBs are static triangle meshes with flat material colors, meter units, +Y up, +Z forward and a floor-level pivot at the center of the declared footprint. Load each asset directly. A definition with an asset and an unresolved path is an error. Definitions without an asset continue to use their existing built-in visual path.

**Layout.** Supply exactly one of `at` or `atPct`. The former is a plan-meter point. The latter is `[xPct, yPct]` on 0–100 and resolves against the referenced space's axis-aligned bounding box in plan coordinates. Each axis resolves as min + (max − min) × percent / 100. Use the resolved point as the footprint center. `yawDeg` is clockwise from the plan +x axis. At yaw 0, GLB +X maps to plan +x, GLB +Z maps to plan +y, and GLB +Y is vertical. The local width axis follows yaw. Optional `scale` is one positive uniform multiplier, default 1. The same multiplier applies to the model, footprint, and bank approach offset. Keep the asset’s native size when only its percentage position changes.

**Palettes.** An optional placement `paletteId` selects a named `KHR_materials_variants` variant in its referenced GLB. The seven supplied assets provide `warm` and `cool`, with colors for all material slots. Omit `paletteId` to render the GLB’s original materials. Report an unknown palette or a palette on a built-in prop with the placement ID. Apply each selected variant to that instance so two placements sharing one geometry can show different colors. Palettes change materials only. Geometry, footprints and approaches stay the same.

**Interaction.** `interactionOffsetM` in the bank is a local `[width-axis, depth-axis]` offset from the pivot. Scale and rotate it with the asset so its approach follows the object. An explicit layout `interactionAt` overrides the bank default and is an absolute plan-meter point. Keep native meter sizes and offsets in the renderer's prop unit scale. The fixture checker evaluates plan-space fit at scale 1 before any world enlargement. The app verifies the resolved approaches and colliders in its actual navigation space.

**Fit.** The percentages select a point. Validate the entire rotated, scaled footprint against the actual room polygon, solid neighbors, and accessible door clearance in the app. A percentage point can lie outside an irregular room. Diagnose the offending placement if it cannot fit. Placement code does not silently move or resize it.

## Walking coworkers (SCR-110)

A coworker placement may add `walk`; without it the coworker stays at `at` all day.

```json
"walk": {
  "where": { "type": "route", "rooms": ["f1-kitchen", "f1-conference", "f1-corridor"] },
  "when": { "type": "scheduled", "times": ["09:05", "10:30", "12:00"] }
}
```

- `where.type` `random`: each time they set off they head for a random room of `rooms` (never the room they are leaving, when there is a choice). `route`: the next room of `rooms` in order, starting again after the last (at least two rooms).
- `when.type` `random`: they set off after a random wait of `everyMinutes.min`..`max` game minutes, again and again until 17:00. `scheduled`: at each `times` entry (09:00 to 16:59).
- A room is a space id on the coworker's own floor, or `{ "floorId": "f2-floor", "spaceId": "f2-it" }` for any floor (SCR-450). Every walker starts the day at `at` (which must be free floor) at 09:00 and must be able to walk from there to each room.
- To reach another floor a walker takes the stairs or elevator on their way (the shortest walk to it and on from where it lets off), with locked floors and doors open to them. They are on the new floor as soon as they reach it; after a clock jump, or on a floor the game has not loaded yet, they are put straight in the room.
- A coworker named in `personBindings` must not walk: a task sends the player to find them where the setup puts them.
- Walkers stop somewhere free inside the room, walk at 1.3 m/s (the player walks at 2.2 m/s), give way to the player and stop for a few seconds, turned toward the player, when clicked or addressed in chat. Their times and rooms are drawn from the run seed, so a run replays the same.
- A walker's door is drawn open while they pass, but it does not explore the room for the player. Walkers are shown and hidden by the room they are in, like everything else in a room.

## Greeting coworkers (SCR-170)

A coworker placement may add `"greets": true`. Once per game day that coworker says hello to the player, with no LLM: a bubble over their head and a line in the chat.

- A coworker who is walking greets when the player enters their frontal cone (35° either side, 4 m, same room). One who stands still (or is between walks) greets when the player is within 2.5 m in the same room.
- The line is drawn from a dialogue bank line pool with `"use": "greeting"` whose `personalityId` is the coworker's personality (all such pools are merged). Each greeter's personality needs at least one greeting pool with lines.
- A greeting is not a conversation: no EP, no NPC interaction entry, no social capital.

## Validation beyond JSON Schema

Reject missing or incompatible files, duplicate IDs and weekdays, unresolved references, unknown game modules, invalid reward/reputation ranges, invalid question answer keys, invalid Sudoku solution grids or givens that disagree with the reference solution, empty or too-small task pools, and deadlines that are not strictly later than the offer time or are after 17:00. For a coworker slot use 09:00 as the earliest possible appearance. For meeting candidates enforce valid durations, earliest workday start, and latest end at 16:30. An invitation references a same-day candidate and must arrive before that candidate starts. A coworker day may offer a same-day candidate with `meetingOffer` (setup version 3). A candidate that neither an email nor a coworker offers gets an Inbox invitation written by the game at `appearsAt` (from 09:00, before its start; default 09:00). A meeting is on the calendar only once accepted (SCR-290).

Require at least one accessible author-marked workstation with a standable approach. Require all active coworkers, pickup points, refill and restroom approaches, and meeting entrances to be reachable from each candidate start under the game's actual navigation rules and collision footprints. Validate furnishing footprints and approaches against plan geometry and other solids. Validate that an entrance connection touches its referenced room and has a walkable approach. Gaps, restricted rooms, and unmapped IDs need diagnostics naming the file and affected ID. Work Week 1.1 validates the complete fixture and checks reachability. It implements only the 1.1 interactions.

## Deterministic selection and availability

- Initialize a seeded run from a stable ordered candidate list. Derive random streams or persisted draws scoped by logical event, such as an offer ID. Unrelated ambient interactions must not change calendar or task selections.
- Fixed selectors preserve authored order. Draw selectors filter by the listed game type or trivia taxonomy and optional difficulty, then sample the declared count without replacement within that task. Across tasks, prefer unseen items when possible and allow reuse when the bank is too small; explicit selections override that preference. If a task pool cannot supply its count before applying any cross-task preference, fail setup validation. Persist the selected task data/IDs by instance and restore the same results on reload or reopen.
- Pick one eligible authored computer at run start. Reuse its approach and instance all week. The plan-only start list is for unconfigured Play and Free Play.
- Each day draw the specified count of meeting candidates, which may overlap (SCR-291). Sort eligible candidates by ID, seed-shuffle, and take the first ones. Reject a count larger than the pool. Save selected IDs for the week. An invitation to an unselected occurrence is suppressed. Calendar is a view of the selected occurrences.
- Resolve timed Inbox offers and coworker schedules from authored entries. Runtime randomizes eligible puzzle, question and conversation content and the candidate meetings. It keeps email times, furniture, finishes and coworker positions fixed. It does not generate new levels or resample a previously shown offer. See the [gameplay guide](gameplay-design.md) for the answered prompt exception.

A bank revision can change without changing its schema version. Use a build/content fingerprint across the gameplay setup and its referenced gameplay data, including the floor plan, to bind checkpoints to the authored inputs. Keep the separate finishes file and decoration bank out of that fingerprint. A gameplay mismatch should offer a clear fresh-start path.

# game

Play mode (doc 08 §8): composes `sim`, `render`, input, minimap and HUD. Area: **World and
rendering** (Play screen and HUD); input and interaction rules touch **Simulation**.

- **Public API** (`index.ts`): `PlayScreen` (Preact), `GameSession` (owns the sim, the fixed
  step loop, the renderer and input), `HudState`, input helpers (`applyKey`, `directionFor`), room titles (`roomTitle`),
  full-floor map (`FloorMap.tsx`, pure helpers in `floor-map.ts`: `fitPlan`, `mapLabels`,
  `searchRooms`, `nextLeg`; SCR-022).
- **Files**: `session.ts` and `session/` are `GameSession`, `PlayScreen.tsx` and `play-screen/` are
  the screen; [which file owns what](../../docs/architecture/modules.md#which-file-owns-a-feature).
- **Work Week** (SCR-033): `workweek-scene.ts` turns a loaded `World` into a `SessionScene`
  (render decor, the seeded start computer and its spawn, one `Spot` per NPC). With a scene
  the session uses that computer instead of placing a station, and E or a click within 1.8 m of a
  NPC calls `onSpot`. `layer/WorkWeekLayer.tsx` advances the run with the HUD clock, shows the
  top-left Inbox/Tasks status and the mail toast, and pushes NPC badges to the renderer;
  `tasks/` (Inbox, offer cards, task list), `questions/` (timed questions) and `WorkWeekPanels.tsx`
  (a task's own window) pause the session while open. Panels swallow keys at the window in the capture phase,
  so a panel that needs keys (Sudoku digits) listens there too, registered before the panel.
- **Map symbols** (D-089): `discovery.ts` keeps explored rooms (`Discovery`, serializable via
  `toJSON`) and draws `MapMarker` symbols (start computer, NPCs) on the minimap and full map
  for discovered rooms only; a save should store `session.discovery.toJSON()` and call
  `restoreDiscovery`.
- **Imports**: `core`, `world`, `sim`, `render`, `ui`, `workweek`.
- **Entry**: `app/play/PlayRoute.tsx` mounts `PlayScreen` at `#/play/<buildingId>` (D-041).
- **Tests**: `npx vitest run --project unit src/game`; the screen itself is checked in headless
  Chrome (see `render`) and by `npm run smoke`. Scripted playthroughs without rendering:
  `test/helpers/playtest.ts` (docs/engineering/playtest-harness.md). Rules the screen and the harness share
  (`shownRooms`, `SPOT_USE_M`, `STATION_USE_M`) live in pure modules; keep them there.
- **HUD layout**: floor and room name sit above the minimap in the bottom-right corner (D-057);
  the top-left keeps the interaction hint and the controls line.
- **Gotchas**: commands go to the sim through `CommandQueue` with the current tick; never mutate
  sim state directly. The session pauses while hidden or while a dialog is open. Keys: Esc
  closes the active dialog (else opens or closes the start menu), M or Tab the full-floor map (SCR-022), L the
  log, T tasks, G Settings, F3 stats, E use, right-drag turns the camera (SCR-019). Camera reset, first
  person and lock are icon buttons by the minimap. First person (SCR-049, `first-person.ts`):
  the heading and look-around live in `FirstPersonView`, the session steps it each frame and
  hands the renderer a `FirstPersonCamera`; `playerFacing()` / `viewCone()` give the facing and
  frontal cone for the chat cone. The Menu button is a start menu (`StartMenu.tsx`,
  `StartMenuEntry`); add a line through `PlayScreenProps.menuEntries` (SCR-041).
- **Routes across floors**: `GameSession.goTo(floorId, point)` walks to a point on any floor. It
  takes one connector at a time (`nextLeg`) and answers the floor picker itself; WASD, clicks and
  "Stay here" cancel it. The floor picker must keep the sim stepping once answered (D-058).

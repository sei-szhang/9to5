# game

Play mode (doc 08 §8): composes `sim`, `render`, input, minimap and HUD. Area: **World and
rendering** (Play screen and HUD); input and interaction rules touch **Simulation**.

- **Public API** (`index.ts`): `PlayScreen` (Preact), `GameSession` (owns the sim, the fixed
  step loop, the renderer and input), `HudState`, input helpers (`applyKey`, `directionFor`).
- **Imports**: `core`, `world`, `sim`, `render`, `ui`, `content`. Not `editor` or `importer`.
- **Entry**: `app/play/PlayRoute.tsx` mounts `PlayScreen` at `#/play/<buildingId>` (D-041).
- **Tests**: `npx vitest run --project unit src/game`; the screen itself is checked in headless
  Chrome (see `render`).
- **Gotchas**: commands go to the sim through `CommandQueue` with the current tick; never mutate
  sim state directly. The session pauses while hidden or while a dialog is open. Keys: Esc
  pause or close, M minimap, F3 stats, E use, right-drag turns the camera,
  Home resets it (SCR-019).

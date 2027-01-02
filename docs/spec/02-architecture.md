# 02 — Architecture

**Contents:** [1. Overview](#1-overview) · [2. Technology](#2-technology) ·
[3. Modules](#3-modules) · [4. Ports](#4-ports) · [5. Runtime](#5-runtime) ·
[6. Delivery](#6-delivery) · [7. Cross-cutting](#7-cross-cutting)

## 1. Overview

A static, client-only TypeScript app built into one HTML file, structured as ports and adapters.
Domain modules (blueprint, world, simulation, work week) have no DOM, Three.js or Preact, so they
run and are tested in Node. Browser capabilities sit behind port interfaces and are wired in one
composition root.

```mermaid
flowchart LR
  APP[app<br/>shell, screens, composition root] --> GAME[game<br/>play screen]
  APP --> UI[ui<br/>design system] & PLT[platform<br/>adapters] & PLAN & WW
  GAME --> SIM[sim<br/>movement] & RND[render<br/>Three.js] & WLD[world<br/>floor models] & UI & WW[workweek<br/>content and run rules]
  WW --> PLAN[plan<br/>blueprint] & WLD
  SIM --> WLD
  RND --> WLD
  PLT & PLAN & WLD --> CORE[core<br/>types, schemas, math, ports]
```

## 2. Technology

| Concern | Choice | ADR |
|---|---|---|
| Language | TypeScript 6, `strict` | 001 |
| Build | Vite + `vite-plugin-singlefile` | 002 |
| 3D | Three.js | 003 |
| UI | Preact + `@preact/signals` | 004 |
| Schemas | Zod; JSON Schema files converted with `z.fromJSONSchema` (no Ajv, because of the CSP) | 018 |
| QR code | `qrcode-generator` | — |
| Tests | Vitest, `fast-check`; `playwright-core` for smoke tests | 016 |
| Lint, format, boundaries | ESLint + typescript-eslint, Prettier, dependency-cruiser | 005 |
| Manual diagrams | Mermaid sources rendered to committed SVG (`npm run diagrams`) | — |

Runtime dependencies are only `three`, `preact`, `@preact/signals`, `zod`, `qrcode-generator` and
the `@fontsource` packages of the rendering styles (font files built into the page).
A new one needs an ADR and a permissive license. Nothing loads from a CDN.

## 3. Modules

Each is a folder under `src/` with an `index.ts`; others import only from that file. Each has a
`README.md` with its public API and pitfalls ([module map](../architecture/modules.md)).

| Module | Responsibility | May import |
|---|---|---|
| `core` | Shared types, `BuildingSpec` and settings schemas, geometry, grids, A*, seeded RNG, event bus, logger, ports | nothing |
| `plan` | Blueprint schema, validator, compiler, serializer | `core` |
| `world` | From `BuildingSpec`: world scale, floor model, nav grid, collision geometry, navigator, spawn, windows, pictures, geometry for the renderer | `core` |
| `sim` | Entities, fixed-step loop, movement, collision, doors, floor transitions | `core`, `world` |
| `workweek` | World package and file schemas, loading and checks, furnishing fit, the week run (offers, tasks, meetings, access, social, objectives, endings), minigame level rules | `core`, `plan`, `world` |
| `render` | Three.js scene, camera, cutaway, picking, characters, marks, minimap | `core`, `world` |
| `ui` | Design-system components, theme, status and modal stores | `core` (types) |
| `platform` | IndexedDB storage, files, LLM client, capability probe | `core` |
| `game` | Play screen: session, input, HUD, computer, dialogs, maps, minigames, auto play, sound | all above except `plan`, `platform` |
| `app` | Shell, routing, screens (menu, lobby, inspector, editor, settings, manual, about), composition root | everything |

`core`, `plan`, `world`, `sim` and `workweek` are DOM-free: inject a port instead of using
`window`, `performance`, `fetch` or workers. `Math.random` and `Date.now` are banned outside
`core/rng` and `platform`. No circular imports.

## 4. Ports

Interfaces in `core/ports`, with in-memory fakes in tests:

| Port | Does |
|---|---|
| `StoragePort` | Settings, saved blueprints, key/value blobs (progress, folder handle, user worlds) in IndexedDB |
| `LlmPort` | `testConnection`, `listModels`, `complete(request, signal)` against `/v1`-style chat completions |
| `ClockPort` | Monotonic time |
| `FilePort` | Save a download, open a file |

## 5. Runtime

- One main thread. `requestAnimationFrame` drives rendering; the simulation advances in fixed 30 Hz
  steps inside the frame and the renderer interpolates.
- The session pauses while the tab is hidden or a dialog is open; the Menu's windows other than
  Settings let it run (05 §1).
- The week run is a plain state object (`WorkWeekRun`) advanced with the HUD clock; the UI
  subscribes to it. The same object is driven headlessly by tests ([harness](../engineering/playtest-harness.md)).
- All random draws use streams named from the run seed and an event id, so unrelated actions never
  change a selection.

```
.world package ─► workweek.loadPackage ─► blueprint validate + compile ─► BuildingSpec
                        │                                                   │
                        ▼                                                   ▼
                 World (content) ─► WorkWeekRun        world.buildFloorModel ─► sim + render
```

## 6. Delivery

`npm run build` makes `dist/9to5.html` with all code, CSS, GLB assets, sounds and built-in
worlds (`content/tutorial/`, `content/story/`, `content/challenge/`) inlined. `npm run serve` serves it on `localhost:5173`; `npm run dev` is the
hot-reload server (it ignores `content/user/`). Workers are classic scripts from blob URLs.

There are two builds of the same source (SCR-2550):

- **Local** (`npm run build`): the single file, for double-clicking. It has no size limit below the
  100 MB budget.
- **Hosted** (`npm run build:web`, `dist/web/`): a small `index.html` with its script and styles,
  and everything else as files under `assets/`, downloaded when needed. Names carry a hash of the
  content, and `_headers` tells a host that reads it to keep them for good. No file is over 25 MB
  (`npm run site-check`, in CI), and the single file is not part of it. Any static host can serve
  the folder, under any path.

## 7. Cross-cutting

| Concern | Approach |
|---|---|
| Configuration | Typed constants per module (`SIM_CONFIG`, `WORLD_CONFIG`, `CAMERA_CONFIG`, app config). No magic numbers. |
| Errors | `Result<T, DomainError>` for expected failures; exceptions only for bugs. |
| Logging | Ring buffer with levels, shown and exported from About and from Settings → Log. LLM calls at debug level. No per-frame logging. |
| CSP | `default-src 'none'`; inline and blob scripts and styles; `img-src` and `media-src` data and blob; `font-src` data (the styles' fonts); `connect-src` also `http:`/`https:` for the player's LLM endpoint. |
| Models | Every GLB goes through one loader that reads only the file's own data (`data:` and `blob:`), never the network (SCR-1360). |
| Hosted version | The page holds a catalog of the shipped worlds: each one's list row, each scenario's max PP, and the few files the Play list reads. Opening a world (Play's scenario popup, Play, the editor) downloads its file list, models and pictures; songs, effects and greetings when they are wanted; the built-in models a world names before it is drawn. A failed download is tried three times and then says so; reloading tries again. CSP: only files of the page's own site, no inline script (SCR-2550). |

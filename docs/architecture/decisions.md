# Architecture decision records

Each record gives the context, what was decided and what follows from it. Gaps in the numbers are
records that were withdrawn.

**Contents:**
[ADR-001: TypeScript static web app, no server](#adr-001-typescript-static-web-app-no-server) ·
[ADR-002: Single-file HTML delivery](#adr-002-single-file-html-delivery) ·
[ADR-003: Three.js for rendering](#adr-003-threejs-for-rendering) ·
[ADR-004: Preact + signals for UI](#adr-004-preact--signals-for-ui) ·
[ADR-005: Ports and adapters with enforced module boundaries](#adr-005-ports-and-adapters-with-enforced-module-boundaries) ·
[ADR-006: Occupancy-grid-centric world model](#adr-006-occupancy-grid-centric-world-model) ·
[ADR-007: Deterministic fixed-step simulation](#adr-007-deterministic-fixed-step-simulation) ·
[ADR-008: The engine defines mechanics; the LLM only talks and scores manner](#adr-008-the-engine-defines-mechanics-the-llm-only-talks-and-scores-manner) ·
[ADR-010: Synthetic data only; real plans never in the repository](#adr-010-synthetic-data-only-real-plans-never-in-the-repository) ·
[ADR-011: Isometric-style camera with see-through walls, plus first person](#adr-011-isometric-style-camera-with-see-through-walls-plus-first-person) ·
[ADR-015: The office clock stops while reading and deciding](#adr-015-the-office-clock-stops-while-reading-and-deciding) ·
[ADR-016: Additional dev-only tooling (playwright-core, globals)](#adr-016-additional-dev-only-tooling-playwright-core-globals) ·
[ADR-017: Buildings come from an AI-authored blueprint file](#adr-017-buildings-come-from-an-ai-authored-blueprint-file) ·
[ADR-018: All gameplay content is data; 9to5 is an engine](#adr-018-all-gameplay-content-is-data-9to5-is-an-engine)

## ADR-001: TypeScript static web app, no server

**Status:** Accepted · **Date:** 2026-12-14

### Context
The tasking allows C, C++, Rust, C# or JavaScript (no Python). The work laptop makes running executables difficult; Chrome is available. A C# backend was considered for hosting, storage and an LLM proxy.

### Decision
Build a client-only web app in TypeScript, compiled to JavaScript. Storage uses IndexedDB; the LLM is called directly from the browser; there is no server.

### Consequences
- Nothing to install or run besides the browser.
- The LLM endpoint must allow browser requests (CORS). The game is fully playable without it.
- The API key lives in local browser storage. This is acceptable for a single-user tool using the user's own key.
- One language across the codebase simplifies tooling, testing and LOC accounting.

## ADR-002: Single-file HTML delivery

**Status:** Accepted · **Date:** 2026-12-14

### Context
The app must run on a locked-down laptop with no installs. Hosting options are limited.

### Decision
Ship one self-contained `9to5.html` (Vite + vite-plugin-singlefile) that opens from `file://`. All code, workers, assets and built-in worlds are inlined. `npm run serve` is an optional fallback for capabilities that need an HTTP origin.

### Consequences
- No dynamic chunk loading.
- Workers must come from blob URLs.
- File size is larger (budget 100 MB, raised from 35 MB on 2026-12-26), but the app loads once.
- Since 2027-01-01 this covers the local build only: the hosted version is split into files
  downloaded when needed (SCR-2550, doc 02 §6).
- `file://` behaviors (IndexedDB, CORS origin `null`, blob workers for the code sandbox) must be verified (doc 01 §7).

## ADR-003: Three.js for rendering

**Status:** Accepted · **Date:** 2026-12-14

### Context
We need WebGL rendering of simple low-poly geometry on integrated graphics, with a mature, permissively licensed, well-documented library that AI models know well.

### Decision
Use Three.js (MIT). Babylon.js was considered; it is heavier and offers more engine features than we need.

### Consequences
- We write our own small systems (camera, cutaway, picking), which is good for LOC and learning.
- Performance depends on merging geometry and instancing (doc 07 budgets).

## ADR-004: Preact + signals for UI

**Status:** Accepted · **Date:** 2026-12-14

### Context
The editor and HUD have many panels, forms and lists. Vanilla DOM code would be verbose and error-prone; React is larger than needed.

### Decision
Use Preact with `@preact/signals` and TSX. Our own design system lives in the `ui` module (CSS custom properties, no CSS framework).

### Consequences
- Small bundle, familiar React-style components.
- UI state is held in signals; domain state stays in domain modules and is exposed through narrow adapters.

## ADR-005: Ports and adapters with enforced module boundaries

**Status:** Accepted · **Date:** 2026-12-14

### Context
The blueprint compiler, world model, simulation and week rules must be testable in Node without a browser. AI-generated code tends to erode boundaries over time.

### Decision
Domain modules (`core`, `plan`, `world`, `sim`, `workweek`) are pure TypeScript. Browser capabilities are reached through port interfaces in `core/ports`, implemented in `platform`, and wired in `app/composition-root.ts`. dependency-cruiser enforces the dependency rules in doc 02 §3 in CI.

### Consequences
- Fast, deterministic unit and scripted-play tests.
- Architecture violations fail the build instead of accumulating.
- Slight indirection cost when adding a new browser capability (new port + adapter).

## ADR-006: Occupancy-grid-centric world model

**Status:** Accepted · **Date:** 2026-12-14

### Context
Rendering, collision, pathfinding and room lookup all need a spatial representation.

### Decision
`BuildingSpec` stores vector data (walls, doors, room polygons). `world` derives one occupancy grid per floor (0.15 m cells) for pathfinding and room lookup, and exact geometry for collision.

### Consequences
- One spatial truth for gameplay; simple, robust algorithms.
- Grid resolution limits pathfinding precision, so collision and clearance use exact geometry (SCR-016).
- Derived data is never persisted.

## ADR-007: Deterministic fixed-step simulation

**Status:** Accepted · **Date:** 2026-12-14

### Context
We want reproducible tests, repeatable demos, and later possibly replays.

### Decision
The simulation advances in fixed steps (default 30 Hz) independent of frame rate, using a seeded RNG and an injected clock. Rendering interpolates between the last two states.

### Consequences
- Same seed + same input commands = same result; tests can drive the sim headless.
- Input is converted to commands stamped with the tick number.

## ADR-008: The engine defines mechanics; the LLM only talks and scores manner

**Status:** Accepted, revised in spec 2.0 · **Date:** 2026-12-14

### Context
The available model may be weak or unavailable. The game must stay testable and balanced.

### Decision
All mechanics are deterministic data and code. The LLM writes NPC chat and AI Chat replies and scores chat messages into bounded social capital awards (strict JSON, validated, with code guardrails). It never grades tasks, changes PP or supplies facts to puzzles.

### Consequences
- Fully playable offline (social capital has an authored test question instead).
- The LLM cannot break game state.

## ADR-010: Synthetic data only; real plans never in the repository

**Status:** Accepted, revised in spec 2.0 · **Date:** 2026-12-14

### Context
Real floor plans are sensitive and may not reach the repository or the AI that builds the game.

### Decision
The repository, tests and built-in worlds use invented buildings and fictional people. A separate authoring assistant turns real plans into blueprints that stay on the user's machine.

### Consequences
- Tests are shareable and safe to show.
- Problems with real plans are reported as problem codes and reproduced with synthetic files.

## ADR-011: Isometric-style camera with see-through walls, plus first person

**Status:** Accepted, revised in spec 2.0 · **Date:** 2026-12-14

### Context
The game needs situational awareness, low GPU cost and audience-friendly viewing. Playtesting later asked for a close view as well.

### Decision
The default is a narrow-FOV perspective camera at 45° yaw (turnable) and 55° pitch that follows the player, with occluding walls made see-through and no ceilings. A first-person view with ceilings is one button away.

### Consequences
- The default view is cheap and readable.
- Walls, ceilings and marks have to work from both views.

## ADR-015: The office clock stops while reading and deciding

**Status:** Accepted, revised in spec 2.0 · **Date:** 2026-12-14

### Context
Time pressure creates the tradeoffs, but a clock that runs while the player reads punishes reading.

### Decision
Game time runs while walking and stops while a talk, task, meeting or Settings is open. It runs on under the Menu's other windows, such as the map and the task list. Meetings jump the clock to their end.

### Consequences
- Walking and looking things up in the Menu cost time; answering and deciding do not.
- The clock is separate from simulation steps.

## ADR-016: Additional dev-only tooling (playwright-core, globals)

**Status:** Accepted · **Date:** 2026-12-14

### Context
Two dev-only packages were needed beyond the first technology list:

1. Spikes SP-1 to SP-4 must be verified in real Chrome from `file://`, offline. Doing that by hand on every
   build is slow and easy to get wrong.
2. The ESLint flat config needs browser and Node global definitions.

### Decision
- Add `playwright-core` (Apache-2.0, dev-only) to drive the system Chrome (`channel: 'chrome'`, no
  browser download) in `tools/spikes/run-spikes.mjs`. Later milestones may reuse it for browser smoke tests.
- Add `globals` (MIT, dev-only), the standard companion of ESLint flat configs.

Neither package is bundled into `9to5.html`.

### Consequences
- `npm run spikes` reproduces the spike results on any machine with Chrome installed.
- The license and audit CI jobs only consider production dependencies, so neither is affected.

## ADR-017: Buildings come from an AI-authored blueprint file

**Status:** Accepted · **Date:** 2026-12-17

### Context
Extracting buildings from floor plan screenshots (image pipeline, OCR, a correction wizard) needed constant tuning and still produced wrong rooms and doors on real plans. General AI assistants read floor plans well.

### Decision
The input is a documented JSON format, `9to5-blueprint`, with a validator that returns a problem list the author can paste back to the AI. The image importer, OCR and building editor were removed.

### Consequences
- Much less code and no OCR assets; errors are explicit and fixable.
- Authoring needs an AI (or patience) outside the app.

## ADR-018: All gameplay content is data; 9to5 is an engine

**Status:** Accepted · **Date:** 2026-12-18

### Context
Environments, people, tasks and schedules should be writable by any AI and replaceable without code changes.

### Decision
A world is a folder of JSON files tied together by a `.world` package, each with a JSON Schema, cross-file checks and a Create from AI pack. Schemas are JSON Schema files bundled into the build and applied with Zod (the CSP forbids code-generating validators).

### Consequences
- New content needs no code; new mechanics need a schema change, a sample in the Full World Test and an editor tab.
- Broken references are caught before play.

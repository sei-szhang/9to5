# 02 — Architecture

## 1. Overview

9to5 is a **static, client-only TypeScript application** delivered as one HTML file. It has no server. It follows a **ports-and-adapters** structure: pure domain modules (importer, world model, simulation) contain no browser, DOM or Three.js dependencies and are fully testable in Node. Browser-specific capabilities (storage, OCR, LLM, file I/O, screen capture) sit behind interfaces ("ports") and are wired together in one composition root.

```mermaid
flowchart LR
  subgraph Browser["Chrome (single page, 9to5.html)"]
    direction LR
    APP[app<br/>shell, routing, composition root]
    EDT[editor<br/>import wizard]
    GAME[game<br/>play mode]
    UI[ui<br/>design system]
    RND[render<br/>Three.js scene]
    SIM[sim<br/>entities, systems]
    WLD[world<br/>BuildingSpec → nav grid, geometry]
    IMP[importer<br/>pipeline stages]
    PLT[platform<br/>adapters]
    CNT[content<br/>bank and setup validation]
    RUL[rules<br/>Work Week run and day logic]
    CORE[core<br/>types, schema, math, ports]
  end
  WRK[[Importer Web Worker]]
  OCR[[Tesseract worker]]
  IDB[(IndexedDB)]
  LLM[(LLM endpoint<br/>optional)]

  APP --> EDT & GAME & PLT & UI & CNT
  EDT --> IMP & WLD & RND & UI & CORE
  GAME --> SIM & RND & WLD & UI & CORE & RUL & CNT
  RUL --> CNT & WLD & CORE
  CNT --> CORE
  RND --> WLD & CORE
  SIM --> WLD & CORE
  WLD --> CORE
  IMP --> CORE
  PLT --> CORE
  UI --> CORE
  IMP -. runs in .-> WRK
  PLT --> OCR & IDB & LLM
```

## 2. Technology choices

| Concern | Choice | License | ADR |
|---|---|---|---|
| Language | TypeScript 6.0 (or the newest version typescript-eslint supports), `strict` | Apache-2.0 | ADR-001 |
| Build | Vite + `vite-plugin-singlefile` | MIT | ADR-002 |
| 3D | Three.js | MIT | ADR-003 |
| UI | Preact + `@preact/signals` (TSX) | MIT | ADR-004 |
| OCR | Tesseract.js, with `eng` fast model bundled | Apache-2.0 | ADR-009 |
| Schema validation | Zod | MIT | — |
| Tests | Vitest (+ `@vitest/coverage-v8`) | MIT | — |
| Lint / format | ESLint + typescript-eslint, Prettier | MIT | — |
| Boundary enforcement | dependency-cruiser | MIT | ADR-005 |
| PNG decoding in tests | `pngjs`; WebP via `sharp` (dev-only) | MIT / Apache-2.0 | — |
| Browser automation (spikes, smoke tests) | `playwright-core` driving the system Chrome (dev-only) | Apache-2.0 | ADR-016 |
| ESLint globals | `globals` (dev-only) | MIT | ADR-016 |

No other runtime dependencies without a new ADR. All runtime dependencies MUST be permissively licensed and bundled; nothing loads from a CDN.

## 3. Modules

The repository is one Vite project. Each module is a folder under `src/` with an `index.ts` public API. Other modules MUST import only from a module's `index.ts`.

| Module | Responsibility | May depend on | MUST NOT use |
|---|---|---|---|
| `core` | Shared types, `BuildingSpec` schema and migrations, geometry (vec2, polygons, segments), grids, A*, seeded RNG, typed event bus, **port interfaces** | nothing | DOM, Three.js, Preact, workers |
| `importer` | Pipeline stages S0–S11 as pure functions, the stage runner, the worker entry point (thin) | `core` | DOM (except in worker entry), Three.js, Preact |
| `world` | Derives from `BuildingSpec`: nav grid, room polygons, wall/door/prop geometry descriptions (plain typed arrays), connector lookups | `core` | DOM, Three.js, Preact |
| `sim` | Entity/component store, fixed-step loop, systems (input, movement, collision, interaction, floor transition), commands | `core`, `world` | DOM, Three.js, Preact |
| `render` | Three.js scene from `world` geometry, materials, Diablo camera, cutaway, picking, minimap texture | `core`, `world` | Preact, `sim` internals (reads snapshots only) |
| `ui` | Design-system components (buttons, panels, dialogs, forms, toasts, tables), theme tokens | `core` (types only) | Three.js, domain logic |
| `editor` | Import wizard screens, review tools, command/undo stack, `ImportService` (worker client) | `core`, `importer` (types + worker factory), `world`, `render`, `ui` | `game`, `sim` |
| `game` | Play mode: composes `sim` + `render` + input + HUD. Work Week adds the computer/Inbox, dialogue, trivia, Sudoku and later Calendar. | `core`, `world`, `sim`, `render`, `ui`, `content`, `rules` | `editor`, `importer` |
| `content` | Validates [Work Week banks and setup](workweek/content-formats.md). Existing legacy pack support can remain separate. | `core` | DOM, Three.js, Preact |
| `rules` *(Work Week)* | Pure run/day state: clock, needs, Reputation, tasks, seeded selection, Inbox, meetings and checkpoints. | `core`, `content`, `world` | DOM, Three.js, Preact |
| `platform` | Adapters implementing core ports: IndexedDB storage, LLM client, legacy LLM grader, Tesseract recognizer, legacy code-runner sandbox worker, file import/export, capability probe | `core` | `editor`, `game`, `render`, `sim`, `rules` |
| `app` | Shell, routing, settings screen, **composition root** (creates adapters, injects them) | everything | — |

`editor` and `game` never depend on each other. These rules are enforced by dependency-cruiser in CI (doc 10).

## 4. Ports (interfaces in `core/ports`)

```ts
/** Persists buildings, profiles, images and settings. */
export interface StoragePort {
  listBuildings(): Promise<BuildingSummary[]>;
  loadBuilding(id: string): Promise<BuildingSpec>;
  saveBuilding(spec: BuildingSpec): Promise<void>;
  deleteBuilding(id: string): Promise<void>;
  loadProfile(id: string): Promise<ImportProfile | undefined>;
  saveProfile(profile: ImportProfile): Promise<void>;
  putImage(hash: string, blob: Blob): Promise<void>;
  getImage(hash: string): Promise<Blob | undefined>;
  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;
  listPacks(): Promise<PackSummary[]>;
  loadPack(id: string): Promise<StoredPack>;     // opaque record: core cannot reference ContentPack
  savePack(pack: StoredPack): Promise<void>;     // the content module parses and validates `data`
  deletePack(id: string): Promise<void>;
  listSaves(): Promise<SaveSummary[]>;          // Phase 2
  loadGame(slot: SaveSlot): Promise<SaveGame | undefined>;
  saveGame(save: SaveGame): Promise<void>;
}

/** Recognizes text in small grayscale crops. */
export interface TextRecognizerPort {
  readonly available: boolean;
  recognize(crops: TextCrop[], options: OcrOptions): Promise<OcrResult[]>;
}

/** OpenAI-compatible chat completion client for endpoint testing, workstation Chat and Work Week 1.2 in-task assistance. */
export interface LlmPort {
  testConnection(): Promise<LlmHealth>;
  complete(request: LlmRequest, signal?: AbortSignal): Promise<LlmResponse>;
}

/** Monotonic time source; replaced by a manual clock in tests. */
export interface ClockPort { now(): number; }

/** Legacy pack support: runs challenge code in an isolated worker. */
export interface CodeRunnerPort {
  runFunction(req: { code: string; functionName: string; tests: TestCase[]; timeLimitMs: number }): Promise<CodeRunResult>;
  runSnippet(req: { code: string; timeLimitMs: number }): Promise<SnippetResult>;   // captured console output
}

/** Legacy pack support: grades an open answer against a rubric. */
export interface GraderPort {
  grade(req: GradeRequest, signal?: AbortSignal): Promise<GradeResult>;
}

/**
 * A floor plan folder the user picks once (Settings → Files); remembered in the browser
 * (File System Access API), read only. Not part of Settings, BuildingSpec or any export. FR-PLT-05.
 */
export interface BlueprintFolderPort {
  readonly supported: boolean;                        // false without a directory picker (Firefox, Safari)
  current(): Promise<BlueprintFolderInfo | undefined>; // never prompts
  choose(): Promise<BlueprintFolderInfo | undefined>;  // shows the picker; undefined when cancelled
  listImages(): Promise<File[]>;                       // PNG, WebP, JPEG directly in the folder, sorted by name; call from a user gesture
  forget(): Promise<void>;
}

/** Saves and opens user files. */
export interface FilePort {
  saveFile(name: string, data: Blob): Promise<void>;
  openFile(accept: string[]): Promise<File | undefined>;
}
```

Tests use in-memory fakes for every port. `StoredPack` is `{ id, version, title, importedAt, data: unknown }`: storage persists it as is, and only `content` interprets `data`.

## 5. Runtime model

```mermaid
sequenceDiagram
  participant U as User
  participant E as editor (main thread)
  participant W as importer worker
  participant T as Tesseract worker
  U->>E: drop screenshot
  E->>W: run(image, profile, stages S0–S9)
  W-->>E: progress events, FloorDraft (no OCR text yet), text crops
  E->>T: recognize(crops)
  T-->>E: OCR results
  E->>W: assemble(FloorDraft, OCR results) (S10–S11)
  W-->>E: FloorDraft + diagnostics
  E->>U: review UI
```

- **Main thread:** UI, Three.js render loop (`requestAnimationFrame`), and the simulation, which advances in fixed steps inside the frame callback (doc 08).
- **Importer worker:** created with Vite's inline worker import, so it works in the single-file build. All messages are typed (`ImporterRequest`/`ImporterResponse` discriminated unions) and carry `ImageData`/`ArrayBuffer`s as transferables.
- **Tesseract worker:** owned by the `platform` OCR adapter.
- Long tasks report progress through a typed event stream. They are cancellable with `AbortSignal`.

## 6. Data flow

The screenshot pipeline below describes the original building-walker workflow. Work Week loads structured floorplan JSON through the current compiler, then applies gameplay setup and the optional independent building finishes file.

```
screenshot ─► importer (S0–S11) ─► FloorDraft ─► editor review ─► BuildingSpec ─► storage
                                                                      │
                                         world.buildFloorModel() ◄────┘
                                                │
                              ┌─────────────────┴─────────────────┐
                              ▼                                   ▼
                    NavGrid, rooms, connectors           geometry descriptions
                              │                                   │
                              ▼                                   ▼
                           sim systems  ── snapshots ──►  render (Three.js)
```

`BuildingSpec` is the single persisted source of truth. Everything downstream is derived deterministically and never saved.

## 7. Delivery

| Mode | Command | Use |
|---|---|---|
| Single file | `npm run build` → `dist/9to5.html` | Demo and normal use. Double-click to open. |
| Local server | `npm run serve` (serves `dist/` on `http://localhost:5173`) | Fallback when a capability needs an HTTP origin (see spikes SP-1, SP-3, SP-5) |
| Development | `npm run dev` | Hot reload |

Single-file rules:
- All JS, CSS, worker code, the WASM binary and OCR language data are inlined. Dynamic imports are inlined (`inlineDynamicImports`). Editor deferral is done by lazy *initialization*, not by separate chunks.
- Workers are created from inlined code (blob URLs).
- No `fetch` of relative URLs at runtime.
- Size budget: `9to5.html` ≤ 25 MB. The build fails above the budget.

## 8. Cross-cutting concerns

| Concern | Approach |
|---|---|
| Configuration | `core/config` defines typed defaults for every tunable (importer thresholds, render quality, sim rates). `ImportProfile` and `Settings` override them. No magic numbers in stage code. |
| Errors | Domain functions return `Result<T, DomainError>` for expected failures (e.g., "no doors found"). Exceptions are reserved for bugs. The UI shows errors through the status area. |
| Logging | A `Logger` with levels and an in-memory ring buffer (viewable in About, exportable). **No per-frame or per-tick logging.** Log lifecycle events and warnings only. |
| Events | A typed event bus in `core` (e.g., `FloorChanged`, `PlayerInteracted`). Used by `game` and Phase 2 systems. |
| Determinism | No `Math.random()` outside `core/rng`. No `Date.now()` outside `ClockPort`. Importer iteration orders are defined (row-major; sort by stable keys). |
| Security | Untrusted inputs are validated (Zod for JSON; size limits for images: ≤ 8,000 px per side, ≤ 40 MP). User text is rendered as text only. No `eval`/`new Function`. Content Security Policy meta tag allows only `self`/inline/blob/data plus `http:`/`https:` for the LLM endpoint configured at run time (a meta CSP is fixed when the page loads, before Settings are read). `script-src` adds `'unsafe-inline'` (single-file build) and `'wasm-unsafe-eval'` (Tesseract). The CSP is injected into the production build only. Offline behavior (NFR-OFFL-01) is guaranteed by the code, not by the CSP. |
| Accessibility | Keyboard navigation for all UI. Focus outlines. Color-blind-safe overlays in the editor (patterns plus colors). |

## 9. Directory layout

```
9to5/
├─ src/
│  ├─ core/        { types/, schema/, geometry/, grid/, path/, rng/, events/, ports/, config/, result.ts, index.ts }
│  ├─ importer/    { stages/s00-normalize.ts … s11-assemble.ts, runner.ts, worker.ts, index.ts }
│  ├─ world/       { navgrid.ts, rooms.ts, geometry.ts, collision-geometry.ts, connectors.ts, index.ts }
│  ├─ sim/         { ecs/, systems/, loop.ts, commands.ts, index.ts }
│  ├─ render/      { scene.ts, materials.ts, builders/, camera.ts, cutaway.ts, picking.ts, minimap.ts, index.ts }
│  ├─ ui/          { components/, theme.css, index.ts }
│  ├─ editor/      { steps/, tools/, commands/, import-service.ts, index.ts }
│  ├─ game/        { play-screen.tsx, hud/, input.ts, index.ts }
│  ├─ content/     { schema/, validate.ts, selectors.ts, conditions.ts, effects.ts, index.ts }
│  ├─ rules/       (Work Week rules; see docs/workweek/requirements.md)
│  ├─ platform/    { storage-idb.ts, blueprint-folder.ts, llm-openai.ts, grader.ts, ocr-tesseract.ts, code-runner.ts, files.ts, capabilities.ts, index.ts }
│  └─ app/         { main.tsx, router.tsx, settings/, about/, composition-root.ts }
├─ test/           { golden/, fakes/, helpers/ }
├─ fixtures/       (copied from this spec package)
├─ content/        (bundled content; Work Week formats in docs/workweek/content-formats.md)
├─ presets/        (bundled preset BuildingSpecs + catalog.json; generated, see doc 03 §9)
├─ docs/           (this spec package + user manual + ADRs)
├─ tools/          { make-fixture-truth.mjs, make-presets.mjs, preset-loop-office.mjs, serve.mjs, size-budget.mjs }
├─ scripts/        { build.sh, test.sh, sloc.sh } (Bash; also run from Git Bash on Windows)
├─ .dependency-cruiser.cjs, eslint.config.js, vite.config.ts, vitest.config.ts, tsconfig.json
└─ .github/workflows/ci.yml
```

## 10. Architecture Decision Records

ADR-008 and ADR-012 through ADR-015 describe the earlier content and gameplay design. The [Work Week specification](workweek/handoff.md) defines the current MVP scope.

| ADR | Title |
|---|---|
| ADR-001 | TypeScript static web app, no server |
| ADR-002 | Single-file HTML delivery |
| ADR-003 | Three.js for rendering |
| ADR-004 | Preact + signals for UI |
| ADR-005 | Ports and adapters with enforced module boundaries |
| ADR-006 | Occupancy-grid-centric world model |
| ADR-007 | Deterministic fixed-step simulation |
| ADR-008 | Engine defines mechanics; LLM writes flavor only |
| ADR-009 | Offline OCR with Tesseract.js |
| ADR-010 | Synthetic golden fixtures; real plans never in the repo |
| ADR-011 | Diablo-style isometric camera with wall cutaway |
| ADR-012 | Content packs as validated data with source traceability |
| ADR-013 | LLM grading of open answers: rubric, clamped multiplier, injection resistance |
| ADR-014 | Sandboxed JavaScript coding challenges |
| ADR-015 | Time model: stopped while reading, reduced while deciding |
| ADR-016 | Additional dev-only tooling (`playwright-core`, `globals`) |

Implementers MUST add a new ADR for any significant deviation.

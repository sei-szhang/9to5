# Implementation Kickoff Prompt — Nine to Five (9to5), Phase 1

> **Scope:** This kickoff describes the original building-walker Phase 1. For Work Week, use the [current handoff](../workweek/handoff.md) and its separately numbered [Work Week subphases](../workweek/requirements.md).

Give this prompt to each implementing model together with the **entire spec package** (docs, fixtures, tools). Use the same prompt and package for every model so the results are comparable.

This file is the **authoritative** kickoff prompt. If a pasted copy differs from it, this file wins (D-001, SCR-006).

---

You are implementing **Phase 1 of Nine to Five (9to5)**, a browser game that converts office floor plan screenshots into playable multi-floor 3D levels. The attached specification package is the single source of truth.

## Read first
Read, in order: `README.md`, `docs/01` through `docs/08`, `docs/10`, `docs/13`, `fixtures/README.md`. Read `docs/09` (Phase 2 design) so you don't block it: implement the extension points in doc 01 §5.8, but no Phase 2 gameplay. Treat every **MUST** as mandatory and every default number as a tunable in `core/config`.

## Non-negotiable constraints
- TypeScript (strict) compiled to JavaScript. No Python anywhere in the deliverable. No server.
- Delivered as one self-contained `dist/9to5.html` that runs from `file://` in Chrome, offline.
- Only the dependencies in `docs/02-architecture.md` §2. Anything else needs an ADR in `docs/adr/`.
- Module boundaries in `docs/02` §3, enforced with dependency-cruiser in CI.
- Real floor plans never enter the repo. Use only the synthetic fixtures.
- Do not edit `fixtures/` or the spec documents directly. If you believe the spec is wrong or ambiguous, choose the simplest option that satisfies it, record the decision in `docs/decisions-log.md` (date, question, decision, rationale), and continue. Propose spec changes in `docs/spec-change-requests.md`.
- Log small clarifications and deviations in `docs/decisions-log.md`. Anything that changes behavior, requirements, data formats (`BuildingSpec`, `ImportProfile`, content pack, `SaveGame`) or module boundaries gets an SCR entry (`## SCR-NNN: title` with Date / milestone, Status `proposed` or `implemented-pending-spec`, Spec sections affected, Change, Reason, Impact). Implement it if small; stop and ask the human first if it is large or cross-cutting.
- Work on branches and open pull requests against `main`; never push directly to `main`. CI must be green before merging.
- In anything written to the repository or GitHub, refer to the project owner as "the human".

## Milestones
Complete them in order. At the end of each one, stop and report (format below).

| Milestone | Scope | Exit criteria |
|---|---|---|
| **M1 Foundation and spikes** | Repo scaffold (doc 02 §9), npm scripts, ESLint/Prettier/tsconfig, Vitest, dependency-cruiser, GitHub Actions CI (doc 10 §4), single-file build with an inlined worker, `ui` theme and base components, app shell (menu, Settings, About with capability probe). Spikes SP-1 to SP-4 as small test pages or code paths, results in `docs/spikes.md`. | CI green; `9to5.html` opens offline from `file://`; spike results documented |
| **M2 Core, content and platform** | `core` (schema + migrations + invariants, geometry, grid, A*, RNG, event bus, config, ports), `content` (doc 13 schema in Zod, loader, validator equivalent to `tools/validate-content-pack.mjs`; sample pack bundled), `platform` adapters (IndexedDB storage incl. packs, file import/export, LLM client with test connection, code runner used by the validator, capability probe), test fakes | Unit tests pass; coverage ≥ 85 % on `core` and `content`; sample pack validates with 0 errors |
| **M3 Importer** | Stages S0–S11 (doc 05), worker runner, diagnostics overlay + report, Tesseract adapter (S10) | **All golden tests pass on PNG and WebP** within `fixtures/README.md` tolerances; determinism and performance tests pass |
| **M4 Building editor** | Wizard steps 1–7 (doc 06), command stack with undo/redo, alignment, connectors, validation, save/export, blueprint folder in the Floors step (FR-PLT-05), "Copy preset into the editor" (FR-EDT-11), world scale override in Preview (doc 07 §1a). The bundled presets (doc 03 §9) are the demo buildings; there is no `demo:build` script | Scripted end-to-end editor test passes; manual walkthrough of the wizard on both fixtures |
| **M5 World, render, movement** | Preset buildings and the Play lobby (doc 03 §9, FR-APP-02), `world` derivations (including `CollisionGeometry` and world scale, doc 07 §1–1a), `render` (geometry, materials, props, plaques, camera, cutaway, minimap, picking, F3 overlay), `sim` (entities, loop, input commands, movement, collision, pathfinding) | Headless walk tests and the collision property test pass; FPS overlay works |
| **M6 Floors and polish** | Interaction and the object menu (doc 08 §3a), camera rotation, floor transitions, play-screen HUD, performance tuning to budgets, user manual chapters for Phase 1 (doc 11), `docs/test-checklist.md` | AC-1, AC-2, AC-5, AC-6, AC-7 met; smoke checklist passes |

Order note: M5 MAY be brought forward before M3 and M4 (it was in the reference implementation, so the HTML is walkable early on the presets). Every other milestone keeps its order.

## Engineering expectations
- Pure, deterministic domain code with unit tests written alongside the code. Reference requirement IDs in test names (e.g., `it('FR-IMP-06 detects double doors', …)`).
- Short TSDoc summaries on all exports. No per-frame or per-tick logging.
- Keep functions small. Push tunables to config. No magic numbers in stages.
- Prefer clarity over cleverness: the code will be read by an audience of engineers.
- When asked for changes after a milestone, make **minimal, targeted changes** and report **only the changed files**.

## Milestone report format
```
## Milestone Mx report
- Implemented requirements: FR-…, NFR-…
- Tests: N passed / M total; coverage by module; golden results table (item: recall/precision/error)
- LOC (`scripts/sloc.sh`, code only): app = …, tests = …
- Decisions logged: (links to decisions-log entries)
- Spec change requests: the full SCR list with each status
- Known issues / risks:
- Next milestone plan (5 bullets max)
```

Begin with M1. Before writing code, list in at most 10 bullets the assumptions you are making and the open questions you have. If no answer comes, proceed with your stated assumptions.

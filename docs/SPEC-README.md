# Nine to Five (9to5) — Design Specification Package

**Baseline version:** 1.2 (2026-12-15). See [SPEC-CHANGELOG.md](SPEC-CHANGELOG.md).
**Work Week MVP:** Start with the [handoff](workweek/handoff.md) and [Work Week subphases](workweek/requirements.md).

## What 9to5 is

Nine to Five is a **workplace-training roguelite** played in **your own office building**. Work Week uses a [floorplan spec](floorplan-spec/README.md), a fixed furnishing layout, and authored content. You return to the same office each morning, respond to coworkers and take tasks through Inbox. Performance Points determine the Friday result. The [gameplay guide](workweek/gameplay-design.md) describes the clock, needs, Reputation and meetings.

It is meant to be meta, a bit humorous, educational, and safe for any office audience.

## Package contents

| File | Contents |
|---|---|
| `docs/01-requirements.md` | Goals, constraints, phases, numbered functional and non-functional requirements, acceptance criteria |
| `docs/02-architecture.md` | Module structure, dependency rules, runtime model, delivery as a single HTML file |
| `docs/03-data-model.md` | `BuildingSpec`, `ImportProfile`, coordinate systems, units, versioning |
| `docs/04-notation-reference.md` | Confirmed visual conventions of the source floor plans |
| `docs/05-importer-pipeline.md` | Image-processing pipeline, stage by stage, with default parameters |
| `docs/06-building-editor.md` | The Building Import Wizard (UX and behavior) |
| `docs/07-world-rendering-camera.md` | Level generation, low-poly look, Diablo-style camera, wall cutaway, performance budgets |
| `docs/08-simulation-movement.md` | Entity model, fixed-step simulation, controls, collision, pathfinding, floor transitions |
| `docs/09-phase2-gameplay-design.md` | Historical gameplay design. See [current Work Week gameplay](workweek/gameplay-design.md). |
| `docs/10-quality-testing-ci.md` | Coding standards, testing strategy, golden tests, CI, LOC measurement, definition of done |
| `docs/11-user-manual-outline.md` | Required structure of the user manual |
| `docs/12-real-plan-validation.md` | Data-handling rules and the debugging loop for real floor plans |
| `docs/13-content-packs.md` | Legacy content-pack format. See [current Work Week formats](workweek/content-formats.md). |
| `docs/14-content-authoring-guide.md` | Legacy content-pack authoring. See [Work Week authoring](workweek/authoring-guide.md). |
| `content/sample-engineering.9to5pack.json` | Generic sample pack: a software engineer's first week at a fictional engineering company |
| `tools/validate-content-pack.mjs` | Reference content validator (runs every challenge solution and snippet) |
| `prompts/content-generation-prompt.md` | Prompt for generating a content pack from work documents with an approved LLM |
| `CHANGELOG.md` | Changes between package versions |
| `docs/adr/` | Architecture Decision Records |
| `fixtures/` | Synthetic floor plans (SVG, PNG, WebP) with expected-result truth files |
| `tools/make-fixture-truth.mjs` | Regenerates the truth files from the fixture SVGs |
| `prompts/implementation-kickoff.md` | The prompt to give an AI model to implement Phase 1 |
| `prompts/model-comparison-rubric.md` | How to compare implementations from different models |

## Reading order

For Work Week implementers: [handoff](workweek/handoff.md) → [requirements](workweek/requirements.md) → [gameplay](workweek/gameplay-design.md) → [content formats](workweek/content-formats.md) → [acceptance checks](workweek/acceptance-checks.md). The numbered baseline docs remain useful for existing systems. The historical image notation, importer and wizard docs describe the workflow before structured floorplan input (SCR-028/029).

## Hard constraints (from the tasking)

1. Executable or web app → **web app** (single HTML file, Chrome)
2. Professional UI
3. Language: C, C++, Rust, C# or JavaScript; **no Python** → **TypeScript compiled to JavaScript**
4. **≥ 5,000 lines of code**, excluding comments and blank lines
5. Demonstrate software engineering best practices, including documented architecture
6. Well-structured user manual

## Conventions in this package

- **MUST / SHOULD / MAY** follow RFC 2119 meaning.
- Requirements have IDs (`FR-IMP-03`, `NFR-PERF-01`) so code, tests and reviews can refer to them.
- "Plan" means a floor plan screenshot. "Floor" means one level of the building in the game.
- Default numbers (thresholds, sizes) are **starting values**. Implementations MUST make them configurable and tune them against the golden fixtures, not hard-code them.

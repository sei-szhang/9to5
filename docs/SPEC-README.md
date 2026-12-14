# Nine to Five (9to5) — Design Specification Package

**Version:** 1.1 (2026-12-14). See `CHANGELOG.md`.
**Status:** Phase 1 ready for implementation. Phase 2 designed (implement after Phase 1 acceptance).

## What 9to5 is

Nine to Five is a **workplace-training roguelite** played in **your own office building**. You import screenshots of your building's floor plans (Zoom Workplace style), and a guided wizard converts them into a multi-floor 3D building. You then play a Diablo-style isometric character, a new software engineer, through one work week (Monday–Friday, 9–5, about 30 minutes in total). Each morning starts at a random desk with an Inbox briefing. During the day you take on quest chains, coding challenges and required trainings, deal with chatty colleagues, and manage hunger, thirst, bladder and happiness. You earn EP to buy skills and PP for your final score. The week ends with a Friday slide presentation to a panel. You can't do everything, so every run forces tradeoffs, and the player leaves knowing more about how the workplace works.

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
| `docs/09-phase2-gameplay-design.md` | Phase 2 gameplay design: week structure, time model, needs, economy, NPCs, dialogue and LLM grading, Inbox, challenges, trainings, skills, presentations, saves |
| `docs/10-quality-testing-ci.md` | Coding standards, testing strategy, golden tests, CI, LOC measurement, definition of done |
| `docs/11-user-manual-outline.md` | Required structure of the user manual |
| `docs/12-real-plan-validation.md` | Data-handling rules and the debugging loop for real floor plans |
| `docs/13-content-packs.md` | Content pack schema (NPCs, dialogue, quests, emails, challenges, rubrics, trainings, skills, talking points, presentations) and validation rules |
| `docs/14-content-authoring-guide.md` | How to write or generate content packs from source documents |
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

For Phase 1 implementers: README → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 10 → 13 (the `content` module is part of Phase 1) → `fixtures/README.md`. Read 09 for awareness: it defines what Phase 1 must not block (§18 and doc 01 §5.8). Content authors: 13 → 14 → the sample pack.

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

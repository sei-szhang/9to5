# Nine to Five (9to5) — Design Specification

**Version 2.1** (2026-12-23). Changes and the commits behind them: [SPEC-CHANGELOG.md](SPEC-CHANGELOG.md).

Nine to Five is a browser game played in an office building: a five-day work week of tasks,
coworkers, meetings and short minigames, ending in a score. The building and every piece of
content are data files that an AI can write, so the app is an engine and a **scenario** is the
game. It ships as one HTML file that runs offline.

This package is meant to be enough to build the whole application again.

## Where to look

| Looking for | Go to |
|---|---|
| What the app must do | [01 §4 to §6](01-requirements.md#4-functional-requirements) |
| A scenario file or field | [04](04-scenario-format.md), [schemas](schemas/) |
| Scores, tasks, meetings, objectives | [05](05-gameplay.md) |
| Minigames | [05 §7](05-gameplay.md#7-minigames) |
| Coworkers, work talks, social capital | [05 §8](05-gameplay.md#8-coworkers) |
| Auto play and hints | [05 §13](05-gameplay.md#13-auto-play-and-hints), [planner](autoplay.md) |
| Music and sound | [05 §15](05-gameplay.md#15-music-and-sound), [04](04-scenario-format.md#music-and-sound) |
| Settings | [06 §2](06-screens-and-editor.md#2-settings), [03 §4](03-data-model.md#4-settings) |
| Controls | [08 §5](08-simulation-movement.md#5-controls) |
| Colors, layouts, phones | [09](09-ui-style-guide.md) |

## Reading order

| Document | Covers |
|---|---|
| [01 Requirements](01-requirements.md) | Goals, environment, numbered requirements, acceptance |
| [02 Architecture](02-architecture.md) | Modules and boundaries, technology, ports, runtime, delivery |
| [03 Data model](03-data-model.md) | Coordinates, compiled building, settings, run state, storage |
| [04 Scenario format](04-scenario-format.md) | Scenario folders, `.scnr`, every file and its cross-file rules, how to author |
| [05 Gameplay](05-gameplay.md) | The week, scores, tasks, minigames, coworkers, meetings, objectives |
| [06 Screens and editor](06-screens-and-editor.md) | Menu, lobby, settings, Scenario Inspector and Editor, Create from AI |
| [07 World, rendering, camera](07-world-rendering-camera.md) | 3D level, camera, maps, performance |
| [08 Simulation and movement](08-simulation-movement.md) | Loop, movement, pathfinding, doors, controls |
| [09 UI style guide](09-ui-style-guide.md) | Colors, type, components, layouts, screenshots |
| [10 Quality, testing, CI](10-quality-testing-ci.md) | Code rules, tests, pipeline, definition of done |

## Reference files

| Path | What it is |
|---|---|
| [blueprint-spec/](blueprint-spec/README.md) | Building file: JSON Schema, example, authoring contract |
| [schemas/](schemas) | JSON Schemas of every scenario file |
| [scenario-designs/](scenario-designs/README.md) | Approved designs of the premade scenarios |
| [scenario-map.md](scenario-map.md) | Which file uses which (shown in the Scenario Editor) |
| [autoplay.md](autoplay.md) | The planner behind auto play and hints |
| [difficulty.md](difficulty.md) | Measuring how hard a variant is (`npm run difficulty`) |
| [software-engineering-best-practices.md](software-engineering-best-practices.md) | Engineering practices and uses of AI in this project, for presentations |
| [manual/](manual/user-manual.md) | User manual (shown in the app) |
| [adr/](adr) | Architecture decision records |
| [modules/](modules/README.md) | Where the code of each module is |
| [playtest-harness.md](playtest-harness.md) | Scripted play and smoke tests |
| [prompts/](prompts/README.md) | Every document that briefs another AI: Create from AI, scenario design, sound and music, rebuilding the app |
| [ui/](ui) | Screenshots for the style guide |

## Project records and future work

These are history and ideas, not part of the specification: [decisions log](decisions-log.md),
[spec change requests](spec-change-requests.md), and the [skill tree proposal](proposals/skill-tree.md)
(not built; EP has nothing to buy yet).

## Where it came from

The first tasking asked for: a web app, a professional UI, TypeScript or another allowed language
(no Python), at least 5,000 lines of code, demonstrated software engineering practice with
documented architecture, and a user manual. All still hold (doc 01).

## Conventions

MUST / SHOULD / MAY follow RFC 2119. Requirement ids (`FR-WW-03`) are for tests and reviews.
"Human" is the project owner. Numbers are defaults; keep them as named constants.

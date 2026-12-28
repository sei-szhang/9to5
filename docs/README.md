# Nine to Five (9to5): documentation

Nine to Five is a browser game played in an office building: a five-day work week of tasks,
NPCs, meetings and short minigames, ending in a score. The building and every piece of
content are data files that an AI can write, so the app is an engine and a **world** is the
game. It ships as one HTML file that runs offline.

This page links every document in this folder. The specification is **version 2.8** (2026-12-27)
and is meant to be enough to build the whole application again.

## Start here

| To | Read |
| --- | --- |
| Know what the game is for and where it could go | [Game vision](vision/game-vision.md) |
| Play the game | [User manual](manual/user-manual.md), also shown in the app |
| Make a world | [World making](manual/world-making.md): the Inspector, the editor and Create from AI |
| Understand what was built and how | [Requirements](spec/01-requirements.md), then [Architecture](spec/02-architecture.md) |
| Write or change a world | [World format](spec/04-world-format.md) |
| See how AI was used to engineer it | [Software engineering best practices](engineering/software-engineering-best-practices.md) |

## Specification (`spec/`)

Read in this order.

| Document | Covers |
| --- | --- |
| [01 Requirements](spec/01-requirements.md) | Goals, environment, numbered requirements, acceptance |
| [02 Architecture](spec/02-architecture.md) | Modules and boundaries, technology, ports, runtime, delivery |
| [03 Data model](spec/03-data-model.md) | Coordinates, compiled building, settings, run state, storage |
| [04 World format](spec/04-world-format.md) | World folders, `.world`, every file and its cross-file rules, how to author |
| [05 Gameplay](spec/05-gameplay.md) | The week, scores, tasks, minigames, NPCs, meetings, objectives |
| [06 Screens and editor](spec/06-screens-and-editor.md) | Menu, lobby, settings, World Inspector and Editor, Create from AI |
| [07 World, rendering, camera](spec/07-world-rendering-camera.md) | 3D level, camera, maps, performance |
| [08 Simulation and movement](spec/08-simulation-movement.md) | Loop, movement, pathfinding, doors, controls |
| [09 UI style guide](spec/09-ui-style-guide.md) | Colors, type, components, layouts, screenshots (in [spec/ui/](spec/ui)) |
| [10 Quality, testing, CI](spec/10-quality-testing-ci.md) | Code rules, tests, pipeline, definition of done |
| [Auto play planner](spec/autoplay.md) | How auto play and hints decide what to do next |
| [World map](spec/world-map.md) | Which world file uses which (shown in the World Editor) |

## Architecture (`architecture/`)

[Module map](architecture/modules.md): where the code of each module is.
[Rendering styles](architecture/rendering-styles.md): the selectable looks of the world and play
screen, how they are built and what they leave out.
[Interaction panel](architecture/interaction-panel.md): how talking to people and using objects
looks, and what was decided.
[Visual editors](architecture/visual-editors.md): proposal for editing world files visually; not
built.

Decision records:

| Record | Decision |
| --- | --- |
| [ADR-001](architecture/adr/ADR-001-typescript-static-web-app.md) | TypeScript static web app, no server |
| [ADR-002](architecture/adr/ADR-002-single-file-delivery.md) | Single-file HTML delivery |
| [ADR-003](architecture/adr/ADR-003-threejs.md) | Three.js for rendering |
| [ADR-004](architecture/adr/ADR-004-preact-ui.md) | Preact + signals for UI |
| [ADR-005](architecture/adr/ADR-005-ports-and-adapters.md) | Ports and adapters with enforced module boundaries |
| [ADR-006](architecture/adr/ADR-006-occupancy-grid-world-model.md) | Occupancy-grid-centric world model |
| [ADR-007](architecture/adr/ADR-007-deterministic-fixed-step-simulation.md) | Deterministic fixed-step simulation |
| [ADR-008](architecture/adr/ADR-008-engine-mechanics-llm-flavor.md) | The engine defines mechanics; the LLM only talks and scores manner |
| [ADR-010](architecture/adr/ADR-010-synthetic-golden-fixtures.md) | Synthetic data only; real plans never in the repository |
| [ADR-011](architecture/adr/ADR-011-isometric-camera-cutaway.md) | Isometric-style camera with see-through walls, plus first person |
| [ADR-015](architecture/adr/ADR-015-time-model.md) | The office clock stops while reading and deciding |
| [ADR-016](architecture/adr/ADR-016-dev-tooling-additions.md) | Additional dev-only tooling (playwright-core, globals) |
| [ADR-017](architecture/adr/ADR-017-blueprint-input.md) | Buildings come from an AI-authored blueprint file |
| [ADR-018](architecture/adr/ADR-018-worlds-as-data.md) | All gameplay content is data; 9to5 is an engine |

## Engineering (`engineering/`)

| Document | Covers |
| --- | --- |
| [Software engineering best practices](engineering/software-engineering-best-practices.md) | The workflow from idea to verified, practices and uses of AI, for presentations |
| [Playtest harness](engineering/playtest-harness.md) | Scripted play and the smoke test |
| [Simulated play testing](engineering/simulated-playtesting.md) | How hard a world is, and numbers to justify design choices (`npm run difficulty`) |

## Data file formats

| Document or folder | What it is |
| --- | --- |
| [Blueprint spec](blueprint-spec/README.md) | The building file: JSON Schema, example and how to use them |
| [Blueprint authoring handoff](blueprint-spec/authoring-handoff.md) | The contract an AI follows to write a building file |
| [schemas/](schemas) | JSON Schemas of every world file |

## Vision (`vision/`)

| Document | Covers |
| --- | --- |
| [Game vision](vision/game-vision.md) | Who it is for, what inspired it, design rules, gaps and ideas |

## World designs (`world-designs/`)

| Document | Covers |
| --- | --- |
| [About world designs](world-designs/README.md) | How a story world gets designed and built |
| [Best practices for world design](world-designs/best-practices.md) | What makes a world good to play |
| [Topple & Co.](world-designs/story/topple-and-co.md) | The design of the first story world |
| [Story worlds](world-designs/story/story-worlds.md) | Shared rules of the eight story worlds |
| [The Millwheel Bakery](world-designs/story/millwheel-bakery.md) | Design: a windmill bakery |
| [The Little Museum](world-designs/story/little-museum.md) | Design: a small town museum |
| [Two Names on the Door](world-designs/story/two-names.md) | Design: two architecture studios merge |
| [Capeside Support](world-designs/story/capeside.md) | Design: a superhero help desk |
| [Bitmap Basement](world-designs/story/bitmap-basement.md) | Design: a 1980s game studio |
| [The Harbor Gazette](world-designs/story/harbor-gazette.md) | Design: a city newspaper |
| [Skyport Nine](world-designs/story/skyport-nine.md) | Design: an air-taxi terminal |
| [Night Shift at Tern Relay](world-designs/story/night-shift.md) | Draft: a space station's night watch |
| [Opening Night](world-designs/story/opening-night.md) | Draft: a theater's first week of a new play |
| [Storm Lodge](world-designs/story/storm-lodge.md) | Draft: a mountain rescue base in a storm |
| [Challenge worlds](world-designs/challenge/challenge-worlds.md) | What all Challenge worlds share |
| [Video Game 1](world-designs/challenge/video-game-trivia.md)               | The design of the first Challenge world |
| [Sports 1](world-designs/challenge/sports-1.md) | The design of a sports trivia Challenge |
| [Cinema 1](world-designs/challenge/cinema-1.md) | The design of a movie trivia Challenge |
| [Culinary 1](world-designs/challenge/culinary-1.md) | The design of a food and drink trivia Challenge |
| [Minigames 1](world-designs/challenge/minigames-1.md) | The design of the minigame Challenge |
| [Writing a Challenge world](world-designs/challenge-brief.md) | The brief Create from AI adds for a Challenge |

## Briefs for other AIs (`prompts/`)

| Document | Covers |
| --- | --- |
| [Index of briefs](prompts/README.md) | Every text written for another AI, including those inside the code |
| [Implementation kickoff](prompts/implementation-kickoff.md) | Rebuilding the app from this folder |
| [Model comparison rubric](prompts/model-comparison-rubric.md) | Scoring what different models build |
| [Main menu music](prompts/main-menu-music.md) | Brief for the menu tracks |
| [Topple & Co. music](prompts/topple-and-co-music.md) | Brief for the Topple & Co. theme |
| [Greeting voices](prompts/greeting-voices.md) | Brief for more wordless greetings |
| [Scenario music](prompts/scenario-music.md) | Music prompts for each story world and its scenarios |

## History (`history/`)

Records of how the project got here. They are not part of the specification.

| Document | Covers |
| --- | --- |
| [Specification changelog](history/spec-changelog.md) | What changed in each version, with commits |
| [Spec change requests](history/spec-change-requests.md) | Every change to behavior, data formats or module boundaries |
| [New log entries](history/entries/README.md) | Where a new change request or decision goes, one file each |
| [Decisions log](history/decisions-log.md) | Small decisions where the spec was silent or unclear |

## Conventions

- The first tasking asked for a web app, a professional UI, TypeScript or another allowed language
  (no Python), at least 5,000 lines of code, demonstrated software engineering practice with
  documented architecture, and a user manual. All still hold ([Requirements](spec/01-requirements.md)).
- MUST / SHOULD / MAY follow RFC 2119. Requirement ids (`FR-WW-03`) are for tests and reviews.
- "Human" is the project owner. Numbers are defaults; keep them as named constants.
- A new document goes in a subfolder here and gets a line on this page. A test fails when one is
  missing or a link is broken.

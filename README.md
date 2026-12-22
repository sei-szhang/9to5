# Nine to Five (9to5)

A browser game that plays an office building from a blueprint (AI-authored JSON) as a
walkable multi-floor 3D building, with a Work Week mode on top. Spec: [`docs/`](docs/SPEC-README.md);
Work Week MVP: start with [`docs/workweek/handoff.md`](docs/workweek/handoff.md); blueprint
contract: [`docs/blueprint-spec/`](docs/blueprint-spec/README.md).

It ships as one self-contained file, `dist/9to5.html`, that runs from `file://` in Chrome with no
network and no server.

## Quick start

On Windows, use **Git Bash** from the `9to5` folder (Node 22 or newer must be on `PATH`):

```sh
scripts/build.sh            # npm ci (only when needed) + npm run build -> dist/9to5.html
scripts/build.sh --clean    # always reinstall node_modules first
scripts/build.sh --ci       # full local CI instead of a plain build
scripts/test.sh             # unit tests (--coverage, --perf, --all; -- <vitest args>)
scripts/sloc.sh             # source lines of code, no blank lines or comments (--json)
```

The same with npm directly:

```sh
npm ci
npm run dev          # hot-reload development server
npm run build        # dist/9to5.html (single file, ~7.4 MB)
npm run ci           # lint, format, typecheck, boundaries, tests + coverage, content, build, size budget
```

Open `dist/9to5.html` by double-clicking it. `npm run serve` serves `dist/` on
`http://localhost:5173` for anything that needs an HTTP origin.

## Playing

Main menu → **Play** lists the scenarios in a table that shows whether each has a blueprint and
how many of the possible Manifest and Library elements it has (the Scenario Inspector has the same columns): the shipped ones in `content/test/` and `content/premade/` and your own folders in
`content/user/` (git-ignored), one folder per scenario with a `<name>.scnr` package that lists its
files and variants (`docs/scenario-folders.md`). The lists filter by All, Test, Premade and User and start on Premade,
which is empty until a premade scenario ships; the built-in ones are under Test. **Play** opens a
popup to choose a variant, then runs the 9-to-5 clock. In Chrome or
Edge, **Connect content/user folder** lets Refresh, Save, Create, Import and Delete work on
`content/user/` directly; elsewhere your scenarios are kept in the browser (see `content/README.md`). Main menu → **Scenario Inspector** lists the same scenarios; **Inspect** opens
the Scenario Editor, a tab per part of the scenario, and checks its blueprint. Controls: WASD or arrow keys
(camera-relative), click or hold to walk (always running), click stairs, elevators, computers and
coworkers to use them, mouse wheel to zoom, T for the task list, M for the floor map, G for
Settings (its Log tab has the game log), Esc for the Menu, F3 for the performance overlay. The eye button by the
minimap switches to first person (W/S walk, A/D turn, Q/E strafe, right-drag looks around; a
joystick on touch screens). The Menu button
(bottom left) opens all of these.

Preset test buildings live in `fixtures/buildings/` and are generated from `fixtures/truth/` with `npm run presets`
(`node tools/make-presets.mjs --check` verifies they are up to date). See SCR-014.

## Scripts

| Script                                        | What it does                                                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `dev`, `build`, `serve`                       | Develop, build the single file, serve `dist/` locally                                   |
| `lint`, `format`, `format:check`, `typecheck` | ESLint (strict type-checked), Prettier, `tsc --noEmit`                                  |
| `boundaries`                                  | dependency-cruiser module rules (doc 02 §3)                                             |
| `test`, `test:coverage`, `test:perf`          | Vitest; coverage thresholds per doc 10 §3                                               |
| `content:validate`                            | Reference validator on the legacy sample content pack (test fixture `test/fixtures/`)   |
| `spikes`                                      | Runs spikes SP-1 to SP-4 in Chrome against `dist/9to5.html` → `test-output/spikes.json` |
| `size-budget`                                 | Fails if `dist/9to5.html` exceeds 25 MB                                                 |
| `loc`                                         | `cloc` report, app and tests separately (needs `cloc` installed)                        |
| `sloc`                                        | Built-in SLOC count by area and module, no blank lines or comments (no `cloc` needed)   |
| `ci`                                          | The CI jobs, locally, in order                                                          |

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:
lint, format, typecheck, module boundaries, presets check, unit and golden tests with coverage,
content packs, build and size budget, the same checks as `npm run ci`. They run as parallel jobs
(lint and checks; the tests in 3 shards, merged into one coverage report; build and smoke test),
and the final **Lint, test, build** check is green only when all of them are. Each run's summary page shows
the coverage numbers and the lines-of-code table from `scripts/sloc.sh`, and its **Artifacts** section has `9to5-html-<commit>`: download it, unzip,
and open `9to5.html` in Chrome. Coverage HTML, `junit.xml` and `sloc.json` are in `test-reports`.

**Build report.** Pushes to `main` (and manual runs) also produce `build-report-<commit>`: the unit
test results, a CycloneDX SBOM and CodeQL static analysis results, summarized on the run page. CodeQL
alerts appear under the Security tab, and they never block a merge. Pull requests skip this.

**Live preview (optional).** Pushes to `main` can also publish `9to5.html` to GitHub Pages. GitHub
Pages for a private repository needs a paid plan (GitHub Pro or higher), and the published site is
public to anyone with the URL. To turn it on: Settings → Pages → Source: **GitHub Actions**, then
Settings → Secrets and variables → Actions → Variables → add `PAGES_ENABLED` = `true`. The next push
to `main` deploys to `https://sei-szhang.github.io/9to5/`.

## Blueprint folder

Keep your floor plan screenshots in any folder outside the repo. In **Settings → Files**, choose
that folder once; the browser remembers it, also after you unzip and build a new version, and the
Building Editor (M4) lists screenshots from it. Browsers never reveal the folder's full path, so
there is no path to type, and Chrome may ask once per session for permission to read it.

## Design documents

The spec package (v1.1) is under [`docs/`](docs/SPEC-README.md). It is not edited in this repo;
proposed changes go to [spec change requests](docs/spec-change-requests.md).

| Document                                                         | Covers                                                                          |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [01 Requirements](docs/01-requirements.md)                       | Phases, functional and non-functional requirements, acceptance criteria, spikes |
| [02 Architecture](docs/02-architecture.md)                       | Modules and their boundaries, ports, tech stack, security                       |
| [03 Data model](docs/03-data-model.md)                           | `BuildingSpec`, `ImportProfile`, `SaveGame`, settings, invariants               |
| [04 Notation reference](docs/04-notation-reference.md)           | Blueprint symbols, colors and badges the importer reads                         |
| [05 Importer pipeline](docs/05-importer-pipeline.md)             | Importer stages S0–S11                                                          |
| [06 Building editor](docs/06-building-editor.md)                 | Import wizard steps, editor tools, validation                                   |
| [07 World, rendering, camera](docs/07-world-rendering-camera.md) | 3D level generation, materials, isometric camera, cutaway                       |
| [08 Simulation and movement](docs/08-simulation-movement.md)     | Fixed-step loop, controls, collision, pathfinding                               |
| [09 Phase 2 gameplay](docs/09-phase2-gameplay-design.md)         | Work week, needs, EP/PP, NPCs, quests, inbox, challenges, presentation          |
| [10 Quality, testing, CI](docs/10-quality-testing-ci.md)         | Code rules, test strategy, coverage, CI jobs                                    |
| [11 User manual outline](docs/11-user-manual-outline.md)         | Chapters of the user manual                                                     |
| [12 Real-plan validation](docs/12-real-plan-validation.md)       | Handling real floor plans safely                                                |
| [13 Content packs](docs/13-content-packs.md)                     | Content pack schema and validation rules                                        |
| [14 Content authoring guide](docs/14-content-authoring-guide.md) | Writing and generating content packs                                            |
| [ADRs](docs/adr/)                                                | Architecture decision records 001–016                                           |
| [Spec changelog](docs/SPEC-CHANGELOG.md)                         | Changes between spec versions                                                   |

## Layout

```
src/
  core/       schemas + migrations + invariants, geometry, grids, pathfinding, RNG, events, config, ports (pure)
  content/    content pack schema, validator, conditions, room selectors (pure)
  platform/   adapters: IndexedDB, files, code sandbox, OpenAI-compatible LLM client, capability probe
  ui/         design system: theme tokens (light/dark from the OS), components, status and modal stores
  app/        shell, routing, screens, composition root, diagnostics (spikes)
docs/         spec package, ADRs, decisions log, spec change requests, spike results
scripts/      Git Bash helpers: build.sh, test.sh, sloc.sh
fixtures/     synthetic floor plans and truth files (never real plans)
content/      bundled content packs
test/         fakes for every port, fixtures helpers, perf budgets
tools/        build, CI and spike helpers
```

Module boundaries are enforced in CI; see `.dependency-cruiser.cjs`.

## Project records

- [Decisions log](docs/decisions-log.md): choices made where the spec was open
- [Spec change requests](docs/spec-change-requests.md)
- [Spike results](docs/spikes.md)
- [ADRs](docs/adr/)

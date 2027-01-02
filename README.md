# <img src="src/ui/brand/logo.svg" alt="" width="32" height="32"> Nine to Five (9to5)

A browser game that plays a five-day work week in an office building described by data files an AI
can write. What it is trying to be: the [game vision](docs/vision/game-vision.md). How to play: the
[user manual](docs/manual/user-manual.md). All documentation: [`docs/README.md`](docs/README.md).

It ships as one self-contained file, `dist/9to5.html`, that runs from `file://` in Chrome with no
network and no server.

**Contents:** [Quick start](#quick-start) · [Playing](#playing) ·
[Rules for worlds and contributions](#rules-for-worlds-and-contributions) · [Scripts](#scripts) ·
[Continuous integration](#continuous-integration) · [Documentation](#documentation) ·
[AI credits](#ai-credits) · [License and forking](#license-and-forking) · [Layout](#layout)

## Quick start

On Windows, use **Git Bash** from the `9to5` folder (Node 22 or newer must be on `PATH`):

```sh
scripts/build.sh            # npm ci (only when needed) + npm run build -> dist/9to5.html
scripts/build.sh --clean    # always reinstall node_modules first
scripts/build.sh --ci       # full local CI instead of a plain build
scripts/test.sh             # unit tests (--coverage, --perf, --all; -- <vitest args>)
scripts/sloc.sh             # total lines and lines of code by area, language and folder (--files, --json)
```

The same with npm directly:

```sh
npm ci
npm run dev          # hot-reload development server
npm run build        # dist/9to5.html (single file)
npm run build:web    # dist/web/: the hosted version, assets as separate files
npm run ci           # lint, format, typecheck, boundaries, tests + coverage, build, size budget
```

Open `dist/9to5.html` by double-clicking it. `npm run serve` serves `dist/` on
`http://localhost:5173` for anything that needs an HTTP origin.

## Playing

Main menu → **Play**, pick a world (**Topple & Co.** is the place to start), a character and a
scenario, and click your **starting point**, the thing in front of you that your mail and tasks come
to (in Topple & Co. a computer). Controls: WASD or arrows, click to walk and use things, F to use
what is in reach, M map, T tasks, C calendar, R directory, H me, Enter chat, G settings, Esc menu.
The game can be drawn in several [rendering styles](docs/architecture/rendering-styles.md), picked in
Settings during a run.

Worlds come as **Tutorial** (one mechanic each), **Story** and **Challenge** (quizzes with a few
lives), plus your own. Each Story world has its own rendering style, building and starting point,
and three scenarios that open one after another, from easy to extreme across the set. They are folders in `content/tutorial/`, `content/story/` and
`content/challenge/` (built in) and `content/user/` (yours, git-ignored); see
[`content/README.md`](content/README.md).

## Rules for worlds and contributions

These are the project's rules for anyone who writes a world or contributes to the game. They are
not terms of the license.

- **No violence or harm.** The game must not be used to simulate violence or harm.
- **Real people need consent.** Do not put a real person in a world (name, likeness, voice or
  personal details) without their consent. Quiz questions may state public facts about public
  figures. When their details are fed to an AI, use a model
  approved for that data's classification.
- **Real building data stays protected.** Floor plans of a real building, and files made from them,
  may be sensitive. Feed them only to an AI model approved for that data's classification, and do
  not commit them to this repository.

The built-in worlds use fictional people and synthetic buildings only.

## Scripts

| Script                                        | What it does                                                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `dev`, `build`, `serve`                       | Develop, build the single file, serve `dist/` locally                                   |
| `lint`, `format`, `format:check`, `typecheck` | ESLint (strict type-checked), Prettier, `tsc --noEmit`                                  |
| `boundaries`                                  | dependency-cruiser module rules (doc 02 §3)                                             |
| `unused`                                      | Files, exports and packages nothing uses (knip)                                         |
| `test`, `test:coverage`, `test:perf`          | Vitest; coverage thresholds per doc 10 §2                                               |
| `spikes`                                      | Runs spikes SP-1 to SP-4 in Chrome against `dist/9to5.html` → `test-output/spikes.json` |
| `size-budget`                                 | Fails if `dist/9to5.html` exceeds 100 MB                                                |
| `site-check`                                  | Fails if the hosted version has a file over 25 MB or a large first load                 |
| `smoke`, `load-test`                          | Scripted play of the built file; many worlds loaded in a row (not in CI)                |
| `sloc`                                        | Total lines and SLOC by area, language, folder and file (`--files`, `--json`)           |
| `ci`                                          | The CI jobs, locally, in order                                                          |

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:
dependency audit, lint, format, typecheck, module boundaries, unused code, presets check, unit and golden tests with coverage,
build and size budget, the same checks as `npm run ci`. They run as parallel jobs
(lint and checks; the tests in shards, merged into one coverage report; build and smoke test),
and the final **Lint, test, build** check is green only when all of them are. Each run's summary page shows
the coverage numbers and the lines-of-code table from `scripts/sloc.sh`, and its **Artifacts** section has `9to5-html-<commit>`: download it, unzip,
and open `9to5.html` in Chrome. Coverage HTML, `junit.xml`, `sloc.txt` and `sloc.json` are in `test-reports`.

Pushes to `main` also run a CodeQL analysis and a build report. The report is on the run's summary
page and in its `build-report-<commit>` download: tests, coverage by module and the least covered
files, size by area, language, folder and file, CodeQL's metrics (complexity, functions,
statements, comments, tests, dependencies), the software bill of materials and the findings. The
download also has every file and function as `metrics/*.csv`.

**Live preview.** Pushes to `main` publish the hosted version to GitHub Pages at
<https://sei-szhang.github.io/9to5/> when the repository variable `PAGES_ENABLED` is `true`. It is a
small page that downloads worlds, models, pictures and sounds when they are needed, so it opens
much faster than the single file. A fork turns it on under Settings → Pages → Source: **GitHub
Actions**, then adds that variable.

**Other hosts.** `dist/web/` is a static site: upload it as it is. For Cloudflare Pages, no file may
exceed 25 MiB (`npm run site-check` checks this) and `_headers` sets the caching.

## Documentation

Start at [`docs/README.md`](docs/README.md).

## AI credits

Assets made with AI, as they are credited in the app's credits (About → Credits).

| AI                                                  | Made                                                                                                                                                                                                                                                                             |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude (Anthropic)                                  | The code, worlds, 3D models and pictures, sound effects, the music tracks Paper Trail and Window Seat, and the world songs Tiptoe Toy Parade, Six Turns of the Sail, Four Little Questions, Strictly Speaking, “Heroic, Mostly”, One More Coin, Late Edition and Departure Chime |
| ChatGPT (OpenAI)                                    | The music tracks Clock In, First Light, Coffee Before the Elevator and The Door Ajar, and a suite of synthetic test floor plans                                                                                                                                                  |
| Gemini (Google)                                     | The music tracks Desk Bell Routine, Before the First Cup, Ink and Morning Light, Arrival at Desk Four and Wind-up Waltz                                                                                                                                                          |
| [ElevenLabs](https://elevenlabs.io) (elevenlabs.io) | The greeting voices. Not under the MIT license: see their [NOTICE](src/game/sound/builtin/elevenlabs/NOTICE.md)                                                                                                                                                                  |

## License and forking

9to5 is open source under the [MIT license](LICENSE), and the project is meant to stay open source.
Anyone may fork it, change it and share their version, keeping the license notice.

The fonts of the rendering styles are third-party, under the SIL Open Font License
([NOTICE](src/render/styles/NOTICE.md)).

**One exception:** the MIT license does not cover the ElevenLabs voice clips in
`src/game/sound/builtin/elevenlabs/`. **They must be removed for any commercial use**; the game works
without them. See the [NOTICE](src/game/sound/builtin/elevenlabs/NOTICE.md).

## Layout

```
src/
  core/       shared types, schemas, geometry, grids, pathfinding, RNG, ports (pure)
  plan/       blueprint schema, validator, compiler (pure)
  world/      floor models from a building (pure)
  sim/        movement simulation (pure)
  workweek/   world loading and the week's rules (pure)
  render/     Three.js view
  game/       play screen
  ui/         design system
  platform/   browser adapters
  app/        shell, screens, composition root
content/      worlds
docs/         specification, manual, decisions and change logs
fixtures/     synthetic test data
test/         scripted play, world and unit tests
tools/        build, CI and test helpers, and the story world builder (tools/worlds/)
```

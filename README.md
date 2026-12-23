# Nine to Five (9to5)

A browser game that plays a five-day work week in an office building described by data files an AI
can write. Spec: [`docs/`](docs/SPEC-README.md). How to play: the [user manual](docs/manual/user-manual.md).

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
npm run build        # dist/9to5.html (single file)
npm run build:web    # dist/web/: the Pages version, songs in audio/ beside the page
npm run ci           # lint, format, typecheck, boundaries, tests + coverage, build, size budget
```

Open `dist/9to5.html` by double-clicking it. `npm run serve` serves `dist/` on
`http://localhost:5173` for anything that needs an HTTP origin.

## Playing

Main menu → **Play**, pick a scenario (**Launch Week** is the place to start), an avatar and a variant,
and click the computer in front of you. Controls: WASD or arrows, click to walk and use things, M map,
T tasks, C calendar, P people, H me, Enter chat, G settings, Esc menu.
Scenarios are folders in `content/test/` and `content/premade/` (built in) and `content/user/` (yours, git-ignored); see
`content/README.md`.

## Rules for scenarios and contributions

These are the project's rules for anyone who writes a scenario or contributes to the game. They are
not terms of the license.

- **No violence or harm.** The game must not be used to simulate violence or harm.
- **Real people need consent.** Do not put a real person in a scenario (name, likeness, voice or
  personal details) without their consent. When their details are fed to an AI, use a model
  approved for that data's classification.
- **Real building data stays protected.** Floor plans of a real building, and files made from them,
  may be sensitive. Feed them only to an AI model approved for that data's classification, and do
  not commit them to this repository.

The built-in scenarios use fictional people and synthetic buildings only.

## Scripts

| Script                                        | What it does                                                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `dev`, `build`, `serve`                       | Develop, build the single file, serve `dist/` locally                                   |
| `lint`, `format`, `format:check`, `typecheck` | ESLint (strict type-checked), Prettier, `tsc --noEmit`                                  |
| `boundaries`                                  | dependency-cruiser module rules (doc 02 §3)                                             |
| `test`, `test:coverage`, `test:perf`          | Vitest; coverage thresholds per doc 10 §2                                               |
| `content:validate`                            | Reference validator on the legacy sample content pack (test fixture `test/fixtures/`)   |
| `spikes`                                      | Runs spikes SP-1 to SP-4 in Chrome against `dist/9to5.html` → `test-output/spikes.json` |
| `size-budget`                                 | Fails if `dist/9to5.html` exceeds 35 MB                                                 |
| `loc`                                         | `cloc` report, app and tests separately (needs `cloc` installed)                        |
| `sloc`                                        | Built-in SLOC count by area and module, no blank lines or comments (no `cloc` needed)   |
| `ci`                                          | The CI jobs, locally, in order                                                          |

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:
lint, format, typecheck, module boundaries, presets check, unit and golden tests with coverage,
build and size budget, the same checks as `npm run ci`. They run as parallel jobs
(lint and checks; the tests in shards, merged into one coverage report; build and smoke test),
and the final **Lint, test, build** check is green only when all of them are. Each run's summary page shows
the coverage numbers and the lines-of-code table from `scripts/sloc.sh`, and its **Artifacts** section has `9to5-html-<commit>`: download it, unzip,
and open `9to5.html` in Chrome. Coverage HTML, `junit.xml` and `sloc.json` are in `test-reports`.

Pushes to `main` also run a CodeQL analysis and a build report.

**Live preview.** Pushes to `main` publish the web version to GitHub Pages at
<https://sei-szhang.github.io/9to5/> when the repository variable `PAGES_ENABLED` is `true`. It loads
faster than the single file because each long song is downloaded only when it is about to play. The
single file, with everything inside, is published beside it at
<https://sei-szhang.github.io/9to5/9to5.html>. A fork
turns it on under Settings → Pages → Source: **GitHub Actions**, then adds that variable.

## Documentation

Start at [`docs/SPEC-README.md`](docs/SPEC-README.md).

## AI credits

Assets made with AI, as they are credited in the app's About page.

| AI                                                  | Made                                                                                                                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Claude (Anthropic)                                  | The code, scenarios, 3D models and pictures, sound effects, three greeting voices, and the music tracks Paper Trail and Window Seat   |
| ChatGPT (OpenAI)                                    | The music tracks Clock In, First Light, Coffee Before the Elevator and The Door Ajar, and a suite of synthetic test floor plans       |
| Gemini (Google)                                     | The music tracks Desk Bell Routine, Before the First Cup, Ink and Morning Light, Arrival at Desk Four and Wind-up Waltz               |
| [ElevenLabs](https://elevenlabs.io) (elevenlabs.io) | The eight female and male greeting voices. Not under the MIT license: see their [NOTICE](src/game/sound/builtin/elevenlabs/NOTICE.md) |

## License and forking

9to5 is open source under the [MIT license](LICENSE), and the project is meant to stay open source.
Anyone may fork it, change it and share their version, keeping the license notice.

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
  workweek/   scenario loading and the week's rules (pure)
  render/     Three.js view
  game/       play screen
  ui/         design system
  platform/   browser adapters
  app/        shell, screens, composition root
content/      scenarios
docs/         specification, manual, decisions and change logs
fixtures/     synthetic test data
test/         scripted play, scenario and unit tests
tools/        build, CI and test helpers
```

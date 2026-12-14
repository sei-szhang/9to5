# Nine to Five (9to5)

A browser game that turns office floor plan screenshots into a walkable multi-floor 3D building.
Phase 1 ("Walk my building") is being built milestone by milestone against the spec in [`docs/`](docs/SPEC-README.md).

It ships as one self-contained file, `dist/9to5.html`, that runs from `file://` in Chrome with no
network and no server.

## Quick start

```sh
npm ci
npm run dev          # hot-reload development server
npm run build        # dist/9to5.html (single file, ~7.4 MB)
npm run ci           # lint, format, typecheck, boundaries, tests + coverage, content, build, size budget
```

Open `dist/9to5.html` by double-clicking it. `npm run serve` serves `dist/` on
`http://localhost:5173` for anything that needs an HTTP origin.

## Scripts

| Script                                        | What it does                                                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `dev`, `build`, `serve`                       | Develop, build the single file, serve `dist/` locally                                   |
| `lint`, `format`, `format:check`, `typecheck` | ESLint (strict type-checked), Prettier, `tsc --noEmit`                                  |
| `boundaries`                                  | dependency-cruiser module rules (doc 02 §3)                                             |
| `test`, `test:coverage`, `test:perf`          | Vitest; coverage thresholds per doc 10 §3                                               |
| `content:validate`                            | Reference validator on the bundled sample content pack                                  |
| `spikes`                                      | Runs spikes SP-1 to SP-4 in Chrome against `dist/9to5.html` → `test-output/spikes.json` |
| `size-budget`                                 | Fails if `dist/9to5.html` exceeds 25 MB                                                 |
| `loc`                                         | `cloc` report, app and tests separately                                                 |
| `ci`                                          | The CI jobs, locally, in order                                                          |

## Layout

```
src/
  core/       schemas + migrations + invariants, geometry, grids, pathfinding, RNG, events, config, ports (pure)
  content/    content pack schema, validator, conditions, room selectors (pure)
  platform/   adapters: IndexedDB, files, code sandbox, OpenAI-compatible LLM client, Tesseract OCR, capability probe
  ui/         design system: theme tokens (light/dark from the OS), components, status and modal stores
  app/        shell, routing, screens, composition root, diagnostics (spikes)
docs/         spec package, ADRs, decisions log, spec change requests, spike results
fixtures/     synthetic floor plans and truth files (never real plans)
content/      bundled content packs
vendor/       vendored Tesseract language data
test/         fakes for every port, fixtures helpers, perf budgets
tools/        build, CI and spike helpers
```

Module boundaries are enforced in CI; see `.dependency-cruiser.cjs`.

## Project records

- [Decisions log](docs/decisions-log.md): choices made where the spec was open
- [Spec change requests](docs/spec-change-requests.md)
- [Spike results](docs/spikes.md)
- [ADRs](docs/adr/)

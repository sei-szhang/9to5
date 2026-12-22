# Module map

Start here before working on an issue. Each module has a short guide next to its code
(`src/<module>/README.md`): purpose, public API, allowed imports, data it owns, tests and
gotchas. The spec (`docs/SPEC-README.md`) is the source of requirements; these guides only say where
things are and what to watch out for. Keep them up to date in the same PR as the code.

## Areas

| Area                | Modules                                                                                                                                                        | Spec                   |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Blueprints          | [`plan`](../../src/plan/README.md), `app/plans`                                                                                                                | blueprint-spec, doc 03 |
| World and rendering | [`world`](../../src/world/README.md), [`render`](../../src/render/README.md), [`game`](../../src/game/README.md)                                               | docs 07, 09            |
| Simulation and week | [`sim`](../../src/sim/README.md), [`workweek`](../../src/workweek/README.md)                                                                                   | docs 04, 05, 08        |
| Shell               | [`core`](../../src/core/README.md), [`ui`](../../src/ui/README.md), [`platform`](../../src/platform/README.md), [`app`](../../src/app/README.md), `tools/`, CI | docs 01, 02, 06        |

## Dependency rules

Doc 02 §3, enforced by `npm run boundaries` (`.dependency-cruiser.cjs`): import other modules only
through their `index.ts`; `core`, `plan`, `world`, `sim`, `workweek` are DOM-free. Lint: complexity
≤ 15, ≤ 80 lines per function, every export has a doc comment.

## Everyday commands

| Command                                                  | What                                                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm ci`                                                 | Install (Node ≥ 22; Windows Git Bash: `scripts/build.sh`)                                  |
| `npm run ci`                                             | Everything CI runs: lint, format, typecheck, boundaries, unit, content, build, size budget |
| `npx vitest run --project unit src/<module> test/<area>` | One module's tests                                                                         |
| `npm run test:perf`                                      | Timing budgets                                                                             |
| `npm run presets`                                        | Regenerate the preset buildings (CI checks they are current)                               |
| `npm run build`                                          | `dist/9to5.html`, a single offline file                                                    |

## Process reminders

See doc 10 §4. Never push to `main`. On GitHub and in repo docs, call the owner "human".

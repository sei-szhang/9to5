# Module map

Start here before working on an issue. Each module has a short guide next to its code
(`src/<module>/README.md`): purpose, public API, allowed imports, data it owns, tests and
gotchas. The spec (docs 01–14) stays the source of requirements; these guides only say where
things are and what to watch out for. Keep them up to date in the same PR as the code.

Not part of the spec package: implementation threads may edit `docs/modules/` and the module
READMEs freely.

## Work areas

Implementation work is split into four areas, each with its own working thread. An issue
belongs to the area of the module it mostly changes.

| Area                | Modules                                                                                                                                                        | Typical issues                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Importer            | [`importer`](../../src/importer/README.md)                                                                                                                     | Pipeline stages S0–S11, profile, golden tests (doc 05, 12)                     |
| Editor (M4)         | [`editor`](../../src/editor/README.md), [`plan`](../../src/plan/README.md), uses `importer`, `world`, `render`, `ui`                                           | Import wizard, review tools, undo (doc 06)                                     |
| World and rendering | [`world`](../../src/world/README.md), [`render`](../../src/render/README.md), [`game`](../../src/game/README.md), presets                                      | 3D view, camera, minimap, HUD, Play screen, presets (doc 07, 08 §8)            |
| Simulation          | [`sim`](../../src/sim/README.md), [`content`](../../src/content/README.md), `rules` (Phase 2)                                                                  | Movement, collision, connectors, content packs, Phase 2 rules (doc 08, 09, 13) |
| Shell (shared)      | [`core`](../../src/core/README.md), [`ui`](../../src/ui/README.md), [`platform`](../../src/platform/README.md), [`app`](../../src/app/README.md), `tools/`, CI | Schemas, ports, settings, storage, routing, build                              |

Shell changes are small and go with the area that needs them. A change to a persisted data
format (`BuildingSpec`, `ImportProfile`, content pack, `SaveGame`) always needs an SCR.

## Dependency rules

From doc 02 §3, enforced by `npm run boundaries` (`.dependency-cruiser.cjs`). Arrows mean
"may import".

```
core      ← everything
importer  → core
plan      → core                   (floor-plan file: schema, validator, compiler; SCR-028)
world     → core
sim       → core, world
content   → core
render    → core, world            (no Preact, no sim internals)
ui        → core (types)           (no Three.js)
game      → core, world, sim, render, ui, content   (no editor, importer)
editor    → core, importer, world, render, ui        (no game, sim)
platform  → core                   (adapters for core ports)
app       → everything             (composition root)
```

- Import another module only through its `index.ts`. Deep imports are refused.
- `core`, `importer`, `plan`, `world`, `sim`, `content` are DOM-free: no `window`, `document`,
  `performance`, `fetch`, `Worker` (inject a port, e.g. `ClockPort`). `Math.random` and
  `Date.now` are banned outside `core/rng` and `platform` (use `Rng`, `ClockPort`).
- Lint: complexity ≤ 15, ≤ 80 lines per function, every export has a doc comment.

## Everyday commands

| Command                                                  | What                                                                                                |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `npm ci`                                                 | Install (Node ≥ 22; Windows Git Bash: `scripts/build.sh`)                                           |
| `npm run ci`                                             | Everything CI runs: lint, format, typecheck, boundaries, unit + golden, content, build, size budget |
| `npx vitest run --project unit src/<module> test/<area>` | One module's tests                                                                                  |
| `npm run test:perf`                                      | Timing budgets                                                                                      |
| `npm run presets`                                        | Regenerate `presets/` (CI checks they are current)                                                  |
| `npm run build`                                          | `dist/9to5.html`, a single offline file                                                             |

## Process reminders

- Branch, PR with `Closes #N`, then the PO thread reviews and merges. Never push to `main`.
- Small deviations: `docs/decisions-log.md` (D-NNN). Behavior, requirement, data format or
  module-boundary changes: `docs/spec-change-requests.md` (SCR-NNN). Never edit spec-package
  files in `docs/` (01–14, ADRs, prompts).
- On GitHub and in repo docs, call the owner "human".

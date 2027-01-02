# 10 — Quality, Testing and CI

**Contents:** [1. Code rules](#1-code-rules) · [2. Tests](#2-tests) · [3. CI](#3-ci) ·
[4. Workflow and definition of done](#4-workflow-and-definition-of-done)

## 1. Code rules

`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, no `any` in exported APIs,
ESLint strict type-checked, complexity ≤ 15 and ≤ 80 lines per function, Prettier at width 100,
`kebab-case` files, a short TSDoc line on every export, `Result` for expected failures, no per-frame
logging, `Math.random` and `Date.now` only in `core/rng` and `platform`. Module boundaries (doc 02
§3) are encoded in `.dependency-cruiser.cjs`.

## 2. Tests

| Kind | Where | Covers |
|---|---|---|
| Unit | `src/**/*.test.ts`, `test/` | Geometry, A*, validator and compiler, world, sim, workweek checks and run rules, stores, pure UI helpers |
| Scripted play | `test/e2e/` | Whole flows with no rendering, including a full week ([harness](../engineering/playtest-harness.md)) |
| World coverage | `test/presets/` | Every bundled world loads; the Full World Test uses every schema property and enum value |
| Drift | tests beside the source | Generated JSON Schemas, Create from AI packs and the manual match the code |
| Browser smoke | `npm run smoke` | Opens the built file in Chromium, walks the main screens, takes screenshots, fails on console errors; phone profiles check layout |
| Performance | `npm run test:perf` | A* and world build budgets |

Coverage counts every source file, screens and drawing code included. Each module has its own minimum in
`vitest.config.ts`, set just below what it reaches: raise it when tests are added, never lower it. Unit tests time out at 60 s.

Every new interactable, task type or minigame gets a scripted-play test. Every new schema field or
enum value gets a sample in the Full World Test in the same change.

## 3. CI

GitHub Actions on pull requests and pushes to `main`; `npm run ci` runs the same checks locally.

| Job | Checks |
|---|---|
| Lint and checks | dependency audit (`npm audit`, shipped packages, high and above), lint, format, typecheck, boundaries, unused files, exports and packages ([knip](../../knip.json)), case-safe file names, generated presets |
| Tests (3 shards) | unit and scripted-play tests with coverage, merged report, lines of code |
| Build and smoke | single file, 100 MB budget, hosted version with no file over 25 MB, smoke tests of both, smoke test (skipped when only documents changed), screenshots and `9to5.html` artifacts |
| Gate "Lint, test, build" | all of the above green |
| On `main` only | CodeQL, a build report (test results, CycloneDX SBOM, analysis), Pages preview when `PAGES_ENABLED` is `true` |

A newer push cancels a pull request's older run. Runs on `main` never cancel each other, so every merged
commit is tested; the Pages preview is deployed only from the commit that is still the head of `main`.

## 4. Workflow and definition of done

Short-lived branches, pull requests with CI green, no direct pushes to `main`. The whole path from idea
to verified is in [best practices](../engineering/software-engineering-best-practices.md#from-idea-to-verified).
Deviations from this spec go to [decisions log](../history/decisions-log.md) (small) or [spec change requests](../history/spec-change-requests.md) (behavior,
data formats, module boundaries) and are folded into the next spec version, whose changelog lists
the commits. Done means: tests and coverage pass, lint and boundaries clean, no new runtime
dependency without an ADR, the manual and Help! pages updated when what the player sees changes,
and this spec updated. A new entry is a file of
its own in [history/entries/](../history/entries/README.md).

# 10 — Quality, Testing and CI

## 1. Coding standards

| Area | Rule |
|---|---|
| Compiler | `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitOverride: true` |
| Types | No `any` in exported APIs (`@typescript-eslint/no-explicit-any: error`); prefer discriminated unions over flags; `readonly` where possible |
| Lint | ESLint flat config + `typescript-eslint` strict-type-checked; `no-floating-promises`, `consistent-type-imports`, `no-restricted-globals` (`Math.random` and `Date.now` banned outside `core/rng` and `platform`) |
| Complexity | `complexity` warn > 15, `max-lines-per-function` warn > 80 (excluding tests) |
| Format | Prettier (default config, print width 100) |
| Naming | `PascalCase` types and components, `camelCase` functions and variables, `SCREAMING_SNAKE` constants, `kebab-case` file names, stage files `sNN-name.ts` |
| Docs | Every exported symbol has a **short** TSDoc summary (one or two lines). Explain *why* in comments only where it isn't obvious. Requirement IDs (`FR-IMP-06`) appear in tests and, where helpful, in code comments. |
| Errors | `Result<T, E>` for expected failures; exceptions only for programmer errors; never swallow errors silently |
| Logging | Lifecycle and warnings only. **No per-frame or per-tick logging.** |
| Magic numbers | Tunables live in `core/config` (doc 05 §10, doc 07, doc 08) |
| Dependencies | Only those listed in doc 02 §2. A new runtime dependency requires an ADR. |

## 2. Module boundary enforcement (ADR-005)

`.dependency-cruiser.cjs` MUST encode doc 02 §3, at minimum:

Every `from`/`to` module path ends with `/` (`'^src/core/'`), so `^src/sim/` does not also match a file such as `src/sim-utils.ts`.

```js
module.exports = {
  forbidden: [
    { name: 'core-is-pure', from: { path: '^src/core/' }, to: { path: '^src/(?!core/)|three|preact' } },
    { name: 'domain-no-dom-libs', from: { path: '^src/(importer|world|sim|content|rules)/' }, to: { path: 'three|preact|^src/(render|ui|editor|game|platform|app)/' } },
    { name: 'content-is-leaf', from: { path: '^src/content/' }, to: { path: '^src/(?!core/|content/)' } },
    { name: 'rules-scope', from: { path: '^src/rules/' }, to: { path: '^src/(?!core/|content/|world/|rules/)' } },
    { name: 'ui-core-types-only', from: { path: '^src/ui/' }, to: { path: 'three|^src/(?!core/|ui/)' } },
    { name: 'render-scope', from: { path: '^src/render/' }, to: { path: 'preact|^src/(?!core/|world/|render/)' } },
    { name: 'sim-scope', from: { path: '^src/sim/' }, to: { path: '^src/(?!core/|world/|sim/)' } },
    { name: 'world-scope', from: { path: '^src/world/' }, to: { path: '^src/(?!core/|world/)' } },
    { name: 'importer-scope', from: { path: '^src/importer/' }, to: { path: '^src/(?!core/|importer/)' } },
    { name: 'editor-not-game', from: { path: '^src/editor/' }, to: { path: '^src/(game|sim)/' } },
    { name: 'game-not-editor', from: { path: '^src/game/' }, to: { path: '^src/(editor|importer)/' } },
    { name: 'platform-is-adapter', from: { path: '^src/platform/' }, to: { path: '^src/(editor|game|render|sim|world|importer|rules|app|ui)/' } },
    { name: 'public-api-only', from: { path: '^src/([^/]+)/' }, to: { path: '^src/([^/]+)/(?!index\\.ts$).+', pathNot: '^src/$1/' } },
    { name: 'no-circular', from: {}, to: { circular: true } },
  ],
};
```

`ui` imports only types from `core`; that part is checked in review.

DOM globals in domain modules are additionally blocked by an ESLint `no-restricted-globals` override for `src/{core,importer,world,sim,content,rules}` (except `src/importer/worker.ts`).

## 3. Test strategy

| Level | Scope | Tooling | Location |
|---|---|---|---|
| Unit | Pure functions: geometry, grid, A*, every importer stage, world derivations, sim systems, commands, schema/migrations | Vitest (Node) | `src/**/*.test.ts` |
| Golden | Importer end-to-end on fixtures (PNG + WebP) vs. truth with tolerances | Vitest (Node) | `test/golden/` |
| Integration | Editor stores and commands → `BuildingSpec`; sim walking on the bundled presets (doc 03 §9); save/load round trip with in-memory storage | Vitest (Node) | `test/integration/` |
| Property | Collision invariant, polygon invariants, schema round trip (`fast-check`, dev-only, MIT) | Vitest | alongside units |
| Content | Validator on the sample pack (0 errors); negative cases (broken references, wrong solutions, unreachable dialogue nodes) each produce the expected error | Vitest (Node) | `src/content/*.test.ts` |
| Rules *(Work Week)* | Headless time, task lifecycle, deadline, EP/PP, local LLM use, needs, Reputation, deterministic selection, checkpoint and meeting scenarios. Follow the [Work Week acceptance checks](workweek/acceptance-checks.md). | Vitest (Node) | `test/rules/` |
| Code runner *(legacy content)* | Sample solutions pass; infinite loop terminated; `fetch`/`importScripts` blocked; console capture | Browser smoke + Vitest with a Node `worker_threads` shim | `test/platform/` |
| Grading calibration *(legacy content)* | Each rubric's calibration answers graded by the configured LLM within ±1 (≥ 80 %); injection answers ≤ 1. Manual: `npm run calibrate` (needs the endpoint); CI runs the same harness against `FakeLlm` | Script + Vitest | `tools/calibrate.ts` |
| Work Week content | Check the bundled [example and schemas](workweek/README.md) and test the configured setup through the app compiler and interaction paths. | Fixture check + app tests | `docs/workweek/` |
| Performance | Importer on a 1,600 × 1,100 synthetic floor (< 5 s); A* query (< 10 ms); world build (< 300 ms) | Vitest timing tests (`npm run test:perf`) | `test/perf/` |
| Browser smoke | Manual checklist (§6), run before each milestone and the demo | Human | `docs/test-checklist.md` |

**Coverage targets** (v8): `core`, `importer`, `world`, `sim`, `content`, `rules` ≥ 85 % lines; overall ≥ 70 %. CI fails below these thresholds.

**Fakes** (`test/fakes/`): `MemoryStorage`, `StubRecognizer` (returns truth text for fixture crops by position), `FakeLlm` (scripted responses, errors, timeouts), `ManualClock`.

**Golden test reporting:** on failure, write the diagnostic overlay PNG and a JSON diff to `test-output/` (CI artifact) so failures can be inspected visually.

## 4. CI pipeline (GitHub Actions)

The repository is hosted on GitHub, so CI runs on GitHub Actions (`.github/workflows/ci.yml`) for every pull request and every push to `main`. `npm run ci` (`tools/ci-local.mjs`) runs the same checks locally. A `.gitlab-ci.yml` with the same jobs MAY be kept for GitLab mirrors; it is not the reference.

| Job / step | Command | Required |
|---|---|---|
| Lint, format | `npm run lint`, `npm run format:check` | yes |
| Typecheck | `npm run typecheck` | yes |
| Module boundaries | `npm run boundaries` (dependency-cruiser, §2) | yes |
| Presets up to date | `node tools/make-presets.mjs --check` (doc 03 §9) | yes |
| Unit, golden, integration tests with coverage | `npm run test:coverage` (thresholds in §3) | yes |
| Content packs | `node tools/validate-content-pack.mjs` on every `content/*.9to5pack.json` | yes |
| Build and size budget | `npm run build`, `npm run size-budget` (≤ 25 MB), SHA-256 of `9to5.html` | yes |
| Licenses | `npx license-checker --production --onlyAllow "MIT;Apache-2.0;BSD-2-Clause;BSD-3-Clause;ISC;0BSD"` | yes |
| Audit | `npm audit --omit=dev --audit-level=high` | yes |
| Lines of code | `bash scripts/sloc.sh` (and `--json`), shown on the run summary | yes (report only, never fails) |
| Performance | `npm run test:perf` | no (allowed to fail) |
| Semgrep | `semgrep ci --config p/typescript --config p/javascript` | no (allowed to fail) |
| SBOM | `npx @cyclonedx/cyclonedx-npm --omit dev --output-file sbom.json` | no (artifact only) |

**Artifacts:** every run uploads `9to5.html` with its `.sha256` (30 days), plus coverage, JUnit and the LOC JSON. On failure, golden tests add `test-output/` (diagnostic overlays and JSON diffs).

**Preview:** a push to `main` publishes the same `9to5.html` to GitHub Pages (`index.html` and `9to5.html`) when the repository variable `PAGES_ENABLED` is `true`. The preview is a convenience for playtesting; the delivered product is still the single file (doc 02 §7).

Node version: the CI uses the same major version as the human's laptop (currently Node 26).

`npm` scripts: `dev`, `build`, `serve`, `lint`, `format`, `format:check`, `typecheck`, `test`, `test:coverage`, `test:perf`, `loc` (local LOC report using `cloc` if installed, otherwise the `sloc` package).

**LOC requirement (NFR-SIZE-01):** "code" lines (comments and blank lines excluded), counted by `scripts/sloc.sh` (`tools/sloc.mjs`; `cloc` gives the same numbers where it is installed). App code and test code are reported separately; both appear in the demo.

**Optional:** run SciTools Understand / Lattix / SonarQube on the repo for architecture and complexity metrics. A good comparison point across model-generated implementations (see `prompts/model-comparison-rubric.md`).

## 5. Git workflow

- Trunk-based: short-lived branches, pull requests with CI green, squash merge. No direct pushes to `main`.
- Conventional Commits (`feat(importer): detect double doors [FR-IMP-06]`).
- Every PR states which requirement IDs it implements and which tests cover them.
- Tag milestones `m1` … `m6` and keep a `milestone/<tag>` branch at each (see `prompts/implementation-kickoff.md`).
- Deviations from this spec are logged in `docs/decisions-log.md` (small) or `docs/spec-change-requests.md` (behavior, requirements, data formats, module boundaries), and folded into the next spec version.

## 6. Browser smoke checklist (excerpt; full list in `docs/test-checklist.md`)

1. `9to5.html` opens from `file://` with the network disabled; About shows all capabilities.
2. The `preset-demo-office` preset opens from the Play lobby; walk floor 1 → stairs → floor 2 → elevator → floor 1.
3. Walls never hide the player; Low walls toggle works.
4. Import a fixture PNG through the wizard end to end; save; reload the page; the building is still there.
5. Export and re-import `.9to5.json`; images excluded by default.
6. Settings: LLM "test connection" shows success/failure clearly; the API key is masked.
7. F3 overlay shows ≥ 50 FPS on Medium (work laptop).

## 7. Definition of done (per feature)

- [ ] Requirement IDs implemented and referenced in tests
- [ ] Unit tests (and golden/integration tests where relevant) pass; coverage thresholds met
- [ ] Lint, typecheck and boundaries clean
- [ ] TSDoc summaries on new exports
- [ ] No new runtime dependency without an ADR
- [ ] User manual section updated (doc 11) if user-visible
- [ ] Smoke checklist items affected are verified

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

```js
module.exports = {
  forbidden: [
    { name: 'core-is-pure', from: { path: '^src/core' }, to: { path: '^src/(?!core)|three|preact' } },
    { name: 'domain-no-dom-libs', from: { path: '^src/(importer|world|sim|content|rules)' }, to: { path: 'three|preact|^src/(render|ui|editor|game|platform|app)' } },
    { name: 'content-is-leaf', from: { path: '^src/content' }, to: { path: '^src/(?!core|content)' } },
    { name: 'rules-scope', from: { path: '^src/rules' }, to: { path: '^src/(?!core|content|world|rules)' } },
    { name: 'editor-not-game', from: { path: '^src/editor' }, to: { path: '^src/(game|sim)' } },
    { name: 'game-not-editor', from: { path: '^src/game' }, to: { path: '^src/(editor|importer)' } },
    { name: 'platform-is-adapter', from: { path: '^src/platform' }, to: { path: '^src/(editor|game|render|sim|world|importer|rules|app)' } },
    { name: 'public-api-only', from: { path: '^src/([^/]+)/' }, to: { path: '^src/([^/]+)/(?!index\\.ts$).+', pathNot: '^src/$1/' } },
    { name: 'no-circular', from: {}, to: { circular: true } },
  ],
};
```

DOM globals in domain modules are additionally blocked by an ESLint `no-restricted-globals` override for `src/{core,importer,world,sim,content,rules}` (except `src/importer/worker.ts`).

## 3. Test strategy

| Level | Scope | Tooling | Location |
|---|---|---|---|
| Unit | Pure functions: geometry, grid, A*, every importer stage, world derivations, sim systems, commands, schema/migrations | Vitest (Node) | `src/**/*.test.ts` |
| Golden | Importer end-to-end on fixtures (PNG + WebP) vs. truth with tolerances | Vitest (Node) | `test/golden/` |
| Integration | Editor stores and commands → `BuildingSpec`; sim walking on the demo building; save/load round trip with in-memory storage | Vitest (Node) | `test/integration/` |
| Property | Collision invariant, polygon invariants, schema round trip (`fast-check`, dev-only, MIT) | Vitest | alongside units |
| Content | Validator on the sample pack (0 errors); negative cases (broken references, wrong solutions, unreachable dialogue nodes) each produce the expected error | Vitest (Node) | `src/content/*.test.ts` |
| Rules *(Phase 2)* | Headless full-run simulation with scripted inputs, fake LLM and fake code runner: time modes, needs, bladder failure, deadlines, exclusive branches, reward formula, presentation scoring, save/load state hash | Vitest (Node) | `test/rules/` |
| Code runner *(Phase 2)* | Sample solutions pass; infinite loop terminated; `fetch`/`importScripts` blocked; console capture | Browser smoke + Vitest with a Node `worker_threads` shim | `test/platform/` |
| Grading calibration *(Phase 2)* | Each rubric's calibration answers graded by the configured LLM within ±1 (≥ 80 %); injection answers ≤ 1. Manual: `npm run calibrate` (needs the endpoint); CI runs the same harness against `FakeLlm` | Script + Vitest | `tools/calibrate.ts` |
| Performance | Importer on a 1,600 × 1,100 synthetic floor (< 5 s); A* query (< 10 ms); world build (< 300 ms) | Vitest bench | `test/perf/` |
| Browser smoke | Manual checklist (§6), run before each milestone and the demo | Human | `docs/test-checklist.md` |

**Coverage targets** (v8): `core`, `importer`, `world`, `sim`, `content`, `rules` ≥ 85 % lines; overall ≥ 70 %. CI fails below these thresholds.

**Fakes** (`test/fakes/`): `MemoryStorage`, `StubRecognizer` (returns truth text for fixture crops by position), `FakeLlm` (scripted responses, errors, timeouts), `ManualClock`.

**Golden test reporting:** on failure, write the diagnostic overlay PNG and a JSON diff to `test-output/` (CI artifact) so failures can be inspected visually.

## 4. CI pipeline (GitLab)

```yaml
# .gitlab-ci.yml (sketch; adapt runner tags/images to the environment)
image: node:22
stages: [verify, test, build, report]
cache: { key: { files: [package-lock.json] }, paths: [.npm/] }
before_script: [ npm ci --cache .npm --prefer-offline ]

lint:        { stage: verify, script: [ npm run lint, npm run format:check ] }
typecheck:   { stage: verify, script: [ npm run typecheck ] }
boundaries:  { stage: verify, script: [ npx depcruise src --config .dependency-cruiser.cjs ] }
licenses:    { stage: verify, script: [ npx license-checker --production --onlyAllow "MIT;Apache-2.0;BSD-2-Clause;BSD-3-Clause;ISC;0BSD" ] }
audit:       { stage: verify, script: [ npm audit --omit=dev --audit-level=high ] }
semgrep:     { stage: verify, image: semgrep/semgrep, before_script: [], script: [ semgrep ci --config p/typescript --config p/javascript ], allow_failure: true }

unit_golden:
  stage: test
  script: [ npm run test:coverage ]
  artifacts: { when: always, paths: [coverage/, test-output/], reports: { junit: junit.xml, coverage_report: { coverage_format: cobertura, path: coverage/cobertura-coverage.xml } } }

perf:        { stage: test, script: [ npm run test:perf ], allow_failure: true }
content:     { stage: test, script: [ "for f in content/*.9to5pack.json; do node tools/validate-content-pack.mjs \"$f\"; done" ] }

build:
  stage: build
  script: [ npm run build, node tools/size-budget.mjs dist/9to5.html 25MB, sha256sum dist/9to5.html > dist/9to5.html.sha256 ]
  artifacts: { paths: [dist/9to5.html, dist/9to5.html.sha256] }

sbom:        { stage: report, script: [ npx @cyclonedx/cyclonedx-npm --omit dev --output-file sbom.json ], artifacts: { paths: [sbom.json] } }
loc:
  stage: report
  image: alpine:3.20
  before_script: [ apk add --no-cache cloc ]
  script:
    - cloc src --exclude-ext=json --not-match-f='\.test\.ts$' --json > loc-app.json
    - cloc src test --match-f='\.test\.ts$|^test/' --json > loc-tests.json
    - cloc src test --by-file --quiet
  artifacts: { paths: [loc-app.json, loc-tests.json] }
```

`npm` scripts: `dev`, `build`, `serve`, `lint`, `format`, `format:check`, `typecheck`, `test`, `test:coverage`, `test:perf`, `loc` (local LOC report using `cloc` if installed, otherwise the `sloc` package).

**LOC requirement (NFR-SIZE-01):** "code" lines from `cloc` (which excludes comments and blank lines). App code and test code are reported separately; both appear in the demo.

**Optional:** run SciTools Understand / Lattix / SonarQube on the repo for architecture and complexity metrics. A good comparison point across model-generated implementations (see `prompts/model-comparison-rubric.md`).

## 5. Git workflow

- Trunk-based: short-lived branches, merge requests with CI green, squash merge.
- Conventional Commits (`feat(importer): detect double doors [FR-IMP-06]`).
- Every MR states which requirement IDs it implements and which tests cover them.
- Tag milestones `m1` … `m6` (see `prompts/implementation-kickoff.md`).

## 6. Browser smoke checklist (excerpt; full list in `docs/test-checklist.md`)

1. `9to5.html` opens from `file://` with the network disabled; About shows all capabilities.
2. The demo building loads; walk floor 1 → stairs → floor 2 → elevator → floor 1.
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

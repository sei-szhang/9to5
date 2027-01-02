# Decisions log

Decisions taken where the spec was silent, ambiguous or conflicting (kickoff prompt rule). Newest last.

| ID | Date | Question | Decision | Rationale |
|---|---|---|---|---|
| D-001 | 2026-12-14 | The kickoff prompt pasted into the chat and `prompts/implementation-kickoff.md` differ (SP-5 in M1, markers in M4, `content/` protection). Which governs? | The packaged prompt (owner's instruction). M1 covers SP-1 to SP-4. SP-5 (code sandbox) is run when the code runner lands in M2. `content/` is still treated as read-only. | Owner answered "prompt in the zip wins". |
| D-002 | 2026-12-14 | Doc 02 §2 says TypeScript 5.x; the owner asked for the newest versions. | TypeScript 6.0. | TypeScript 7 is out, but `typescript-eslint` 8.76 supports `<6.1`. 6.0 is the newest version the lint toolchain accepts. |
| D-003 | 2026-12-14 | Where do the spec files go in the repo? | Spec docs stay at `docs/NN-*.md` and `docs/adr/` (unchanged, so cross-references keep working). The spec README and CHANGELOG are at `docs/SPEC-README.md` and `docs/SPEC-CHANGELOG.md`; prompts are at `docs/prompts/`. The repo has its own `README.md`. | Doc 02 §9 puts the spec package under `docs/`; the repo root needs a developer README. |
| D-004 | 2026-12-14 | Doc 02 §8: the CSP should allow "the configured LLM origin". A meta-tag CSP is fixed when the page loads, but the endpoint is set later in Settings. | `connect-src 'self' data: blob: http: https:`. `script-src` adds `'unsafe-inline'` (single-file build) and `'wasm-unsafe-eval'` (Tesseract). Everything else is `'none'` or local. CSP is injected only into the production build. | This is the only way to honor a run-time endpoint without a rebuild. Offline behavior is still guaranteed by the code (NFR-OFFL-01), and the spike run records zero network requests. See SCR-001. |
| D-005 | 2026-12-14 | How should Tesseract assets be packaged for `file://`? | One worker blob contains a `fetch` shim, the SIMD+LSTM core (WASM embedded) and the Tesseract worker script. The `eng` fast model is vendored gzipped in `vendor/tessdata/` and embedded in the shim. Only the SIMD core is bundled. | SP-1 showed that from `file://` a blob worker cannot `importScripts` or `fetch` a second blob URL, because each context has its own opaque origin. Chrome has had WASM SIMD since v91. Bundling only one core saves about 4 MB. |
| D-006 | 2026-12-14 | Doc 02 §8 bans `eval`/`new Function`; Phase 2 must run untrusted challenge code. | The ban applies to app code. Challenge code runs as the source of a dedicated blob worker (no eval in the page), terminated on timeout (SP-5, M2). | Owner agreed. |
| D-007 | 2026-12-14 | The project's GitLab runners will not be used. How is "CI green" shown? | `.gitlab-ci.yml` is kept as specified. `npm run ci` runs the same lint, format, typecheck, boundaries, test+coverage, content, build and size-budget jobs locally. `licenses`, `audit`, `semgrep`, `sbom` and `loc` are not run locally. | Owner instruction. The CI file is part of the deliverable (doc 10 §4). |
| D-008 | 2026-12-14 | `StoragePort` (doc 02 §4) references types that do not exist until M2. | In M1 the port has the settings methods only. M2 adds buildings, profiles, images, packs and saves. | Avoids placeholder types. |
| D-009 | 2026-12-14 | Overall coverage (≥ 70 %) in Node cannot execute IndexedDB, WebGL, Workers or the DOM. | Browser-bound files are excluded from Node coverage and listed in `vitest.config.ts`. Their pure logic is split into tested modules (e.g. `capability-rules.ts`). They are verified in real Chrome by `npm run spikes` and the smoke checklist. Domain thresholds (85 %) are unaffected. | jsdom/happy-dom are not permitted dependencies and would not provide WebGL or IndexedDB anyway. |
| D-010 | 2026-12-14 | Prettier style. | Prettier defaults (double quotes) with print width 100. | Doc 10 §1: "default config, print width 100". |
| D-011 | 2026-12-14 | The dependency-cruiser rules in doc 10 §2 are a minimum, and `^src/sim` also matches `src/sim_x.ts`. | `from` paths end with `/`. Additional rules encode the rest of doc 02 §3: `ui`, `render`, `sim`, `world` and `importer` may depend only on their listed modules. A planted-violation check confirmed the rules fire. | Enforce the full table, not only the sketch. See SCR-002. |
| D-012 | 2026-12-14 | How are TSDoc summaries on exports (NFR-MAINT-03) enforced without a new dependency? | Local ESLint rule `tools/eslint/require-export-doc.js` (error level; off for tests). | No plugin dependency, no ADR needed. |
| D-013 | 2026-12-14 | What if IndexedDB fails at startup (SP-2 fallback)? | The app falls back to in-memory storage, shows a warning toast and a note in Settings. | FR-PLT-04 "clear fallbacks". |
| D-014 | 2026-12-14 | How does routing work from `file://`? | Hash routes (`#/settings`). | History routing does not work from `file://`. |
| D-015 | 2026-12-14 | How should Preact JSX compile under Vite 8 without `@preact/preset-vite` (not in doc 02 §2)? | `jsx: react-jsx` + `jsxImportSource: preact` in `tsconfig.json`; Vite's built-in transformer handles it. | No additional dependency. |
| D-016 | 2026-12-14 | SP-1 pass condition "OCR of the fixture labels succeeds" needs a measurable bar. | At least 80 % of floor 1 room labels are read exactly (`SPIKE_CONFIG.sp1MinLabelRecall`). The result was 6/6. Crops sit above `labelAt`, which is the text baseline. Crops are upscaled 3× with bilinear filtering and binarized with Otsu (polarity from the majority class). | Makes the spike repeatable. The preprocessing previews importer stage S4. |
| D-017 | 2026-12-14 | M1 asks for "Play" and "Editor" in the menu before they exist. | Both routes show an empty state that explains what arrives in which milestone. The editor is only initialized when opened (FR-APP-03). | Keeps FR-APP-01 testable now. |
| D-018 | 2026-12-14 | `CodeRunnerPort` is defined twice: doc 02 §4 (`runFunction` + `runSnippet`) and doc 09 §18 (`run`). Which applies? | Doc 02's two methods. | `predict` challenges need snippet output; doc 02 is the architecture document. See SCR-007. |
| D-019 | 2026-12-14 | Doc 03 §7 requires "counter-clockwise" room polygons, but image space is y-down. Which sense? | Positive shoelace signed area in stored pixel coordinates. That is visually clockwise on screen, and it is what doc 03 §9's example room has. | Matches the spec's own example. See SCR-008. |
| D-020 | 2026-12-14 | Settings → Content must remove imported packs, but `StoragePort` has no delete for packs. | Added `deletePack(id)`. Also added `StorageError` (`NOT_FOUND`, `INVALID`) for expected failures. | Needed by FR-CNT-02. See SCR-009. |
| D-021 | 2026-12-14 | `StoragePort` (in `core`) refers to `ContentPack`, which is defined in `content`, but `core` may not depend on `content`. | Storage keeps packs as `StoredPack { id, version, title, importedAt, data }` with `data` opaque. `content` validates before storing; the app's `PackCatalog` reads them back. | Keeps the dependency rules of doc 02 §3. See SCR-009. |
| D-022 | 2026-12-14 | Invariant 4 ("start desks and vendor spots lie on walkable cells") needs the nav grid, which `world` builds in M5. | `checkBuildingInvariants` accepts an injected `isWalkable(floorId, position)`. Without it, a geometric approximation is used (inside the image, not in a restricted area or obstacle). | No dependency from `core` on `world`. M5 passes the real predicate. |
| D-023 | 2026-12-14 | `ImportProfile.overrides` is `Partial<ImporterConfig>`, which does not exist until M3. | Typed as a record of numbers and booleans for now; narrowed to `ImporterConfig` in M3. | Avoids inventing importer tunables early. |
| D-024 | 2026-12-14 | How strict is "equivalent to the reference validator"? | Same rules and messages. Additionally: Zod strictness at every nesting level (the reference only checks top-level keys), and the doc 13 rules the reference omits (`closes` must not target an ancestor; no `requires` cycles). Identical findings are reported once. Structure errors stop further checks. A test runs both validators on 16 invalid mutations of the sample pack and requires every reference error to appear in ours; balance reports must be identical. | Doc 13 §13 is the authority; the reference is the minimum. |
| D-025 | 2026-12-14 | `ContentPack.balance` is `Partial<GameBalance>`, but `GameBalance` is not defined anywhere. | A record of named numbers until the Phase 2 `rules` module defines `GameBalance`. | No guessing at Phase 2 tunables. See SCR-010. |
| D-026 | 2026-12-14 | Sandbox design details (doc 09 §9, ADR-014). | One fresh blob worker per run. The prelude captures `postMessage` and `console`, then removes `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`, `indexedDB`, `caches`, `BroadcastChannel`, `Worker` and `SharedWorker`. Only test arguments go into the worker; results are compared in the page, so hidden-test answers never reach player code. The function name must be a JavaScript identifier (no code injection). Console capture stops at 200 lines. The worker is terminated at the time limit. | SP-5 passed with this design. |
| D-027 | 2026-12-14 | May an imported pack use the bundled pack's ID? | No. The import is refused with a message; bundled packs cannot be removed. | Prevents silently shadowing the sample pack. |
| D-028 | 2026-12-14 | Plain A* took 23–41 ms on a 400 × 280 floor, against the 10 ms budget (doc 08 §5). | `PathFinder` implements A* with Jump Point Search pruning (no-corner-cutting variant), with buffers reused across queries through generation stamps. Same octile costs, no corner cutting, deterministic tie-breaking. A property test (1,500 random grids) checks that its costs equal a plain A* reference. | Office-floor query: 7.6 ms with 154 expansions, down from 23 ms with 72,700. The serpentine worst case is 14 ms (reported, not asserted). |
| D-029 | 2026-12-14 | The M2 storage needs new object stores. | IndexedDB version 2 adds `buildings`, `profiles`, `images`, `packs` and `saves`. The upgrade keeps M1 settings. All records are validated on read and write. | Non-destructive upgrade for existing installs. |
| D-030 | 2026-12-14 | Doc 10 asks for "Vitest bench", but Vitest 5 replaced the `bench` API. | Performance checks are ordinary tests in a separate Vitest project (`npm run test:perf`): median of 21 runs after 5 warm-up runs, asserted against the budget. `npm test` runs the `unit` project only. | Same intent, current tooling. See SCR-011. |
| D-031 | 2026-12-14 | The owner's laptop had Node 18; `npm run build` failed late with an unclear error. | `.npmrc` sets `engine-strict=true` (Node ≥ 22). The CI image is `node:26`, matching the laptop's Node 26 LTS. | Fail early, at install time. |
| D-032 | 2026-12-15 | Owner asked for Settings sections as tabs (FR-PLT-01 lists the settings, not their layout). | One tab per section: Language model, Graphics and display, Work week, Content, Files. WAI-ARIA tabs (arrow keys, Home, End). All panels stay mounted, so unsaved edits survive switching tabs, and "Save settings" stays below the tabs for the whole draft. A tab whose fields are invalid shows a red dot. The Files tab acts immediately and is not part of the draft (SCR-013). | Owner feedback on M2, item 7. |
| D-033 | 2026-12-15 | Where is the blueprint folder handle stored (SCR-013)? | In a separate IndexedDB database `nine-to-five-handles`, not in `StoragePort`. | A `FileSystemDirectoryHandle` is browser-local state, not app data: it cannot be exported, validated as JSON or migrated, and the main database version stays at 2. |
| D-034 | 2026-12-15 | Local build helpers for Git Bash on Windows (owner feedback, item 5). | `scripts/build.sh` (`npm ci` only when `package-lock.json` is newer than the installed tree, `--clean` to force, `--ci` for the full local CI), `scripts/test.sh` (`--coverage`, `--perf`, `--all`), `scripts/sloc.sh`. `.gitattributes` keeps `*.sh` on LF. SLOC is counted by `tools/sloc.mjs` with the TypeScript scanner, so comment markers inside strings, templates and regexes are not miscounted and `cloc` is not needed. `npm run loc` (cloc) stays for the CI job in doc 10 §4. | The owner's laptop has no `cloc`; scripts must run from any current directory. |
| D-035 | 2026-12-15 | Doc 08 §5 makes cells with clearance < collider radius untraversable. On floor 2 the corridor gap beside the stair treads is 0.71 m, so with cell-quantized clearance (always rounded down to whole cells) the 0.28 m player could not path through it, although the gap is wide enough. | Clearance is measured to the exact wall, obstacle and restricted geometry (see SCR-016), at the cell center (`clearance`) and as the best of 3 × 3 samples inside the cell (`reach`). A* first searches cells with `clearance` ≥ radius ("roomy"), and falls back to cells with `reach` ≥ radius ("passable") only if no roomy path exists. Smoothing uses strict line of sight on the same predicate, with no corner cutting. Walls are rasterized with full width max(thickness, cell size). | Keeps paths away from walls where there is room, and still finds the narrow gaps the plan really has. |
| D-036 | 2026-12-15 | Click-to-move onto a stairs or elevator badge should walk there and use it (doc 08 §3 says clicks on interactables walk and interact). | `MoveTo` carries an optional `interact` connector id; the path follower issues the interaction on arrival. Path following re-paths when stuck, at most 3 times. When one axis is blocked, collision probes a small sidestep along the wall, which funnels the player through door jambs instead of sticking on them. | A plain `MoveTo` followed by `Interact` races the path follower. The sidestep removes the "stuck on a door frame" case found in headless walks. |
| D-037 | 2026-12-15 | Coverage of the WebGL and DOM parts of Play mode. | `render/renderer.ts`, `meshes.ts`, `props.ts`, `plaques.ts`, `character.ts` and `game/session.ts` join the browser-bound coverage excludes (as in D-009). Their pure logic (camera math, cutaway, minimap transform, input) is unit-tested. Play is checked in headless Chrome (SwiftShader): lobby, spawn, walking, F3 overlay, pause menu, stairs from floor 2 to floor 1. | Node has no WebGL. |
| D-038 | 2026-12-15 | Doc 07 §2 gives `boxes` as 16-float matrices per instance and has no wall list, but the cutaway (doc 07 §6) needs each wall's segment. | `GeometryDescription.boxes` holds `BoxInstance { position (base center), size, rotationY }`; the renderer builds the matrices. A separate `walls` list (`WallPiece { a, b, thickness, height, exterior }`) feeds the wall mesh and the cutaway. Slabs are `PlanMesh` (x, z pairs plus indices). Still plain data, no Three.js types. | Readable, testable data; the matrix form is a render detail. |
| D-039 | 2026-12-15 | Doc 08 §8 spawns the player "standing next to" a start desk, but the desk marker sits at the desk's center. | The spawn point is 0.95 m from the desk center on the chair side (desk props face away from the nearest wall), then moved to the nearest standable point. | The player started inside the desk in the first Chrome check. |
| D-040 | 2026-12-15 | Doc 08 §8's pause menu has Resume, Settings and Quit to menu. Leaving Play for the Settings screen would end the walk. | The pause menu (Esc, or the Menu button) shows the graphics settings in place (quality, low walls), saved to settings immediately, plus Resume and Quit to menu. Esc also closes the floor picker ("Stay here"). M toggles the minimap; F3 the performance overlay. | Same settings reach, without losing the session. |
| D-041 | 2026-12-15 | How does Play address a building? | `#/play` is the lobby (presets, then saved buildings). `#/play/<buildingId>` opens Play mode fullscreen, without the app header. The seed is `settings.game.seed`, else random per visit. | Hash routes work from `file://` (D-014); a building link can be bookmarked. |
| D-042 | 2026-12-15 | Doc 10 §4 describes GitLab CI, but the repository is on GitHub. | `.github/workflows/ci.yml` runs the doc 10 §4 verify, test and build jobs (as `npm run ci` does) on pull requests and pushes to `main`, uploads `9to5.html` with its SHA-256 as a workflow artifact, and, when the `PAGES_ENABLED` repository variable is `true`, deploys it from `main` to GitHub Pages as a live preview. License, audit, semgrep, SBOM, perf and `cloc` jobs stay in `.gitlab-ci.yml` only. `.gitlab-ci.yml` is kept. | Same checks on every PR, and a build anyone on the project can download. |
| D-043 | 2026-12-15 | Doc 05 §10 sets `inkMaxL` = 42, but the fixture stair treads are gray #656565 (L* ≈ 42.4), so they are lost as ink. | `inkMaxL` defaults to 46. Dark pixels with chroma ≥ 40 that match crimson better than raspberry stay CRIMSON (WebP darkens the restricted border to L* 42–45). Dark raspberry overlay edges (#CC043C, L* ≈ 44) stay INK in S1 and are removed in S5 as overlay edges. | Treads must survive S1 for S5's stairs; the crimson rule keeps restricted outlines intact in WebP. See SCR-018. |
| D-044 | 2026-12-15 | S1 per-layer tolerances. | Each class uses its profile `ColorRule.maxDeltaE` (default `colorMaxDeltaE` 14 and `grayMaxDeltaE` 6); crimson vs raspberry is decided by the smaller ΔE. Classes come from a 32³ RGB lookup table built per run. | Profile-driven, and fast enough (S1 ≈ 0.12 s per fixture floor). |
| D-045 | 2026-12-15 | Doc 05 S0 hashes the file, but S0 is a pure synchronous stage and Web Crypto is async. | The worker computes the SHA-256 of the original bytes and passes `imageHash` into S0. | Keeps every stage synchronous and pure. |
| D-046 | 2026-12-15 | S5 implementation choices not fixed by doc 05. | Thinning uses Guo–Hall (Zhang–Suen erased 2 px diagonal door leaves). Stroke thickness is measured by coverage across the perpendicular profile (on tinted backgrounds relative to the local background). Ink within 4 px of an overlay outline is dropped as the overlay's edge stroke when its chroma is ≥ 45, or, outside the outline, ≥ 30 with L* > 20 (WebP desaturates the edge; black walls stay darker). Ink in a restricted stroke band is cleared; walls there come from the outline, and ink walls that stop short of it are extended to it. Leaves must be thinner than `exteriorMinThicknessPx` and attach within `leafAttachTolPx` + half the wall thickness. | Each rule fixed a measured fixture failure on PNG or WebP. |
| D-047 | 2026-12-15 | S4 text in overlays and lone door leaves. | Dark text inside an overlay is accepted up to L* = min(50, overlay median − 10) (tinted ink); white captions at L* ≥ 80. A single long diagonal stroke (elongation ≥ 25, 25°–65°) is not text, so door leaves under a restricted border are not masked as text. The legend-swatch test (S3) looks for INK pixels to the right, since S4 runs after S3. | Fixture captions are tinted or white; the restricted door leaf in floor 1 was taken for text. |
| D-048 | 2026-12-15 | S6 details. | A leaf attached to a gap end is measured from the gap end to its tip (the stroke near the hinge can be lost to anti-aliasing). `swingSide` is the sign of the cross product of the wall direction at `wallAngleRad` ∈ [0, π) and (tip − hinge), so it does not depend on which gap end was found first. Doors whose leaf hinges on a restricted outline (the gap is hidden by the crimson stroke) are cut into the outline wall; the leaf is extended to the outline's centerline to measure the width. `hinge` is `start` when the hinge has the smaller projection on the wall direction. | Swing side and width were wrong on WebP and on the restricted door. |
| D-049 | 2026-12-15 | Floor 1 `door-lower-east` is entirely covered by a warning badge and the restricted border, so no image evidence of it remains. Per-floor door recall on floor 1 is therefore 6/7 = 86 % < 90 %. | The golden test pools door recall and precision over both fixture floors (12/13 = 92 % per format). | The fixture makes this one door undetectable by construction; every other door is found on PNG and WebP. |
| D-050 | 2026-12-15 | `fixtures/README.md` compares bookable areas by IoU with a truth bbox, but room 202's overlay is L-shaped. | The golden test compares the overlay polygon's bounding box with the truth bbox (IoU ≥ 0.85). Restricted areas (rectangles) use polygon-vs-bbox IoU. | A polygon IoU against a bbox cannot reach 0.85 for an L shape. |
| D-051 | 2026-12-15 | S9 small components. | Components smaller than `minRoomAreaM2` are dropped, not merged into a neighbor. Room polygons are the free-cell contour (inside the walls), simplified with `rdpEpsilonPx`. The pole of inaccessibility is the distance-transform maximum. Badges whose center is on a wall go to the nearest room within radius + 10 px. | Wall-thickness slivers are the only small components on the fixtures; merging adds no value. |
| D-052 | 2026-12-15 | Doc 05 names `FloorDraft` but does not define it. | `FloorDraft` = `floorId`, `source` (hash, size, crop), `scaleEstimate`, and the `FloorSpec` element arrays (`walls`, `doors`, `rooms`, `pois`, `obstacles`, `bookableAreas`, `restrictedAreas`, `texts`) in `FloorSpec` shapes, plus `connectorCandidates` (kind, position, `poiId`, `obstacleId`, direction, confidence), `nonWalls`, `legendSwatches` and `diagnostics` (doc 05 report). Coordinates are in the normalized image (after crop and optional 2× upscale; the report records the factor). IDs follow doc 03 §2 (`f1-room-0003`). | M4 converts it with `draftToSpec`; no persisted format changes. |
| D-053 | 2026-12-15 | Worker runtime details (doc 02 §5). | `ImportSession` (pure) keeps the last analysis inside the worker, so S10–S11 and re-runs from S5 or S7 need only small messages (`ImporterRequest`/`ImporterResponse`). Stages are synchronous, so cancellation terminates the worker; `analyze` also honors an `AbortSignal` between stages. Stage timings use an injected `ClockPort` (domain code may not use `performance`). The diagnostics overlay is a pure RGBA render; its text (kinds, OCR text, codes) is drawn by the editor UI. | Testable in Node; no DOM in `importer`. |
| D-054 | 2026-12-15 | D-023: narrow `ImportProfile.overrides` to `ImporterConfig`. | The schema keeps a record of numbers and booleans; `importerConfigWith` applies only known numeric keys and ignores the rest. | Narrowing the schema would reject saved profiles with unknown keys for no benefit. |
| D-055 | 2026-12-15 | S10 look-alike substitution "in digit positions". | Substitute O→0, I→1, L→1, S→5, B→8, Z→2 in the whole text, or after a leading 1–3 letter prefix; keep the result only if it then matches a label pattern (confidence − 0.1). Pattern tags: first label pattern = `room-number`, the others = `prefixed-number`. | Never turns words such as "SRV" or "BOARD" into numbers. |
| D-056 | 2026-12-15 | How is the generated third preset (SCR-014, issue #4) produced? | `tools/preset-loop-office.mjs` builds one synthetic truth object per floor in the fixture truth format (rooms as rectangles on a shared 900 × 640 px grid, 24 px per door, walls merged from collinear room edges). `make-presets.mjs` turns it into a `FloorSpec` with the same code as the fixture floors (raster flood fill for room polygons). Generated badges name their `PoiKind` and connector directly, so the two stairwells become separate connectors (`stair-a`, `stair-b`) and existing fixture presets are byte-identical. The middle floor's stairs badges are one up (A) and one down (B). Obstacles of kind `fixture` and `other` render as full-height boxes, as for columns. | One generator path for all presets; `npm run presets -- --check` and the presets test keep it in sync. |
| D-057 | 2026-12-15 | Doc 08 §8 lists the floor name and room name in the Phase 1 HUD but not their layout; the human asked for them at the top of the minimap (issue #12). | The floor and room name form one dark block directly above the minimap, both in a 200 px column in the bottom-right corner. When the minimap is hidden (M), the block stays in the corner. Long names wrap. The top-left HUD keeps only the interaction hint and the controls line. | One place to look for "where am I", next to the map. |
| D-058 | 2026-12-15 | The stairs Up/Down and elevator floor picker could not be answered: while a choice was open the session stopped stepping the simulation, so the `ChooseFloor` command was never run and the dialog stayed (found while building the full-floor map, issue #23). | Once the picker is answered, the session steps the simulation again until the sim clears the choice. | Choosing a floor works again; the full-floor map relies on it to change floors on the way to a room. |
| D-059 | 2026-12-15 | Doc 07 §8 picking: what does a click on a wall, a door part or a prop hit, and what of POI kinds with no prop (issue #20)? | `pick` raycasts walls (at their current cutaway height), door boxes and props before the floor plane. A wall in front hides everything behind it: no object, and the walk target steps 0.35 m back toward the camera. A prop selects the object at its own position; a lintel or door leaf selects its door. POI kinds without a prop (bicycle, security, …) get a generic sign-post prop (`marker`), so everything clickable is drawn. `PickResult` gains `objectPoint` and `surface`. | Clicks on wall tops opened menus for objects on the far side; tall props hid the floor point that named them. |
| D-060 | 2026-12-16 | Editor model details (doc 06 §4, M4 #2). | Commands are plain JSON (`insert`, `remove`, `replace`, `floor`, `building`, `floors`, `connectors`, `markers`, `batch`); `applyCommand` returns the new draft and the inverse command, and `CommandStack` keeps 100 steps. Tools build commands and mark touched elements `edited`/`confidence: 1`; user-added elements are `manual` with ids `<floor>-<kind>-u0001`. Room split adds a manual interior wall (no "virtual" flag: the schema has none). Room merge rasterizes both rooms at 1 px, closes the wall gap with a square kernel and traces the outline (importer raster helpers, now exported). Floor elevations are derived on save from the floor order and per-floor floor-to-floor heights (default 13 ft). Alignment fits a least-squares similarity to badges matched by kind and layout; connector groups are named "Stair A…", "Elevator 1…". A copied preset gets its connector stops as connector candidates. | Keeps `draftToSpec` pure and every edit testable as do → undo. |
| D-061 | 2026-12-16 | M4 wizard scope and runtime (issue #2), after the human set "load your own floor plans and play them" as the priority. | The editor ships five steps: Floors (files, drop, blueprint folder; name, order, floor-to-floor height), Extract and scale (all floors, diagnostics overlay, px-per-foot override, "use for all floors"), Rooms (label, name, type, restricted, bookable; unlabeled first), Link floors (automatic alignment, connector suggestions with rename and remove, start desks from hoteling desks), Save and play (problems, readiness, save, Play, export). Start panel: new building, "Copy a preset" (FR-EDT-11, saved at once), open a saved building. Deferred to later issues: the Legend step (default profile only), the plan canvas tools (wall, door, split and merge are in the model, not yet on screen), manual two-point alignment UI, markers other than start desks, eraser mask, crop, and the 3D preview (Play is the walk test). The importer worker is built as a classic (IIFE) worker, because Chrome refuses module workers from `blob:` URLs on `file://`; the dependency rule allows `src/importer/worker.ts` to be imported only as that worker entry. OCR runs on the main thread through the existing Tesseract adapter; without it, rooms come out unlabeled. | Shortest path to a playable imported building; every deferred tool already has a tested command. |
| D-062 | 2026-12-16 | Re-tuning the importer on the human's floor-plan extraction suite (issue #34, `fixtures/suite`). | S6 also pairs a gap end that sits on a corner or T-junction when a leaf is hinged there, finds the far jamb by marching to the next ink when it is the side of a partition, promotes short diagonal strokes with a free tip to leaves (also when S5 kept them as walls), turns a "leaf" in line with a wall across a door-sized gap back into a wall, and widens the collinearity tolerance for short skewed pieces; ends of specks shorter than `gapMinPx` never start a door. S5 leaf candidates need a free tip. S4 skips hollow rectangles (column symbols), keeps 4 px x-height letters and joins words up to 1.6 text heights apart. S5 columns: hollow outlines up to 44 px (aspect 0.3–3.3); a pier attached to a wall keeps its outline as wall. Overlapping stair-tread boxes merge into one assembly. S8 bridges wall-end gaps under 7 px. S9 drops rooms inside a column or shaft outline. Default OCR whitelist gains lower case and `·&/` (labels are upper-cased in S10). | All 10 suite plans: every room, open area and door found, structures, shafts and stairs as obstacles; the old goldens still pass. |
| D-063 | 2026-12-16 | Implementing SCR-021 world scale (issue #21) and safe spawns (issue #35). | `toGameSpec` (memoized per building) applies one `k` to every floor's transform, so floors captured at different zooms share one scale; wall thickness stays in real meters and narrow doors widen in place. Behavior tests pin `worldScale: 1` through `loadPreset` so their plan coordinates stay valid; scale tests use the derived value. Spawn rules keep their order (marker, start desks from the seeded pick onward, exit door, floor center), but a candidate counts only if its standing cell is in the floor's largest connected walkable region (`mainRegion`). | The human saw a different scale per floor and a spawn in a closed pocket. |
| D-064 | 2026-12-16 | Editor plan clicks and building delete (issue #36). | The Link floors step gains "Place on the plan": a vector plan per floor. In "Start points" mode a click adds a start point (a `markers.startDesks` entry without `poiId`) and a click on one removes it; Play keeps sampling one at random (doc 08 §8). In "Link stairs and elevators" mode a click picks a stairs/elevator badge or connector candidate, and a click on a mark on another floor links them (joining the first mark's connector if it has one). Saved buildings show their last-modified local date and time and can be deleted (two clicks) in the Play lobby and the editor start panel. | Smallest slice of #33 that lets the human fix start points and floor links by hand. |
| D-065 | 2026-12-16 | Camera jitter and restricted doors (issue #37). | The camera's look-ahead (1 m along the facing while moving) is now a smoothed offset (time constant 0.6 s) instead of switching on and off with the walk state and snapping with the facing; the follow spring (0.15 s, doc 07 §5) is unchanged. The sun's shadow frustum moves in whole shadow-map texels so shadows no longer crawl while the camera follows. A closed door into a restricted area gets a red frame (two posts and a head, box kind `restricted-frame`, `#D32F2F`) around its gray leaf. | The human saw the view jitter on starting and stopping, and restricted doors looked like other doors. |
| D-066 | 2026-12-16 | Phase 1 clock details (issue #29). | Game time = 09:00 + (seconds simulated today ÷ `game.dayLengthMinutes` real minutes) × 480 game minutes, shown as 12-hour time ("Mon 9:42 AM") with a progress bar and whole percent at the bottom center. The clock reads `Simulation.gameSeconds`, so it stops whenever the simulation holds (pause menu, floor picker, hidden tab). At 17:00: 1 s fade to dark, 1 s dark, 1 s fade in; during the dark the player is put back at the session's first spawn point (`Simulation.respawn`) and the next weekday starts at 9:00. Days wrap Mon…Fri. | The human asked for a ticking time, a % bar, and a dark screen at 5 PM into the next day at the same start point, with no menu. |
| D-067 | 2026-12-16 | Free Play and Timed modes (issue #39). | Each building in the Play lobby offers "Timed (9to5)" and "Free Play". The mode rides in the play hash (`#/play/<id>?mode=free`); no query means Timed, so editor and old links keep the clock. Free Play is the same session without the clock or the 5 PM rollover. | The human wants a clock-free mode for testing. |
| D-068 | 2026-12-16 | Computer station details (issue #40). | The station is a session-only workstation POI (drawn as a desk with a monitor) about 1.4 m from the start point, on standable floor in line of sight; it is never saved into the building. E within 1.8 m, or a click on the desk, opens a full-screen "computer" with apps; the simulation holds while it is open and it takes every key (Esc closes). The one app, AI Chat, sends the conversation (with a short system prompt) to `LlmPort.complete` and is grayed out when no LLM endpoint is set. | The human wants a place to test the LLM and a starting point for in-game computer use. |
| D-069 | 2026-12-16 | Editor plan clicks after the human's test (issue #2 feedback 1–3, 7). | The plan canvas is letterboxed by `object-fit: contain`, so clicks are mapped through the contained rectangle (they landed off before, which also made stairs hard to hit). The pick radius is 18 screen pixels, not 18 image pixels. The first start point placed by hand replaces the automatic ones (desks pre-filled from workstation icons, and any spawn marker), so play starts where the user clicked; clicks outside the building (not in a room and not walled in on all four sides) add nothing. In link mode a click with no detected mark nearby places a stairs stop there; the first pick shows the name the link will get ("Stair B") and moves to the next floor; linked stops are labelled with their name on the plan. A hover readout shows image x/y, and a list under the plan gives every start point and floor link of that floor by x/y. |
| D-070 | 2026-12-16 | Save repairs doors that are off their host wall (issue #2 feedback 6). | The user has no way to fix "Door is too far from host wall", so Save first moves each such door onto its nearest wall (projected onto it, re-hosted on that wall and any collinear piece it still sits on, wall angle updated). A door with no wall within its own width (or 3 wall thicknesses) is removed. This is one undoable "Fix doors" step, and a notice says how many doors were moved or removed. The invariant itself is unchanged. |
| D-071 | 2026-12-16 | Edit from the Play lobby; blueprint file names (issue #2 feedback 8, 9). | Each saved building under "Your buildings" gets an Edit link next to Delete. It opens `#/editor/<id>`, which loads that saved building into the editor (the editor route now takes an optional building id; an id that cannot be loaded shows an error and leaves the editor at its start panel). The Extract and scale step titles each floor "<floor name> · <blueprint file name>" when the file name is known. |
| D-072 | 2026-12-16 | Rooms step plan for unlabeled and missed rooms (issue #2 feedback 4, the cheaper option the human approved). | The Rooms step shows the floor plan above the room table. Rooms with neither label nor name are orange; "Next unlabeled room" selects the next one (blue outline) and focuses its label field. A click in a room selects it the same way. A click where no room was found fills the area bounded by walls (and detected doors) as a new manual room of type unknown: gaps up to 1.6 typical door widths are bridged so a missed door doesn't leak the fill, and an area touching the plan edge or over a quarter of the plan is refused. The fill runs on a grid of at most 900 cells across. |
| D-073 | 2026-12-16 | Sanitized geometry export (issue #2 feedback; the human can't share real plans). | The Save step adds "Export sanitized geometry", which downloads `plan-geometry.sanitized.json` (format `9to5-sanitized-geometry` v1). Per floor it keeps image size, scale estimate, walls, doors (host walls as indices), room outlines, obstacles, icon kinds and positions, stairs/elevator candidates and text bounding boxes, with each element's origin and confidence, rounded to 0.1 px. It leaves out the building and floor names, ids, dates, file names, image hashes, OCR text, room labels, names, types and restricted/bookable flags; floors are numbered. Room outlines only record whether a label was found. |
| D-074 | 2026-12-16 | Door fixes from the human's sanitized real-plan geometry (issue #2 item 5). | The real plan showed two faults. (1) Doors drawn narrower than their wall gap (leaf 16 px, gap 21 px) left a slit that merged offices into the corridor; occupancy (S8) now closes each door from jamb to jamb, extending the gap line along the wall to the first blocked cell within half a door width. Re-simulating the plan's geometry: separate regions over 4 m² went from 39 to 66. (2) 32 of 101 doors failed "Door is too far from host wall" because a jamb was the end of a perpendicular wall (door in a corner) or a wall ending short of the door; assemble (S11) now keeps as hosts only walls that pass invariant 2 (`doorNearWall`, now exported from core). The fixture suite is unchanged (all pass). |
| D-075 | 2026-12-16 | Room outlines with holes; 41-case suite ratchet (issue #2, the human's new suite and review). | A room region that encloses other rooms (a ring corridor) used to get only its outer contour, so the enclosed rooms also lay inside its polygon; the human's review saw this on the real plan as one polygon holding 31 room numbers. S9 now joins each hole of at least 2 m² to the outside with a 4 px cut before tracing, so the outline stays one simple polygon that runs around the hole; smaller holes (columns) stay inside. On the suite, room seeds without exactly one owner went from 82 to 10 (cases 23–28 now all pass). The suite (`fixtures/suite-v2`) runs as a ratchet against `baseline.json`: per case, owned room seeds, found doors and passages may not drop, absorbed open areas and extra doors may not rise (`UPDATE_SUITE=1` records a better baseline). Case 08 also passes the human's ownership checker. |
| D-076 | 2026-12-16 | Skewed jamb stubs and the door-width range (issue #2, 41-case suite). | A wall piece of a few pixels left at a door jamb (where an arc-free leaf meets the wall) has a skewed skeleton direction, so its line missed the facing wall end by a pixel and the gap was never paired; for pieces under 10 px the collinearity offset is now tested against the longer wall only. The door gap range widens from 12–90 px to 8–96 px (the suite's narrowest passage is 9 px, widest 90 px). Suite totals: rooms owned 896 → 940, doors found 1145 → 1234 of 1284, absorbed open areas 81 → 45, extra doors 56 → 54. |
| D-077 | 2026-12-16 | Computer station reach and look (issue #2 feedback). | Clicking the station opens the computer only when the player stands within 1.8 m (the E range); from farther away the click walks toward it. The station is drawn as its own "computer" prop (blue desk with a lit screen, a tower and an orange chair) instead of an ordinary desk, and the minimap marks it with an orange square with a blue screen. The world recognises the station POI by its id suffix `-poi-station` (`isStationPoi`). |
| D-078 | 2026-12-17 | Floorplan spec authoring in the repo and app (SCR-028 follow-up, human request). | The `9to5-floorplan` JSON is called the "floorplan spec". `docs/floorplan-spec/` holds the generated JSON Schema (CI checks it matches `src/plan/schema.ts`; `UPDATE_SCHEMA=1` regenerates), the two-floor example (moved from `fixtures/floorplan/`, still the acceptance fixture, prettier-ignored so the no-diff export test holds) and a README. The AI instructions are `AUTHORING_PROMPT` in `src/plan/authoring.ts`, written for any AI. The Floor Plans screen shows them with Download schema, Download example and Copy AI instructions. |
| D-079 | 2026-12-17 | Play feedback from the human (issue #2 follow-up, items 4, 7, 8, 9). | (4) No lintel is drawn over an opening (open passage), only over doors. (7) Every door into a labeled room gets its own plaque, outside the room, on the jamb side whose wall runs on longer before a corner or another door (up to 3 m; offset 0.35 m or half the run). (8) Clicking an object no longer opens the info menu (SCR-020 menu is unused); a click walks there, and on a stair or elevator badge also uses it. (9) The floorplan spec compiler sets each door to swing into the `room` space it connects (the first when both are rooms); openings do not swing. |
| D-080 | 2026-12-17 | Build info in the footer (issue #24, human feedback 11). | The build injects `__BUILD_DATE__`, the build time in UTC (`YYYY-MM-DD HH:MM UTC`), next to `__BUILD_HASH__`, now 7 characters (`-dirty` with uncommitted changes). The status line at the bottom reads `9to5 0.1.0 · a1b2c3d · 2026-12-17 16:40 UTC`; the About screen shows version, commit and build time. Without git the label is `9to5 0.1.0 · dev build`. |
| D-081 | 2026-12-17 | Floor Plans flow and random start (human feedback 3, 5, 6). | Floor Plans has an editable spec JSON box (uncontrolled, so large pastes stay fast) with Open, Check JSON, Clear and Download JSON. With no errors, Save compiles the spec, saves the building (it appears in Play) and stores the spec text in the storage blob store under `floorplan-spec:<buildingId>`; saved specs are listed and reopen at `#/plans/<buildingId>` (the lobby Edit link goes there). Play (9to5) was removed from Floor Plans; "Test in Free Play" takes a start room from a filterable list (floor, id, kind, label, name) and plays `?mode=free&start=<floor>/<space>` (testing also saves). Play without `start` begins in a random room (`roomSpawn`: not restricted, not corridor, lobby, stair, elevator or utility, standable in the main region), falling back to the old spawn rules. Every day of a session still starts at that same point. |
| D-082 | 2026-12-17 | Loading screen (human feedback 10). | Play shows a full-screen loading screen with the building name, a progress bar and the current step ("Loading the building…", "Finding a start point…", "Building the floor…", "Building the 3D scene…") instead of a black screen. `prepareSession` does the spawn and floor-model work in steps, yielding between them so the bar paints, and hands the result to `GameSession`. `roomSpawn` now picks candidates from the spec and builds only the chosen room's floor, so a random start no longer builds every floor. |
| D-083 | 2026-12-18 | Work Week and revised floorplan docs in the repo (human redesign). | The Work Week MVP docs are in `docs/workweek/` (source of truth for Work Week gameplay, setup, banks and layouts) and the updated spec docs replace their older copies. The revised floorplan handoff is `docs/floorplan-spec/authoring-handoff.md`; its schema arrives with the validator change. The Work Week sample did not pass the revised schema (IDs lacked the `fb-`/`f#-` prefix), so its IDs were renamed (`workweek-demo` → `fb-workweek-demo`, `f1` → `f1-floor`, every other plan ID gets `f1-`) and every reference in setup, layouts and finishes updated; `docs/workweek/tools/check_example.py` passes for both setups. |
| D-084 | 2026-12-19 | Floor Plans tabs, delete, JSON editor (human feedback "Floor Plans"). | Floor Plans has three tabs: How to Make a Floor Plan (instructions and downloads), Saved Specs (open or delete, two clicks; delete removes the building from Play and blanks the stored spec text, since the blob store has no delete) and Floor Spec Viewer (default; stays mounted so the JSON keeps its text across tabs). The JSON box is about 60% of the window tall, unwrapped, with a search bar (Enter / Shift+Enter, Previous / Next, Ctrl+F in the box; case-insensitive, wraps) and a status bar showing caret line, column and total lines. |
| D-085 | 2026-12-19 | Work Week 1.1 interaction details (WW1.1-02..05). | Inbox and Tasks are apps on the start computer next to AI Chat; quizzes and puzzles also open from a Tasks button at the top left (no need to walk back to the desk). A toast "New mail: …" appears once per delivered message. Reputation is tracked from 1.1 (start 50, clamped 0–100) because work answers carry deltas; the panel shows the delta, EP and PP are not awarded until 1.2. Fetch offers can be accepted but finish in 1.2. Coworker labels and furnishings hide with their closed room. The player talks within 1.8 m (E or click); a click from farther walks to a spot about 0.9 m in front of the coworker. Meeting invitations stay undelivered until 1.3 (Calendar). The 17:00 rollover still continues past Friday until the 1.2 recap. |
| D-086 | 2026-12-19 | Playtest polish: controls and UI (human feedback items 1–3, 5–7, 16, 17, 19–24, 27 and the minimap and E follow-ups). | Doors: no click or E use; an ordinary or elevator door opens when the player is within 0.3 m of its gap, an ordinary one closes at 3 m from its center, elevator doors keep their 4 s timer, and every door closes at the 17:00 respawn. Q opens or closes the Work Week panels (not while the computer, a floor choice, or the game menu is up). A panel stays visible under the game menu but takes no keys or clicks; the Menu button sits above panels. Camera starts at the maximum distance (34). Settings show LLM, graphics and Work Week sections on one page; camera speed is a 0.25–3 slider. The day-length setting overrides the scenario's `realMinutesPerDay` (the scenario value is only a fallback). Mail and task-reward notices use the shared bottom-right toast stack with new `mail` (blue, ✉) and `reward` (gold, ★) kinds. A talk task shows `room <label>` from the plan. Reward notice text is the task's EP and PP range, since PP scoring is not implemented (1.2); a failed Sudoku says no reward. The Sudoku panel fills the window. AI Chat's intro names the endpoint and model; its history lives in the Play screen, so it survives closing the computer but not leaving the run. Computer, coworker and task windows use blue, amber and green themes. The minimap shows or hides with its own button (and M); the `graphics.minimap` setting stays in the schema but is unused. Walk/run is gone: the player always runs (`hurry` stays in the command for tests). |
| D-087 | 2026-12-19 | Task list details (feedback 8–10). | The task list defaults to the Open filter so finished work doesn't bury active tasks. The time bar is the share of the accept-to-deadline span left, so a task due days later drains slowly. PP shows as a range until 1.2 scores it; sort by PP uses the max. Ties keep acceptance order. |
| D-089 | 2026-12-19 | Map symbols for explored rooms (human feedback item 4). | `src/game/discovery.ts`: `Discovery` is a set of `floorId/roomId` with `toJSON()`/constructor for saves (`GameSession.discovery`, `restoreDiscovery`). A room is discovered when its contents are shown: the player is in it or one of its doors is open (same rule as the hidden-room check, so it never reveals more than the 3D view). It never resets, so it lasts across days of the run. The scene supplies `markers`: the start computer ("Your computer", orange square) and each coworker (red person disc, name). The minimap and full map draw only markers of discovered rooms on the shown floor; hovering shows the label as a tooltip, and on the full map the symbol is highlighted. Other furnishings are not interactable yet, so they get no symbol. |
| D-090 | 2026-12-19 | Scenario folders under `content/` (SCR-036). | Folder `work-week-demo` (was `workweek-demo` in the code; display name "Work Week Demo" comes from the folder id). The sample content pack file became a test fixture rather than being deleted, because the legacy pack validator, storage and content tests still need a pack; nothing bundles it, and the SP-5 spike now asks for an imported pack. Element presence uses the setup's named files when a `setup.json` exists (a named file that is absent is "missing") and file formats otherwise. Chosen folders are remembered in the browser blob store (files and GLBs as JSON; Forget blanks them) after the human asked for it. `content/two-floor-example/` is a copy of the docs example. `docs/floorplan-spec/example-two-floor.json` stays in `docs/` (spec-package file used by the Download example button and tests). |
| D-091 | 2026-12-19 | Player chat with nearby coworkers (human feedback 18, SCR-038). | `src/game/chat.ts` (`ChatController`, DOM-free) and `ChatLayer.tsx`. Enter opens a small input (not while a panel, the computer, a menu, the full map, a floor choice or any text field or button has the keyboard; Sudoku and the task list are panels, so they keep Enter). What you send shows in a sprite bubble over the player (cut to 60 characters with "…"; the log keeps the full line, up to 300) and in the chat window at the bottom left (yours yellow, replies blue, game lines pink). The closest coworker standing in the player's room on the same floor answers through the same LLM endpoint as AI Chat: one or two short sentences, with the last 8 lines of this conversation as memory, and a bubble over them. Bubbles last 6 s. Without an LLM the log says "No one, not even AI, hears you..."; with an LLM but nobody in the room it says "No one is in the room to answer."; a failed call says who did not answer and why. `WorkWeekRun.aiMessages` counts every LLM reply, from chat and from the computer's AI Chat (`countAiMessage()`), for the end-of-day scorecard. The log lives for the run (not saved). |
| D-092 | 2026-12-19 | Headless playtest harness and browser smoke test (human request). | `test/helpers/playtest.ts` plays a scenario without rendering: the real `Simulation`, `WorkWeekRun` and `Discovery`, with the Play screen's reach rules and notifications (usage in `docs/playtest-harness.md`). Two small hooks keep it from drifting: `shownRooms` (which rooms a floor shows, was inline in `GameSession.syncDoors`) and `SPOT_USE_M` moved to `workweek-scene.ts`; both are re-used by the session with no change in behavior. `tools/smoke.mjs` (`npm run smoke`) runs in CI after the build, saves screenshots as an artifact and fails on page or console errors. |
| D-093 | 2026-12-19 | Scorecard and saves details (SCR-039). | The scorecard appears for plan-only timed runs too (session rows only), so both timed modes end the week the same way. "People talked to" counts distinct coworkers whose panel opened that day; "Rooms visited" counts distinct rooms entered; distance ignores jumps over 2 m in one frame (floor changes, respawns). Tasks count by the day they were accepted or completed; Reputation's total column is the latest value, not a sum. Esc, Tab and Q do nothing while the scorecard is up (the Menu button still opens the pause menu on top). Saving twice for the same morning keeps the newest; the save button reads "Saved ✓" afterwards. Resuming closes every panel and the computer and fades in at the start computer; AI Chat history is kept (it is not part of the run). "Play the week again" restarts from Monday with the run's seed. |
| D-094 | 2026-12-19 | Lazy floor loading details (SCR-040). | The hold starts when the fade-out begins (not at its end), so the loading screen replaces the fade; it waits two animation frames so it is painted before the synchronous build. Floor builds are not split into steps, so the bar shows a fixed 60 % with the floor name. Lazy scenario checks keep the same per-floor rules as the full check (the full check already only tested reachability within a start computer's floor), so the eager set is exactly the start computers' floors and the chosen start is the same as before for a given seed. Problems found on a later floor are a notice, not a failed load, because the run is already under way. The station is added by redoing only the POIs and drawn geometry (a test checks it matches a full rebuild). Load times are measured on the built HTML with a Playwright script (not committed; the numbers are in SCR-040). |

| D-095 | 2026-12-19 | `src/game/scorecard.ts` next to `Scorecard.tsx` broke the build on Windows (`./Scorecard` resolved to the `.ts` file on a case-insensitive disk); CI on Linux was green. | Renamed the counters module to `src/game/run-stats.ts` (and its test). New CI step `npm run paths` (`tools/check-paths.mjs`, also in `npm run ci`) fails on tracked paths that differ only in case, module names that collide up to case and extension in one folder, and relative imports that match a file only when case is ignored. | Keeps Windows and macOS builds identical to CI without a Windows runner. |
| D-096 | 2026-12-19 | Room-number labels for rooms with no door (human feedback 18). | A labeled room whose doors yield no plaque (an alcove or bay open through an `opening`, or no wall beside the opening that fits one) gets its plaque on the flat wall piece along its own outline nearest the room center, facing into the room, clear of piece ends and walls joining the face (`alcovePlaque` in `src/world/geometry.ts`). Rooms with a door keep the door plaque. Test: `src/world/alcove-plaque.test.ts` (synthetic alcove). |
| D-097 | 2026-12-19 | Settings tabs, restore defaults, work week slider, Log and camera buttons (human feedback 1, 2, 3, 13, 15, 16, 17; SCR-041). | Restore defaults is per tab: it resets the settings that tab shows (Language model → `llm`, Graphics and display → `graphics` and `ui.units`, Game → `game`) in the draft, and the change is saved only with Save settings; a global reset would wipe the API key by accident. The work week slider keeps the schema range 1–60 minutes per day and step 1, and shows the week length (days × 5). The Settings dialog opens from the Menu line, key T, or Esc when nothing else is open (S is move-backward). Tasks and Chat lines click through to the same code as Q and Enter (Chat by a counter prop on `ChatLayer`). The old Tasks button at the top left stays until the task-list rework. Camera lock yaws the camera to the player's facing every frame (right-drag does nothing while locked); reset eases back to the default yaw. Log timestamps are wall-clock (`performance.timeOrigin + performance.now()`; `Date.now` is banned by lint); copy and export respect the chosen level filter. The "Start of the run" save slot shows from the first frame (it was hidden until a day was saved). The `Home` key no longer resets the camera; `M` opens the full-floor map instead of hiding the minimap. |
| D-098 | 2026-12-19 | Details of SCR-042 (scenario folders). | (1) The scenario id is the folder path (`preset/loop-office`), so the Play route and saved links change; preset building ids inside `building.json` (`preset-loop-office`) are unchanged. (2) `fixtures/buildings/` keeps `preset-floor-1/2` for the many tests that use a single-floor building; `make-presets.mjs` marks them `fixture`. (3) Every scenario offers Timed Play and Free Play (human, 2026-12-19 reply; Free Play on a Work Week scenario simply has no clock; checked in the built HTML). (4) The `scenario.json` name wins over the floor plan's building name for the list title. (5) Without the local server Delete only hides a user scenario in this browser (a page cannot delete files), and the message says where the folder is. (6) The local API accepts only the file page (origin `null`) and localhost origins, and a delete takes a plain folder name. (7) Path-only edits were made in imported `docs/workweek/*.md`, `docs/workweek/tools/check_example.py` and `docs/01-requirements.md` so the example setup links and the checker find `content/preset/work-week-demo/`. (8) The status line shows `hash · build date` (`dev build` without git) instead of `9to5 0.1.0 · ...`. |
| D-099 | 2026-12-19 | Chat window, events and task list details (human feedback 4, 5, 10-12, 14, 21; SCR-043). | The window starts open on the Chat tab (human, later the same day; × closes it, Enter or the Menu's Chat line opens it again and focuses the input); the chat history and the events live as long as the Play screen. Sending clears and blurs the input so movement keys work again; an empty Enter just blurs. Esc in the input, or ×, closes the window (a second Esc then opens Settings as usual). Time stamps read "Mon 9:05 AM" (week minute from the HUD clock); with no clock (Free Play) no stamp is shown. Events record every `onNotify` (mail, reward) and `onNotice` (info) call, so they match the toasts one to one. A finished work talk notice says "Rewards: N EP." (talks earn no PP). "hh:mm left" is the game time to the deadline, not wrapped at 24 hours and not reduced by the overnight break, and it is shown for active tasks only. Status label colors: active blue, completed green, abandoned gray, expired red; type label colors are fixed per type. |
| D-100 | 2026-12-19 | Schema example replaces the two-floor example (human request, SCR-044). | `docs/floorplan-spec/schema-example.json` (copy in `content/preset/schema-example/`, scenario "Schema Example") is generated-by-hand minimal geometry (24 x 12 m, two floors) that uses every `kind`/`type` enum value of the schema. `building.scale.method` is the one exception because a file holds one value, and the coverage test (`test/plan/schema-example.test.ts`) lists it as such. Elevator is one car, not three. The stairwell is a space of type `stair` with the stop on its landing; treads are compiled, not authored. The regression table in `authoring-handoff.md` now names the schema example (the old fixtures no longer exist). Tests that named old ids were rewritten with the new ids. |
| D-101 | 2026-12-19 | Esc only closes, the object prompt says Click, stairs face the door (human feedback 6, 7, 12). | Esc closes the topmost map, Log, Settings, menu, chat window or floor picker and does nothing when none is open (T opens Settings; D-097 had Esc open it). The in-world hint reads `Click — <action>` since E does nothing (the minimap's `E` elevator symbol is unchanged). Stair steps now run along the axis in which the stairs badge lies outside the block (the landing at the stairwell door), so the low step meets the door; hallway presets without such a badge keep the long-axis rule. The smoke test and the schema example test check both. |
| D-102 | 2026-12-19 | Scenario Editor details (human feedback 1-5, 8-11; SCR-045). | (1) The floor spec editor locked up because the viewer re-parsed the whole text on every keystroke and swapped the editor for a read-only box once a syntax error appeared; the editor is now chosen once per file and nothing is parsed while typing. (2) Dirty = text differs from the last saved text, so typing and undoing clears the `*`. (3) Per-tab Save and Discard cover every file of that top-level tab. (4) A scenario that is saved without the local server lives in browser storage and is listed as `user/<name>`; once the server has answered, its folder list decides which `user/` folders exist. (5) Delete falls back to hiding a folder only when it is built into the file and no server runs. (6) The viewer lists scenario.json in Setup even when the folder has none, with an Add button. |
| D-103 | 2026-12-21 | HUD and input quick wins (round-3 items 9, 10, 12, 20, 21, 31, 36; SCR-046; #112). | Tasks is T (T or Esc closes it), Settings is G; Q and the old Settings-on-T are gone. Esc closes the topmost dialog; with none open it opens or closes the Menu (the start menu's open state now lives in the Play screen). The computer and Work Week panels keep their own Esc. The mail line sits at the bottom, right of the Menu button. The JSON search shows "n/N" (n = the match at the caret, case ignored, non-overlapping). The clock bar shows seconds (game seconds from the day's progress; `DayTime.second`, `HudState.clock.labelSeconds`); other places keep "9:05 AM". Computer app list is Inbox and AI Chat only. Answer letters A, B, C… prefix every multiple-choice answer (trivia and work talk). The label over a coworker reads "Name · Title" (the title comes from the people bank); the color swatch still marks the personality. #112: unit-project `testTimeout` is 20 s, `hookTimeout` 30 s. |
| D-105 | 2026-12-21 | Task board table details (round-3 item 34; #95). | Columns Task, Type, Difficulty, EP, PP, Status, Due; header click sorts, a second click reverses; ties keep accept order in both directions. EP and PP start richest first, due soonest first. Sorting PP uses the max PP. Quick filters: status chips (Open first, default), type, difficulty, text search of title and giver. Expired counts as Abandoned in the filter, the label still says Expired. PP ranges starting below zero read "-4 to 12". The offer lifecycle was already correct (SCR-039); #95 adds tests for it: carryover to a later-day deadline, no accept after 17:00, abandon and expiry pay nothing, no double rewards, zero correct pays the authored minimum PP. |
| D-104 | 2026-12-21 | Test buildings after removing the demo-office and loop-office presets. | They stay as generated test buildings (`fixtures/buildings/`) and the legacy world, sim and game tests load them from there instead of moving onto the two scenario presets (their assertions depend on 2–3 floors with known stairs and ids). | No game-visible change; see SCR-047. |
| D-106 | 2026-12-21 | Stairs by direction, bright floors, click-a-coworker test (round-3 item 11; #110, #111). | Stairs render as up, down or both from how their connector reaches other levels (`stairKind` in `src/world/geometry.ts`: stops above only = up, below only = down, both = both; the stairwell nearest a tread box names its connector). Up treads climb away from the landing in the light color; down treads fall away from it in a darker color (`stair-down` box kind); both draws two lanes side by side. No data format changed. #110: floors were dark because `planGeometry` wound the room triangles clockwise from above, so the `DoubleSide` material flipped their normals and lit them with the ground color and no sun; triangles are now wound counter-clockwise (unit test in `render.test.ts`); light intensities are unchanged. #111: picking already raycast furnishings and coworkers (the status note was stale); the smoke test now clicks a coworker (`tools/smoke.mjs`, "click a coworker") through a hook that exists only under `navigator.webdriver` (`__nineToFiveE2E`, `Session.exposeE2E`): the pick must name the person, a click from afar walks up, a second click talks. |
| D-107 | 2026-12-21 | First-person details the feedback left open (round-3 item 16, SCR-049). | Right-drag is a look-around offset from the heading, not a turn: A/D turn the heading, and the offset eases back while moving (not while the button is held). Click-to-walk turns the heading with the body (0.25 s). S walks backward without turning. The touch joystick turns with its sideways axis (like A/D) instead of strafing, so one thumb can steer; touch drag looks around. The joystick shows on devices with a coarse pointer (`any-pointer: coarse`). Back in third person, the camera starts behind where the player was looking. The heading lives in the Play screen, not the simulation: turning in place does not turn the body until it moves. The sun keeps the direction the third-person camera left it in, so the lighting does not swing as the player turns. Q/E only strafe in first person. Playtest gets `setFirstPerson`, `holdFirstPerson`, `stepFirstPerson` and `startWalk`; the smoke test toggles first person and checks S and D. | The feedback asks for A/D turn and Q/E strafe (human's answer), right button "controls the view" and "slowly snaps back"; an offset that eases back matches both. Keeping the heading out of the sim avoids a new command and keeps replays unchanged. |
| D-110 | 2026-12-21 | Details of SCR-052 (person attributes). | (1) `PersonLook` and the attribute-to-mesh mapping live in `src/core/person` so render, workweek and tests share them; height scales 0.88/1/1.12, size scales width and depth 0.85/1/1.25. (2) Scaling applies to a body group, not the accent ring. (3) The face decal is skipped when there is no `document` (unit tests). (4) The renderer swaps the player figure when `decor.playerLook` arrives. (5) Added coworker Sam (no offers) so three coworkers cover each height, size and face value without touching tasks. |  Smallest change that makes Alice and Bob and the NPCs visibly differ and keeps every test scenario unchanged. |
| D-109 | 2026-12-21 | Chat cone details (round-3 item 17, SCR-051). | The cone is the existing `viewCone()` with its defaults (35°, 4 m), unchanged after trying sizes. A person must also be in the player's room, so a cone never reaches through a wall; standing in a corridor addresses no one. The triangle is a fan out to the arc so its edge matches the cone test, pulses at about 1 Hz, and shows while the chat input has focus. The "no one in front" hint is checked before the "no LLM" hint, so aiming is explained even without an LLM. | A flat triangle is easy to read in both cameras; the room rule keeps old behavior of never answering through walls. |
| D-108 | 2026-12-21 | Details of SCR-050 (scenario packages). | (1) The `.scnr` is JSON checked by a zod schema in `src/workweek/package.ts` (not a JSON Schema file), strict: unknown keys are errors. (2) Each variant lists all its configs (no shared default config), so Alice and Bob both name `cfg/setup.json`. (3) Variant `startRoom` is `{ floorId, spaceId }` like coworker placements; it must hold a start computer. (4) Folders were renamed to match the display names (`full-scenario-test`, `floor-spec-schema`) so each `.scnr` matches its folder. (5) User scenarios are no longer built into `9to5.html` (stale copies and duplicates); a connected folder wins over a browser copy of the same name, and the first save after connecting moves a browser scenario to disk whole. (6) Picking the repository or `content/` folder connects its `content/user/` (created if missing). (7) Without File System Access a lone `.scnr` cannot be imported (the page cannot read its neighbours); the message asks for a .zip. Zips with deflated entries are read with the browser's `DecompressionStream`. (8) Path-only edits in imported `docs/workweek/*.md` and `docs/01-requirements.md` point their links at the new files. |
| D-112 | 2026-12-21 | Details of SCR-054 (editor tabs and Create from AI). | (1) Dependencies of a file for its Create from AI zip are listed in `formats.ts` (`depends`), e.g. a layout takes the floor spec and furnishing bank. (2) Examples are the same-format file of the Full Scenario Test preset (the floor spec uses `schema-example.json`); schemas are the bundled ones at the newest version. The `.scnr` has no JSON Schema (zod), so its "schema" is `docs/scenario-folders.md` in the whole-scenario zip. (3) The leave confirm is an in-app dialog driven by a hash-change guard in the router (the old hash is put back, then the new one opens on "Leave"), plus `beforeunload` for reload and close. (4) A section Save always includes the `.scnr` because its box shows on every tab. (5) Per-file buttons use the file name ("Save people-bank.json") so they differ from the section button ("Save Floor Spec"). (6) Version check is by file `format` and `version` only; content problems stay with Validate JSON and the loader. | Keeps the check cheap and independent of loading the scenario; examples never go stale because they are the preset. |
| D-114 | 2026-12-21 | Details of SCR-056 (Full Scenario Test coverage). | (1) Existing rooms and coordinates did not move: the building grew 12 m to the east and a second floor was added, so Alice, Bob, the placements and the e2e walk paths are unchanged. (2) The coverage test records exceptions with reasons (one scale method per building, `medium`/`neutral` look values an omitted field gives, the legacy finishes `decorationBank`) instead of bending the data. (3) `check_example.py` no longer requires a restroom and a refill (the needs system is gone) and reads finishes presets from the `.scnr` library. (4) `modelKey` and `color` are set but only `color` is drawn today. (5) A third floor (stairs that go both up and down, item 11) is left out until that rendering lands. | Keeps the ratchet strict where a sample is possible and the scenario small enough to test by hand. |
| D-111 | 2026-12-21 | Details of SCR-053 (variant picker, scores, EP bank, checkpoint). | (1) Progress is one document per scenario (`ScenarioProgress`: `ep`, `best` by variant id, `checkpoint`), stored as a dot-file `.progress.json` so scenario readers skip it. (2) Best PP is the run total at a day end (the run total only grows, so Friday holds the final). (3) EP banking uses a per-play high-water mark, started at the EP of the checkpoint when continuing. (4) A checkpoint is written only when the player presses Save on the scorecard, one per scenario (the latest), tied to its variant. (5) Reset keeps the checkpoint. (6) The continue prompt is skipped in Free Play. | Smallest model that survives reload, avoids double-banking on replays and needs no new storage port. |
| D-113 | 2026-12-21 | Details of SCR-055 (avatar HUD, character sheet). | (1) The avatar is a small SVG drawn from `PersonLook`, not a WebGL snapshot: it needs no second renderer and works in tests and on low-end devices. (2) An interaction is logged when a coworker dialog opens or a coworker answers chat (not for each chat line), so the count means conversations. (3) The log lives in `RunStats`, so saves and the scorecard get it for free. (4) The HUD re-reads the run twice a second because the run changes outside Preact. (5) No hotkey for the sheet yet (C is reserved for the calendar); the avatar click opens it. | Smallest change that shows the data and keeps the shared bar reusable for social capital. |
| D-115 | 2026-12-21 | Details of SCR-057 (lean LLM prompts). | (1) Prompt text is built in pure functions in `src/game/llm-context.ts`; stamps and other fields never enter the payload (history lines are cut to role and content). (2) Local chat keeps six lines of memory (was eight). (3) Free Play has no clock, so the base line simply omits "Now:". (4) "Left today" assumes the 17:00 day end. (5) The log entry for a send holds the whole message list as JSON, cut at 4000 characters; the logger's secret redaction still applies. (6) `scoringMessages` is built and tested but not wired; the social-capital item uses it. | Smallest prompt that keeps replies in-world; unit tests pin the text and its size. |

| D-116 | 2026-12-21 | Help details (round 3, item 33; #99). | One cooldown for every task, started on confirm, counted in in-game week minutes (so it also runs past 17:00 into the next day). It does not run while the clock is paused in a panel. Quiz help hides `ceil(wrong/2)` wrong choices of the first unanswered question that still has two or more wrong choices visible, so one wrong choice always stays; Sudoku help keeps the player's correct cells and fills 75% of the other cells (rounded up). Help picks use a seeded rng (`help:<attempt>:<uses>`), so tests are deterministic. The reputation-question effect is only a hook (`reputationHelpBoost` 5–25 points, cap 95%). | See SCR-058. |
| D-118 | 2026-12-21 | Details of SCR-061 (round 3b). | (1) The renamed file is `bp/blueprint.json`; internal type names use `Blueprint`, but the compiled per-floor type of `BuildingSpec` stays `FloorSpec`. (2) `variants.json` has an optional `id` and at least one variant; each variant still names its own config paths, so two variants may share one Furnishings layout or point to different ones (a second layout would appear as a second tab). (3) The Full Scenario Test's two variants now share `cfg/furnishings.json`, which mixes `warm` and `cool` palettes; Bob no longer has his own layout. (4) Preset room names got their room numbers ("West office 101") to clear `name-missing-room-number`; building ids and file ids `demo-*` became `fst-*` and `fb-full-scenario-test`. (5) Floor 3 covers only the north part of the building; the stairs and the elevator stop there and floor 2 has both a stairs-up and a stairs-down badge. (6) The play button is labelled "Play". The day length default (6 minutes) lives in `app/play/day-length.ts`. (7) OCR fields of persisted data formats stay for old saved files. | Keeps the rename mechanical, the data formats readable and the preset clean. |
| D-120 | 2026-12-21 | Details of SCR-060 (run end, data). | (1) The auto-save snapshot is taken in the day-end handler right after the counters close the day, which is the same state the old Save button captured. (2) "End run" clears the checkpoint, plain quit keeps it, so a quit mid-day can still continue from the last morning. (3) The Data tab only touches browser storage; a scenario kept in a connected folder keeps its `.progress.json`, which the scenario settings Reset handles. (4) Reset confirmations are inline rows, not modals, so they work inside the in-game Settings dialog. (5) "Just Play" skips scenarios without variants (floor-plan-only). | Smallest change; keeps disk files out of the browser-data reset as asked. |
| D-130 | 2026-12-21 | Details of SCR-070. | Four levels (a, b easy with 4 blanks, c medium 5, d hard 6), generated offline and checked for a unique solution. Difficulty only changes the blank count. Help keeps at least one blank, so with 4–6 blanks it fills all but one. | Keeps the board finishable by the player and the grading unchanged. |
| D-117 | 2026-12-21 | Details of SCR-056. | (1) Grouping is a view over the unchanged log (`groupInteractions`), so saves and the scorecard stay as before; the scorecard list groups too. (2) `FirstPersonView.lookYaw` stays as a field but is always 0; sideways look adds to `heading`, and the body's facing follows it while standing still (while walking the sim turns the body by velocity). (3) The help bar reads `run.help.minutesLeft` (full bar = the longer of 2 h and the variant cooldown). (4) The performance overlay sits at a fixed offset above the chat window. | Keeps old saves valid and puts the cooldown's UI in place without inventing its rules. |
| D-140 | 2026-12-21 | Details of SCR-080. | (1) Reward and penalty carry their own percent, with a load check that they add to 100, so the dialog can show both as written. (2) Help only moves the reward chance; the penalty chance is the rest. (3) The gate hint names only the first closed entry from today on, so the line stays short. (4) The roll stream is keyed by coworker, day and answer, so help or other actions never change it. | Smallest change that matches the feedback and keeps runs reproducible. |
| D-160 | 2026-12-21 | Details of SCR-100 to SCR-103. | (1) The Markdown of the map page is shown by a small reader in `MapHelp.tsx` (headings, lists, tables, code blocks), because the game has no Markdown library; a test checks that the page names every file of the Full Scenario Test. (2) View becomes available after a 300 ms pause in typing and when the text passes the blueprint schema; Test in Play still needs a playable plan (no errors). (3) Test in Play saves the blueprint as a building, as before, and starts from the chosen room. (4) Refresh keeps the three texts per file (baseline, saved now, editor); only a file changed in both places asks. (5) The `.zip` fallback of Import stays for Firefox and Safari, which cannot read the files beside a `.scnr`. (6) The preview draws on a plain WebGL canvas and says so when the browser has none. (7) Refresh is hidden for presets and for plans saved in the browser as buildings. | Smallest change that follows the feedback; the draft logic lives in `draft-ops.ts` so it is tested without the page. |
| D-150 | 2026-12-21 | Details of SCR-090 (social capital). | (1) The n-th "Test social interaction" uses the n-th range of every axis, which gives the three preset ranges a clear meaning and lets authors shape a relationship (e.g. cautious first, warmer later). (2) Rolls use the stream `social:<coworker>:<n>`, so they never shift other random draws. (3) Awards are keyed by coworker placement id, like conversations. (4) The scorer's reply may be wrapped in a code fence or text; the first `{` to last `}` must parse to exactly the four keys. (5) An all-zero LLM score ("not enough info") uses no award, so a "hi" does not burn one of the three. (6) The repeat check runs before the LLM call, so spam costs no tokens; the prompt also lists the earlier scored messages. (7) Scorer calls are not counted as AI messages (the counter is replies shown); they appear in the Log at debug level. (8) The circles sit right of the availability badge on the existing label canvas, so the label's size and the speech bubble's position do not change. (9) The Test button shows only when no LLM is connected; with one, the dialog says to chat instead. | Smallest design that meets item 37 and the LLM-off answer without new files. |
| D-180 | 2026-12-21 | Details of SCR-120 (intro popup, Help! app). | (1) `intro` is on the variant, not on `player`, because it describes the level as well as the person. (2) Every intro field is optional so existing scenarios stay valid; a missing role falls back to the player's name and title. (3) "First time?" is always shown, since the game does not track first plays. (4) The popup pauses the simulation like the character sheet and is skipped when resuming a checkpoint. (5) Help pages are plain data plus a typed diagram key; the SVG for each key lives in `HelpApp.tsx`. (6) The smoke test reaches the computer through a new `stationScreen()` hook on the e2e object. | Smallest change that meets item 7 and keeps Help easy to extend. |
| D-190 | 2026-12-21 | Details of SCR-130 and SCR-131. | (1) `helpCooldownHours` outside 1 to 8 (or not a number) fails the variants schema; the run also clamps it, so a test can build a run with any value. (2) Resetting help at a new day happens in `WorkWeekRun.advance` when the day number grows, so a restart at 09:00 and a long cooldown past 17:00 both reset. (3) Raw text of a malformed file is kept next to the parsed files (`ScenarioFolder.raw`), not as a fake parsed value, so every reader that expects parsed JSON is unchanged. |
| D-170 | 2026-12-21 | Details of SCR-110 (walking coworkers). | (1) Walkers stay on their own floor: cross-floor walks would need stairs/elevator legs for NPCs and loading floors the player has not visited (SCR-040). (2) A walker on a floor whose model is not built yet is not simulated; when the floor loads it is placed where its latest departure led. (3) A departure more than 20 game minutes late (a clock jump, a meeting skip) also puts them there directly instead of walking. (4) The player can still walk through a walker (no dynamic collision); walkers give way instead, and carry on after 3 s so a player standing in a doorway cannot freeze them. (5) Doors a walker passes are drawn open but never count as explored, so the map does not reveal rooms the player has not seen. (6) The scene's spots, map symbols, chat people and renderer views read a live pose through getters, so nothing is rebuilt per frame. (7) Walking needs a clock; with no day length nobody sets off. (8) A click from afar stops the walker too, so the player can catch up. | Smallest design that covers random, route and scheduled walkers and keeps runs reproducible. |

| D-210 | 2026-12-21 | Details of SCR-150. | (1) "Updated" compares dates only: a preset changed on the day it was played is not marked, so playing it clears the mark. (2) Last played is written when a run starts (after the continue/fresh choice), not at day end. (3) Focused presets carry Alice only, because the coworkers stand in her west office; the blueprint is copied, and a test checks the copy stays identical to the Full Scenario Test's. (4) Plans saved in the browser carry no mark. (5) The filter is not remembered between visits. |
| D-220 | 2026-12-21 | Details of SCR-160. | (1) The question order is one seeded shuffle per coworker; the answer-to-range mapping is drawn again per award. (2) The test panel no longer previews the next ranges (the answer decides); the table still shows the range each roll used. (3) A scoring reply counts as an AI message when it arrives, even if its JSON is invalid; a repeat skipped before any call counts nothing. (4) The bank is optional so saved scenarios keep loading. |
| D-240 | 2026-12-21 | Details of SCR-180 (windows). | (1) Manual windows live in the building finishes file, next to `proceduralWindows` and the per-room opt-out, so one file holds every window setting. (2) `offsetM` counts in game meters from the room's west or north edge, since authors place against the scaled building. (3) Placement works from wall pieces clipped to each room's edge, because one exterior wall piece can run past several rooms. (4) A window hides when its host wall piece is even slightly cut, instead of animating, since the sill sits above the low-wall height anyway. (5) Windows are not drawn on the map: that needs a new symbol and gives little. (6) The placement lives in `world` and is reused by the loader check, so the check and the picture cannot disagree. | Smallest design that keeps the check and the drawing identical. |
| D-230 | 2026-12-21 | Details of SCR-170 (NPC greetings). | (1) "Walking" for the cone rule means walking at that moment, so a walker standing at the end of a walk greets by proximity. (2) The once-a-day memory lives in the session (`GreetingWatcher`, keyed by day), not in checkpoints: a day starts from a morning checkpoint, so nothing is lost. (3) Greeting needs the same room, so nobody greets through a wall. (4) The pool is chosen by personality only (a coworker's `ambientPoolId` is not reused); all greeting pools of a personality are merged. (5) Radius, cone and range are constants in `GREETING_CONFIG`, not scenario settings. |
| D-250 | 2026-12-21 | Details of SCR-190 and SCR-191. | (1) SCR-191 replaces D-210 (1). (2) A pickup is any placement an object binding names; there is no new furnishing kind. (3) Pickup labels are generic ("Search the supply shelf") because the same shelf can serve several tasks; using it with nothing to collect says so in a notice. (4) A room recipient turns in automatically on entering the room, a person recipient by button, so a player can still reach a person's other tasks. (5) Items are not carried across a day: tasks expire at their deadline, which drops the item. | Smallest loop that finishes fetch tasks without new schema. |
| D-200 | 2026-12-21 | Details of SCR-140 (meetings and calendar). | (1) Each day draws from its own stream `meetings:<day>`, so no other action changes the week. (2) A meeting with an invitation becomes known when its mail arrives; Accept and Decline are an RSVP only (joining is the next step); a declined meeting cannot be teleported to. (3) An unannounced meeting's notification uses the mail toast kind ("New on your calendar: …"); meetings known from the run start and invitations raise none of their own. (4) The "meeting invitation" task shows as a card in the Inbox message and above the task table, not as a table row, because it has no attempt, deadline or PP of its own. (5) The teleport puts the player on the side of the entrance door away from the room's interior (nearest standable spot 0.8–1.5 m out), any floor; it acts like a respawn (doors close, any walk stops). (6) Meeting room symbols show before the room is explored, since the player must find the room. (7) The time line is vertical across a horizontal 9-to-5 strip, as the feedback asked. | Smallest design that meets item 27 and leaves a clean API for the meeting flow. |
| D-201 | 2026-12-21 | "Test: Meetings" preset (SCR-140). | Copy of the Full Scenario Test (identical blueprint, same coworkers and banks), Alice only. Every day: an invitation at 09:00 to "Morning sync" 09:10–09:30 in conference room 104, across the corridor from Alice's office, and "Pop-up huddle" 09:40–10:00 in team room 103 that appears unannounced at 09:05. Both are drawn every day (two candidates, two to select). | Lets meetings be tried within minutes of starting, as the focused presets of SCR-150 do for other features. |
| D-270 | 2026-12-22 | Details of SCR-210 (meeting flow). | (1) Rewards are paid per finished task, so abandoning keeps them (the imported spec pays nothing on leaving). (2) Reputation questions run after the tasks and use Dialogue library prompts; a prompt a meeting names is never drawn for a work talk. (3) The join dialog ignores the invitation answer: walking into the room still offers to join a declined meeting. (4) Meeting attempts live with the other attempts (source "meeting"), so Help, the scorecard and the task list work unchanged. (5) The meeting dialog has no key trap; the play keys check for it (SCR-140 CI lesson). (6) Opening lines are one block before the first task, not between tasks. | Smallest design that meets items 28 and 29. |
| D-260 | 2026-12-22 | Details of SCR-201 and SCR-202 (Access). | (1) `unlock` pays on any submitted result, right or wrong, like EP; abandoning or missing the deadline unlocks nothing. (2) Unlocks last the whole run and are never undone. (3) A door that starts open stays open until the player first comes by, then behaves like any door; the room behind it counts as explored only from then. (4) Walking into a locked door shows its message once, until the player has moved 3 m away. (5) Elevator doors are locked through their floor, not one by one. | Smallest rules that make locks readable and never trap the player. |
| D-261 | 2026-12-22 | Details of SCR-203 (softlock check). | (1) A lock that never opens is allowed when nothing needed lies behind it. (2) Reward unlocks count from the moment the task can be finished at the earliest, meeting tasks from the meeting's start. (3) Times ignore walking time, so the check finds impossible scenarios, not tight ones. | A check with false alarms would be ignored. |
| D-262 | 2026-12-22 | "Test: Access" preset. | Same blueprint as the Full Scenario Test, Alice only: a door that opens at Mon 09:20, a storage door opened by a parcel task, a conference room that starts open, floor 2 opened by a quiz and floor 3 on Tue 09:00. The Full Scenario Test locks a door or floor on every weekday to cover the options. | Every Access feature can be tried within minutes. |
| D-280 | 2026-12-22 | How the full-week playthrough (#101) reaches Play's day end. | The day-end steps (`finishDay`, `daySave`, `countAiReply` in `src/game/day-end.ts`), `Discovery.restore` and the progress keeper (`src/app/play/run-progress.ts`, moved out of `PlayRoute.tsx`) are now plain functions that both the Play screen and the headless harness call. Progress writes of one run happen one after another, so a slow write cannot overwrite a later one. No behaviour change otherwise. | The test cannot drift from the game, and no browser is needed. |
| D-290 | 2026-12-22 | Details of SCR-230 (map info popups). | (1) A tap picks a symbol first, then stairs or an elevator, a door, else the room; a finger reaches 22 px, a mouse 10 px. (2) Meeting room symbols and padlocks open the room's and the door's popup. (3) The popup sits beside the point, and on a narrow screen docks at the edge of the map away from it. (4) The room outline on mouse hover stays; it is not a tooltip. | Rooms stay easy to tap on a phone, and the popup never needs a hover. |
| D-300 | 2026-12-22 | Details of SCR-240 to SCR-242 (chains and epics). | (1) "Offers or unlocks the next one" means the existing offer of the next task becomes available; finishing a task creates no new offer, so a chain still needs mail or coworker offers. (2) A failed puzzle or quiz still counts as finished, as for rewards. (3) An abandoned or missed required task leaves the chain stuck unless it is offered again. (4) An epic sorts where its first shown task would. (5) The softlock and timing checks ignore walking time. (6) "Test: Epics" is its own preset, so "Test: Access" keeps testing locks only. | Keeps offers authored in one place. |
| D-340 | 2026-12-22 | How Mermaid diagrams get into the single HTML file. | Sources (`src/game/diagrams/*.mmd` and the mermaid block of `docs/scenario-map.md`) are rendered to committed SVG files by `npm run diagrams`; a test fails while one is out of date. Mermaid is a dev dependency only. | The game stays small and offline, and building it needs no browser. |
| D-320 | 2026-12-22 | Graphics quality had little visible effect (SCR-260). | Only High added anything visible (shadows). Low and Medium differed in resolution only on high-density screens, and in antialiasing, which is fixed when the 3D view is created and so ignored a change made during a run. The setting is kept: Low now renders at 75% resolution and antialiasing no longer depends on it. |
| D-310 | 2026-12-22 | How SCR-250 and SCR-251 are built. | (1) Scaling is CSS `zoom` on the HUD blocks and windows; dialog size limits are divided by the factor so 130% still fits. (2) `devicePixelRatio` is not read: CSS pixels already account for it. (3) The phone layout is one media query in `src/game/compact.css`, repeated as `isCompactScreen()`. (4) The smoke test checks an iPhone 13 and a Pixel 7 profile in Chromium (`tools/smoke-mobile.mjs`); iOS Safari itself is not tested. | Smallest change that keeps the desktop layout as it was. |
| D-380 | 2026-12-22 | Play table details (SCR-320). | The possible files come from the editor's format list (`formats.ts`), so a new format raises the total by itself. A file counts when the package names it and it is there (any variant for configs); a missing named file does not count. Hovering a count lists what is missing. The Scenario Inspector keeps per-part columns because the request named the Play menu. | Keeps one list of formats and loses no detail. |
| D-390 | 2026-12-22 | Details of SCR-330 to SCR-332. | (1) Replaces D-260 (1) and D-261 (1). (2) A quiz needs every answer right, not a share of them. (3) A choice's unlock belongs to its reward, so a choice that backfires unlocks nothing. (4) The choice buttons do not reveal an unlock beforehand; only the result does. (5) Every day begins in the start room, so that room is the only place a player can be stuck for good. (6) The warnings assume the best results, so they name places no player can reach, not those a player may miss. (7) "Test: Access" gains a copy room that Sam's work talk opens with the second answer. | Keeps the check quiet about choices the author made on purpose. |
| D-360 | 2026-12-22 | Sudoku stayed editable after Submit, and number keys did nothing in the task panel. | The board re-renders on run changes (Preact skipped it because it has its own state), and the number keys listen in a layout effect, ahead of the panel's key trap. | Both were bugs found while doing SCR-305. |
| D-361 | 2026-12-22 | Which requirement the dialog draws (SCR-302). | Today's, while it is not met or what it gates is on offer; otherwise the next one that is not met. | One bar at a time keeps the phone dialog short. |
| D-370 | 2026-12-22 | How SCR-310 treats EP and the quit confirmation. | (1) EP and PP are still banked at each day end, not only when the week is finished, so leaving after Monday keeps Monday. A new run of the scenario earns and banks EP again. (2) The in-run Saves tab stays; its earlier mornings never bank a day twice. (3) Old browser checkpoints are removed at app start; a `.progress.json` on disk loses its checkpoint the next time it is written. (4) The quit confirmation is a line of text above one row of buttons (Close, Quit anyway, Stay). |
| D-420 | 2026-12-22 | Details of SCR-360. | A mail task is still accepted only in the Inbox; talking to its coworker hints at that and does not accept it. Hints mention only tasks the player has heard of (in the Inbox, in a started epic, or offered by that coworker today). | Offers keep one place each. |
| D-450 | 2026-12-22 | How the editor checks a file against its JSON Schema. | A small interpreter of the schema keywords the bundled schemas use (`src/app/scenarios/schema-check.ts`), so messages can name the path, line and expected value. The scenario loader still uses Zod. A test runs every preset file through it. | Ajv needs code generation, which the page's CSP forbids, and Zod's messages for alternatives only say "Invalid input". |
| D-440 | 2026-12-22 | How to keep Create from AI from going stale (SCR-380). | One prompt builder (`src/app/scenarios/ai-prompts.ts`) and a test (`ai-drift.test.ts`): each pack has the current schema version and an example that validates, every quoted word of a prompt exists in a schema, and no prompt names a version. The authoring handoff points at the builder instead of repeating it. | The old copy of the handoff text had fallen a version behind. |
| D-400 | 2026-12-22 | Details of SCR-340 to SCR-342. | (1) The inventory log also records drops, so an item cannot vanish from it silently. (2) The room in the log is the last one the player entered. (3) On upright phones narrower than 30rem the player block does not grow past 100% UI scale, because it would cover the minimap. (4) Opening the sheet with H closes an open task or calendar window, which abandons nothing. | Smallest behaviour that fits the request and the phone layout. |
| D-350 | 2026-12-22 | Defaults for SCR-290/291 where the feedback was silent. | (1) A meeting nothing offers gets an Inbox invitation at `appearsAt` or 09:00. (2) Delete is permanent and asks once in place. (3) Declined invitations can still be accepted while open. (4) Accepted overlapping meetings are all allowed; the player attends one at a time, and a shared room offers the one asked about least. | Keeps old scenarios playable and avoids new blocking rules. |

**Contents:**

- [D-480: Maps no longer draw blueprint points of interest](#d-480-maps-no-longer-draw-blueprint-points-of-interest)
- [D-490: What the People directory shows](#d-490-what-the-people-directory-shows)
- [D-510: Details of walking between floors (SCR-450)](#d-510-details-of-walking-between-floors-scr-450)
- [D-560: How the scenario lists work (SCR-510)](#d-560-how-the-scenario-lists-work-scr-510)
- [D-570: How the build report is made (SCR-520)](#d-570-how-the-build-report-is-made-scr-520)
- [D-590: Variant popup details (SCR-540)](#d-590-variant-popup-details-scr-540)
- [D-580: Where the objective settings live](#d-580-where-the-objective-settings-live)
- [D-581: Details of judging a day (SCR-531)](#d-581-details-of-judging-a-day-scr-531)
- [D-610: Quest mark details (SCR-560)](#d-610-quest-mark-details-scr-560)
- [D-600: How pictures are placed](#d-600-how-pictures-are-placed)
- [D-582: The new social award limit](#d-582-the-new-social-award-limit)
- [D-620: Details of places, going home and endings (SCR-570 to 572)](#d-620-details-of-places-going-home-and-endings-scr-570-to-572)
- [D-630: Fewer CI failure emails](#d-630-fewer-ci-failure-emails)
- [D-650: Shipped scenarios keep the preset/ id](#d-650-shipped-scenarios-keep-the-preset-id)
- [D-690: "Start now" covers tasks from that coworker only](#d-690-start-now-covers-tasks-from-that-coworker-only)
- [D-660: What the spec 2.0 rewrite leaves out](#d-660-what-the-spec-20-rewrite-leaves-out)
- [D-670: Avatar choices the request did not spell out](#d-670-avatar-choices-the-request-did-not-spell-out)
- [D-710: The Full Scenario Test samples a PNG picture](#d-710-the-full-scenario-test-samples-a-png-picture)
- [D-711: Known gap, a furnishing's `modelKey` is not drawn](#d-711-known-gap-a-furnishings-modelkey-is-not-drawn)
- [D-720: Details of personality types and the daily AI chat (SCR-670, SCR-671)](#d-720-details-of-personality-types-and-the-daily-ai-chat-scr-670-scr-671)
- [D-740: The easy Coffee Run level (SCR-692)](#d-740-the-easy-coffee-run-level-scr-692)
- [D-750: Choices in the visual avatar editor (SCR-700, SCR-701)](#d-750-choices-in-the-visual-avatar-editor-scr-700-scr-701)
- [D-760: Choices while building Launch Week](#d-760-choices-while-building-launch-week)
- [D-780: Settings preview details](#d-780-settings-preview-details)
- [D-800: Details of the eleven types (SCR-750)](#d-800-details-of-the-eleven-types-scr-750)
- [D-770: Minigames as a dependency of Manifest elements](#d-770-minigames-as-a-dependency-of-manifest-elements)
- [D-810: How the shared levels are made and graded (SCR-760)](#d-810-how-the-shared-levels-are-made-and-graded-scr-760)
- [D-820: Faster floor building (SCR-770)](#d-820-faster-floor-building-scr-770)
- [D-870: How sounds play](#d-870-how-sounds-play)
- [D-871: Built-in audio files](#d-871-built-in-audio-files)
- [D-910: The inspector and editor are not scaled on phones](#d-910-the-inspector-and-editor-are-not-scaled-on-phones)
- [D-840: Day tabs and the objectives heading (SCR-790, SCR-792)](#d-840-day-tabs-and-the-objectives-heading-scr-790-scr-792)
- [D-920: How old capital names are read (SCR-870)](#d-920-how-old-capital-names-are-read-scr-870)
- [D-921: The range of an AI chat (SCR-873)](#d-921-the-range-of-an-ai-chat-scr-873)
- [D-900: Choices in SCR-850 and SCR-852](#d-900-choices-in-scr-850-and-scr-852)
- [D-860: Scoring details (SCR-810)](#d-860-scoring-details-scr-810)
- [D-930: Closing a game stops its clock (SCR-880)](#d-930-closing-a-game-stops-its-clock-scr-880)
- [D-890: How the size columns are counted](#d-890-how-the-size-columns-are-counted)
- [D-901: Details of thought bubbles (SCR-854)](#d-901-details-of-thought-bubbles-scr-854)
- [D-950: What a focused test scenario still carries (SCR-900)](#d-950-what-a-focused-test-scenario-still-carries-scr-900)
- [D-960: Greeting voices closer together](#d-960-greeting-voices-closer-together)
- [D-980: Preparing Wind-up Waltz (SCR-930)](#d-980-preparing-wind-up-waltz-scr-930)
- [D-990: How the use rules are worded](#d-990-how-the-use-rules-are-worded)
- [D-1000: The clock keeps clear of the mail line](#d-1000-the-clock-keeps-clear-of-the-mail-line)
- [D-1030: Color names](#d-1030-color-names)
- [D-1031: A random avatar's objective bars](#d-1031-a-random-avatars-objective-bars)
- [D-1020: Details of the door, stairs and walking feedback](#d-1020-details-of-the-door-stairs-and-walking-feedback)
- [D-1040: Which buttons are held](#d-1040-which-buttons-are-held)
- [D-1041: The editor on a dark screen](#d-1041-the-editor-on-a-dark-screen)
- [D-1010: How iOS text sizes are held](#d-1010-how-ios-text-sizes-are-held)
- [D-1090: What counts as a task goal on the maps](#d-1090-what-counts-as-a-task-goal-on-the-maps)
- [D-1100: Defaults for object games](#d-1100-defaults-for-object-games)
- [D-1050: The desktop's apps reuse the Menu's windows](#d-1050-the-desktops-apps-reuse-the-menus-windows)
- [D-1060: The first-task door also opens when its offer lapses](#d-1060-the-first-task-door-also-opens-when-its-offer-lapses)
- [D-1120: Choices made for collectibles and discovery](#d-1120-choices-made-for-collectibles-and-discovery)
- [D-1130: The refresh after the feature wave](#d-1130-the-refresh-after-the-feature-wave)
- [D-1150: What counts as work for an objective](#d-1150-what-counts-as-work-for-an-objective)
- [D-1160: When coworkers greet each other](#d-1160-when-coworkers-greet-each-other)
- [D-1190: One mesh per moving part](#d-1190-one-mesh-per-moving-part)
- [D-1230: Every commit on main gets its own CI run](#d-1230-every-commit-on-main-gets-its-own-ci-run)
- [D-1260: Genders and voices of the shipped people](#d-1260-genders-and-voices-of-the-shipped-people)
- [D-1280: The smoke test checks the game speed in the built game](#d-1280-the-smoke-test-checks-the-game-speed-in-the-built-game)
- [D-1340: How the first perks fit the run](#d-1340-how-the-first-perks-fit-the-run)
- [D-1350: How the movement, map and people perks fit the run](#d-1350-how-the-movement-map-and-people-perks-fit-the-run)
- [D-1390: Which unused code went](#d-1390-which-unused-code-went)
- [D-1391: The rest of the leftovers went too, except suite-v2](#d-1391-the-rest-of-the-leftovers-went-too-except-suite-v2)
- [D-1420: How the docs folder is arranged](#d-1420-how-the-docs-folder-is-arranged)
- [D-1430: The welcome pictures are stored renders](#d-1430-the-welcome-pictures-are-stored-renders)
- [D-1450: Scenario folders are parsed and checked once](#d-1450-scenario-folders-are-parsed-and-checked-once)
- [D-1440: Refunds, a full pool and Remote Work](#d-1440-refunds-a-full-pool-and-remote-work)
- [D-1480: One file per new log entry](#d-1480-one-file-per-new-log-entry)
- [D-1481: One list of the pictures that show the game](#d-1481-one-list-of-the-pictures-that-show-the-game)
- [D-1500: Minimum Reputation: edge cases the request left open](#d-1500-minimum-reputation-edge-cases-the-request-left-open)
- [D-1520: Details of the player's face](#d-1520-details-of-the-players-face)
- [D-1560: Details of ending multipliers and variant unlocks](#d-1560-details-of-ending-multipliers-and-variant-unlocks)
- [D-1580: choices made in the rename](#d-1580-choices-made-in-the-rename)
- [D-1590: Details of the question timers](#d-1590-details-of-the-question-timers)
- [D-1620: quiz questions may use public facts about public figures](#d-1620-quiz-questions-may-use-public-facts-about-public-figures)
- [D-1640: A phone's map zooms rather than rotating](#d-1640-a-phones-map-zooms-rather-than-rotating)
- [D-1646: The clock's width is measured, not styled](#d-1646-the-clocks-width-is-measured-not-styled)
- [D-1660: what the NPC rename leaves as "colleague"](#d-1660-what-the-npc-rename-leaves-as-colleague)
- [D-1680: Choices made while building the first Challenge](#d-1680-choices-made-while-building-the-first-challenge)
- [D-1720: Three misses a run in every Trivia Challenge scenario](#d-1720-three-misses-a-run-in-every-trivia-challenge-scenario)
- [D-1760: CI skips the browser tests when only documents change](#d-1760-ci-skips-the-browser-tests-when-only-documents-change)
- [D-1770: The largest files are split by feature and unused code is removed](#d-1770-the-largest-files-are-split-by-feature-and-unused-code-is-removed)
- [D-1800: readings of the hint and perk feedback](#d-1800-readings-of-the-hint-and-perk-feedback)
- [D-1810: Readings used for feedback batch 4](#d-1810-readings-used-for-feedback-batch-4)
- [D-1820: how batch 5 feedback was read](#d-1820-how-batch-5-feedback-was-read)
- [D-1840: the sound list names only files that are there](#d-1840-the-sound-list-names-only-files-that-are-there)
- [D-1860: the main menu on short windows](#d-1860-the-main-menu-on-short-windows)
- [D-1920: choices made building the interaction panel](#d-1920-choices-made-building-the-interaction-panel)
- [D-1980: A backfired work talk sounds like a miss](#d-1980-a-backfired-work-talk-sounds-like-a-miss)
- [D-2010: Copying a world reads and writes its files at once](#d-2010-copying-a-world-reads-and-writes-its-files-at-once)
- [D-2040: "Starting point" is the neutral word](#d-2040-starting-point-is-the-neutral-word)
- [D-2030: Hard and extreme idle times need no new rule](#d-2030-hard-and-extreme-idle-times-need-no-new-rule)
- [D-2031: Eight story worlds need no speed or size work, and reuse built-in music](#d-2031-eight-story-worlds-need-no-speed-or-size-work-and-reuse-built-in-music)
- [D-2060: Where Ep. 3 of Topple & Co. differs from its plan](#d-2060-where-ep-3-of-topple--co-differs-from-its-plan)
- [D-2070: Two Names on the Door's goals and meetings are tuned from the design's starting values](#d-2070-two-names-on-the-doors-goals-and-meetings-are-tuned-from-the-designs-starting-values)
- [D-2071: Where Two Names on the Door differs from its design](#d-2071-where-two-names-on-the-door-differs-from-its-design)
- [D-2072: The hard week needs perks for 100 % Completion through late errands](#d-2072-the-hard-week-needs-perks-for-100--completion-through-late-errands)
- [D-2080: What The Little Museum changes from its design](#d-2080-what-the-little-museum-changes-from-its-design)
- [D-2090: The Millwheel Bakery's building differs from its table where the stair needed it](#d-2090-the-millwheel-bakerys-building-differs-from-its-table-where-the-stair-needed-it)
- [D-2091: The Millwheel Bakery's medium week asks for more points and the easy ones open a room early](#d-2091-the-millwheel-bakerys-medium-week-asks-for-more-points-and-the-easy-ones-open-a-room-early)
- [D-2092: Three Weddings has a meeting a day](#d-2092-three-weddings-has-a-meeting-a-day)
- [D-2100: Capeside's building and the builder](#d-2100-capesides-building-and-the-builder)
- [D-2101: Capeside's tuning](#d-2101-capesides-tuning)
- [D-2110: Bitmap Basement's plan differs from the design table](#d-2110-bitmap-basements-plan-differs-from-the-design-table)
- [D-2111: Bitmap Basement's goals are raised from the design's starting values](#d-2111-bitmap-basements-goals-are-raised-from-the-designs-starting-values)
- [D-2112: One late delivery a day makes 100 % Completion need perks](#d-2112-one-late-delivery-a-day-makes-100--completion-need-perks)
- [D-2113: Bitmap Basement is retuned into its idle and pass targets](#d-2113-bitmap-basement-is-retuned-into-its-idle-and-pass-targets)
- [D-2120: What The Harbor Gazette changes from its design](#d-2120-what-the-harbor-gazette-changes-from-its-design)
- [D-2140: One wall builder for story worlds](#d-2140-one-wall-builder-for-story-worlds)
- [D-2141: Two Names week 3 and Capeside week 2 retuned](#d-2141-two-names-week-3-and-capeside-week-2-retuned)
- [D-2150: One music prompt per scenario, in one page](#d-2150-one-music-prompt-per-scenario-in-one-page)
- [D-2160: Skyport Nine stair rooms and passages](#d-2160-skyport-nine-stair-rooms-and-passages)
- [D-2180: World songs are written as code](#d-2180-world-songs-are-written-as-code)
- [D-2190: How the editor's audio player steps through sounds](#d-2190-how-the-editors-audio-player-steps-through-sounds)
- [D-2220: What counts as time played](#d-2220-what-counts-as-time-played)
- [D-2240: A world without its own minigame levels is not missing a file](#d-2240-a-world-without-its-own-minigame-levels-is-not-missing-a-file)
- [D-2250: story world pictures are drawn in their world's art style](#d-2250-story-world-pictures-are-drawn-in-their-worlds-art-style)
- [D-2260: The goodbye belongs to the headline](#d-2260-the-goodbye-belongs-to-the-headline)
- [D-2290: How a favor is shaped](#d-2290-how-a-favor-is-shaped)
- [D-2310: What "the other goals are met" means](#d-2310-what-the-other-goals-are-met-means)
- [D-2320: "New best" is the scenario's best PP](#d-2320-new-best-is-the-scenarios-best-pp)
- [D-2330: Daylight choices](#d-2330-daylight-choices)
- [D-2340: Reward effects watch the values, not the events](#d-2340-reward-effects-watch-the-values-not-the-events)
- [D-2360: Performance choices](#d-2360-performance-choices)
- [D-2370: The Play column's heading is left-aligned](#d-2370-the-play-columns-heading-is-left-aligned)
- [D-2380: How low goals are shaped](#d-2380-how-low-goals-are-shaped)
- [D-2410: Retired perk ids are listed in the code](#d-2410-retired-perk-ids-are-listed-in-the-code)
- [D-2420: What was done without reproducing the iPhone crash](#d-2420-what-was-done-without-reproducing-the-iphone-crash)
- [D-2430: Choices made for Minigames 1](#d-2430-choices-made-for-minigames-1)
- [D-2450: Details of the first-play controls and the new help](#d-2450-details-of-the-first-play-controls-and-the-new-help)
- [D-2470: page zoom is held in three layers, and lifted once zoomed](#d-2470-page-zoom-is-held-in-three-layers-and-lifted-once-zoomed)
- [D-2500: One meeting picture per world, named by the schedule bank](#d-2500-one-meeting-picture-per-world-named-by-the-schedule-bank)
- [D-2520: What counts as a first for in-game help](#d-2520-what-counts-as-a-first-for-in-game-help)
- [D-2530: "Same room" means the blueprint's room](#d-2530-same-room-means-the-blueprints-room)
- [D-2540: Worlds are scaled by the builder](#d-2540-worlds-are-scaled-by-the-builder)
- [D-2541: One table of bonus EP, set by the builder](#d-2541-one-table-of-bonus-ep-set-by-the-builder)
- [D-2550: Story worlds write their lines per scenario](#d-2550-story-worlds-write-their-lines-per-scenario)
- [D-2570: Floors are built once and shared between loads](#d-2570-floors-are-built-once-and-shared-between-loads)
- [D-2571: Unused code fails CI, and coverage counts the screens](#d-2571-unused-code-fails-ci-and-coverage-counts-the-screens)
- [D-2572: the world builder is one file per part, and worlds share their helpers](#d-2572-the-world-builder-is-one-file-per-part-and-worlds-share-their-helpers)
- [D-2573: one file per window, and one list of the game's styles](#d-2573-one-file-per-window-and-one-list-of-the-games-styles)
- [D-2580: Choices made while removing abandoning and extra social questions](#d-2580-choices-made-while-removing-abandoning-and-extra-social-questions)
- [D-2590: How the hosted version is split](#d-2590-how-the-hosted-version-is-split)
- [D-2610: Sliding sheets, and one row of end buttons](#d-2610-sliding-sheets-and-one-row-of-end-buttons)
- [D-2630: Doors out are known by what they connect](#d-2630-doors-out-are-known-by-what-they-connect)
- [D-2640: The visual editors share their parts](#d-2640-the-visual-editors-share-their-parts)
- [D-2650: The Studio's list is made at build time in the hosted version](#d-2650-the-studios-list-is-made-at-build-time-in-the-hosted-version)
- [D-2660: How the CodeQL findings were fixed](#d-2660-how-the-codeql-findings-were-fixed)
- [D-2661: The six most tangled functions, split (R11)](#d-2661-the-six-most-tangled-functions-split-r11)
- [D-2670: How idle time is counted](#d-2670-how-idle-time-is-counted)
- [D-2680: The trophy's choice does not close with Esc](#d-2680-the-trophys-choice-does-not-close-with-esc)
- [D-2710: How networking needs are set and measured](#d-2710-how-networking-needs-are-set-and-measured)
- [D-2720: Music prompts name the game, the world and its scenarios](#d-2720-music-prompts-name-the-game-the-world-and-its-scenarios)
- [D-2721: Music prompts are per world, with follow-ups for more songs](#d-2721-music-prompts-are-per-world-with-follow-ups-for-more-songs)
- [D-2730: Networker's teleport lands beside the person, not on them](#d-2730-networkers-teleport-lands-beside-the-person-not-on-them)
- [D-2711: The large rule files are folders](#d-2711-the-large-rule-files-are-folders)
- [D-2731: The play and drawing code is tested in Node](#d-2731-the-play-and-drawing-code-is-tested-in-node)

## D-480: Maps no longer draw blueprint points of interest
- The purple dots on the maps were the blueprint's `pois` (information, seating, water, bicycle and so on). They are not 3D objects (SCR-031) and cannot be used, so the maps now draw only the player's computer among them.

| D-371 | 2026-12-22 | How SCR-311 counts days. | (1) Days are Monday to Friday of a variant, so two variants bank separately. (2) Progress stored before this change has no per-day record, so each day can add its EP once more. |
| D-430 | 2026-12-22 | Details of SCR-370 to SCR-372. | (1) "The popup" in the feedback was not named; it was read as the notices at the top of the screen, which had light text on a light tint in dark mode. (2) The welcome popup keeps its Start button and the scorecard has no close: both move the game on rather than dismiss. (3) The Menu button no longer draws over popups. |
| D-410 | 2026-12-22 | Details of SCR-350 to SCR-352. | (1) The start floor counts as visited and is not announced. (2) Visited floors follow from the explored rooms, so saves need no new field. (3) The calendar teleport is unchanged: a valid scenario opens a meeting's floor by its joining window (SCR-203), and arriving discovers the floor. (4) Esc closes the map also when a floor button has focus, and the minimap opens the map on click, so a tap cannot fall through to the map's Close button. | Smallest change that keeps unvisited floors unknown. |
| D-470 | 2026-12-22 | How SCR-410 fits a Help! page on a phone. | On an upright phone the diagrams are hidden (their text would be about 7 px); on a phone on its side they are capped at 56 px high. | The points say what the diagrams show. |
| D-550 | 2026-12-22 | The scenario map diagram and the editor's Help. | The diagram has a box for each of the 17 editor tabs (Blueprint, 7 Manifest, 9 Library), optional ones too, and a test keeps it complete. The page is read with either line ending, which fixes the title showing twice after a Windows checkout. The popup is wider and opens at its top. | Human feedback: the title appeared twice and tabs were missing from the diagram. |
| D-530 | 2026-12-22 | How a file from an empty tab joins a scenario (SCR-471). | It is named on save, not on typing, so opening or clearing a tab changes nothing. Usual paths are those of the Full Scenario Test; a new puzzle bank is named for `sudoku-4x4`. Unsaved edits in the variants file are saved along with a config that has to be named in it. | A blank tab cannot break a scenario, and a saved file is not left orphaned. |
| D-500 | 2026-12-22 | Which events go under Notifications and which under Updates (SCR-440). | By the event's kind: `mail` (new mail, meeting starting) is a Notification; `reward` and `info` are Updates. The confirmation after a teleport to a meeting is now `info`, so it lists under Updates. | Notifications ask for attention; Updates report results. |

## D-490: What the People directory shows
- Everyone is listed, including people in rooms or on floors not yet explored, and it never says whether a floor is locked. The actions are text only, because talking still needs the player to be there.

## D-510: Details of walking between floors (SCR-450)

- The connector is the one with the fewest rides, then the shortest walk to it plus the straight distance from where it lets off to the room.
- A walker rides straight to the target floor, without stopping on floors between.
- There is no ride time: they leave one floor and appear at the other floor's arrival point.
- On a floor that is not loaded they are not simulated; they count as being in the room they head for.
- A walker who has waited 3 s for someone now walks on until past them. Before, they moved one step and waited again.

## D-560: How the scenario lists work (SCR-510)

- The mark is in the `.scnr`, not in a folder name, so no folder moved and no link or saved progress changed.
- Test is the default for a built-in scenario, so a new one never reaches new players by accident.
- The Source column says Test or Premade for built-in scenarios, and screen text says "built-in" where it said "preset".
- The chosen filter is not remembered between visits.

## D-570: How the build report is made (SCR-520)

- The report jobs are skipped on pull requests, and the required check does not wait for them, so merging and the Pages preview are not slowed or blocked by findings.
- Static analysis is CodeQL (free for public repositories). ESLint SARIF was left out: lint already fails on any warning, so it would always be empty.
- The SBOM comes from `npm sbom` on the lockfile, and the HTML summary from `tools/build-report.mjs`, so no new dependency.
- On a failed test run outside pull requests the shards are still merged, so the report names the failures.
- The build report job fails when one of its three parts is missing.

## D-590: Variant popup details (SCR-540)

- A scenario with only a blueprint has nothing to choose, so Play starts it at once.
- A link to a scenario without `?variant=` still plays the first variant.
- "Random variant" shows no character details, so the pick stays a surprise.
- Difficulty is the variant's "This level" text and its Help request cooldown.

## D-580: Where the objective settings live
- All of it is in the variants file, per variant, because the human asked for objectives per variant. `bonus`, `limits` and `checkIn` are per day; `carryOver` is per variant.
- A variant's `start` overrides the gameplay rules' starting Reputation; social capital otherwise starts at 0.

## D-581: Details of judging a day (SCR-531)
- A day is passed when `pick` goals (default all) are met and every limit is kept. Bonus goals never fail a day.
- EP earned on a day not passed is still banked, as for any day that ends; bonus EP is not paid.
- A `task` or `epic` goal counts work finished on that day or earlier. `help` counts every use of Help, on a task or a conversation.
- Carry-over is a share of the previous day's PP above its (already reduced) PP goal; it lowers only the next day's PP goals, not bonus goals. The midday check-in lists only goals and limits, not bonus goals.

## D-610: Quest mark details (SCR-560)

- A work talk counts as something new, so it shows "!".
- New mail does not change the computer's "@"; the inbox line already says when mail is unread.
- A coworker's mark sits above their label and hides while their speech bubble is up.
- Marks hide with a room's contents, so a goal in an unexplored room shows once the room is seen.
## D-600: How pictures are placed
- Pictures (SCR-550): wall offsets, widths and heights are meters of the built floor, as windows' are; a floor picture's `at` is plan meters, as furnishings' is. Placement lives in its own Manifest element, not in building finishes, so it has its own editor tab and preview. Reading a picture gives no reward and is not saved beyond the run.

## D-582: The new social award limit
- 10 was chosen by Claude, not by the human, who asked for noticeable and distinct awards. A test keeps the people bank schema in step with `SOCIAL_DELTA_MAX`.

| D-551 | 2026-12-22 | How do minigames work on a phone, and can a game be restarted by closing it? | Every control is a tap target (Cable Connect and Inbox Sort also take a drag or swipe); keyboard keys are optional. Progress is kept in the attempt, so closing and reopening continues the same round and timed games wait while closed, with the menu open or while Help asks to confirm. | Human: every minigame should play well on mobile. |
| D-552 | 2026-12-22 | What does a bank level hold, and where do Meeting Memory faces come from? | A level holds only the game's data (no answers: cables, slide moves and calendar places are solved in code). Meeting Memory draws four people from the people bank, with symbols when there are fewer. A Spreadsheet Sum round has exactly one right pair, so Help can grey out the rest. | Less to author, and nothing to contradict. |

## D-620: Details of places, going home and endings (SCR-570 to 572)

- With two active tasks at one object, using it opens the one with the earliest deadline.
- The softlock check counts a task's place like a pickup, so a place behind its own lock is reported.
- "Go home" is a computer app shown only on days that offer it, with a notice when it first becomes possible.
- "Test: Places, going home, endings" is the preset to try the three; the Full Scenario Test samples every field.

## D-630: Fewer CI failure emails

- Every unit test gets 60 s and test files do not override it. The only red runs on main in the last two days, and the latest on two pull requests, were scenario tests passing their 20 s or 30 s limit by a second or a few.
- Floor building, the slow part of loading a scenario, skips walls and obstacles whose bounding box cannot be the nearest. Clearance and reach values are unchanged.
- A run cancelled by a newer push no longer fails the "Lint, test, build" job.
- Test shards also report failures as annotations, so the run page names the failing test.
- Before pushing to a pull request branch, run `npm run ci` and `npm run smoke`, again after merging main.

## D-650: Shipped scenarios keep the preset/ id

- Scenarios in `content/test/` and `content/premade/` both have the id `preset/<name>`. Links and stored progress survive the move, and a later move from test to premade. A name is used in only one of the two folders (checked by a test).

## D-690: "Start now" covers tasks from that coworker only

- The button shows for tasks the coworker offered, for as long as they are active, also when the dialog is opened again. Mail tasks start from the task list as before. Meeting tasks already run inside the meeting.

## D-660: What the spec 2.0 rewrite leaves out

- The Python fixture checker (`check_example.py`) is removed: it no longer matched the formats, and the app's checks and tests cover the same rules.
- Older schema versions stay in `docs/schemas/` because the app still loads them.
- Launch Week (not built) and the skill tree (backlog proposal) are not part of the spec.

## D-670: Avatar choices the request did not spell out

- A variant is called by its job title (else its id) in the popup and in the reset settings.
- The popup opens with the variant's own avatar; Just Play opens with both on Random.
- The editor warns (does not block) when an avatar decides a Monday goal or Reputation floor before the day begins. Built-in scenarios have no such warning.
- The single-variant tests offer Alice and Bob, both neutral; Full Scenario Test adds Joy as its sample of strengths. Daily objectives test adds Joy (stronger) and Rex (weaker) beside the neutral Nia and Vic.
- The start popup shows only the final starting values of the chosen combination, never an avatar's adjustments (human asked). With a random avatar they are shown only when all avatars give the same.

## D-710: The Full Scenario Test samples a PNG picture

- The Full Scenario Test hangs `lib/images/sales-chart.png` in team office 103, so a raster picture (not only SVG) is sampled in play. JPEG uses the same code path and has no sample.

## D-711: Known gap, a furnishing's `modelKey` is not drawn

- The furnishing bank accepts `modelKey` and the checker only rejects it next to `assetPath`. The 3D view does not read it: a furnishing without a GLB is drawn from its `kind` and `color`. The shipped `plant` banks set `"modelKey": "plant"` and look the same without it, so no code changes for now.

## D-720: Details of personality types and the daily AI chat (SCR-670, SCR-671)

- A scored AI chat counts for half (`AI_CHAT_AWARD_FACTOR` in `workweek/social.ts`). The human confirmed it; change that one value to retune.
- "Seen" means the same floor and room, whichever way the player faces.
- A person with their own greeting pools or work prompts uses only those, so two people of one type can sound different. Once their own prompts are all answered they have no more work talk.
- A scored chat that comes out neutral does not use up the day.

## D-740: The easy Coffee Run level (SCR-692)

- 14 obstacles in 20 s (was 5 in 15 s), in lanes that often put the next box where a dodge leads.
- "Solve button" in the Cable Connect feedback was read as a Submit button, as asked for Spot the Typo.

## D-750: Choices in the visual avatar editor (SCR-700, SCR-701)

- "Initial values" are shown as what each variant starts this avatar with. They are edited through the avatar's adjustments; a variant's own `start` stays in the variants file.
- An id is applied when the box is left, and only when it is well formed and free.
- Deleting an avatar removes it as the default of any variant; the last avatar cannot be deleted.
- The editor writes the file with two-space indentation, so hand formatting such as one-line objects is not kept.

## D-760: Choices while building Launch Week

- An inbox mail keeps the line breaks its author wrote; before, a letter ran together into one
  paragraph.
- The answers of a work talk are not always listed from bold to safe: Launch Week turns the order
  from talk to talk, so the last answer is not always the safe one.
- The playtest harness can use furniture that has no approach point of its own when the player is
  within reach, as a click in the game does.

## D-780: Settings preview details

- Closing the dialog without saving goes back to the saved settings. All display settings preview (quality and camera turn speed too), not only the three the human named.
- Data was not in the human's order, so it comes last. The first tab opens, which in the main menu is now Graphics and display.
| D-790 | 2026-12-22 | Details of SCR-740. | (1) A clicked room flashes until another is clicked; the second click needs no timing. (2) Lobbies, corridors and open areas are clickable too, as they can be start rooms. (3) A test filter that is exactly a space id shows only that space. (4) Zoom limits: down to 3 m wide, out to twice the floor. |

## D-800: Details of the eleven types (SCR-750)

- "Affinity" covers the offline questions and the scored AI chat. Work talk's Reputation odds are unchanged.
- A pair's colors follow the order of the bars, whichever order the file gives.
- Speech bubbles and the figure's accent use a pair's first color; the swatches show both.
- In test scenarios people take the type's ranges. One person in the Full Scenario Test keeps ranges of their own, to sample that field. Its five new coworkers are chat only, on floor 2.
- Test scenarios list only the types they use; the Full Scenario Test lists all eleven.

## D-770: Minigames as a dependency of Manifest elements

- No Manifest file names a minigame; it names tasks, and tasks play minigames. So those elements list Trivia and Minigames next to Tasks (`dependenciesOf` in `scenarios/formats.ts`). The map diagram keeps only direct links and says this in its text.

## D-810: How the shared levels are made and graded (SCR-760)

- `tools/make-minigame-levels.mjs` (`npm run levels`) writes them, deterministically; the email and
  memo texts are written by hand beside it. A test checks that each is winnable, not a repeat, and
  asks more per second than the one before.
- The logic games' time limits are cut where needed so that this holds.
- Spreadsheet Sum, Copier Jam, Cable Connect, Spot the Typo, Calendar Tetris and Sudoku show
  Start first, so that no time to think is free.
- Test: Minigames lost its own banks; the Full Scenario Test keeps its own levels and adds one of
  each new mechanic.

## D-820: Faster floor building (SCR-770)

- The clearance map bounds each distance search by the neighbouring cell's result, and wall distances are computed without temporary points. Output is bit-identical on the presets and a six-floor test building; a floor builds about 2.5 times faster.

## D-870: How sounds play

- Web Audio, started by the first click, tap or key. Music loops and crossfades over 1.5 s; a cue does not repeat within 0.4 s, a greeting within 2.5 s; a hidden tab is silent.
- A coworker without a voice of their own gets one picked from their id, so it stays the same.
- Menu music also plays on the Play list, Manual, Settings and About: a browser allows sound only after a click, and the first click leaves the menu. It stops in a run and in the Scenario Editor. The player shows on the main menu only.
- Walking coworkers' doors, footsteps and typing make no sound. Room sounds and special themes for meetings, minigames and day end are left for later.

## D-871: Built-in audio files

- Music is re-encoded to MP3 96 kbps stereo, about -18 LUFS, with end silence trimmed, to keep the single HTML file small. A track is stored once and shared by the menu and every scenario.
- The effects and greetings are synthesized by `tools/make-sounds.mjs` (needs ffmpeg). Change the script and run it to change a sound.
- The menu plays the tracks in turn. Repeat replays the current one; shuffle picks another at random.

## D-910: The inspector and editor are not scaled on phones

- SCR-861 covers the screens used to play. The Scenario Inspector and Editor keep their size: their
  drag and zoom maps and JSON editor work in screen pixels and are meant for a desktop.
| D-830 | 2026-12-22 | Inbox, Events tab and reload feedback. | "Add an Events tab which combines Notifications and Updates" is read as a new tab beside the other two. "!" marks mail with a button to press, not mail whose accepted task is still open. |

## D-840: Day tabs and the objectives heading (SCR-790, SCR-792)

- Tabs are labelled with three letters so a week fits one row on a phone; the panel names the day in full.
- The task list keeps its "Today's objectives" heading, which tells the objectives from the tasks under it. Only the daily popups changed.

## D-920: How old capital names are read (SCR-870)

- They are renamed on read, not accepted by the schemas, so the rest of the code knows one spelling.
- Renamed: object keys, and the values of `capital`, `capitals` and `axis`. Free text and ids are left alone.

## D-921: The range of an AI chat (SCR-873)

- It covers the kinds of question the coworker can be asked (with and without results), so a chat can reach anything a question can.
- 0 is always inside it: an axis the message shows nothing about scores nothing, even where every range is positive.
- An axis the coworker has no ranges for keeps the default -1..1.

## D-900: Choices in SCR-850 and SCR-852

- Beyond the tops and bottoms the human named, hoodie, sleeveless, dress and long skirt were added. A dress covers the bottom.
- A missing first name in a greeting is added in front ("Juno! ..."), which reads well before any line.

## D-860: Scoring details (SCR-810)

- The existing PP formula stays: `ppMin + score × (ppMax − ppMin)`.
- Sudoku, Copier Jam and Calendar Tetris stay all or nothing, so their score is speed alone.
- A replay abandoned leaves the task finished as before, so that objectives and chains keep it.

## D-930: Closing a game stops its clock (SCR-880)

- The time does not run while the window is closed, and nothing is refilled. The board is hidden
  while closed. If closed time should count, the clock would have to follow the game's day clock.

## D-890: How the size columns are counted
- Config Size counts lines of each JSON file as the editor shows it (two-space indent), so a scenario counts the same as a local file, in the browser cache and as a copy.
- File Size adds the bytes of every file in the folder, including kinds the game does not read, but not hidden files such as `.progress.json`.

## D-901: Details of thought bubbles (SCR-854)

- A mark counts in both directions, so each line is written about the level, not the direction.
- Several marks at once give one thought, the furthest from the middle.
- In first person the cloud is behind the camera, so the thought shows in the chat log only.

## D-950: What a focused test scenario still carries (SCR-900)

- The office shell (ground floor, furniture, finishes, music) stays, as in Test: Minigames.
- The format needs a coworker, a work-talk prompt, a task and a quiz question, so a scenario that
  uses none of one keeps a single quiet one.
- Engine tests that need a rich scenario (lock softlocks, task chains) load their own copy from
  `test/fixtures/scenarios/`, which is not built into the game.
- Every timed unlock is on Monday morning, so nothing waits for a later day.

## D-960: Greeting voices closer together

- The low and high greetings are now the middle "hey" two semitones down and up, in place of two much lower and higher hums (human found them too extreme).
- The Full Scenario Test's own sound files are tenth-of-a-second test tones; their labels say so.

## D-980: Preparing Wind-up Waltz (SCR-930)

- Same treatment as the menu tracks: 96 kbps stereo, about -18 LUFS. The quiet tail at the end is cut
  so that the loop has no long gap. It is not in the menu's playlist.

## D-990: How the use rules are worded

- The MIT license cannot limit use, so the rules are the project's rules for scenarios and
  contributions, stated outside the license.
- "Non-functional building data" in the request is read as non-fictional (real) building data.
- The copyright line says "9to5 authors".
- The README says the project is meant to stay open source and anyone may fork it. It states an
  intention: MIT does not require forks to stay open.

## D-1000: The clock keeps clear of the mail line

On a window between the phone layout and about 1200 px wide, the clock bar covered the "unread" line
beside the Menu button. The clock now starts no further left than 23rem and narrows when it must;
wider windows are unchanged. Found while retaking the manual's screenshots.
## D-1030: Color names

A color is named from its hue, saturation and lightness; skin and natural hair tones have their own words. A value that is not a hex color is shown as written.

## D-1031: A random avatar's objective bars

Where the avatars start differently, Reputation and social bars in the picker show only the target and "?" for the value.

## D-1020: Details of the door, stairs and walking feedback

- A stairs ring is green when any floor reached from that landing is open, even if another is locked.
- The dotted path and target ring also show for plain floor clicks, not only map walks to a room.
- A wanderer's strolls are drawn from the run seed and run on real time, not the game clock.
- Window doors are single doors only; double doors have no window kind.
- Launch Week: five room doors have windows, several doors are painted, and five coworkers wander.

## D-1040: Which buttons are held

Buttons that asked for a second click in place became hold buttons (SCR-991). Panels that explain
what will be lost and offer two choices stay as they are: quitting a run, abandoning a meeting,
using Help, restoring default settings and leaving unsaved edits.

## D-1041: The editor on a dark screen

The JSON views, tabs, fields and the map viewer take their colors from the theme. The scenario map
diagram is drawn for a light page, so on a dark screen it is inverted with its hues kept. A game
preview keeps the light look it has in play.

## D-1010: How iOS text sizes are held

iOS zooms into a focused field with small text and stays zoomed, and enlarges some text blocks by
itself. The app sets `text-size-adjust: 100%` and, on iOS only, a viewport `maximum-scale=1`, which
iOS ignores for pinch zoom. Checked in Chromium's iPhone profile only; no WebKit in CI.

## D-1090: What counts as a task goal on the maps

The maps take the ids that carry a "?" overhead, so the two always agree. That includes the room of a
meeting that can be joined now. A mail or coworker offer ("!") is not a goal.

## D-1100: Defaults for object games

The human agreed to one rewarded game a day per object, then practice without a mark, and small
EP. Chosen here: EP is 1 to 10 per day, set by the scenario; a finished game pays it in full
whatever the result, as tasks do; practice help is free; practice gives no notification.

## D-1050: The desktop's apps reuse the Menu's windows

A Menu window opened from the computer takes the place of the computer's screen instead of being
drawn inside it, so it keeps its own size and UI scale. A task picked in the Tasks app opens over
it and closing it returns to the list. Launch Week has a second copy of its logo without the
carpet-colored square for the desktop.

## D-1060: The first-task door also opens when its offer lapses

A door that waits for a task opens at the deadline of the task's first offer even if nobody
accepted it, so that a later day can never start with the player shut in. Launch Week's door waits
for "Say hello to Nell" and not for the quiz offered in the same mail, because only the first one
sends the player out of the room.

## D-1120: Choices made for collectibles and discovery

- One element holds both what there is to find and where, so a set is written in one place.
- The amounts are built in (1 EP a room, 5 EP a floor), so every scenario has them without config.
- Reachable rooms come from the softlock check's graph, so a room that never opens is not counted.
- Auto play and hints leave collectibles to the player. One picked up by hand after auto play ran is still recorded, though the run earns no EP.

## D-1130: The refresh after the feature wave

Help! gained an "Exploring" page for collectibles, discovery and objects with games. To keep pages
from scrolling, Help! pictures are shorter, and on a short screen (a phone held sideways) the picture
stands beside the points; such a screen may still scroll by a few pixels on the three screenshot
pages. The style guide's screenshots in `docs/ui/` were retaken too.

## D-1150: What counts as work for an objective

Bonus goals and a day's main tasks (those required before going home) count as objectives. When a
day's PP goal asks for more than they pay, auto play takes only as many other tasks as needed. On
an "any N of these" day it works on the N easiest goals. A variant with no objectives has nothing
to aim at, so auto play still does all of its work.

## D-1160: When coworkers greet each other

A greeting starts when one comes into sight of another, not while they merely stay in sight, so
neighbors do not chatter. One bubble per encounter (no reply), the same two at most once per game
hour. Coworkers without `greets` take part too, since that flag is about greeting the player. An old
stored day length is not mapped to a speed: it meant something else (clock only).

## D-1190: One mesh per moving part

A person is six meshes (torso, head, two arms, two legs) with vertex colors instead of one mesh per
primitive. A crowd costs fewer draw calls than before and more triangles (about 4,000 a person).
Faces are geometry, so no canvas texture is made per person. There are no knees or elbows.

## D-1230: Every commit on main gets its own CI run

Pushes to `main` shared one concurrency group, so quick merges cancelled the waiting run of the
commit before. Each non-PR run now has a group per commit. Runs can then finish out of order, so the
Pages job deploys only while its commit is still the head of `main`, and waits in a queue.

## D-1260: Genders and voices of the shipped people

A gender is set only where a scenario's text already says one; everyone else is neutral. Each
Launch Week person and avatar has one fixed voice that fits their manner, picked by its file name.
The ElevenLabs files were mixed to mono, trimmed and leveled to about -16.7 LUFS.

## D-1280: The smoke test checks the game speed in the built game

The game speed setting had no effect: the session wrapped `FixedStepLoop.frame` to keep the
interpolation alpha, and the wrapper dropped the speed. The loop's unit tests called the loop
directly and passed. The wrapper is gone, and `tools/smoke-speed.mjs` reads the clock's rate at
Very fast and at Normal in the built game.

## D-1340: How the first perks fit the run

A scenario without a Perks element has every perk off, so existing scenarios play as before. Help
charges are kept as the time at which all are full again, which with one charge is the old cooldown.
Equipped perks live in the scenario's progress, not in the URL, so a reload keeps them. Perks are
read into the run from the variant, so auto play's rehearsal plays with them too. Better hints acts
on quiz and Sudoku help; minigame and Reputation question help are unchanged.

## D-1350: How the movement, map and people perks fit the run

Teleports recharge on the game clock and reset each morning, like Help. The Teleport button shows
only where its perk applies, and locked only in a scenario that sells perks. Room hop needs the room
entered before; Express pass needs the floor visited and not locked. Extra seconds give nothing to
Coffee Run, whose length is the walk itself, and Inbox Sort shares the 5 seconds over its emails.
Auto play's planner does not teleport; walking is never wrong, only slower.

## D-1390: Which unused code went

The human asked for the unused importer and content-pack code to be removed. Removed: the `content`
module, its pack catalog, validator tool and CI step; the code sandbox, code-runner and grader ports
that only packs used; content-pack and import-profile storage; the importer's thresholds, profile
and `.9to5.json` export schemas. Browsers that already have the old `profiles` and `packs` stores
keep them, empty and unread. Unused code outside that list stays until the human decides.

## D-1391: The rest of the leftovers went too, except suite-v2

The human asked for the leftovers listed after D-1390 to be removed: the saved-game format and its
storage, the old image fixtures (`fixtures/suite`, `png`, `source`) with `make-fixture-truth.mjs`,
and `'wasm-unsafe-eval'` in the content security policy, which only the importer's text recognition
needed. `fixtures/suite-v2` stays because the software engineering page credits it. `fixtures/truth`
stays because the test buildings are generated from it, now edited by hand. The About page's
WebAssembly check stays.
| D-1410 | 2026-12-23 | Security fixes (human request; SCR-1360, SCR-1361). | The limits sit well above the largest shipped files (model 196 KB, JSON 72 KB). The audit covers shipped packages at high severity and above, as the GitLab job did, so that a notice about a build tool does not turn every pull request red. A stored key is kept rather than dropped. |

## D-1420: How the docs folder is arranged

- Date: 2026-12-23
- `docs/README.md` replaces `SPEC-README.md` and is the only document directly in `docs/`. It links
  every other one. The numbered specification is in `spec/`, the decision records and module map in
  `architecture/`, the practices and test harness in `engineering/`, the logs and changelog in
  `history/`. The other folders keep their names. Entries written before this use the old paths.
- `test/docs/doc-links.test.ts` fails on a broken link or a document the master page misses.
| D-1380 | 2026-12-23 | Measuring difficulty (asked by human: does less idle time mean harder?). | `npm run difficulty` plays auto play in the headless game with three assumed player skills and counts each day's game minutes and pass rate (docs/engineering/difficulty.md). | Auto play alone plays perfectly, and idle time alone misses days that fail on Reputation or social goals. |

## D-1430: The welcome pictures are stored renders

The human picked the "team photo" of four mock-ups. The two pictures in `src/app/welcome/` (wide and
upright screens) are game renders of the Launch Week lobby with the people posed, names and marks
hidden and the rug's lettering removed. They were made with a throwaway patch to the renderer, so no
tool retakes them; they stay as they are when figures or the lobby change.
| D-1470 | 2026-12-23 | Collectibles twinkle less often (human request). | Before, the four glints overlapped without a break, one starting every 0.4 s. Now one 1.6 s twinkle every 6.6 s, so about 5 s are quiet: still caught by someone who looks around a room. |
| D-1380 | 2026-12-23 | Measuring difficulty (asked by human: does less idle time mean harder?). | `npm run difficulty` plays auto play in the headless game with three assumed player skills and counts each day's game minutes and pass rate (docs/engineering/simulated-playtesting.md). | Auto play alone plays perfectly, and idle time alone misses days that fail on Reputation or social goals. |
| D-1490 | 2026-12-23 | Simulated play testing as a repeatable step (asked by human). | The guide is docs/engineering/simulated-playtesting.md, with difficulty bands set from Launch Week alone. The scenario best practices, which ship in Create from AI, name the step and say it needs the repository. | Design choices can be backed by numbers, and an outside AI must not invent them. |

## D-1450: Scenario folders are parsed and checked once
- Date: 2026-12-23
- The Play list asked for the folders several times per row, and each time every scenario kept in the
  browser was parsed and its assets decoded again: with one copy of Launch Week the list took about
  20 seconds. A folder is now parsed once, and its row and package are read once per folder object.
  Folders are therefore shared and must not be changed in place; a save makes a new one. A change
  from another tab is seen because the stored text differs.
- `reread.test.ts` counts the decoding instead of timing it.

## D-1440: Refunds, a full pool and Remote Work

- Date: 2026-12-23
- A refund is always the full price and never affects anything else: there are no dependencies, and
  a running week keeps the perks it started with.
- Past the cap only what fits is recorded as banked for that day, so a cap raised by a new perk can
  still be earned.
- Remote Work opens the same computer as the desk, holding the clock. Accepting a task or going home
  from it works as at the desk.

## D-1480: One file per new log entry

- Date: 2026-12-23
- Every branch appended to the end of the two history logs, so each merge broke the next pull
  request. New entries are files in `docs/history/entries/`; `tools/fold-history.mjs` puts them into
  the logs between rounds of work. A merge driver was not used: GitHub ignores it.

## D-1481: One list of the pictures that show the game

- Date: 2026-12-23
- `tools/pictures.mjs` names each picture, what it shows, where it is used and how to retake it, and
  a test keeps it complete. The style guide's pictures are now taken by `tools/screenshots.mjs`. The
  welcome screen's two renders have no tool and are marked so. Drawn diagrams (SVG) are not listed:
  they are rendered from text. Pictures are retaken once at the end of a round of changes.

## D-1500: Minimum Reputation: edge cases the request left open

- Date: 2026-12-23
- The EP of a lost day is not banked (human: "Yes, absolutely"; the constant
  `BELOW_MINIMUM_BANKS_EP`); the best PP record still counts it. A lost Monday shows one button,
  since retrying it is restarting the run. First impression does not excuse an avatar that starts
  below the minimum.
- Why: the simplest reading of each.

## D-1520: Details of the player's face

- Date: 2026-12-23
- Question: Details of SCR-1470 (the player's face).
- Decision: (1) Coworkers share the `person` object, so the avatar schema is that object without `face` rather than removing it for everyone. (2) A buffer of 2 points in a hundred at each border. (3) The very sad and very happy faces add drops or sparkles beside the head, since the face itself is small from the default camera.
- Reason: The smallest change that reads at the portrait's size and keeps coworkers as authored.

## D-1560: Details of ending multipliers and variant unlocks

- Multipliers are at least 1, so EP already banked at day ends never has to be taken back.
- The extra EP is kept per variant like the finish bonus (the most ever given), and the finish
  bonus is worked out from EP before multiplying.
- `requires` must name a variant listed earlier, which rules out cycles and a locked first variant.
- Weeks finished before this change are not counted as beaten: older progress does not say whether
  a week was passed.
- Test: Endings gained a locked second variant; the Full Scenario Test's Coordinator requires its
  Analyst, to sample both fields.

## D-1580: choices made in the rename

- Date: 2026-12-23
- The word "world" already meant the built 3D office in the code. That type and its variables are now
  `office` (`src/workweek/office.ts`). The geometry module `src/world/` and the blueprint field
  `worldScale` keep their names, so blueprints are unchanged.
- "Variant" stays where it means something else: button styles, glTF material variants.
- Older entries in docs/history/ keep the words they were written with.

## D-1590: Details of the question timers

- The clock keeps running while the Help confirm of a question is open (a minigame's still waits), so
  the confirm cannot be used to stop time.
- Abandon on a question is a hold button; on a task or game window it stays a click.
- A meeting's abandoned question is remembered in the meeting's state, not as an answer.
- The one open dialog of a question is outside the Work Week modal (`src/game/ask.ts`), so the window
  that asked stays as it was; `src/game/close-lock.ts` is what keeps windows from closing.

## D-1620: quiz questions may use public facts about public figures

- Date / milestone: 2026-12-24
- Decision: the rule that a real person needs consent to be in a world does not cover quiz
  questions stating public facts about public figures (decided by the human). They still never appear
  as a character in a world. README, NFR-USE-02 and the Challenge worlds design say so.

## D-1640: A phone's map zooms rather than rotating

A wide floor on an upright phone could be turned a quarter to fill more of the screen. It stays
north-up like the minimap, and opens zoomed around the player instead; pinch and drag work for
floors of any size.

## D-1646: The clock's width is measured, not styled

Whether a notice takes room in the clock's row depends on what is hidden, closed or moved, which a
style rule cannot tell. `notices.ts` already measures the bottom row, so it sets the width too.

## D-1660: what the NPC rename leaves as "colleague"

- Date: 2026-12-23
- Story text stays, including the lines a language model speaks from (an NPC's own prompt calls them
  "a colleague") and the misspelled memo in the minigame levels.
- Scenario descriptions and test-mail texts in `content/` count as story text. Descriptions of the
  test worlds, screens, errors and help say NPC.
- Older entries in docs/history/ keep the words they were written with.

## D-1680: Choices made while building the first Challenge

Where the design left something open, or did not say:

- Scenario names and unlocking as proposed: Contender, Expert (after Contender), Sudden death
  (after Expert).
- Three rooms after the entrance, each with two quiz NPCs and a master: nine questions a run, from
  a pool of five each.
- All three scenarios draw from the same pools; no harder questions for the harder ones.
- PP: Contender 100 less 25 a miss, Expert 150 less 50, Sudden death 200.
- EP: 1 a quiz question and 2 a boss question, banked as usual on a won run. A lost run banks none.
- The clock stands still and is hidden: one sitting has no time limit beyond each question's timer.
- Abandoning a quiz task counts one miss for each question left.
- One `challenge` object switches every rule on, rather than a switch for each.
- The build check of question sources is a test over `content/challenge/`, not an error in
  the app, so that a player's own Challenge loads without sources.
- Optional extra questions were not built.

## D-1720: Three misses a run in every Trivia Challenge scenario

- Date: 2026-12-24
- Decision: every scenario allows three misses over the whole run; the fourth ends it. The
  scenarios give 30, 20 and 12 seconds a question, and are named Steady, Quick and Lightning.
- Why: the human asked for misses to count over the whole scenario and for difficulty to be only the
  time. "Sudden death" no longer fitted a scenario that differs in time alone.

## D-1760: CI skips the browser tests when only documents change

- So that a documents change cannot send a failure email over the game, a pull request or push that
  changes documents alone no longer runs the browser smoke tests. The build, the other checks and the
  required "Lint, test, build" check still run.
- "Documents" are the files under `docs/` and the Markdown files at the root, except the ones built
  into the game (`tools/docs-only.mjs`; a test fails when the game imports one that is not listed).
- A change that cannot be compared with its base runs the browser tests.

## D-1770: The largest files are split by feature and unused code is removed

- So that a change to one feature needs less of the code read, the week rules, the play session,
  the play screen, the world viewer, the content checks and the renderer are each a folder of
  files by feature. The [module map](../architecture/modules.md) says which file owns what.
- `WorkWeekRun`, `GameSession` and `ThreeRenderer` keep their public members. Each is now a chain
  of classes, one per file, so that no caller or test had to change how it uses them.
- Removed: the info popup for clicked objects (nothing had opened it since issue #2), helpers that
  only their own tests used, unused styles, unused test fakes and the `pngjs` dependency. The game
  plays as before.

## D-1800: readings of the hint and perk feedback

- Room Hop's icon is now 🌀, since Hold the Door takes the door.
- Future Sight's binoculars are drawn (there is no binoculars emoji).
- Mastermind shows the normal result view until the common result screen exists.
- "Met" for Walk there and the Networker teleport is having seen the person (their type is known).
- A teleport to a person is refused when a lock is between the start and their room.
- Worlds that set the old 2 hour cooldown were moved to 4; 1 and 5 hour settings are unchanged.

## D-1810: Readings used for feedback batch 4

- "Clear area" on the result screen: the board is removed and the result takes its place, after
  about a second in which the last move can be seen.
- A social answer sounds right when it gained more social capital than it lost.
- A Coffee Run that spills on the last obstacle scores 0.95, so it never counts as solved.
- A quiz task no longer plays the task-finished cue on top of its last answer's sound, and a social
  question no longer plays the points cue.

## D-1820: how batch 5 feedback was read

- Met means talked with. A personality type is still revealed by sharing a room.
- The new-floor reward is added to the reward for discovering a whole floor, not in place of it.
- Insider's Map names every room on the map; the rooms stay gray until discovered.
- The minimap is unchanged.
- The player's own computer shows on the map even before its room is discovered.
- The one new color of the play buttons is the style guide's green for start and play.

## D-1840: the sound list names only files that are there

"Make the sound list" wrote clips without files, which a world may no longer hold. It became "Add
found sounds to the list": the AI prompts are built from the full list without saving it, and the
button adds the clips whose files are in `lib/audio/`. The web build's songs, downloaded when
needed, count as there when a built-in world is loaded.

## D-1860: the main menu on short windows

So that the floating music player covers none of the menu, the menu closes up when the window is
688 px high or lower, and at 576 px or lower the player sits in the page under it, as on phones.

## D-1920: choices made building the interaction panel

- The word limit asked for is a speech box about three lines high that scrolls, not a cut.
- On screens 30rem high or lower, a full-height game hides the strip; Abandon stays in its window.
- Not built: moving the camera or turning the person toward the player (the panel does not cover
  them), and a panel for meetings.
- The pin is not saved; a new run starts unpinned.

## D-1980: A backfired work talk sounds like a miss

A work talk that had Reputation at stake and backfired plays the `minigame-miss` cue in place of
`points`, though it still pays its EP. Asked by the human.

## D-2010: Copying a world reads and writes its files at once

- A world copied, saved or moved into the connected `content/user/` folder has its files written
  together instead of one after another, and the folder is read the same way.
- After a write, only the world written is read again, so the time no longer grows with the number
  of worlds in the folder.
- In a browser without a connected folder the copy was already fast (under 0.1 s for a test world).
  The number of built-in test worlds does not enter into a copy.

## D-2040: "Starting point" is the neutral word

The spec and pages about the game in general (the Help! pages in the main menu's Manual included)
say "starting point", as the story worlds' design does. It is not the blueprint's "start points".
In play, the Help! pages use the world's own word. Code keeps its names (`station`, `computer`).

## D-2030: Hard and extreme idle times need no new rule

- Question: the Story worlds design asks for 36 to 43 % idle (hard) and 22 to 29 % (extreme), tasks
  take no clock time, and no measured world was that low.
- Probe (2026-12-27, average player, 12 weeks each): Topple & Co. Ep. 1 with two to four extra
  meetings a day. A meeting's own length is busy time, so the existing schedule settings are enough.

| Extra meetings a day | Objectives                            | Idle | Every day passed           |
| -------------------- | ------------------------------------- | ---- | -------------------------- |
| 4 × 90 min           | as authored, all work taken (`--all`) | 21 % | 100 %                      |
| 2 × 60 min           | PP 35 and Reputation 45 a day         | 39 % | not the point of the probe |
| 2 × 60 min           | PP 80 and Reputation 45 a day         | 31 % | not the point of the probe |
| 3 × 60 min           | PP 60 and Reputation 45 a day         | 29 % | not the point of the probe |
| 3 × 60 min           | PP 80 and Reputation 45 a day         | 20 % | not the point of the probe |

- Decision: no rule change. A hard or extreme world fills its days with long meetings (60 to 105 game
  minutes), a large building and goals that need most of the work. Meetings clicked through take
  little real time, so each world still needs a person's playtest.

## D-2031: Eight story worlds need no speed or size work, and reuse built-in music

- Probe (2026-12-27): seven copies of Topple & Co. without their own music beside it, about 1.8 MB
  each.
- The single file grew from 29 MB to 45 MB, of a 100 MB budget. The page opened in 1.4 s, the Play
  list with eight story worlds in 0.5 s and the World Inspector list in 0.3 s, with no GPU.
- A floor of 50 × 36 m with six 32-sided rings builds in under 30 ms.
- Decision: nothing to speed up. A story world names built-in music (`game-…` clips) in its sound
  layout and ships no audio files: a world with its own two songs is 4 MB larger.

## D-2060: Where Ep. 3 of Topple & Co. differs from its plan

- Gus and Sol walk, and a walking NPC cannot be bound as a task's target. They offer deliveries
  instead of being talked to. Raise a Toast is a talk with Nell.
- The present vote has a third answer (her first stitch), because a prompt needs three.
- The terrace opens at 1:00 PM on Friday, two hours before the send-off.
- Ep. 2's Friday no longer requires the two steps on stage (they still pay PP): with them, a careless
  player passed the week 55 % of the time, under the 60 % Easy asks for. Without them it is 66 %.

## D-2070: Two Names on the Door's goals and meetings are tuned from the design's starting values

- Question: with the design's PP, Reputation and social goals and hour-long meetings, weeks were
  too idle and nearly nobody failed a day.
- Decision: raise the daily goals and lengthen meetings (75 to 105 minutes on medium, 120 on hard),
  as the design allows ("the goals are starting values"). The measured numbers are in the design.

## D-2071: Where Two Names on the Door differs from its design

- The drafting table stands in the Library, the one room that belongs to neither side.
- In the first week the Commons opens with the first task, and the Model Shop at noon on Monday,
  not Tuesday, because Monday has an errand for its model maker.
- "Phone the jury" and "Water the plant" arrive by mail, since the person named is the one to talk to.
- Thursday's choice in the third week has a third answer, leaving it unnamed, because a meeting
  question needs three.

## D-2072: The hard week needs perks for 100 % Completion through late errands

- Tasks take no game time, so more work alone always fits. What does not fit is a long errand that
  arrives just before 17:00. One Year On has one a day: mail at 16:38, 20 PP, a fetch and delivery
  of 66 m or more, needed by no objective. No rule changed.
- The difficulty tool's player who takes up all work now keeps teleports ready for offers that
  arrive after 16:00, as a person who knows the week would.
- Week one's Reputation targets are 2 lower and its Vibe targets 1 lower, so careless players pass
  it more than 20 % of the time.

## D-2080: What The Little Museum changes from its design

- Ep. 2 and Ep. 3 have a two hour sit-down on Monday, Tuesday, Wednesday and Friday, and longer
  Thursday meetings. With the one meeting a week of the design, a medium week was about 82 % idle
  (target 50 to 57): in a 34 m building the walks are short and tasks take no game time. The goals
  were raised to match.
- In Ep. 1 the clock room opens on Monday, not Tuesday: the sea gallery and Gilly, who offers a
  Monday task, lie behind it.
- "Return it" in Ep. 3 returns the whale's own label, and the family box of The Founder path is
  collected from crate A.

## D-2090: The Millwheel Bakery's building differs from its table where the stair needed it

- Question: the design puts the stair in the north of the ground floor and at the middle of the round
  floors, and asks that it sit at the same place on every floor.
- Decision: the round floors are centred over the round mill base, the stair stop is a little off
  their axis, the landing has a radius of 3 m and five straight sides (each long enough for a door),
  the shop wraps round the ground floor's stairwell, and a spiral stair model stands on the upper
  floors.

## D-2091: The Millwheel Bakery's medium week asks for more points and the easy ones open a room early

- Question: with the design's goals nobody failed a day of Three Weddings, and Lark offers a task on
  Monday in a room the design opens on Tuesday.
- Decision: Three Weddings asks for 46 PP a day, Reputation 43 then 45 or vibe 8, with a 54 PP bonus
  (the goals were starting values). The icing room opens at 11:00 on Monday. Medium's idle target is
  not met: the design has no meetings, and only meetings and long walks take clock time.

## D-2092: Three Weddings has a meeting a day

- Question: without meetings the medium week was idle 79 % for an average player, against 50 to 57 %
  (D-2091).
- Decision: one meeting each day, 90 to 105 minutes, and PP goals of 56 with a bonus at 64. Idle is
  51 % and an average player passes 89 % of weeks, a careless one 24 %.

## D-2100: Capeside's building and the builder

- The builder's `blueprint` hook (from the Millwheel Bakery) carries the five floors, the round
  lounge, the stair and the lift: `tools/worlds/capeside/geometry.mjs`.
- One small kit change: a room with no door of its own may name an `entrance`, the room whose door
  leads into it, so that a meeting can be held in an open hub.
- The round floor is centered so that its lift stacks over the lift of the other floors (a lift's
  stops must align); its stairs sit inside the ring.

## D-2101: Capeside's tuning

- Couriers arrive at 16:46, later than Two Names' 16:38: with a lift the ways are short. Each takes
  more than the time left even when run, and the test walks it, stairs and lift included.
- Meeting length set the idle time, the goals the pass rates.

## D-2110: Bitmap Basement's plan differs from the design table

- The stair room is 6 m wide, not 15: the stairs fill a stair room. The manual room takes the space.
- The basement door to the stairs opens from the south tunnel, which makes the tunnels a loop.
- The spur to the arcade is a lobby, so that the game does not enlarge the plan.

## D-2111: Bitmap Basement's goals are raised from the design's starting values

PP and Reputation goals are higher, and the Extreme week asks for less skill than planned. The
design file holds the final goals and the measured idle time and pass rates.

## D-2112: One late delivery a day makes 100 % Completion need perks

Every day has an optional task mailed at 16:38, worth 20 PP, that is too far to run. The recipe is
the same as Two Names on the Door's.

## D-2113: Bitmap Basement is retuned into its idle and pass targets

- Bonus PP is lower in the first and third weeks, which leaves more idle time; some Reputation and
  social goals are higher, which keeps the pass rates in range. This replaces the numbers behind
  D-2111.
- Hints cool down for the standard 4 hours in all three weeks, the same at every difficulty (human
  feedback), so the scenarios no longer set it.

## D-2120: What The Harbor Gazette changes from its design

- The Hint cooldown is 4 game hours in all three weeks, not 6 or 8 (human, 2026-12-27: the same
  everywhere).
- Days without a meeting left the weeks far too idle, so every day has one, 105 minutes in the hard
  week and 150 in the extreme ones.
- Each day has a five o'clock errand (16:38, 20 PP, too far to run), so that 100 % Completion needs
  perks.
- Social goals in all weeks can be skipped one at a time (a `pick`), also in the extreme ones: what a
  social answer pays is drawn by chance, and requiring both would make some runs unwinnable.
- The copy desk, the starting point, stands in the Mail Desk. The room upstairs called "Copy desk"
  in the design is the Proof Room. The stair rooms are landings with a short flight drawn in them,
  because treads filling the room would block the way through it, and there is no lift.
- The upper floors widen faster from the tip than a straight wedge, so that their rooms keep their
  depth.
- Cal starts with more Reputation, so the extreme weeks ask for none on Monday.
- The second bonus is the byline, a little more Reputation each day, and the PP bonus pays 2 EP.

## D-2140: One wall builder for story worlds

`tools/worlds/geometry.mjs` builds walls and doors from room polygons for the kit, the Bakery and
Bitmap Basement, so a room is angled by giving it a `poly` while its `rect` still places its
furniture. A story world's bonus, chain, odds and tint are fields of the world, read by the kit.

## D-2141: Two Names week 3 and Capeside week 2 retuned

Made 2026-12-27, after SCR-2100.

- Two Names' third week asks 36, 38 and 40 Reputation from Wednesday to Friday (was 37, 40, 43), so an
  average player passes it about half the time.
- Capeside's second week has meetings of 175 minutes (was 195), which brings its idle time on target.

## D-2150: One music prompt per scenario, in one page

`docs/prompts/scenario-music.md` holds a prompt for each of the 24 story world scenarios, and the
world design files link to it instead of holding their own brief. The human asked for wordless
chants, crescendos and other musical ideas, so only sung or spoken words stay ruled out.

Each world also has a prompt for one track that fits all its scenarios, because the human found a
distinct song per scenario hard to generate.

The game needed no change: `cfg/sounds.json` already takes music per scenario (`scenarios`, as
Topple & Co. uses). The world builder now passes `music.scenarios` through, so a built world can
name its new tracks in its `world.mjs`.

## D-2160: Skyport Nine stair rooms and passages

Stair rooms and bent passages are typed `lobby`: a `stair` room lays treads over the connector, and a diagonal `corridor` makes the game enlarge the plan. Social goals are set from the lowest values over 25 seeds, below the design table.

## D-2180: World songs are written as code

- `tools/music/songs/<world>.mjs` holds each song: the picked sample clip as its opening, then more
  sections after the shape in the world's music prompt, about 90 seconds, wrapping round as a loop.
  The instruments moved from `tools/make-music.mjs` to `tools/music/synth.mjs`, shared with it.
- `node tools/make-world-music.mjs` writes 80 kbps MP3s at -18 LUFS into each world's `lib/audio/`.
- They are world clips, not built-in ones, so the main menu's track list does not change.

## D-2190: How the editor's audio player steps through sounds

- Date: 2026-12-27.
- Music goes on to the next track of the list shown; an effect or a greeting plays once, so that
  one press does not play sixty sounds.
- Repeat, shuffle and volume belong to the editor's player and are not saved in Settings, so
  listening there does not change how the menus sound.
- The position slider and volume are native range inputs, which work with a keyboard and by touch.

## D-2220: What counts as time played

- Date: 2026-12-27.
- The column is one number per world: its scenarios' times added up, each still kept by itself.
- Menus and pauses count, a hidden tab does not. The time is saved every 15 seconds and on leaving.
- Resetting scores keeps the time played.

## D-2240: A world without its own minigame levels is not missing a file

The World Editor counted the puzzle bank as a missing Library file and opened an empty
`sudoku-puzzles-bank.json` tab, although minigame levels are built in. The Library count now includes
it, and the Minigames tab shows only the built-in games (and a world's own banks, if it has any).

## D-2250: story world pictures are drawn in their world's art style

- The wall, floor and collectible pictures of the eight story worlds were redrawn (human feedback:
  too simple). Ids, sizes, placements and every word a player can read in them stay.
- The seven built worlds describe each picture once, as shapes, lines and words;
  `tools/worlds/studio.mjs` (and `pixel.mjs`) paints it in the world's default style: sketch, pixel,
  comic, noir, papercraft, storybook or cyber. `tools/worlds/props.mjs` holds what they share.
- Topple & Co. is written by hand, so `tools/worlds/topple-finish.mjs` gives its pictures a
  Lifelike finish (lit and shaded colors, soft shadows, paper grain). Running it again changes
  nothing.
- A picture keeps its world's style when the player picks another style: it is the world's own art.

## D-2260: The goodbye belongs to the headline

The speaker and lines sit on each endings headline, so they follow the ending reached with no new
conditions. The ending's text and added lines stay on the scorecard. A world without `farewell`
behaves as before.

## D-2290: How a favor is shaped

- A delivery and no new mechanic: it cannot fail, and its cost is the walk.
- One per person, paying Reputation and their capital together, so nobody has to choose between two.
- Offered only while a goal is short, so it cannot be farmed, and Completion needs no change.
- Fixed pay of 5 Reputation and 6 capital; the item lies about 25 m off.
- People who walk the building have none (a fetch cannot end with them).

## D-2310: What "the other goals are met" means

- "After the primary objectives" cannot include the Reputation and social goals favors exist for, so
  it means every other primary goal of the day. Bonus goals and limits do not count.
- A day with no other goal, or no goals, offers favors for later days' goals straight away.

## D-2320: "New best" is the scenario's best PP

The stamp follows the record Play already keeps and turns into Completion: the best PP of the
scenario. It compares with the best held before the run, so a first play has nothing to beat and a
run does not stamp itself day after day.

## D-2330: Daylight choices

- Midday (11 to 1) is each style's light as it was, so the tuned looks stay the reference.
- The hour follows the style, not the world: Skyport Nine is on a city rooftop, so its sun sets like
  any other, shown in Cyber as cyan morning haze, amber afternoon and violet dusk.
- Noir takes half the change, in gray only: its hard contrast swallows a dim floor.

## D-2340: Reward effects watch the values, not the events

- Date: 2026-12-27.
- Decision: flights, shakes and the buzz come from comparing the HUD's numbers before and after, not from the run's reward events. Only the NPC's reaction uses events, since it needs to know who.
- Why: every source of points (now and later) is covered at once, and several events in one change make one effect. The numbers in the flight carry no text, so the notice stays the only wording.
- Consequence: a new day, the start popup and the day's results move nothing.

## D-2360: Performance choices

- The lock-up was not reproduced. The log's "AudioContext is closed" lines are Chrome refusing
  `resume` calls still waiting when a run's sound closed, which means that run's sound never started;
  whether that and the lock-up share a cause is unknown.
- A ceiling is drawn for more than the player's own room, or open doors and glass would look into
  rooms with no roof.
- People are still drawn part by part; in the Challenge halls they are most of the draw calls.
- The notice needs 10 slow seconds and waits 10 minutes before coming again. A limit of 30 frames a
  second does not count as slow. Automated browsers are left out unless a test asks.

## D-2370: The Play column's heading is left-aligned

- Date / milestone: 2026-12-27, human feedback
- Decision: "play column header text" is read as the heading of the Play list's last column, "Play".
  It and its buttons align left, like the other text headings. Columns of numbers (Played,
  Collectibles, Completion, EP) keep lining up on the right, as the style guide says.

## D-2380: How low goals are shaped

- A goal kind of its own, so each kind keeps one required number.
- Four scenarios, one for each color, with the old targets mirrored (8 became -8): Capeside "The
  Villain's Intern" (Skill), Two Names "One Year On" (Power), Skyport "The Mayor's Flight" (Vibe, see below)
  and Harbor Gazette "Stop the Press" (Rules).
- "The Mayor's Flight" asks for a low Vibe from Wednesday to Friday and no longer for high Rules.
  With both, simulated average players passed the week far less often (79 % to 54 %), because one
  person's answers helped one and hurt the other.
- Bitmap "The Cursed Cartridge" (Rules) was tried and left as it was: with Skill still wanted high,
  simulated perfect players went from passing every week to 81 %.
- Little Museum, Millwheel Bakery and Topple are unchanged: no story there calls for a low end.
- A second favor text, so the errand reads as the act that costs the color; it pays like the first.
- Social Butterfly blocks gains, not losses, on a color with a low goal.
- A hint turns the biggest gain into a loss with a person who has a low-goal color and no high one.

## D-2410: Retired perk ids are listed in the code

- Date: 2026-12-28
- A removed perk's id goes in `RETIRED_PERKS` (`src/workweek/perks.ts`), which drops it from a world
  file before the schema check. Accepting any unknown id instead would have hidden typos. Saved
  pools need no list: whatever the world does not sell is given back.

## D-2420: What was done without reproducing the iPhone crash

- Date: 2026-12-28
- Context: there is no iPhone or WebKit to test on. The error page means that the page's process
  ended; why is not known. Memory is the likely reason, not a proven one.
- Measured, on a phone emulated in Chromium: textures and buffers fall from 51 to 19 MB (Culinary 1)
  and from 83 to 55 MB (The Little Museum) at their peak on High. The page's own process, at about
  400 to 600 MB, did not change noticeably.
- Decision: Low, not Medium, after a crash: a phone browser reloads a page once and gives up after the
  second crash. The setting itself changes, so Settings shows what is in force and the player can
  change it back.
- Decision: a page that was hidden or closed when it ended does not count as crashed.

## D-2430: Choices made for Minigames 1

- Date: 2026-12-28
- Context: the backlog item left open what a miss is, how PP is scored and whether speed counts.
- Decision: (1) A miss is a game not fully solved (timed out or partly right) or abandoned, as a
  wrong answer is in the trivia worlds. (2) A solved game pays up to 10 PP. (3) Speed counts as in
  every other minigame: all of it within half the time limit, half at the limit. (4) Three Lives and
  Sudden Death, as the trivia worlds. (5) Twelve paths on four floors: the nine minigames, Sudoku
  4×4 and 6×6 as paths of their own, and a mixed path, The Gauntlet, in the twelfth place. (6) Each
  path is three rooms of three, easy to extreme.
- Change any of these in `tools/worlds/minigames-1/build.mjs` or the scenarios file.

## D-2450: Details of the first-play controls and the new help

- Date: 2026-12-28
- Decision: the overlay shows once per world (per user's progress), not on every first day; it is
  drawn in the game (not a screenshot), so it cannot go out of date.
- Decision: EP is "experience points" and PP "productivity points", as the vision document calls
  them. Help! says "people" where it said "NPCs".
- Decision: the manual's copy of the Help! pages now fills in the starting-point words (it showed
  `{inbox}` and similar).

## D-2470: page zoom is held in three layers, and lifted once zoomed

No single setting works everywhere: iPhone Safari ignores `user-scalable=no` for pinches. So the
viewport tag, `touch-action: pan-x pan-y` on the root, and cancelled `gesturestart`,
`gesturechange` and two-finger `touchmove` events on touch devices all apply. While
`visualViewport.scale` is above 1 the last two step aside, or a zoomed player could never pinch
back. Checked with real touch events in Chromium's phone emulation; not on WebKit or a real iPhone.

## D-2500: One meeting picture per world, named by the schedule bank

The schedule bank has an optional `meetingImageId`, a picture of its image bank, shown for every
meeting of the world. Pictures of built worlds are drawn by `tools/worlds/meeting-art.mjs` from the
world's room and people; hand-written worlds get theirs from `tools/worlds/meeting-extras.mjs`.
Speakers need no new field: a `dialogue` speaker is matched to an NPC by name. A speaker who is no
NPC (a visitor) is shown with a plain portrait. The noir studio gave two shapes one gradient name at
times, which painted faces like shirts; names are now counted.

## D-2520: What counts as a first for in-game help

A gain and a loss are one first, for Reputation and for social capital. An objective counts when it
turns met during a day, not when the day starts with it met. Firsts that happen under auto play or
with the setting off are not shown later. Going back to Monday starts a new run, so its controls
and firsts show again; a later day's save does not. The pictures are crops of the game taken by
`tools/screenshots.mjs`, with a ring round the part meant and sample scores written in.

## D-2530: "Same room" means the blueprint's room

The rule of SCR-2490 compares the room under the player with the room of the thing, not a line of
sight: two halves of an open area that the blueprint draws as two rooms are two rooms. Every shipped
world keeps a place to stand for everything (`test/presets/reach-in-room.test.ts`).

## D-2540: Worlds are scaled by the builder

The kit scales a world's plan by its `scale` factor instead of each plan being redrawn. Furniture
keeps its size and moves with its wall or group, so rooms gain space without pulling a table from its
chairs.

## D-2541: One table of bonus EP, set by the builder

The kit sets every bonus goal's EP from the scenario's level, so a world says what its bonus asks and
not what it pays. Topple & Co. is written by hand and follows the same easy range.

## D-2550: Story worlds write their lines per scenario

Each built world has `tools/worlds/<name>/lines.mjs`: greetings, small talk, one work talk and one
social question of each person for each scenario. The builder puts them in pools and questions kept
to that scenario (`scenarios`), in place of the shared ones, so each scenario asks as many questions
as before, with the same odds and the same kind of best answer. Topple & Co. is written by hand and
got its lines directly. A test (`test/presets/story-lines.test.ts`) checks that an `after` task
belongs to its scenario and that greetings fit a speech bubble.

## D-2570: Floors are built once and shared between loads

Every load of a world built its floors again, which was most of a load and over half of a scripted-play
test. `FloorModelCache` now takes a floor from a shared store when the floor in game meters, the
building around it, the levels and the config are all equal (compared as text, so a changed door or
obstacle always builds again). Models are never changed after they are built. The store keeps the 12
used last, so the editor and phones do not pile them up. The unit tests run in little over half the
time. Found on the way: the load test stopped at the "Basic controls" window of a first run; it now
closes it.

## D-2571: Unused code fails CI, and coverage counts the screens

`npm run unused` (knip, a dev dependency) fails on a file, export or package nothing uses, and a test fails on a
style class no screen uses. Removed with it: functions only their own tests called, 10 style classes
and the `export` of about 230 names used in one file. Coverage left out the screens (`.tsx`) and the
WebGL files (D-009, D-037), which hid how little of them is tested; now every source file counts, and
each module has a minimum that only goes up.

## D-2572: the world builder is one file per part, and worlds share their helpers

- Date: 2027-01-02
- Decision: `tools/worlds/kit.mjs` was one file of 958 lines around one long function. It is now a
  short list of steps, with each step in `tools/worlds/kit/`. The helpers that several worlds had
  copied (`mail`, `talk`, `quiz`, `wall` and others) are in `tools/worlds/parts.mjs`, and a blueprint
  of several floors is put together in `kit/blueprint.mjs` instead of in three worlds. ESLint holds
  the builder to the same complexity and length limits as the game; the files that only draw shapes
  are exempt.
- Reason: a new world started as a copy of an old one, helpers and all, so a fix in one world never
  reached the others.
- Check: all seven story worlds were built again and every file in `content/` came out the same.

## D-2573: one file per window, and one list of the game's styles

- Date: 2027-01-02
- Decision: the four largest screen files (`WorkWeekLayer.tsx`, `WorkWeekUi.tsx`,
  `QuestionDialog.tsx` and `SettingsScreen.tsx`, about 3,100 lines) are now the folders `game/layer/`,
  `game/tasks/`, `game/questions/` and `app/settings/`, with one file per window or section.
  `play.css` and `workweek.css` are the files of `game/styles/`. `game/game.css` lists every style of
  the game in order, and components no longer import their own.
- Reason: most features touched the same few files, so parallel work kept colliding there. The
  order of the styles used to follow from which component happened to load first: moving a component
  could change which of two equal rules won.
- Check: code was moved as it was, and the stylesheet in the built game is the same, byte for byte.

## D-2580: Choices made while removing abandoning and extra social questions

- Date: 2027-01-02
- Topple & Co's four social ending lines need 15 instead of 25, since a run now asks a third as
  many social questions.
- **Not now** stays on the join-meeting prompt: it postpones joining and declines nothing.
- A meeting is left only by the day ending, which keeps what was earned.
- The Box Art War's vibe and power goals drop from 8 and 13 to 6 and 10. With one question per
  person the average simulated player passed 43 % of weeks, below the Hard band; now 60 %.

## D-2590: How the hosted version is split

- Date: 2027-01-02

- One script and one stylesheet, not split by screen: together about 0.7 MB compressed, and a split
  would add downloads that can fail in the middle of a visit.
- File names carry a content hash, so a host may cache them for good. A page left open across a new
  publish can fail to download an old file; it then says to reload. (SCR-1280 kept song names stable
  for this; the catalog, songs and worlds now change together.)
- One file list per world, made at build time by the game's own code, and a catalog in the script, so
  that the Play and Inspector lists need no download.
- The drawings in the picture banks are not simplified: rounding their paths saved 0.4% of the
  single file and changed pixels visibly.

## D-2610: Sliding sheets, and one row of end buttons

- Copier Jam takes a tap or a swipe on a sheet. The sheet follows the pointer and goes home when let
  go past 30 % of the way.
- **Done**, **Practice**, **Play** and **Play again** share one row at the bottom of a game's window,
  handed to the end screen through a context (`EndActions`).
- "Perfect score" stands beside the PP multiplier, so it shows only where the multiplier does: not
  after practice or where a game pays no PP.

## D-2630: Doors out are known by what they connect

- A door is a way out when its blueprint connection names `outside` (`leadsOutside` in the
  BuildingSpec). No new connection kind.
- Its lock is held by `AccessState.watchExits`, apart from the Access locks: it shuts again each
  morning and holds no room back from the softlock checks.
- A Challenge has no day to leave, so its ways out stay shut.

## D-2640: The visual editors share their parts

Refactoring R12. `visual/editor-parts.tsx` holds Save and Discard, the file's problems, the text and
id fields and the list with Add, Duplicate and Delete; `visual/stage.tsx` holds the 3D canvas of the
figure, model and room previews. A new visual editor uses both.

## D-2650: The Studio's list is made at build time in the hosted version

A world's pack names its sounds, but downloading it brings its models and pictures too, and the
Studio would fetch every world. So the build puts each world's sound list and file addresses in the
catalog (`catalog-entry.ts`), and the Studio reads that. Rows show no length or size there: measuring
a clip loads its file. The player shows the length once a sound plays.

## D-2660: How the CodeQL findings were fixed

- "Random play" and "Random scenario" use `randomUnit` in `platform`: nothing depends on the pick
  being secret, so the cryptographic source and its rounding are gone.
- The manual's `<!-- name -->` lines are read as text (`app/manual/directive.ts`), not with a pattern
  that looks like a filter for HTML comments.
- A function that ends in a `switch` over every case now ends with `assertNever` (`core`): the
  compiler still rejects a missing case, and no path returns nothing by accident.

## D-2661: The six most tangled functions, split (R11)

Moving a world to `content/user/`, reading saved progress, sending and scoring a chat message, and
the AI connection's request and completion calls each became smaller functions. No behavior change.

## D-2670: How idle time is counted

Idle time is counted from the simulated seconds of each frame, so it is a share of the clock that
ran, whatever the day's length or game speed. Windows that stop the clock are activities and count in
neither part; Menu windows let it run and count as standing still. A jump of the clock (a meeting's
end, auto play's waits) counts in neither part.

## D-2680: The trophy's choice does not close with Esc

Dialogs close with Esc elsewhere. While a trophy can be given up, Esc does nothing: closing without
choosing would let a run keep the trophy for later without giving anything up.

## D-2710: How networking needs are set and measured

Needs are written per person, not per scenario, so that a person reads the same in every week. A
harder scenario adds a fixed step by its `difficulty` (0, 3, 6, 9). Favors are left as they were:
offered only while a day's goal is short, so they cannot be farmed to reach a need, which is above
the goals. `npm run difficulty:network` models runs from the game's own social rules, without
walking and without AI chat, which is optional and can push a capital much further.

The ≤ needs mean the person likes the low end (someone who lets them lead, say). The
world data is in `tools/worlds/network.mjs`; Topple & Co. has no builder, so
`tools/add-network.mjs` writes its part.

## D-2720: Music prompts name the game, the world and its scenarios

Every box in `docs/prompts/scenario-music.md` now says what the game is and which world it is for,
and each whole-world box summarizes its three scenarios. This replaces keeping the whole-world boxes
to sound only, which was done after one music AI refused some prompts. The page says which parts to
delete if that happens again.

## D-2721: Music prompts are per world, with follow-ups for more songs

`docs/prompts/scenario-music.md` no longer has a prompt for each scenario. It ends with follow-ups for
Song 2, Song 3 and Song N that work for every world (a music AI makes one song at a time), so a world
can have any number of variations that are not tied to its scenarios. The file keeps its name, so
links to it still work.

## D-2730: Networker's teleport lands beside the person, not on them

The teleport aimed at the person's approach point, which for a walker, and for anyone without a
stored one, is where they stand: the player landed inside them and did not turn to them. It now
picks the spot a walk up to them would end at, on their floor (SCR-1750 already says "beside").
Found by the session tests added for the refactoring's R9.

## D-2711: The large rule files are folders

Refactoring R10: `geometry.ts`, `package.ts`, `autoplay.ts`, `access-check.ts`, `minigames/rules.ts`,
`office.ts` and `progress.ts` are each a folder with an `index.ts` that keeps the old public names,
so no importer changed. The code moved as it was; there is no change in behavior.

## D-2731: The play and drawing code is tested in Node

R9 of the refactoring plan. Stand-ins for the canvas, the page, WebGL and Web Audio
(`test/helpers/`) let the play session and the 3D renderer run in unit tests. The loading steps,
the held music and the lost 3D view moved from `use-session.ts` to `play-screen/loading.ts` so that
they can be tested without a screen. Nothing about how the game plays changes.

The minimum line coverage of each module and of the whole rose to what these tests reach. Screen
components (`.tsx`) are still run only by the browser smoke test: unit tests have no page to draw
them in.

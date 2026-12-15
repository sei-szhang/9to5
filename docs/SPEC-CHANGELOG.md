# Changelog

## 1.2 — 2026-12-15

Folds the implementation's spec change requests SCR-001 to SCR-014 and SCR-016 to SCR-021 into the spec. SCR-015 (manager NPC and meetings) stays proposed for Phase 2.

### Added
- **Preset buildings** (SCR-014): doc 03 §9; Play lobby lists presets first (FR-APP-02); presets replace M4's `demo:build`; "Copy preset into the editor" (FR-EDT-11).
- **World scale** (SCR-021, issue #21): each building is shown uniformly enlarged so corridors are ≥ 3 person widths and doors ≥ 1.8 (FR-WLD-05, doc 07 §1a, doc 03 game space). `BuildingSpec.worldScale` override; `schemaVersion` 2 (no-op migration).
- **Blueprint folder** (SCR-013): FR-PLT-05, `BlueprintFolderPort` (doc 02 §4), editor Floors step, manual Settings chapter.
- **Object menu** (SCR-020): FR-MOV-06, doc 08 §3a; `FloorModel.doors` (`DoorInfo`).
- **`GameBalance`** field names and defaults (SCR-010): doc 09 §4.5.
- ADR-016 (dev-only `playwright-core`, `globals`) listed in doc 02.
- Doc 03 reserves `markers.extra.managerOffice` for Phase 2.

### Changed
- **Camera yaw** can be turned with right-drag; Home resets (SCR-019): FR-WLD-02, doc 07 §5, doc 08 §3. Minimap is north-up with a view cone that follows the yaw, and sits bottom-right under a floor/room name block (D-057).
- **Collision and clearance** against exact geometry, not grid cells (SCR-016): FR-MOV-02, doc 07 §1 `CollisionGeometry`, doc 08 §4–5 (roomy/passable search).
- **Pathfinding** expects Jump Point Search to meet the 10 ms budget (SCR-012).
- **CI** is GitHub Actions with a GitHub Pages preview of `main`; required vs optional jobs listed (SCR-017): doc 10 §4, AC-6. Licenses and audit are required jobs (not yet ported from `.gitlab-ci.yml`).
- Doc 10 §2 dependency rules: paths end with `/`; rules for `ui`, `render`, `sim`, `world`, `importer` (SCR-002). Perf tests are timing tests run by `npm run test:perf` (SCR-011). LOC counted by `scripts/sloc.sh`. Git workflow: PRs, milestone branches.
- Doc 02: TypeScript 6.0 (SCR-003); CSP allows `http:`/`https:` for the run-time LLM endpoint (SCR-001); `StoragePort` stores packs as opaque `StoredPack` records and gains `deletePack` (SCR-009); directory layout (presets, scripts, collision geometry, GitHub workflow).
- Doc 03: room polygons have positive signed (shoelace) area in image coordinates instead of "counter-clockwise" (SCR-008).
- Doc 05: `inkMaxL` 46; dark crimson-ish pixels classify as `CRIMSON` (SCR-018).
- Doc 09 §18: `CodeRunnerPort` matches doc 02 (`runFunction`, `runSnippet`) (SCR-007).
- ADR-009: from `file://`, OCR core and language data are embedded in the worker blob (SCR-005).
- `fixtures/README.md`: `labelAt` is the label's center on its text baseline (SCR-004); presets derived from the truth files.
- Kickoff prompt is authoritative over pasted copies (SCR-006); milestone table updated (presets in M5, M5 may come before M3/M4, M4 scope, GitHub Actions); SCR and PR workflow; the owner is called "the human".
- User manual outline: presets, camera turning, object menu, world scale, blueprint folder.

### Implementation follow-ups
- SCR-021 world scale (new).
- Port the licenses and audit jobs to GitHub Actions (doc 10 §4).
- `BuildingSpec` schema v2 and preset regeneration.
- FR-EDT-11 and the blueprint folder list in M4.

## 1.1 — 2026-12-14

Game vision changed from a single-day arcade loop to a **workplace-training roguelite** (one work week per run, ~30 min).

### Added
- `docs/09-phase2-gameplay-design.md` (replaces `09-phase2-gameplay-outline.md`): week/day structure, time model (stopped while reading, 0.25× while deciding, fixed activity costs), four needs (thirst, hunger, bladder with end-of-day failure, happiness), EP/PP economy and reward formula, NPC archetypes (quest giver, delayer, vendor incl. vending machines, trainer, lore), dialogue with LLM-graded open answers, desktop-style Inbox (briefings, random quest emails, consequence emails), JavaScript coding challenges (write/predict/bug), trainings with deadlines, daily skill offers, talking points, Wednesday status review and Friday presentation (deck building + panel Q&A), save slots, presenter tools, Phase 2 acceptance criteria.
- `docs/13-content-packs.md`: content pack schema and validation rules.
- `docs/14-content-authoring-guide.md` and `prompts/content-generation-prompt.md`: authoring and LLM generation from work documents.
- `content/sample-engineering.9to5pack.json`: generic pack (fictional "Ninefold Engineering"): 8 NPCs, 15 chains / 41 quests, 27 emails, 15 challenges, 6 rubrics with calibration, 4 trainings, 12 skills, 3 items, 21 talking points, 2 presentations. Validates with 0 errors and 0 warnings.
- `tools/validate-content-pack.mjs`: reference validator (structure, references, dialogue graphs, runs all challenge solutions and snippets, balance report).
- ADR-012 (content packs), ADR-013 (LLM grading), ADR-014 (sandboxed code challenges), ADR-015 (time model).
- Data model: `SaveGame` (doc 03 §5a); new `markers` (start desks, NPC homes, vendors, training room); new Settings fields.
- Requirements: FR-EDT-10 (gameplay readiness check), FR-CNT-01/02 (content module in Phase 1), FR-EXT-01…06 (extension points).
- Architecture: `content` module (Phase 1), `rules` module (Phase 2), `CodeRunnerPort`, `GraderPort`, storage of packs and saves.

### Changed
- Phase 1 kickoff: milestone M2 now includes the `content` module and validator.
- Editor: start desks auto-suggested from hoteling workstation badges; marker tool extended.
- Spawn: random start desk (seeded) instead of a single player desk.
- ADR-008 amended: LLM roles limited to grading and flavor text.
- Spike SP-5 is now the code-sandbox worker (was screen capture).
- CI: content validation job; coverage targets include `content` and `rules`; new dependency rules.
- User manual outline: Phase 2 chapters, saves, content packs.

### Removed
- Meeting Bots, minigames, single Break meter, desk finale with screen capture, in-game performance review document (replaced by the daily recap, run result and Friday presentation).

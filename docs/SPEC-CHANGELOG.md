# Changelog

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

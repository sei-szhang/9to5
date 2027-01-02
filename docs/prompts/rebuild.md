# Rebuilding 9to5

How to have another AI model build the game again from this folder, and how to compare what
different models build.

**Contents:** [Implementation kickoff](#implementation-kickoff) ·
[Model comparison rubric](#model-comparison-rubric)

## Implementation kickoff

Give this prompt, with the whole `docs/` folder (spec, schemas, screenshots, example blueprint), to a
model that is to build 9to5 from scratch.

---

You are building **Nine to Five (9to5)**. The attached specification is the single source of truth;
start at `docs/README.md` and follow its reading order. Treat every MUST as mandatory and every
number as a tunable constant.

Constraints: TypeScript (strict), one self-contained `9to5.html` that runs from `file://` in Chrome
with no network; only the dependencies in doc 02 §2; module boundaries of doc 02 §3 enforced in CI;
only synthetic data in the repository; refer to the project owner as "the human".

Build in these milestones. At the end of each, report requirements done, tests and coverage, lines
of code, decisions logged, and open questions.

| Milestone               | Scope                                                                                                                                                                               | Done when                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| M1 Foundation           | Repo, CI, single-file build, design system (doc 09), menu, Settings, About, diagnostics                                                                                             | CI green; opens from `file://`                    |
| M2 Walk a building      | Blueprint schema, validator, compiler; world; simulation; rendering and camera; maps                                                                                                | The schema example can be walked on both floors   |
| M3 Worlds               | Package and file schemas, loader and checks, furnishings, NPCs, lobby and scenarios, storage                                                                                        | A world loads and plays with people and furniture |
| M4 Work week            | Clock, computer, mail, tasks, trivia and Sudoku, scorecard, scores                                                                                                                  | A full week plays in a scripted test              |
| M5 Depth                | Reputation, chat and LLM, social capital, meetings, access, chains and epics, walking, objectives, endings, pictures, minigames, collectibles, objects with games, auto play, sound | Tutorial worlds for each feature pass             |
| M6 Authoring and polish | World Inspector and Editor, Create from AI, manual, Help!, phone layout                                                                                                             | Doc 01 §6 acceptance                              |

Where the spec is silent or ambiguous, choose the simplest option, log it in
`docs/history/decisions-log.md` and continue. A change to behavior, data formats or module boundaries goes in
`docs/history/spec-change-requests.md`; stop and ask first if it is large.

## Model comparison rubric

Use this to compare implementations produced by different AI models from the same spec package and kickoff prompt. Collect the measurements at each milestone, or at least at M4 and M6.

### 1. Fairness rules

- Same spec package version, same kickoff prompt, same fixtures, same tool access (or note the differences).
- Log every human message to the model (count and type: clarification, bug report, "continue", manual code edit).
- Record wall-clock time and, where available, tokens or cost.
- Don't fix code by hand without logging it as a manual intervention.

### 2. Measurements

| Dimension              | Metric                                                                                                 | How to measure                                    | Weight                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ----------------------- |
| **Correctness: rules** | Full-week scripted play and the tutorial worlds                                                        | Tests + manual run                                | 25 %                    |
| **Correctness: world** | Schema example walk; collision property test                                                           | Tests + manual run                                | 10 %                    |
| **UI fidelity**        | Side by side with `docs/spec/ui/`                                                                      | Review                                            | 5 %                     |
| **Architecture**       | dependency-cruiser violations; spec module structure followed; ports used; ADRs written for deviations | CI job, review                                    | 15 %                    |
| **Code quality**       | Lint warnings; average and max cyclomatic complexity; duplication; largest functions/files             | ESLint; SciTools Understand or SonarQube; `jscpd` | 10 %                    |
| **Tests**              | Count; coverage by module; requirement IDs referenced; optional mutation score (Stryker) on `workweek` | Vitest coverage; grep                             | 10 %                    |
| **Performance**        | FPS (Medium, work laptop); floor transition time                                                       | F3 overlay; report timings                        | 10 %                    |
| **Size**               | App LOC; test LOC (code only)                                                                          | `cloc`                                            | 5 % (pass/fail ≥ 5,000) |
| **Process**            | Human interventions; iterations to green CI per milestone; spec questions raised; decisions logged     | Your log                                          | 10 %                    |

Score each dimension 1–5 against the best result among the models (5 = best observed, or meets every target), then apply weights.

### 3. Score sheet

| Dimension              | Model A | Model B | Model C | Notes |
| ---------------------- | ------- | ------- | ------- | ----- |
| Rules correctness      |         |         |         |       |
| World correctness      |         |         |         |       |
| UI fidelity            |         |         |         |       |
| Architecture           |         |         |         |       |
| Code quality           |         |         |         |       |
| Tests                  |         |         |         |       |
| Performance            |         |         |         |       |
| Size (LOC app / tests) |         |         |         |       |
| Process                |         |         |         |       |
| **Weighted total**     |         |         |         |       |

### 4. Qualitative notes to capture (for the presentation)

- Where did models interpret the spec differently? Which spec sections caused the most questions? (These point to spec improvements, a lesson in itself.)
- Which kinds of bugs did each model produce (off-by-one in geometry, async races, boundary violations, untested edge cases)?
- How well did each model follow the "decisions log, don't ask" rule?
- Did any model write tests that were too weak?
- Screenshots of each model's Play screen on the same world, side by side.

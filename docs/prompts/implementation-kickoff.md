# Implementation kickoff prompt — Nine to Five (9to5)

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

| Milestone               | Scope                                                                                                                                                                               | Done when                                            |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| M1 Foundation           | Repo, CI, single-file build, design system (doc 09), menu, Settings, About, diagnostics                                                                                             | CI green; opens from `file://`                       |
| M2 Walk a building      | Blueprint schema, validator, compiler; world; simulation; rendering and camera; maps                                                                                                | The schema example can be walked on both floors      |
| M3 Scenarios            | Package and file schemas, loader and checks, furnishings, coworkers, lobby and variants, storage                                                                                    | A scenario loads and plays with people and furniture |
| M4 Work week            | Clock, computer, mail, tasks, trivia and Sudoku, scorecard, scores                                                                                                                  | A full week plays in a scripted test                 |
| M5 Depth                | Reputation, chat and LLM, social capital, meetings, access, chains and epics, walking, objectives, endings, pictures, minigames, collectibles, objects with games, auto play, sound | Test scenarios for each feature pass                 |
| M6 Authoring and polish | Scenario Inspector and Editor, Create from AI, manual, Help!, phone layout                                                                                                          | Doc 01 §6 acceptance                                 |

Where the spec is silent or ambiguous, choose the simplest option, log it in
`docs/history/decisions-log.md` and continue. A change to behavior, data formats or module boundaries goes in
`docs/history/spec-change-requests.md`; stop and ask first if it is large.

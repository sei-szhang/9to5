# Model Comparison Rubric

Use this to compare implementations produced by different AI models from the same spec package and kickoff prompt. Collect the measurements at each milestone, or at least at M4 and M6.

## 1. Fairness rules

- Same spec package version, same kickoff prompt, same fixtures, same tool access (or note the differences).
- Log every human message to the model (count and type: clarification, bug report, "continue", manual code edit).
- Record wall-clock time and, where available, tokens or cost.
- Don't fix code by hand without logging it as a manual intervention.

## 2. Measurements

| Dimension              | Metric                                                                                                 | How to measure                                    | Weight                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ----------------------- |
| **Correctness: rules** | Full-week scripted play and the feature test scenarios                                                 | Tests + manual run                                | 25 %                    |
| **Correctness: world** | Schema example walk; collision property test                                                           | Tests + manual run                                | 10 %                    |
| **UI fidelity**        | Side by side with `docs/ui/`                                                                           | Review                                            | 5 %                     |
| **Architecture**       | dependency-cruiser violations; spec module structure followed; ports used; ADRs written for deviations | CI job, review                                    | 15 %                    |
| **Code quality**       | Lint warnings; average and max cyclomatic complexity; duplication; largest functions/files             | ESLint; SciTools Understand or SonarQube; `jscpd` | 10 %                    |
| **Tests**              | Count; coverage by module; requirement IDs referenced; optional mutation score (Stryker) on `workweek` | Vitest coverage; grep                             | 10 %                    |
| **Performance**        | FPS (Medium, work laptop); floor transition time                                                       | F3 overlay; report timings                        | 10 %                    |
| **Size**               | App LOC; test LOC (code only)                                                                          | `cloc`                                            | 5 % (pass/fail ≥ 5,000) |
| **Process**            | Human interventions; iterations to green CI per milestone; spec questions raised; decisions logged     | Your log                                          | 10 %                    |

Score each dimension 1–5 against the best result among the models (5 = best observed, or meets every target), then apply weights.

## 3. Score sheet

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

## 4. Qualitative notes to capture (for the presentation)

- Where did models interpret the spec differently? Which spec sections caused the most questions? (These point to spec improvements, a lesson in itself.)
- Which kinds of bugs did each model produce (off-by-one in geometry, async races, boundary violations, untested edge cases)?
- How well did each model follow the "decisions log, don't ask" rule?
- Did any model write tests that were too weak?
- Screenshots of each model's Play screen on the same scenario, side by side.

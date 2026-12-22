# How AI built 9to5

9to5 is a browser game about a week of office work, played in a building described by JSON files.
It ships as one HTML file ([live preview](https://sei-szhang.github.io/9to5/)). Claude wrote the
code; one human set the direction, approved designs and playtested.

**The interesting part is less the game than how it was run:** one human working with a small "team"
of AI roles, with the repository as the shared memory and automated checks as the gate.

## Key wins and novel uses of AI

- **One person directing many AI threads:** a coordinator splits the work and specialists build it in
  parallel ([how](#1-a-coordinator-and-specialist-threads)).
- **Design reviewed with the AI before building:** a living document that the AI writes and the human
  comments on ([how](#3-designing-together-in-a-living-document)).
- **A spec that keeps up with the code:** the AI rewrote it from the finished code, with a UI style
  guide and a change log tied to commits ([spec](SPEC-README.md)).
- **A game the AI can test without seeing it:** a scripted player and a real browser check every
  change ([how](#4-testing-a-game-the-ai-cannot-see)).
- **A product built for AI authors:** schemas, built-in prompts and a validator let any AI add content
  ([how](#5-ai-as-the-content-author-not-only-the-coder)).

## At a glance

Measured on 2026-12-22 at commit `397337d`.

| | |
| --- | --- |
| Time from first commit | 9 calendar days (Dec 14 to 22) |
| Pull requests merged | 146 |
| Code (no blanks or comments) | 44,884 lines of app, 12,452 of tests, 2,988 of tools |
| Automated tests | 920, all passing, in 133 files |
| Recorded decisions and spec changes | 181 decisions, 148 spec change requests |
| Parallel AI work threads | about 100 |

## 1. A coordinator and specialist threads

```mermaid
flowchart TB
    H([Human]) -->|ideas, feedback, decisions| C[Claude coordinator]
    C -->|short brief| T1[Thread: a feature]
    C -->|short brief| T2[Thread: a fix]
    C -->|short brief| T3[Thread: a design]
    T1 & T2 & T3 <-.-> R[(Spec, logs, project memory)]
    T1 & T2 & T3 -->|pull request| CI{CI green?}
    CI -->|yes, self-merge| M[(main)]
    M --> P[Live preview]
    P -->|human playtests| H
```

- **The coordinator writes no features.** It turns a long list of playtest feedback into small
  briefs, starts a thread for each, sets merge order and hands out log numbers.
- **Each thread has one job** and its own context. It ends with a summary: what changed, what is
  open, what comes next.
- **Threads start cold, so knowledge lives outside them:** in the repository (spec, logs,
  [module guides](modules/README.md)) and in a shared project memory of standing rules and lessons.
- **The human is not a bottleneck.** Green CI is enough to merge. The human is asked before large or
  cross-cutting design changes.

## 2. The design spec drives the code

The project started from a written [design specification](SPEC-README.md): requirements,
architecture, data model and decision records. Three rules kept code and spec honest:

| Situation | What the AI does |
| --- | --- |
| Detail within the spec | Just does it |
| Spec silent or ambiguous | Does it, and adds a line to the [decisions log](decisions-log.md) |
| Behavior, data format or module boundary changes | Adds a [spec change request](spec-change-requests.md) |
| Large or cross-cutting change | Stops and asks the human to design it first |

Every choice the AI made on its own can be found and overruled later. Architecture rules are also
enforced by the build: an import that crosses a forbidden module boundary fails CI.

## 3. Designing together in a living document

The first full scenario is being designed before any of it is built:

1. The AI wrote a design spec as a shared, living document: story, days, goals and open questions.
2. As new game mechanics were merged, the AI brought the design up to date with them.
3. The human reviews it with comments on the text itself, and the AI is asked to answer in the same
   comment threads, including where it disagrees or sees a trade-off.

The review is still going on, and the scenario is not built until the design is approved. A comment
that changes a design costs far less than a rework of finished content.

## 4. Testing a game the AI cannot see

- **Headless playtest harness** ([how it works](playtest-harness.md)): a scripted player walks,
  opens doors, talks to coworkers, plays minigames and runs a full Monday to Friday, with no
  rendering. It is deterministic, so a failure reproduces.
- **Browser smoke test:** a real Chromium opens the built HTML file, clicks through the main screens
  on desktop and phone profiles, saves screenshots and fails on any console error.
- **CI on every pull request:** lint, format, types, module boundaries, tests in 3 parallel shards
  with coverage thresholds, size budget, build and smoke test. Merges to main add static analysis
  (CodeQL) and a software bill of materials.

Of 252 pull-request CI runs, 206 passed, 25 failed and 21 were cancelled by a newer push.

## 5. AI as the content author, not only the coder

- **Buildings and scenarios are JSON** with published schemas, so any AI can write them and the game
  is the engine that plays them.
- **Built-in prompts:** the Scenario Editor's **Copy AI instructions** gives an outside AI the rules
  a schema cannot express. A test fails if a prompt quotes a word the schemas no longer contain.
- **The validator talks back:** a bad file produces a copyable list of problems with element IDs, to
  paste back to the AI that wrote it.
- **More than one AI:** ChatGPT wrote some of the inputs (early design documents, test floor plans,
  building files), and Claude built the software that reads and checks them.

## 6. Spending tokens with care

No savings were measured, so these are practices, not results.

- A cheaper model (Sonnet) is the default for well-defined work; the strongest (Opus) is kept for
  design and hard problems.
- A fresh thread per task, so no thread drags a long history along.
- Short briefs, short handoff notes and per-module guides instead of re-reading the whole repository.
- No polling: threads sleep until a message or CI event wakes them.
- Docs are updated once after a large wave of changes, not after each change.

## What did not work, and what changed

| What happened | What changed |
| --- | --- |
| Reading floor plans from images took many rounds of tuning and stayed fragile | The image importer was removed. An AI now writes a structured [building file](adr/ADR-017-blueprint-input.md) that the game validates |
| Long-lived role threads (implementation, design, CI, review, product owner) got expensive | Cut to fewer roles, then module owners, then a small thread per task |
| Token use climbed fast in the first days | Scope was cut to the essentials, then grown again |
| Parallel threads took the same decision numbers and hit merge conflicts | The coordinator hands out number blocks and sets the merge order |
| CI took 4 to 7 minutes per run | Parallel jobs and sharded tests ([#160](https://github.com/sei-szhang/9to5/pull/160)) |
| Red CI runs flooded the human with email: unchecked pushes and test timeouts | Run the full checks before pushing; one generous timeout ([#206](https://github.com/sei-szhang/9to5/pull/206)) |

**Still true:** passing tests do not show that something is fun or looks right. Human playtesting
kept finding dozens of issues per round, and merges on green CI mean no human reads most of the code.

## Suggested demo (about 10 minutes)

Show the process, and only enough game to make it real.

| Min | Show | Point to make |
| --- | --- | --- |
| 1 | "At a glance" above | What one person directed in nine days |
| 2 | The coordinator chat and its list of threads | Roles, briefs, parallel work |
| 2 | One [merged pull request](https://github.com/sei-szhang/9to5/pull/206) and its checks | The gate that makes hands-off merging reasonable |
| 1 | The [decisions log](decisions-log.md) | AI judgment is written down |
| 1 | A screenshot of one comment and its reply from a design review | Design is a conversation before it is code |
| 2 | [Live preview](https://sei-szhang.github.io/9to5/): play part of one day in one scenario (walk, talk to a coworker, take a task, play a minigame) | It works |
| 1 | Scenario Editor, **Copy AI instructions** | The next AI can add content |

Keep the other game features for questions. The in-game **Manual** covers them. Rehearse once with
the chosen scenario, and have a screen recording ready in case the network fails.

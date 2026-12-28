# Software Engineering Best Practices, in an AI-built project

9to5 is a browser game about a week of office work, played in a building described by data files.
It ships as one HTML file ([live preview](https://sei-szhang.github.io/9to5/)). Claude wrote the
code; one human set the direction, approved designs and playtested.

**The interesting part is less the game than how it was built.** This page lists the practices the
project used, where to see each one, and what is new when AI does the work.

## The short version

**[From idea to verified](#from-idea-to-verified):** the whole workflow, its statuses and the entry
and exit criteria of each stage.

**Engineering practices**

1. [Design before code](#1-design-before-code)
2. [Trace every decision](#2-trace-every-decision)
3. [Architecture the build enforces](#3-architecture-the-build-enforces)
4. [Test in layers](#4-test-in-layers)
5. [One gate for every change](#5-one-gate-for-every-change)
6. [Plan for parallel work](#6-plan-for-parallel-work)
7. [Use it responsibly](#7-use-it-responsibly)
8. [Security](#8-security)

**Novel uses of AI**

- [A coordinator and many specialist threads](#a-coordinator-and-specialist-threads)
- [Designing together in a living document](#designing-together-in-a-living-document)
- [AI as the content author, not only the coder](#ai-as-the-content-author-not-only-the-coder)
- [Music and voices from other AIs, sound effects from code](#music-and-voices-from-other-ais-sound-effects-from-code)
- [Documents that brief other AIs](#documents-that-brief-other-ais)
- [Spending tokens with care](#spending-tokens-with-care)

## At a glance

Measured on 2026-12-22 at commit `af7e044`.

| | |
| --- | --- |
| Time from first commit | 9 calendar days (Dec 14 to 22) |
| Pull requests merged | 188 |
| Code (no blanks or comments) | 52,350 lines of app, 14,684 of tests, 4,483 of tools |
| Automated tests | 1,118, all passing, in 150 files |
| Recorded decisions and spec changes | 206 decisions, 212 spec change requests |
| Parallel AI work threads | about 125 |

---

# From idea to verified

Every change follows the same path. The tracker is a private spreadsheet; the repository holds
everything else.

```mermaid
flowchart LR
    I[1 Idea] --> A{2 Accepted?}
    A -->|no| X[Declined]
    A -->|yes| S[3 Row in the tracker]
    S --> T[4 Thread work]
    T --> P[5 Pull request]
    P --> C{6 CI green?}
    C -->|no| T
    C -->|yes, self-merge| M[(main)]
    M --> D[Done]
    D --> V{7 Verified?}
    V -->|yes| E[Ticked]
    V -->|no| T
```

## Stages

A criterion marked † was proposed when this section was written and is not yet long practice.

| Stage | What happens | Enters when | Leaves when |
| --- | --- | --- | --- |
| 1. Ideation | The human playtests or asks; Claude answers or proposes, a few ideas at a time | Anyone has an idea, a bug or a question | It is stated clearly enough for a yes or no † |
| 2. Acceptance | The human decides. A direct request is accepted by being asked; Claude's ideas need a yes | A stated idea | Accepted, or declined |
| 3. Tracker | A row is added at once, before work starts, also when the work must wait | Accepted, or a proposal the human declined | The row has the request in the human's words or Claude's proposal, the expected behavior, priority, type and author † |
| 4. Thread work | A coordinator briefs a fresh thread, one task each. The thread builds, tests and records its choices | The row may start: not held, and no open question blocks it † | Done as the row's expected behavior says, with tests and log entries; local checks pass |
| 5. Pull request | The thread opens it from its own branch, naming what changed and how it was checked | Local checks pass | CI is green and no large design conflict is open |
| 6. CI/CD | GitHub Actions checks the pull request; the thread merges it; main is checked again and published | A pull request is pushed | Merged, and the row is Done. A red run on main is fixed before other work merges † |
| 7. Verify | Someone confirms the behavior on main: Claude in the code, or the human by playing | The row is Done and main's run is green † | **Verified** is ticked, or the row is reopened † |

### 1 and 2: ideas and acceptance

- Ideas come from the human or from Claude. The tracker's **Author** column says which: `Human` or
  `Claude`.
- A request the human makes is accepted as it is. If it can be read two ways, Claude says which
  reading it took.
- A large or cross-cutting change needs a design first. The design is reviewed in a private shared
  document, where the human comments on the text. Once settled it moves to
  [world-designs/](../world-designs/README.md) or the matching folder. Building it is a new row.

### 3: the tracker

One row per request, newest first. It is the source of truth for what was asked and where it stands.
Besides the request and the author, a row holds priority (P1 breaks play or was asked again, P2
bugs, foundations and larger asks, P3 polish), type, area, size, questions and answers, the owning
thread, the pull request, implementation notes, when it was provided and resolved, and **Verified**.

| Status | Means | Set when | Next |
| --- | --- | --- | --- |
| Open | Accepted, not started | The row is added | In progress |
| Needs your input | Cannot start without an answer from the human | The question is written on the row | Open or In progress |
| In progress | A thread owns it | The thread starts | In review or Done |
| In review | The human was asked to look, for example at a design | The ask is made | In progress or Done |
| Done | Merged, or the settled design is in the repository | The row gets its pull request, time and notes | Verified |
| Answered | A question, answered; nothing to build | The answer is on the row | Closed |
| Backlog | Wanted, but waits for the human's design or a big decision | The human agrees to put it off † | Open |
| Declined | Not wanted | The human says no | Closed |
| Superseded | Replaced by a later row | The later row exists † | Closed |

The human's own cells (answers, and normally **Verified**) are never overwritten.

### 4: thread work

- The brief names the goal, the rows, the author, the approvals it may rely on and the block of log
  numbers. A cheaper model is the default and the strongest is kept for hard problems.
- Questions that come up during the work are asked in chat. Their answers go in the row's notes, and
  big decisions go in the [specification](../README.md).
- Small choices are logged, and changes to behavior, data formats or module boundaries get a change
  request, one file each in [history/entries/](../history/entries/README.md).
- A new interactable, task or minigame gets a scripted-play test, and a new schema field a sample
  world entry. Feedback about one world is checked against the others.
- The manual and pictures may be updated once at the end of a wave of changes.

### 5 and 6: pull request and CI/CD

- Before each push the thread runs `npm run ci` and, after a build, `npm run smoke`.
- CI runs lint and checks, tests in 3 shards with coverage thresholds, then the build, size budget
  and browser smoke test (skipped when only documents changed). One gate, **Lint, test, build**, is
  green only when all pass. Details: [quality, testing and CI](../spec/10-quality-testing-ci.md).
- A green gate lets the thread merge its own pull request. A large design conflict stops it and goes
  to the human. GitHub requires a pull request but not a green gate, so waiting for it is a rule the
  threads follow.
- Every commit on main is tested again, analyzed with CodeQL and given a build report. The newest one
  is published to the [live preview](https://sei-szhang.github.io/9to5/).

### 7: verify

**Done** means merged; **Verified** means someone confirmed it works. An unticked box means not yet
confirmed, not broken. When the check fails, the row goes back to In progress; something new that the
check turns up gets its own row †.

---

# Engineering practices

## 1. Design before code

- The project started from a written [specification](../README.md): numbered requirements,
  architecture, data formats, a [UI style guide](../spec/09-ui-style-guide.md) and
  [decision records](../architecture/adr/).
- Large or cross-cutting changes wait for the human to approve a design.
- Each story world has an [approved design](../world-designs/README.md) before it is built.
- The spec was later rewritten from the finished code, so that it is meant to be enough to build the
  app again. That has not been tried.

## 2. Trace every decision

| Situation | What happens |
| --- | --- |
| Detail within the spec | Just do it |
| Spec silent or ambiguous | Add a line to the [decisions log](../history/decisions-log.md) |
| Behavior, data format or module boundary changes | Add a [spec change request](../history/spec-change-requests.md) |
| A new spec version | The [changelog](../history/spec-changelog.md) names the commits behind every change |

Every choice the AI made on its own can be found and overruled later.

**One tracker for requests.** Every request and accepted idea is a row in one private spreadsheet
([how rows move](#3-the-tracker)). To find earlier work, look there first and go to old chats only
for wording or detail the row lacks. Reading a few rows should cost less than searching a long chat
history; that saving has not been measured.

## 3. Architecture the build enforces

- **[Ports and adapters](../spec/02-architecture.md):** the rules of the game are pure code, apart from the
  browser and the 3D view. An import that crosses a forbidden boundary fails the build.
- **Deterministic simulation:** the same content, seed and input give the same result, so a failure
  can be replayed.
- **The app is an engine:** buildings and worlds are data files with published
  [schemas](../schemas/). A validator returns a list of problems with element IDs.
- **[Code rules](../spec/10-quality-testing-ci.md) checked by tools:** strict TypeScript, no lint warnings,
  limits on complexity and function length, a doc comment on every export.

## 4. Test in layers

| Layer | What it catches |
| --- | --- |
| Unit tests, with coverage thresholds | Wrong rules, geometry and validation |
| [Scripted play](playtest-harness.md), no rendering | Broken flows, including a full Monday to Friday |
| An automated player for the story world | A week that can't be finished, or a path that gets stuck |
| World coverage | A bundled world that no longer loads; a schema field with no example |
| Drift tests | Schemas, AI prompts and documents that no longer match the code |
| Browser smoke test, desktop and phone | Console errors and broken screens in the real built file |

A game can't be tested by reading its code. The scripted player is what lets an AI check its own
work.

## 5. One gate for every change

- Short-lived branches, pull requests, no direct pushes to the main branch.
- Every pull request runs [CI](../spec/10-quality-testing-ci.md): dependency audit, lint, format, types, module boundaries,
  tests in 3 parallel shards, size budget, build and smoke test. The same checks run locally with
  one command.
- Merges to main add static analysis (CodeQL), a software bill of materials and a build report.
- A green gate is enough to merge. So the gate has to be worth trusting.

Of 328 pull-request CI runs, 279 passed, 25 failed and 24 were cancelled by a newer push.

## 6. Plan for parallel work

- Each task is small and has one owner, one branch and one pull request.
- A coordinator hands out blocks of log numbers, and each entry is its own file. The first green
  pull request merges; a later one resolves any conflict.
- Run the full checks before pushing, and again after merging the main branch.
- Keep knowledge in the repository ([module guides](../architecture/modules.md), spec, logs), so that whoever
  starts next, human or AI, needs no history.

## 7. Use it responsibly

- **Open source:** [MIT license](../../LICENSE). The project is meant to stay open source, and anyone
  may fork it.
- **Acceptable use** ([requirements](../spec/01-requirements.md#51-acceptable-use)): no simulated violence or
  harm; no real person without their consent; real building data goes only to an AI model approved
  for its classification. The AI prompts built into the app repeat the first two rules.
- **Synthetic data only** in the repository. Real floor plans stay on the user's machine.

## 8. Security

The game has no server and no accounts. What needs care is content written by someone else (a
world, often by an AI), the replies of a language model, the player's API key, and the code and
packages the game is built from.

**In the game**

- **World files are untrusted.** They are checked against schemas before play, and unknown fields
  are refused. Files have size limits, a 3D model must hold all of its own data and is loaded without
  network access, and pictures are only ever drawn as pictures.
- **Text is shown as text.** Nothing from a world or a model reply is inserted as HTML, and the
  built page has a Content Security Policy that loads no outside scripts.
- **Model replies are untrusted too.** A score is accepted only in its exact format and is held to
  set ranges. Prompts never include the API key, and a world can't choose where requests go.
- **The API key stays on the player's device.** It is sent only to the endpoint the player enters,
  left out of logs and exports, and stored only when the player ticks **Remember key on this device**.

**In the repository**

| Check | When |
| --- | --- |
| `npm audit` of the packages the game ships with, high severity and above | Every pull request and merge |
| CodeQL static analysis | Every merge to main; it reports and does not block |
| Software bill of materials (CycloneDX) | Every merge to main |
| GitHub secret scanning and push protection | Continuously, and on each push |
| Dependency graph, Dependabot alerts and malware alerts | Continuously |

**How AI was used.** A thread of its own reviewed the code, then tried the likely weaknesses on the
built game with harmless sample files before anything was fixed. Reading the code alone was not
treated as proof.

**What this does not cover.** Text in a world, or typed by the player, can still sway a language
model into scoring a chat too kindly. A remembered key is not encrypted. No independent security
expert has reviewed the project.

---

# Novel uses of AI

## A coordinator and specialist threads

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
  briefs, starts a thread for each and sets the merge order.
- **Each thread has one job** and its own context. It ends with a summary: what changed, what is
  open, what comes next.
- **Threads start cold,** so knowledge lives in the repository and in a shared project memory of
  standing rules and lessons.

## Designing together in a living document

The first story world was designed before any of it was built:

1. The AI wrote the design as a shared, living document: story, days, goals and open questions.
2. The human commented on the text itself. The AI answered every comment, updated the design and said
   where it would push back.
3. The AI kept the design up to date as new game mechanics were merged.
4. Missing mechanics were added to the game as general features, so the approved
   [world](../world-designs/story/topple-and-co.md) itself is data files, pictures and models.

A comment that changes a design costs far less than a rework of finished content.

## AI as the content author, not only the coder

- **Any AI can write a world.** **Create from AI** gives an outside AI the schemas, an example and
  the rules a schema can't express. A test fails if a prompt names something the schemas don't have.
- **The validator talks back:** problems can be copied and pasted to the AI that wrote the file.
- **Lessons feed the next AI.** A [best practices page for world
  design](../world-designs/best-practices.md) ships in the package and grows after each world. For
  example, a playtest showed that social questions were pointless when every answer paid about the
  same, so the page now says to keep the results far apart.

## Music and voices from other AIs, sound effects from code

- Claude wrote descriptions of the music it wanted, for the [main menu](../prompts/main-menu-music.md)
  and for [Topple & Co.](../prompts/topple-and-co-music.md). ChatGPT and Gemini composed the tracks, and the
  app credits them.
- Claude later wrote two more menu tracks to the same brief, as [a script](../../tools/make-music.mjs):
  one for strings and wood, one for electric and metal instruments. They are credited the same way.
- Outside music tools blocked some of the prompts for the story worlds or were slow. Claude instead
  wrote a short clip for each world [as code](../../tools/make-world-music.mjs), the human listened
  and picked, and Claude expanded the clips into the worlds' songs.
- The sound effects are [generated by a script](../../tools/make-sounds.mjs), so they can be tuned and
  made again.
- Eight wordless greeting voices, four female and four male, were made with
  [ElevenLabs](https://elevenlabs.io). Their file names say the gender and character, which is what
  Claude worked from, since it cannot listen to them. They were made on the free plan, so they are
  [outside the MIT license](../../src/game/sound/builtin/elevenlabs/NOTICE.md).

## Documents that brief other AIs

The project also writes for AIs other than the one building it, so that they can add content or
rebuild the game. A brief is treated like code: it lives in the repository, and tests check the
Create from AI instructions and the best practices against the schemas.
[The full list](../prompts/README.md) says where each one is.

| Document | AI it is for | What came of it |
| --- | --- | --- |
| [Create from AI instructions](../../src/app/worlds/ai-prompts.ts) and package | Any AI | Built into the World Editor |
| [World design best practices](../world-designs/best-practices.md) | Any AI, or a person | Ships in the package. No world in the repository was written from it yet |
| [Blueprint spec and authoring handoff](../blueprint-spec/README.md) | Any AI that reads floor plans | Replaced the image importer |
| [Sound file prompts](../../src/app/worlds/sound-list.ts) | Any audio AI | Built into the Audio element |
| [Main menu music brief](../prompts/main-menu-music.md) | Any audio AI | Clock In, First Light, Coffee Before the Elevator and The Door Ajar by **ChatGPT**; Desk Bell Routine, Before the First Cup, Ink and Morning Light and Arrival at Desk Four by **Gemini**; Paper Trail and Window Seat by **Claude** |
| [Topple & Co. music brief](../prompts/topple-and-co-music.md) | Any audio AI | Wind-up Waltz by **Gemini** |
| [Implementation kickoff](../prompts/implementation-kickoff.md) and [comparison rubric](../prompts/model-comparison-rubric.md) | A model that rebuilds the game | Not run against the current specification |

Credit also goes the other way. **ChatGPT** made a suite of synthetic floor plans with their expected
results ([`fixtures/suite-v2`](../../fixtures/suite-v2/README.md)), which tested the image importer until
it was removed.

## Spending tokens with care

No savings were measured, so these are practices, not results.

- A cheaper model (Sonnet) is the default for well-defined work; the strongest (Opus) is kept for
  design and hard problems.
- A fresh thread per task, with a short brief, so no thread drags a long history along.
- Past work is looked up in the [feedback tracker](#2-trace-every-decision) before old chats.
- No polling: threads sleep until a message or CI event wakes them.
- The manual and screenshots are updated once after a wave of changes, not after each one.

---

# What did not work, and what changed

| What happened | What changed |
| --- | --- |
| Reading floor plans from images took many rounds of tuning and stayed fragile | The image importer was removed. An AI now writes a structured [building file](../architecture/adr/ADR-017-blueprint-input.md) that the game validates |
| Long-lived role threads (implementation, design, CI, review, product owner) got expensive | Cut to fewer roles, then module owners, then a small thread per task |
| Token use climbed fast in the first days | Scope was cut to the essentials, then grown again |
| Parallel threads took the same log numbers | Number blocks and a fixed merge order |
| Parallel pull requests conflicted, because each one appended to the same two log files | [One file per log entry](../history/entries/README.md), folded into the logs between rounds |
| CI took 4 to 7 minutes per run | Parallel jobs and sharded tests ([#160](https://github.com/sei-szhang/9to5/pull/160)) |
| Red CI runs flooded the human with email: unchecked pushes and test timeouts | Run the full checks before pushing; one generous timeout ([#206](https://github.com/sei-szhang/9to5/pull/206)) |

**Still true:** passing tests do not show that something is fun or looks right. Human playtesting
kept finding dozens of issues per round, and merging on green CI means no human reads most of the
code.

---

# Suggested demo (about 10 minutes)

Show the process, and only enough game to make it real.

| Min | Show | Point to make |
| --- | --- | --- |
| 1 | "At a glance" above | What one person directed in nine days |
| 2 | The coordinator chat and its list of threads | Roles, briefs, parallel work |
| 2 | One [merged pull request](https://github.com/sei-szhang/9to5/pull/206) and its checks | The gate that makes hands-off merging reasonable |
| 1 | The [decisions log](../history/decisions-log.md) | AI judgment is written down |
| 1 | A screenshot of one comment and its reply from a design review | Design is a conversation before it is code |
| 2 | [Live preview](https://sei-szhang.github.io/9to5/): play part of one day of Topple & Co. (walk, talk to an NPC, take a task, play a minigame) | It works |
| 1 | World Editor, **Create from AI** | The next AI can add content |

Keep the other game features for questions. The in-game **Manual** covers them. Rehearse once, check
that no private message is on screen when showing the chat, and have a screen recording ready in case
the network fails.

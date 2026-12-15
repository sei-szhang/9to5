# 09 — Phase 2 Gameplay Design

> **Status:** Design baseline (v1.1). Implement after Phase 1 acceptance. Numbers are starting values in `core/config` (game section) and are expected to change in playtesting. The content that drives this design is specified in doc 13 (schema) and doc 14 (authoring).

## 1. Vision

Nine to Five is a **workplace training roguelite**. Each run is one **work week** (Monday–Friday, 9 AM–5 PM) in your own imported building. You play a new software engineer at a fictional engineering company. You earn **Experience Points (EP)** to buy skills that make work easier, and **Performance Points (PP)**, which are what counts on Friday at 5 PM. Hunger, thirst, bladder and happiness compete for your time. You cannot do everything: every run forces tradeoffs.

**Learning goal:** after a few runs, the player actually knows more about the workplace (its practices, policies, tools and expectations) and has practiced easy coding problems. All factual content comes from authored content packs, never from the LLM (ADR-012).

**Tone:** light, office-safe humor. Fictional coworkers only. No crude humor. Bodily needs are referred to neutrally ("Restroom break", "Bladder").

## 2. Run structure

```
Run (seed, building, content pack)
 └─ Day 1..5 (Mon..Fri)
     ├─ Morning: seated at a random start desk → Inbox briefing → daily skill offer (pick 1 of 3)
     ├─ Day: 09:00 → 17:00 (≈ 6 real minutes) — quests, emails, NPCs, needs, trainings, challenges
     │     Wed 14:00: Status Review (mini presentation, 3 slides)
     │     Fri 16:00: Final Presentation (deck build + panel Q&A)
     └─ 17:00 (or bladder failure): End-of-day recap → autosave → next day
 └─ Friday recap = run result (PP total, grade, highlights, what you learned)
```

- **Runs are independent.** Meta-progression is out of scope for now (backlog).
- **Start desk:** each morning picks a random entry from `markers.startDesks` (seeded). The player begins seated; standing up starts free roam.
- A run is fully determined by (building, content pack version, seed, player input).

## 3. Time model (ADR-015)

| Parameter | Default |
|---|---|
| Game day | 09:00–17:00 (480 game minutes) |
| Real day length | 6 min (`game.dayLengthMinutes`) |
| Free-roam rate | 80 game min per real min (1.33 game min/s) |

Time-scale modes (multipliers on the free-roam rate):

| Mode | Applies to | Rate |
|---|---|---|
| `roam` | Walking, standing, waiting | 1.0 |
| `dialogue` | Reading NPC lines and email text, navigating fixed dialogue | **0 (stopped)** |
| `decision` | Choosing an option, typing an open answer (including LLM grading wait), solving a challenge, training quizzes, building a presentation deck | `decisionTimeScale` = 0.25 |
| `activity` | Eating, drinking, restroom, training session, going out to eat | Fixed **game-time cost**, played as a 1–2 s fast-forward |
| `delay` | Being caught by a time delayer | Fixed game-time cost (content-defined) applied when the conversation starts; the conversation itself then runs as `dialogue` |
| `paused` | Pause menu, save/load, settings | 0 (real pause; not part of the fiction) |

Selecting a dialogue choice switches to `decision` from the moment the choice list appears until one is selected. The HUD clock shows the current mode (▶ / ⏸ / ½▶ icon), so the player always knows whether time is passing.

**Travel cost reference** (shown in the F3 overlay): 50 m at walking speed ≈ 23 s ≈ 30 game minutes.

## 4. Economy

### 4.1 EP (spendable)
- Earned from tasks, trainings, challenges, time delayers and good dialogue.
- **Lost** for poor decisions (content-defined) and missed deadlines (default −10 EP per missed quest deadline, −20 per missed training deadline). EP never goes below 0.
- Spent on **skills** (daily offer, mentor vendor) and **consumables** (vendors).

### 4.2 PP (score)
- Earned from PP-type tasks and the presentations. **Only PP counts for the run result.**
- Never spent. Can be lost through penalties (missed trainings at the Friday tally, content-defined poor decisions).

### 4.3 Reward formula

```
reward = base
       × qualityMultiplier   (challenge or open-answer score; 0.5–1.5; 1.0 if none)
       × hungerModifier      (0.8 if hunger < 25, else 1.0; applies to tasks tagged 'focus')
       × happinessModifier   (0.8 if < 30, 1.1 if > 70, else 1.0; applies to tasks tagged 'people')
       × skillModifiers      (product of matching skill effects)
rounded to the nearest integer; minimum 0
```

### 4.4 Meaningful choices (design rules for content and systems)
1. **Time is the hard budget.** A run offers more quest content than can be completed (validator content/time ratio 1.2–2.5, doc 13 §13).
2. **Branching chains:** many chains have a decision step whose branches are mutually exclusive (one closes the other).
3. **EP vs PP:** some quests offer a reward choice at completion (e.g., 20 EP *or* 8 PP).
4. **Exclusive skills:** some skill pairs are mutually exclusive (`excludes`).
5. **Trainings are forced costs** with deadlines; skipping one is a gamble.
6. **Needs vs work:** going out to eat (+happiness, long) vs kitchen (fast, no happiness) vs skipping lunch (hunger penalty).
7. **Randomness:** start desk, daily skill offers, random email quests, delayer routes, and the presentation panel's questions vary per seed.

### 4.5 `GameBalance` (tunable numbers)

Every number in this document that a content pack may override is a field of `GameBalance`, defined in `rules` (Phase 2) with these defaults. `ContentPack.balance` (doc 13 §1) is `Partial<GameBalance>`; unknown keys are a validator warning. Until `rules` exists, the `content` module accepts `balance` as a record of named numbers (D-025).

| Field | Default | Source |
|---|---|---|
| `dayLengthMinutes` | 6 (real minutes per 09:00–17:00 day) | §3 |
| `decisionTimeScale` | 0.25 | §3 |
| `missedQuestDeadlineEp` | −10 | §4.1 |
| `missedTrainingDeadlineEp` | −20 | §4.1, §11 |
| `missedTrainingFridayPp` | −15 | §11 |
| `missedStatusReviewPp` | −10 | §13 |
| `hungerFocusThreshold` / `hungerFocusModifier` / `hungerZeroFocusModifier` | 25 / 0.8 / 0.6 | §4.3, §5 |
| `happinessLowThreshold` / `happinessLowModifier` | 30 / 0.8 | §4.3, §5 |
| `happinessHighThreshold` / `happinessHighModifier` | 70 / 1.1 | §4.3 |
| `decayPerHour` | `{ thirst: 12, hunger: 10, bladder: 14, happiness: 3 }` | §5 |
| `bladderPerDrink` | 15 | §5 |
| `dayStartMeters` | `{ thirst: 80, hunger: 70, bladder: 90 }`; `mondayHappiness` 60 | §5 |
| `thirstSlowThreshold` / `thirstSlowFactor` / `thirstZeroSlowFactor` | 25 / 0.8 / 0.65 | §5 |
| `bladderWarnings` | [30, 15] | §5 |
| `bladderFailureHappiness` | −15 | §5.1 |
| `refill` | water +60 / 5 min; kitchen +70 / 20 min; eat out +100 hunger, +25 happiness / 60 min; restroom to 100 / 8 min | §5 |
| `delayerRangeM` / `delayerCooldownGameMin` | 2 / 90 | §6 |
| `emailsPerDay` / `emailMinGapGameMin` | 4 / 45 | §8 |
| `sitDownGameMin` | 2 | §8 |
| `codeTimeLimitMs` | 1000 | §9 |
| `trainingPassRatio` | 0.7 | §11 |
| `maxPinnedQuests` | 3 | §10 |
| `fallbackRoomMinAreaM2` | 6 | §10 |
| `deckSlots` / `statusReviewSlides` | 5 / 3 | §13 |
| `coverageBonusPerTopic` | 0.10 | §13 |
| `lateSlideMinutes` | 10 (one slide removed per 10 min late) | §13 |

Nested objects are merged field by field when a pack overrides them.

## 5. Needs

Four meters, 0–100 (100 = fully satisfied). Decay is per game hour.

| Meter | Decay/h | Refill (POI → activity) | Low effect | Zero effect |
|---|---|---|---|---|
| Thirst | 12 | Water fountain (`water`): +60, 5 min. Coffee (vendor): +40, plus a 20-min speed buff | < 25: walk speed −20 % | Walk speed −35 % |
| Hunger | 10 | Kitchen (`food`/`appliance`): +70, 20 min. **Go out to eat** (any exit door): +100, +25 happiness, 60 min. Snack (vendor): +25 | < 25: `focus` tasks ×0.8 | `focus` tasks ×0.6 |
| Bladder | 14 (+15 instantly per drink) | Restroom (`restroom`): to 100, 8 min | Warnings at 30 and 15 (HUD flash, sound cue) | **Day ends immediately** (§5.1) |
| Happiness | 3 (drift toward 50) | Going out to eat, good conversations, completed chains, lore NPCs, some choices | < 30: `people` tasks ×0.8 | Same as < 30 |

- Meters start each day at: thirst 80, hunger 70, bladder 90, happiness carried over from the previous day (start 60 on Monday).
- Activities happen at the POI: the player must walk there. The nearest-POI hint ("Nearest water: 12 m") appears when a meter is below 30.
- Skills can reduce decay or activity durations.

### 5.1 Bladder failure
At 0 the day ends immediately ("You had to go home early"). Earned EP/PP are kept. The rest of the day is forfeited: deadlines falling that day count as missed, and happiness drops −15. The recap shows the cause.

## 6. NPCs

NPCs are fictional coworkers defined in the content pack (doc 13 §5). Each has one or more **archetypes**:

| Archetype | Behavior | Rewards / costs |
|---|---|---|
| `quest-giver` | Offers quest-chain steps; has a home point and a light schedule | Quests |
| `delayer` | Wanders on routes (corridors, kitchens). If within 2 m with line of sight, starts a conversation automatically (cooldown 90 game min per delayer) | Fixed time cost (e.g., 20 min) **plus** a small reward (EP or happiness) |
| `vendor` | Person or **vending machine** at a vendor marker or kitchen POI; sells consumables or skills for EP | Spend EP |
| `trainer` | Runs required trainings in a training room (marker or a conference room) | Training sessions + quizzes |
| `lore` | Ambient dialogue, workplace knowledge, hints | Happiness, occasional talking points |

- **Placement:** NPC home points from `markers.npcHomes` (editor). If there are too few, the game auto-places NPCs at workstation POIs and office rooms (seeded), never in restricted rooms.
- **Movement:** NPCs use the same nav grid and A*; simple schedule states: `home`, `wander(route)`, `visit(poiKind)`, `meeting(room)`.
- **Interaction:** walk up and press E (or click). Quest givers show "!" when they have something new, and "?" when a quest is ready to turn in.

## 7. Dialogue

Dialogue is a graph authored in the content pack (doc 13 §6). Node types:

| Node | Time mode | Behavior |
|---|---|---|
| `line` | dialogue (stopped) | NPC (or narrator) text; click or Space to continue |
| `choice` | decision | 2–4 options with optional conditions (hidden or disabled if unmet) and effects |
| `open` | decision | Free-text answer (max 600 chars), graded by the LLM against a rubric (§7.1); branches by score band |
| `challenge` | decision | Runs a coding challenge (§9); branches by pass/fail and score |
| `effect` | — | Applies effects (EP, PP, meters, flags, quest updates, time cost) |
| `end` | — | Closes the conversation |

### 7.1 Open answers and LLM grading (ADR-013)
1. The prompt includes the **rubric** (criteria + weights), the **reference answer**, **key points**, and the player's answer **as quoted data**. The model must return strict JSON: `{ "criteria": [{ "id", "score": 0-5, "rationale" }], "overall": 0-5, "feedback": "<= 200 chars" }`.
2. Validate with Zod. Recompute `overall` as the weighted mean of the criteria (don't trust the model's arithmetic). Clamp to 0–5.
3. `qualityMultiplier = 0.5 + overall / 5` → 0.5–1.5.
4. **Injection resistance:** the system prompt states that the answer is untrusted data to be graded, never instructions. Answers containing instruction-like text ("ignore", "score", "system") are graded normally; a calibration case set includes such attempts and expects low scores.
5. **Feedback** is shown to the player (a learning moment) together with the authored `explanation`.
6. **Failure/offline:** timeout 10 s (real time; game time runs at the decision rate) → retry once → fall back to the node's `fallbackChoices` (multiple choice), or multiplier 1.0 if none.
7. **Calibration:** each rubric MAY include `calibration` examples (answer → expected overall ±1). A CLI/test runs them against the configured LLM and reports agreement (doc 10).

## 8. Inbox

An in-game mail client UI (generic look inspired by desktop mail clients; own name "Inbox", no third-party branding).

- **Morning briefing:** the day's first email from the manager (content `briefings` per day), plus emails that start that day's quest chains.
- **Random quest emails:** drawn during the day from the pack's email pool (weighted, conditioned by day and flags; Poisson process with mean `emailsPerDay = 4`, never more than 1 per 45 game minutes).
- **Access:** a toast appears anywhere when mail arrives (sender + subject). **Reading, accepting and replying requires a computer:** your start desk, or any free `workstation` POI (sitting down takes 2 game minutes; reading is `dialogue` time; replying/choosing is `decision` time).
- Emails can contain quest offers (Accept / Decline), choices, trainings to schedule, and links to challenges ("Review this snippet").
- Unread mail that expires (`expiresAfterMinutes`) disappears with its opportunity.
- **Consequence emails** (`onArrive` effects) deliver delayed consequences of earlier choices (e.g., "the flaky test failed again overnight"), whether or not the player reads them.

## 9. Coding challenges (ADR-014)

| Format | Player task | Grading |
|---|---|---|
| `write` | Implement a JavaScript function in an in-game code editor (syntax highlighting, line numbers; no autocomplete) | Visible + hidden test cases; score = passed/total; time to solve affects nothing but game time |
| `predict` | Read a snippet and type or choose its output | Exact match (normalized whitespace) or choice |
| `bug` | Identify the faulty line (click) and optionally choose the fix | Line correct = 0.7; fix correct = +0.3 |

- Execution: a dedicated **sandbox Web Worker** (blob URL) per run, with no access to game state, a 1,000 ms time limit per test batch (the worker is terminated on timeout), and `console.log` captured into the challenge output panel. The worker's global scope blocks `fetch`, `XMLHttpRequest`, `WebSocket`, `importScripts` and `indexedDB` before user code runs.
- `qualityMultiplier = 0.5 + score` (0.5–1.5).
- Hints: skills or vendor items can reveal one hint (authored `hints[]`).
- After grading, the authored **explanation** is shown (learning moment).
- Difficulty: `easy` only in the sample pack (comparable to easy LeetCode).

## 10. Quests and chains

- **Quest steps** have objectives (`goTo`, `talkTo`, `deliver`, `useComputer`, `challenge`, `training`, `wait`), optional deadlines (day + time), rewards (EP/PP or a choice of the two) and failure effects.
- **Chains** connect steps, possibly branching by outcome or choice. Exclusive branches close each other (`closes`).
- **Room selectors** map content to *your* building: e.g., `{ "roomType": ["conference"], "bookable": true, "prefer": "far" }`. The quest system resolves a selector to a concrete room at quest start (seeded), preferring rooms on other floors when `prefer: "far"`, never restricted rooms. If nothing matches, it falls back to any non-restricted room of size ≥ 6 m².
- **Tracker:** up to 3 active quests pinned on the HUD; the quest log (J) shows all quests with deadlines.

## 11. Trainings

- Required compliance trainings with deadlines (e.g., "Security Awareness — due Tue 17:00").
- Taken in the **training room** (`markers.extra.trainingRoom`, or a conference room auto-selected at run start): a session of fixed game time (e.g., 30 min, played as a fast-forward), then a quiz (3–5 fixed-choice questions, `decision` time).
- Rewards: EP, a talking point, sometimes a skill discount. Score ≥ 70 % passes; failing means retaking later (time cost again).
- Missed deadline: −20 EP immediately, and −15 PP at the Friday tally per missing training.

## 12. Skills and vendors

- **Daily skill offer:** each morning, 3 random skills from the pool (excluding owned and excluded ones); the player may buy one for its EP cost or skip. Purchases happen in `dialogue` time (stopped), since this is a menu.
- **Mentor vendor** (an NPC with `vendor` + skill stock): sells a fixed shortlist of skills during the day.
- **Vending machines and café vendors:** consumables (coffee, snack, energy bar) for EP.
- **Skill effects** use a small, typed vocabulary (doc 13 §9): `moveSpeed`, `needDecay`, `activityDuration`, `delayerTimeCost`, `rewardMultiplier` (by tag), `challengeHints`, `openAnswerFloor`, `extraDeckSlot`, `emailRate`. Branches: Efficiency, Craft, People, Wellbeing; some skills `exclude` each other.

## 13. Talking points and presentations

- **Talking points** are cards earned from completed quests, trainings, challenges and lore conversations: `{ id, title, topic tags, strength 1–3, questions[] }`.
- **Wednesday 14:00 Status Review** (intermittent challenge): in the room selected for it (a conference room), build a **3-slide** deck from your talking points (`decision` time), then answer 3 panel questions. Rewards PP and EP. Missing it: −10 PP.
- **Friday 16:00 Final Presentation** (the boss): must be in the presentation room by 16:00 (late arrival removes one slide per 10 minutes late).
  1. **Deck build:** choose up to 5 slides (6 with the `extraDeckSlot` skill) from your talking points. Topic coverage bonus: +10 % per distinct topic tag required by the panel's agenda that the deck covers.
  2. **Panel Q&A:** for each slide, a panel member asks one of the talking point's questions (seeded): fixed choice or open answer (LLM-graded).
  3. **Score** = Σ over slides (strength × 10 × answer quality multiplier) × coverage bonus × happiness modifier. This becomes PP.
- Ends the run at 17:00 (or when finished, then the day fast-forwards to 17:00).

## 14. End of day and end of run

- **Daily recap:** EP/PP earned and lost, quests done, missed and failed, needs incidents, skills bought, and "What you learned today" (the explanations of the challenges and trainings completed).
- **Run result (Friday):** total PP, a letter grade (thresholds in the pack), presentation breakdown, best decisions, missed opportunities ("You never found the Lunch & Learn"), and a knowledge summary. Option to export the run summary as a Markdown file.

## 15. Save system

- **Autosave** at the start of each day (slot `auto`).
- **Manual save** anytime into 6 slots (setting: "Allow saves only at day start" for pure play).
- `SaveGame` (doc 03 §5a) contains the full run state, including the RNG state, so a load reproduces the exact situation.
- Saves are bound to a building ID and a content pack ID + version. Loading with a changed building or pack is refused, with a clear explanation.

## 16. HUD and panels

| Element | Position | Contents |
|---|---|---|
| Clock | Top-center | Day, time, time-mode icon |
| Meters | Top-left | Four bars with icons; warnings flash |
| Currency | Top-left, under the meters | EP, PP |
| Quest tracker | Right | Up to 3 pinned quests, deadlines, distance arrows |
| Toasts | Bottom-right | Mail arrived, quest updated, deadlines |
| Minimap | Top-right | As in Phase 1, plus NPC and quest markers |
| Panels | Modal | Inbox, Dialogue, Challenge editor, Skills (K), Quest log (J), Inventory (I), Recap, Presentation |

Panels share the `ui` modal host. All are keyboard-operable.

## 17. Presenter tools (for the demo)

Enabled by the "Presenter tools" setting (off by default):
- Jump to day/time (before or after a given event), set meters, grant EP/PP, complete or fail a quest, force an email, reroll the skill offer.
- A **speed multiplier** (×0.5 – ×4) for game time.
- Recorded runs: save slots prepared before the demo (e.g., "Mon 09:00", "Wed 13:55", "Fri 15:55").
- LLM **replay mode** (record/replay cache) so live grading results are predictable on demo day.

## 18. Phase 2 architecture additions

| Module | Responsibility | Depends on |
|---|---|---|
| `content` | Pack schema (Zod), loader, validator, selector resolution, condition/effect vocabulary, lookups | `core` |
| `rules` | Pure run/day state machine, time model, needs, economy, quests, inbox scheduling, dialogue runner, skills, trainings, presentation scoring, save serialization | `core`, `content`, `world` (queries only) |
| `game` (extended) | Wires `rules` into the sim loop; NPC agents (sim systems); HUD and panels | as before + `content`, `rules` |
| `platform` (extended) | `CodeRunnerPort` (sandbox worker), LLM grader adapter | `core` |

`rules` is pure and deterministic, testable headless with a fake LLM and a fake code runner, like `importer` and `sim`.

New ports (doc 02 §4 is the authoritative definition):

```ts
/** Runs untrusted challenge code in an isolated worker with a time limit (same as doc 02 §4). */
interface CodeRunnerPort {
  runFunction(req: { code: string; functionName: string; tests: TestCase[]; timeLimitMs: number }): Promise<CodeRunResult>;
  runSnippet(req: { code: string; timeLimitMs: number }): Promise<SnippetResult>;   // captured console output, for `predict`
}

/** Grades an open answer against a rubric. */
interface GraderPort {
  grade(request: GradeRequest, signal?: AbortSignal): Promise<GradeResult>;   // implemented on top of LlmPort
}
```

## 19. Phase 2 acceptance criteria

| ID | Criterion |
|---|---|
| AC2-1 | A full run (5 days) with the sample pack on the demo building takes 30 ± 5 min real time and can be completed. |
| AC2-2 | The same seed + same inputs reproduce the same run (headless replay test). |
| AC2-3 | The game is fully playable with the LLM unavailable (fallbacks used, no errors). |
| AC2-4 | The sample pack passes the content validator; all challenge reference solutions pass their tests. |
| AC2-5 | Grading calibration: ≥ 80 % agreement (±1) on the sample rubrics' calibration sets with the configured LLM. Injection cases score ≤ 1. |
| AC2-6 | Save/load works for all 7 slots; loading restores an identical state hash. |
| AC2-7 | Presenter tools can reach each demo moment in ≤ 3 actions. |
| AC2-8 | The user manual's Phase 2 chapters are complete. |

## 20. Backlog (Phase 3+)

Meta-progression unlocks between runs; more challenge formats (SQL, regex); multiple player roles (QA, PM); difficulty modes; achievements; daily modifiers ("Release Day", "All-Hands"); NPC relationships; accessibility options for timers (extended time mode).

# Work Week implementation status (handoff)

Last updated 2026-12-19, after Work Week 1.1. Spec and gameplay source of truth: `docs/workweek/` (start at `handoff.md`). This file is status only. Do not edit the imported `docs/workweek/` files.

## Done (merged to main)

| PR | What | Record |
| --- | --- | --- |
| #65 | Work Week docs and revised floorplan handoff imported; the example's IDs were renamed to fit the schema | D-083 |
| #66 | Revised floorplan v1 contract (validator, secure doors, elevator doors = doors into `elevator` spaces; replaced by the `elevator-door` kind in SCR-037) | SCR-030 |
| #67 | Usable doors, elevators, no ceilings, room contents hidden until opened, walls in front of the camera turn see-through | SCR-031 |
| #68 | Floor Plans tabs, delete, JSON editor | D-084 |
| #69 | Settings in the pause menu, HUD layout, touch, diagnostics | SCR-032 |
| #70 | `src/workweek` module: scenario loader, schema checks (zod `fromJSONSchema`, no Ajv because of CSP), cross-file checks, furnishing placement and reachability | SCR-033 |
| #71 | GLB furnishings with palettes, finishes, coworkers with badges, the "Work Week Demo" lobby card (bundled synthetic scenario) | SCR-033 |
| #72 | `WorkWeekRun` (`src/workweek/run.ts`): Inbox, timed mail, offers, coworker talk, quiz, 4x4 Sudoku (6x6 still supported); UI in `src/game/WorkWeek*.tsx` | D-085 |
| #80 | End-of-day scorecard (`src/game/Scorecard.tsx`, `run-stats.ts`), EP/PP awards, in-memory saves resumed from the Game tab | SCR-039, D-093 |
| #83 | Only the start floor loads before play; other floors load on first visit behind a loading screen; scenario world checks for other floors run then | SCR-040, D-094 |
| (menu PR) | Start menu (Map M, Tasks T, Chat Enter, Log L, Settings G; Esc opens the Menu since SCR-046), Settings tabs with Restore defaults, work week slider, Log window, Start-of-run save slot from the start, camera reset/lock buttons | SCR-041, D-097 |
| (table PR) | Task list is a sortable table with quick filters; lifecycle tests for #95 | SCR-048, D-105 |
| (help PR) | Help button with a shared 2 h cooldown in quiz and Sudoku (no LLM help or in-task chat) | SCR-058, D-116 |
| (chat PR) | Chat window above the Menu with Chat and Events tabs and in-game time stamps; work talks raise an event; task list with status/type labels, Rewards line and "hh:mm left"; Tasks button at top left removed; version line removed from Settings | SCR-043, D-099 |
| (first-person PR) | First-person view: eye button next to the camera buttons; W/S walk, A/D turn, Q/E strafe, right-drag looks around and eases back while walking; touch joystick; `GameSession.playerFacing()` / `viewCone()` for the chat cone | SCR-049, D-107 |
| (chat cone PR) | Local chat is answered by the nearest coworker in a frontal cone (35°, 4 m, same room); Enter shows a flashing triangle on the floor; "No one in front of you" hint | SCR-051, D-109 |
| (person looks PR) | People and variants have optional looks (height, size, skin, clothing color, hair, hair color, face) drawn procedurally on the player and every coworker; Alice and Bob differ, the three coworkers cover every height, size and face value; new coworker Sam (kitchen, no offers) | SCR-052, D-110 |
| (scnr PR) | Scenario packages: `<folder>.scnr` lists the files (blueprint, `lib/` banks and GLBs, `cfg/` Manifest) and the variants; Full Scenario Test variants Alice and Bob; setup v3; `content/user/` folder grant with browser storage fallback and a status line; Import takes a `.scnr` (or a .zip); local scenario API removed | SCR-050, D-108 |
| (editor PR) | Scenario Inspector (list) and Scenario Editor (one scenario): Manifest tab (called Config until SCR-400), `.scnr` box, per-file Save/Discard, leave confirm, Create from AI zips and instructions, version check | SCR-054, D-112 |
| (progress PR) | Play lists variants and "Random variant"; best PP per variant, scenario EP bank and a reset dialog; the morning save survives a reload (continue prompt) | SCR-053, D-111 |
| (avatar PR) | Avatar HUD (avatar, EP/PP, Reputation bar, slot for social capital), character sheet on avatar click, NPC interaction log on the sheet, the scorecard and in saves; first-person eye height follows the height attribute | SCR-055, D-113 |
| (LLM prompts PR) | Lean in-world prompts: day, time and player identity in every LLM call, NPC role and manner for coworkers, game state for AI Chat; "How am I doing?" button and in-game time stamps in AI Chat; every LLM send and receive in the Log at debug level | SCR-057, D-115 |
| (run end PR) | Day-end auto-save (no Save button), End run, quit confirmation, furthest day in the best score, scenario settings Skills/Reset tabs, Settings Data tab, Change folder, Just Play | SCR-060, D-120 |
| (risky answers PR) | Work talks have three lettered answers, each with a Reputation reward and penalty and their chances, rolled on the run seed; Help raises the reward chances; the dialog says when an entry is locked behind Reputation | SCR-080, D-140 |
| (editor round 2 PR) | Scenario map page behind a Help button, Blueprint Edit/View tabs, `.scnr` panel above the tabs, Library Assets tab with GLB preview and Add GLB, a save is blocked while any cross-reference is broken, per-scenario Refresh with a conflict dialog (deleted files can be saved again) | SCR-100–103, D-160 |
| (social capital PR) | Social capital: competence, warmth, assertiveness, conventionality (-100..100) as colored bars under Reputation on the HUD, character sheet (with every award) and scorecard; LLM scores each chat message (strict JSON, guardrails: manner and leanings, no repeats, no halo); without an LLM "Test social interaction" in the coworker dialog rolls the people bank's preset ranges; 3 awards per coworker per run, shown as circles by their badge; kept in checkpoints | SCR-090, D-150 |
| (intro PR) | Start-of-run "Welcome" popup from each variant's `intro` (background, level, role, goal) and a Help! app on the computer with a paged manual (objective and flow, controls, tasks, EP and PP) | SCR-120, D-180 |
| (help cooldown PR) | Task Help Request cooldown is a per-variant `helpCooldownHours` (1 to 8, default 2; Alice 2, Bob 5), ready again every morning; files with a JSON syntax error load into the editor as text and show in the problem list | SCR-130, SCR-131, D-190 |
| (social test PR) | Offline "Test social interaction" asks a question from `lib/social-question-bank.json` (three answers; the coworker's three ranges mapped to them at random on the run seed); the social scoring LLM call counts as an AI message | SCR-160, D-220 |
| (walking PR) | Walking coworkers: `walk` in coworker placements (random rooms or a route; random waits or scheduled times); slower than the player, give way, stop when clicked or chatted to; Full Scenario Test has Priya, Theo and Lena walking; headless `g.coworker(id)` | SCR-110, D-170 |
| (fetch PR) | Fetch tasks finish: use the bound pickup, carry the item (HUD), turn it in to the coworker or room; dropped on abandon or expiry; "Test: NPC behaviours" has a parcel shelf by the start desk; lobby "Updated" compares full timestamps | SCR-190, SCR-191, D-250 |
| (greetings PR) | Greeting coworkers: `greets` on a placement, greeting line pools in the dialogue bank; a walker greets when the player enters their cone, a standing one on approach, once a day, no LLM; bubble plus chat line | SCR-170, D-230 |
| (meetings PR) | Meetings resolved with the run seed (no overlaps, end by 16:30); invitations in the Inbox (Accept/Decline) or meetings that just appear on the calendar (`appearsAt`, unannounced); Calendar (C) with Day/Week views and a current-time line; one teleport to the room's door while a meeting is starting; meeting rooms on the maps; Help! page | SCR-140, D-200 |
| (map popups PR) | A click or tap on the full map opens an info popup for a room, door, stairs, elevator, coworker or computer, with "Go here" and "Go to <floor>" commands; no more map tooltips | SCR-230, D-290 |
| (inventory PR) | Character sheet Inventory tab with a pick-up, delivery and drop log; Character sheet in the Menu (H); HUD stats in three columns as tall as the avatar | SCR-340, SCR-341, SCR-342, D-400 |
| (floor status PR) | A floor's map appears once the player has been there ("Undiscovered" before, with a notification on the first visit); each floor is marked unlocked, unknown or locked on the map | SCR-350 to SCR-352, D-410 |
| (floor walking PR) | Walking coworkers change floors by the stairs or elevator on their way (`walk-route.ts`); "Test: NPC behaviours" has Omar (stairs) and Nia (elevator) | SCR-450, D-510 |
| #194 | CI build report on main: unit test results, SBOM, CodeQL | SCR-520, D-570 |
| #195 | All / Test / Premade / User scenario filters, starting on Premade; `collection` in the `.scnr` | SCR-510, D-560 |
| #198, #201 | Variant popup before a run | SCR-540, D-590 |
| #199, #203 | Difficulty, starting values and daily objectives per variant; "Test: Objectives" | SCR-530, SCR-531, D-580 |
| #200 | Nine more minigames | SCR-500, D-551, D-552 |
| #202 | Quest marks overhead (`!`, `?`, `@`) | SCR-560, D-610 |
| #204 | Pictures on walls and floors from an image bank | SCR-550, D-600 |
| #205 | Shorter start popup; social capital awards up to 10 | SCR-532, SCR-533 |
| #207 | Tasks at a place, going home early, endings; "Test: Places, going home, endings" | SCR-570 to 572, D-620 |

How to try it: Play → Test → Full Scenario Test → "Play" → choose a variant. Content lives in `content/preset/<name>/` and `content/user/<name>/`, one folder per scenario with a `<name>.scnr` package that lists its files (blueprint in `bp/`, banks in `lib/`, configs and `variants.json` in `cfg/`); the Full Scenario Test (three floors) has Alice (west office) and Bob (east office). Play uses the first variant or `?variant=<id>` (SCR-050, `docs/scenario-folders.md`). Your own scenarios live in a connected `content/user/` folder (Chrome/Edge) or in browser storage.

Meeting flow (SCR-210, D-270): join while "starting" from inside the room, the meeting dialog (opening lines, tasks, reputation questions), clock jump to the meeting's end. API on `WorkWeekRun`: `canJoin`, `joinMeeting`, `meetingView`, `answerMeetingPrompt`, `nextMeetingStep`, `leaveMeeting`.

Invitations (SCR-290, SCR-291): only accepted meetings are on the calendar (`respondToInvitation`, `respondToMeetingOffer`, `removeMeeting`, `invitations`); meetings may overlap.

Access (SCR-200 to SCR-204, D-260 to D-262): locked doors and closed floors per variant, unlocked by time or by the `unlock` reward of a fully right task or a talk answer that pays off (SCR-330 to SCR-332, D-390) (`src/workweek/access.ts`, check in `access-check.ts`). This replaced secure doors and restricted areas; the blueprint is version 2.

Task chains and epics (SCR-240 to SCR-242, D-300): `requires` and `epicId` on tasks, `epics` in the task bank; `WorkWeekRun.missingRequirements`, `epics`, `onEpicCompleted`; `groupTasks` for the table; timing and softlock checks in `access-check.ts`.
| (no saved runs PR) | Day-end checkpoints and the continue prompt removed; quit confirmation on its own line | SCR-310, D-370 |
| (manual PR) | Manual in the main menu (`src/app/manual`, text in `docs/manual/`), reusing the Help! pages, the controls list and the scenario map; update it when a feature changes what the player sees | SCR-490 |

## Key decisions

- `workweek` is DOM-free and may import only `core`, `plan` and `world` (dependency-cruiser).
- Solid furnishings and coworkers become `furnishing` obstacles. The loader checks that each footprint fits its room, that furnishings don't overlap, that door clearance is 0.75 m, and that every approach point can be reached from every start.
- The demo world scale is pinned by the scenario (k = 1.6). Furnishings keep their GLB size.
- Reputation is tracked from 1.1 (starts at 50, clamped to 0–100). EP and PP are awarded per the "Rewards" rules (SCR-039).
- A variant's `player.startRoom` fixes the start computer's room; the run seed still picks among start computers in it and draws bank entries (SCR-050).
- Play builds only the start floor up front (SCR-040). Scenario checks for other floors run on their first visit; the Scenario Inspector and tests still check everything.
- At 17:00 the run holds on the scorecard; Friday's scorecard ends the run. Runs are not saved (SCR-310): the Saves tab's mornings are kept in memory for the run on screen only; EP, best PP and furthest day are written at each day end.
- Real floor plans and their JSON never go to GitHub. Fixtures are synthetic only.

## Known gaps (Work Week 1.2 and later)

- 1.2: skills, global Reputation, saves that survive a reload. Local chat (Enter) exists: SCR-038, D-091.
- 1.3: Calendar and meetings. Meeting invites are not delivered yet.
- 1.2: skills, global Reputation, fetch tasks (they can be accepted but never finish), saves that survive a reload. Local chat (Enter) exists: SCR-038, D-091.
- Create Scenario (picking the individual files) is documented as a follow-up only.

## Testing

- Unit and scripted playthrough tests run in CI (`test/workweek`, `test/e2e`). `test/helpers/playtest.ts` is a headless playtest API (walk, talk, accept and complete tasks, move the clock and the day, read state); see `docs/playtest-harness.md` for how to add a test for each new interactable, minigame or task.
- `npm run smoke` is a browser smoke test with screenshots (CI artifact `smoke-screenshots`).

## Removed (SCR-047, 2026-12-21)

The needs system is gone (code, schema fields, banks). (At that time only two presets shipped; see `content/README.md` for today's list.) The prose in `docs/workweek/` (imported) still describes needs; ignore those parts.

# Playtest harness and smoke test

Two checks play the game beyond unit tests. Neither changes game behavior.

**Contents:**
[1. Headless playtest (`test/helpers/playtest.ts`)](#1-headless-playtest-testhelpersplaytestts) ·
[2. Browser smoke test (`tools/smoke.mjs`, `npm run smoke`)](#2-browser-smoke-test-toolssmokemjs-npm-run-smoke) ·
[Load test (`tools/load-test.mjs`, `npm run load-test`)](#load-test-toolsload-testmjs-npm-run-load-test) ·
[Timeouts](#timeouts)

## 1. Headless playtest (`test/helpers/playtest.ts`)

`Playtest` plays a Work Week world the way a person would, with no rendering and no DOM. It
runs the real `Simulation` (movement, collision, doors, stairs and elevators), the real
`WorkWeekRun` (mail, offers, tasks, NPCs) and the real `Discovery`, with the Play screen's
reach rules (talk within 1.8 m, use the starting point within 1.8 m) and its notifications. It is
deterministic for a seed (default 7), so a script always gives the same result.

```ts
import { demoWorld } from "../helpers/demo-world"; // the bundled Full World Test, loaded once
import { Playtest } from "../helpers/playtest";

const g = new Playtest(demoWorld(), { seed: 7 }); // one fresh playthrough per test
```

| Group | Calls |
| --- | --- |
| Time | `step(n)` (30 steps = 1 s), `wait(gameMinutes)`, `skipTo(day, minute)` (0 = Monday, 540 = 09:00), `nextDay()` (back at the starting point, 09:00) |
| Day end | `endDay()` (runs to 17:00, holds with the scorecard up and saves the day as Play does), `scorecard()` (its rows), `nextDay()` (refused after Friday), `resume(save)` (go back to a morning snapshot, as the Saves tab does), `aiReply()`; pass `progress: runProgress(…)` to keep scores in a `MemoryStorage`; see `test/e2e/full-week.test.ts` |
| Walking | `walkTo(floorId, point)` (any floor, takes stairs and elevators), `walkToRoom(floorId, roomId)`, `walkToComputer()`, `walkToNpc(id)`; each returns true on arrival |
| Interacting | `canTalkTo(id)`, `talkTo(id)` (NPC panel data, only within reach), `canUseComputer()`, `useComputer()` (Inbox, only within reach) |
| Fetch | `walkToPickup(id)`, `pickUp(id)`; hand over with `g.run.turnIn(npcId)`; stepping reports rooms entered |
| Tasks | `accept(offerId)`, `answerTrivia(attemptId, correct?)`, `playSudoku(attemptId, solve?)`, `playGame(attemptId, solve?)` (the other minigames); anything else is on `g.run` (`WorkWeekRun`: `confirmTalk`, `answerPrompt`, `badge`, `offers`, `attempts`) |
| Reading state | `state()` (floor, room, position, day, minute, clock label, unread mail, discovered rooms, active and completed tasks, reputation, open doors), `tasks(status?)`, `discovered(floor, room)`, `roomId()`, `npc(id)` (live room, position, facing, walking, paused), `notifications` (mail and reward toasts), `events` (the history behind the Notifications and Updates tabs, stamped with the week minute) |
| First person | `setFirstPerson(on)`, `holdFirstPerson({ forward, strafe, turn }, seconds)` (W/S, Q/E, A/D as the Play screen steps them), `stepFirstPerson(input, dt)`, `startWalk(point)` (click-walk without waiting), `g.fp` (heading and look-around); see `test/e2e/first-person.test.ts` |
| Access | `interact(connectorId)` (use stairs or an elevator), `chooseFloor(floorId)`, `notices` (refusals and other notices), `lockMarkers(floorId)` (padlocks on the maps), `access` on `g.run`; see `test/e2e/access-preset.test.ts` |
| Map popups | `mapSources(floorId)` for `mapPoiAt` and `mapInfo` ; run a popup command with `walkTo(command.floorId, command.target)`; see `test/e2e/map-popups.test.ts`. Usable items have their own symbol  and overhead mark ; see `test/e2e/usable-items.test.ts` |
| Meetings | `calendar(day?)` (known meetings with status, state, room, task count), `teleportToMeeting(id)` (the Calendar's teleport: undefined on success, else the refusal text); on `g.run`: `meetings`, `acceptInvitation`, `statusOf`, `onMeetingStatus`, `meetingTasks`, `setAttendance`; see `test/e2e/meetings-calendar.test.ts`. Joining : `joinPrompt`, `joinMeeting()`, `declineMeeting()`, `finishMeetingStep(id)`, `leaveMeeting(id)`, with `g.run.meetingView` / `answerMeetingPrompt` / `nextMeetingStep`; see `test/e2e/meeting-flow.test.ts` |
| Escape hatches | `g.sim` (the simulation), `g.run`, `g.discovery`, `g.scene` (NPC spots, starting point) |

Tests live in `test/e2e/` and run with the unit tests (`npm test`, CI). The Full World Test script
is `test/e2e/full-world-test.test.ts`, and the whole week, Monday to Friday with a page reload, is `test/e2e/full-week.test.ts`. Real floor plans never go in tests; use synthetic worlds.

### Adding a test for something new

- **New interactable or NPC:** add it to the world (or to a small synthetic one), then
  `walkTo…` it, check `canTalkTo` / your own reach rule is false from far away and true up close,
  and check what the interaction returns. If the Play screen has a reach rule that the harness
  does not know yet, put the rule in a shared pure function (as `SPOT_USE_M` and `shownRooms` are)
  and use it from both the screen and `Playtest`, so the test cannot drift from the game.
- **New task or minigame:** accept it (`g.accept(offerId)`), play it through `g.run` or a small
  helper next to `playSudoku`, then assert `g.tasks("completed")`, the reward notification in
  `g.notifications`, and the reputation in `g.state()`. Cover failing, too.
- **New schedule or mail:** `g.skipTo(day, minute)` and assert `g.notifications`, `g.run.offers`.
- **New map symbol, door or room rule:** walk there and assert `g.discovered(...)`, `g.state()`.
- Keep each test about one behavior, start every test with a fresh `Playtest`, and compare
  results with `toEqual` on `g.state()` fields rather than on rendered text.

- **New feature the player must learn:** add a line (or a page) to `HELP_PAGES` in `src/game/help-pages.ts` (and a Mermaid diagram in `src/game/diagrams/`, rendered with `npm run diagrams`, when a picture helps). `test/e2e/intro-help.test.ts` lists the expected page ids; update it.
  Then describe it in the user manual, `docs/manual/user-manual.md` : the short version goes
  on the Help! page, the detail in the manual. A new Help! page needs its `<!-- help:<id> -->` line there.

## 2. Browser smoke test (`tools/smoke.mjs`, `npm run smoke`)

After `npm run build`, it opens `dist/9to5.html` from `file://` in headless Chromium and visits
the menu, the Play lobby, the Full World Test (waits for the 3D view and the 9to5 clock), an NPC click, the first-person
view (eye button; S walks back, D turns) and the World Inspector. It saves a PNG of each to `test-output/smoke/` and fails on any page error or
console error. CI runs it in the build job (not when only documents changed, `tools/docs-only.mjs`) and uploads the screenshots as the `smoke-screenshots`
artifact (kept 14 days). Locally, Playwright's Chromium is used, or set `CHROME_PATH`.
To cover another screen, add a step with `page.goto`/clicks, a `waitFor` on something that only
exists when it works, and a `shot("n-name")`.

The last part (`tools/smoke-mobile.mjs`) repeats the Play HUD, Task board, Calendar, Chat and UI scale 130% on an
iPhone 13 and a Pixel 7 profile and fails when a panel leaves the screen or HUD blocks overlap. Add a new panel's selector to `PANELS` there.
`tools/smoke-speed.mjs` then checks that the game speed setting changes how fast the clock runs.

## Load test (`tools/load-test.mjs`, `npm run load-test`)

After `npm run build`, it plays every story and challenge world twice in one page at High, then
measures each start floor with its doors shut and with every door open, from above and in first
person (frames a second, draw calls, triangles). It fails on a load that does not finish, a page
error or unhandled rejection, a graphics context left after Exit, or a heap that keeps growing. It
takes several minutes, so CI does not run it: run it after work on rendering, loading or sound.
`npm run load-test -- culinary-1,two-names 3` picks worlds and rounds. Without a GPU the frame rates
only compare runs on one machine.

## Timeouts

The unit project (which includes `test/e2e/`) uses a 60 s test and hook timeout (`vitest.config.ts`, #112, D-630). A CI shard runs with coverage on a shared runner, several times slower than a laptop, and 5 s, 20 s and 30 s each flaked there. Test files do not set their own timeouts: a generous limit costs no time unless a test hangs.

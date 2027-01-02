# Module map

Start here before working on an issue. Each module has a short guide next to its code
(`src/<module>/README.md`): purpose, public API, allowed imports, data it owns, tests and
gotchas. The spec (`docs/README.md`) is the source of requirements; these guides only say where
things are and what to watch out for. Keep them up to date in the same PR as the code.

**Contents:** [Areas](#areas) · [Which file owns a feature](#which-file-owns-a-feature) ·
[Dependency rules](#dependency-rules) · [Everyday commands](#everyday-commands) ·
[Process reminders](#process-reminders)

## Areas

| Area                | Modules                                                                                                                                                        | Spec                   |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Blueprints          | [`plan`](../../src/plan/README.md), `app/plans`                                                                                                                | blueprint-spec, doc 03 |
| World and rendering | [`world`](../../src/world/README.md), [`render`](../../src/render/README.md), [`game`](../../src/game/README.md)                                               | docs 07, 09            |
| Simulation and week | [`sim`](../../src/sim/README.md), [`workweek`](../../src/workweek/README.md)                                                                                   | docs 04, 05, 08        |
| Shell               | [`core`](../../src/core/README.md), [`ui`](../../src/ui/README.md), [`platform`](../../src/platform/README.md), [`app`](../../src/app/README.md), `tools/`, CI | docs 01, 02, 06        |

## Which file owns a feature

Read the file for the feature you are changing; you rarely need the others.

| Feature                               | Week rules (`workweek/run/`)              | Play session (`game/session/`)       | Play screen (`game/play-screen/`)          |
| ------------------------------------- | ----------------------------------------- | ------------------------------------ | ------------------------------------------ |
| State, events, save and restore       | `state.ts`, `../run.ts`                   | `state.ts`, `types.ts`, `prepare.ts` | `types.ts`, `use-session.ts`, `loading.ts` |
| Mail, clock, days                     | `clock.ts`                                | `day.ts`, `loop.ts`                  | `recap.tsx`                                |
| Tasks, quizzes, object games          | `tasks.ts`, `objects.ts`                  |                                      | `computer.tsx`                             |
| Epics, unlocks, day report            | `epics.ts`                                |                                      | `recap.tsx`                                |
| Meetings and calendar                 | `meetings.ts`                             |                                      |                                            |
| Coworkers, talking, social capital    | `people.ts`, `social.ts`, `reputation.ts` | `walkers.ts`                         | `chat.tsx`                                 |
| Items, places, collectibles, pictures | `items.ts`, `exploration.ts`              | `map.ts`, `use.ts`                   |                                            |
| Perks, help, Challenge misses         | `perks.ts`, `help.ts`                     |                                      |                                            |
| Walking, input, camera                |                                           | `travel.ts`, `input.ts`, `view.ts`   | `overlays.ts` (keys, start menu)           |
| HUD and settings                      |                                           | `loop.ts`                            | `hud.tsx`, `settings.tsx`                  |

| Area                                                      | Files                                                                                                                                                                                                                       |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| World viewer and editor (`app/worlds/viewer/`)            | `draft.tsx` (edits, save, refresh, open tab), `header.tsx`, `tabs.tsx`, `files.tsx` (file tabs), `previews.tsx`, `floor-tab.tsx`, `world-file.tsx`, `export-zip.ts`, `upgrade-offer.tsx` (converter: `workweek/upgrade.ts`) |
| Content checks (`workweek/check/`, run by `check.ts`)     | `setup.ts`, `dialogue.ts` (people, quizzes), `tasks.ts`, `schedule.ts`, `decor.ts` (furnishings, pictures, collectibles), `sound.ts`                                                                                        |
| Renderer (`render/renderer/`, completed by `renderer.ts`) | `state.ts`, `floor.ts`, `doors.ts`, `view.ts` (camera, cutaway), `scenery.ts`                                                                                                                                               |

`WorkWeekRun`, `GameSession` and `ThreeRenderer` are each one object built as a chain of classes,
one per file. A new member goes in the file of its feature and new fields go in `state.ts`. A file
that calls something defined further up the chain declares it `abstract`.

The windows of the week (D-2573):

| Looking for                                            | Go to                                                                |
| ------------------------------------------------------ | -------------------------------------------------------------------- |
| Which window is open, and what opens over what         | `game/layer/WorkWeekLayer.tsx`, `modal.ts`, `hotkeys.ts`             |
| Notifications: when they come, and their words         | `game/layer/use-notifications.ts`, `reward-notices.ts`               |
| NPC badges and quest marks sent to the 3D view         | `game/layer/badges.ts`                                               |
| The day ending by itself or for low Reputation         | `game/layer/use-day-end.ts`                                          |
| The computer's Inbox and Leave Work apps               | `game/layer/apps.tsx`, `game/tasks/InboxApp.tsx`                     |
| A task offer: its card, its button, what it pays       | `game/tasks/OfferCard.tsx`, `offers.ts`                              |
| The task list: table, rows, epics, filters             | `game/tasks/` (`TasksList.tsx` puts them together)                   |
| A timed question: its window, clock and answer buttons | `game/questions/Frame.tsx`, `Asked.tsx`, `roll.tsx` (the slider)     |
| One kind of question                                   | `game/questions/` `Talk`, `Social`, `Quiz` and `MeetingQuestion`     |
| One tab of Settings                                    | `app/settings/<Tab>Section.tsx`; `SettingsForm.tsx` holds the draft  |
| The game's styles                                      | `game/styles/`, one file per window, in the order of `game/game.css` |

A component does not import its own stylesheet: `game/game.css` lists them all, because of two rules
that are equally specific the later one wins.

The interaction panel is `game/dock/` (`Dock.tsx` the frame, `NpcDock.tsx` people,
`ThingDocks.tsx` pictures and finds, `Speech.tsx` the word-by-word line, `stage.ts` the windows
above it); `game/ObjectPanel.tsx` puts an object's games in it. The chat window's pin and fade are
`game/chat-idle.ts`.

Large rule files are folders, one file per subject; import the folder, never a file in it
from outside (D-2711):

| Folder                      | Files                                                               |
| --------------------------- | ------------------------------------------------------------------- |
| `world/geometry/`           | `types`, `rooms`, `doors`, `walls`, `stairs`, `plaques`, `describe` |
| `workweek/package/`         | `formats`, `characters`, `scenarios`, `schema`, `read`, `play`      |
| `workweek/autoplay/`        | `types`, `worth`, `work`, `next`, `perform`, `text`                 |
| `workweek/access-check/`    | `reach`, `timeline`, `softlocks`, `config`, `check`                 |
| `workweek/minigames/rules/` | `shared`, one file per game (`puzzles` holds three), `games`        |
| `workweek/office/`          | `types`, `build`, `checks`, `places`, `windows`                     |
| `app/worlds/progress/`      | `record`, `bank`, `perks`, `marks`, `store`                         |

## Dependency rules

Doc 02 §3, enforced by `npm run boundaries` (`.dependency-cruiser.cjs`): import other modules only
through their `index.ts`; `core`, `plan`, `world`, `sim`, `workweek` are DOM-free. Lint: complexity
≤ 15, ≤ 80 lines per function, every export has a doc comment.

## Everyday commands

| Command                                                  | What                                                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm ci`                                                 | Install (Node ≥ 22; Windows Git Bash: `scripts/build.sh`)                                  |
| `npm run ci`                                             | Everything CI runs: lint, format, typecheck, boundaries, unit, content, build, size budget |
| `npx vitest run --project unit src/<module> test/<area>` | One module's tests                                                                         |
| `npm run unused`                                         | Files, exports and packages nothing uses (knip); `npx knip --fix` removes the `export`s    |
| `npm run test:perf`                                      | Timing budgets                                                                             |
| `npm run presets`                                        | Regenerate the preset buildings (CI checks they are current)                               |
| `npm run build`                                          | `dist/9to5.html`, a single offline file                                                    |
| `npm run build:web && npm run site-check`                | `dist/web/`, the hosted version: separate files, none over 25 MB                           |

## Process reminders

See doc 10 §4. Never push to `main`. On GitHub and in repo docs, call the owner "human".

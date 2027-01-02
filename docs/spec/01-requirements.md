# 01 — Requirements

**Contents:** [1. Product](#1-product) · [2. Goals](#2-goals) ·
[3. Operating environment](#3-operating-environment) ·
[4. Functional requirements](#4-functional-requirements) ·
[5. Non-functional requirements](#5-non-functional-requirements) · [6. Acceptance](#6-acceptance) ·
[7. Diagnostics spikes](#7-diagnostics-spikes)

## 1. Product

Nine to Five (9to5) is a browser game played in an office building. The player is an employee
with a five-day work week (09:00 to 17:00). They take tasks from their starting point, NPCs and
meetings, solve short quizzes and minigames, manage deadlines, Reputation and social capital, and
finish the week with a score. The building and all gameplay content are data files that any AI (or
a person) can write and that the app checks. The app is the engine; a **world** is the content.

The tone is meta, a bit humorous, educational and safe for any office audience.

## 2. Goals

| ID | Goal |
|---|---|
| G1 | Play a multi-floor office building described by a blueprint JSON file that an AI can write from floor plans. |
| G2 | Play a work week on top of it, with every building, person, task, email, meeting and puzzle authored as data. |
| G3 | Let a player make and check worlds without writing code (schemas, problem lists, Create from AI). |
| G4 | Showcase software practice: documented design, enforced module boundaries, automated tests, CI, user manual. |
| G5 | Run on a locked-down work laptop: Chrome only, no install, integrated graphics, offline. |

**Non-goals:** photorealism, multiplayer, server code, CAD or image parsing inside the app, and
simulating violence or harm.

The source code is under the MIT license (`LICENSE`). The rules in §5.1 are project rules for
worlds and contributions, not license terms.

## 3. Operating environment

| Item | Constraint |
|---|---|
| Browser | Current Chrome. Edge SHOULD work. Phone browsers MUST be playable (doc 09 §6). |
| Hardware | WebGL 2 on integrated graphics; usable with software rendering at a lower frame rate. |
| Delivery | One file, `9to5.html` (≤ 100 MB), opened from `file://`. |
| Network | None required. An optional OpenAI-compatible LLM endpoint set by the player. |
| Data | Real floor plans and files derived from them stay on the user's machine. Only synthetic data goes into the repository or to AI tools used to build the game. |
| Language | TypeScript compiled to JavaScript. No Python. |
| Size | ≥ 5,000 lines of TypeScript, excluding comments and blank lines, reported by CI. |

## 4. Functional requirements

### 4.1 App shell (APP)

| ID | Requirement |
|---|---|
| FR-APP-01 | Main menu: **Play**, **Editor**, **Studio**, **Manual**, **Settings**, **About**, plus a link and locally drawn QR code to the source repository. |
| FR-APP-02 | Hash routes that work from `file://`: menu `#/`, `#/play`, `#/play/<worldId>?scenario=<id>`, `#/plans` (Inspector), `#/plans/<id>` (Editor; `?view=sounds` opens its sounds), `#/studio`, `#/manual/<chapter>`, `#/settings`, `#/about`, `#/diagnostics`. |
| FR-APP-03 | Errors and long tasks show in a status area and toasts. No blocking browser dialogs. Every popup closes with a × at its top right and with Esc (meetings are the exception, FR-MTG-04). |
| FR-APP-04 | Leaving a screen with unsaved edits asks first. |
| FR-APP-05 | About shows version, build hash and build time, browser capabilities, diagnostics and the log, and opens scrolling credits. |
| FR-APP-06 | The Manual shows `docs/manual/user-manual.md`, one chapter at a time, with contents, search and previous/next. |
| FR-APP-07 | Music and sound effects, with mute and a volume per kind. Built-in tracks play outside a run, with a small player; a world may bring its own. |
| FR-APP-08 | Leaving a run through the browser's back or by closing the tab asks first, where the browser allows it. |

### 4.2 Play lobby (PLY)

| ID | Requirement |
|---|---|
| FR-PLY-01 | A table of worlds: name and description, source, location (local file or browser cache), floors, **Blueprint** (present or missing), **Manifest** and **Library** (have/possible elements), Play, Completion (%, [05 §2](05-gameplay.md)), EP bank, settings (reset scores), real time played, people networked and collectibles found (each opens what it counts). Story worlds are listed easiest first, each with its style's icon. On narrow screens each row is a card. |
| FR-PLY-02 | Filters **All**, **Tutorial**, **Story** (default), **Challenge**, **User**. The folder decides: `content/tutorial/`, `content/story/`, `content/challenge/` or the player's own `content/user/`. |
| FR-PLY-03 | **New** marks a world never played; **Updated** marks one whose `modified` is later than the last play. |
| FR-PLY-04 | **Play** opens a start popup with a character picker and a scenario picker, each with a random choice only where there is more than one to pick from (title, start room, record, difficulty, then background, goal and role, starting values of the pair and each day's objectives as bars). **Random play** picks a random world with scenarios from the filtered list and opens its popup on "Random scenario" (or the only open scenario). A `?scenario=` link starts directly. A blueprint-only world starts directly and is walkable. |
| FR-PLY-05 | **Connect content/user folder** (File System Access) or browser storage, with a status line saying which is used. **Refresh** and **Change folder**. |

### 4.3 Building (BLD)

| ID | Requirement |
|---|---|
| FR-BLD-01 | The only building input is a `9to5-blueprint` v3 JSON file (`blueprint-spec/`). |
| FR-BLD-02 | A validator returns a problem list (severity, code, floor, element ids, message, fix hint) that can be copied back to the authoring AI. Errors block play; warnings do not. |
| FR-BLD-03 | A deterministic compiler turns a valid blueprint into a `BuildingSpec` (doc 03). |
| FR-BLD-04 | The game enlarges the building by one world scale so corridors and doors are roomy (doc 07 §2). |
| FR-BLD-05 | Play builds and keeps every floor behind the loading screen, so no map, search, popup or floor change waits for one. |

### 4.4 Movement and view (MOV)

| ID | Requirement |
|---|---|
| FR-MOV-01 | Click or hold to walk (pathfinding), and WASD or arrows relative to the camera. The player always runs. |
| FR-MOV-02 | Collision against exact wall, obstacle and locked-door geometry. |
| FR-MOV-03 | Doors open when someone heads through them, not when passed by, and close behind the player. Stairs and elevators change floors. |
| FR-MOV-04 | Third-person camera (turn, zoom, lock behind, reset) and a first-person view with touch controls. |
| FR-MOV-05 | Full-floor map with room search, info popups and walking to a target on any floor; a floor's map is revealed by visiting it. |

### 4.5 Work week (WW): rules in doc 05

| ID | Requirement |
|---|---|
| FR-WW-01 | One to five days from Monday (the world's `days`, five by default), 09:00 to 17:00, at a game speed the player sets in five steps (normal: 6 real minutes a day). Each day starts at the scenario's starting point. |
| FR-WW-02 | Work arrives as Inbox mail, NPC offers and meetings. Tasks: talk, fetch, trivia, minigame; with deadlines, EP, PP range, difficulty, chains, epics, places and unlock rewards. |
| FR-WW-03 | Ten minigames, each under 30 seconds and playable by touch and keyboard. |
| FR-WW-04 | Reputation, four social capital axes, work talks with risky answers, NPC chat, personality types, greetings and walking NPCs. Favors are a sure, slower way to a Reputation or social capital goal. |
| FR-WW-05 | Locked doors and floors (access rules), with a softlock check. |
| FR-WW-06 | Daily objectives that gate the next day, bonus goals, limits, carry-over, leaving work early and endings. A goal may ask for a social capital to end low. |
| FR-WW-07 | A day scorecard that counts up the day's points, marks a new best and teases the next day. Runs are not saved; EP bank, best PP and furthest day are. |
| FR-WW-08 | Auto play walks and does the work toward the day's objectives, and a hint names the next step. Neither needs anything from the world's author. EP and PP of a run that used auto play are not recorded. |
| FR-WW-09 | Optional things to find: collectibles kept in a record across runs, objects that offer a minigame, and EP for exploring rooms. |
| FR-WW-10 | Challenge scenarios: a test with a few lives in one sitting, with no day clock, hints or perks; PP per right answer and a trophy that ends the run (05 §1). |
| FR-WW-11 | Gains and losses are shown without added text (flights to the bars, NPC reactions, a phone buzz that can be turned off), and the world's light follows the clock. |
| FR-MTG-01 | Meetings are drawn per day from authored candidates with the run seed, and may overlap. |
| FR-MTG-02 | Only accepted meetings are on the Calendar (Day and Week views). One teleport per meeting while it is starting. |
| FR-MTG-03 | Join from inside the room during the first 15 minutes. No late joining. |
| FR-MTG-04 | The meeting dialog cannot be closed or left. The clock stops, then jumps to the meeting's end. |

### 4.6 Worlds and authoring (SCN): formats in doc 04, screens in doc 06

| ID | Requirement |
|---|---|
| FR-SCN-01 | A world is one folder with a `<name>.world` file listing its Blueprint, Manifest and Library files and scenarios. |
| FR-SCN-02 | Every JSON format has a JSON Schema. Loading checks schema, cross-references, assets, fit and reachability. |
| FR-SCN-03 | World Inspector: list with config and file size, create, copy, delete. World Editor: edit, validate, schema view, save, discard, export zip. |
| FR-SCN-04 | **Create from AI** on every element and on the whole world: a downloadable spec zip and copyable instructions. |
| FR-SCN-05 | Saving refuses a world with any broken reference. |
| FR-SCN-06 | The bundled **Full World Test** samples every property and enum value of every schema; a test enforces it. |
| FR-SCN-07 | Built-in worlds have the id `preset/<name>` in `content/tutorial/`, `content/story/` or `content/challenge/`; a name is used in only one of them. |

### 4.7 LLM (LLM)

| ID | Requirement |
|---|---|
| FR-LLM-01 | Optional OpenAI-compatible endpoint: URL, key, model (with model list), timeout, enable switch, test connection. |
| FR-LLM-02 | Used for NPC chat replies, social capital scoring and the starting point's AI Chat. It never grades tasks or changes PP. Everything is playable without it. |
| FR-LLM-03 | Every reply is counted as "AI messages". Prompts never include answer keys, floor-plan geometry or the API key. |

## 5. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-PERF-01 | ≥ 50 FPS on integrated graphics on a normal floor; ≥ 20 FPS with software rendering. A run that stays slow offers lower graphics quality; `npm run load-test` checks many loads in a row. |
| NFR-PERF-02 | A floor change, including a first build, takes under 1.5 s. |
| NFR-OFFL-01 | No network requests except to the configured LLM endpoint. No CDNs, web fonts or analytics. |
| NFR-SEC-01 | Imported files are untrusted: validated against schemas, text never inserted as HTML, SVG only drawn as an image and refused if it has scripts, handlers or outside links. A CSP is set on the built file. |
| NFR-SEC-02 | The API key stays on the player's device, is sent only to their endpoint and is never exported or logged. It is stored only if they choose to have it remembered. |
| NFR-DET-01 | Simulation and run are deterministic for a given content, seed and input. |
| NFR-MAINT-01 | Module boundaries enforced in CI; strict TypeScript; lint and format clean; short TSDoc on exports. |
| NFR-UX-01 | One design system (doc 09), keyboard accessible, visible focus, light and dark themes, reduced-motion support. |
| NFR-UX-02 | Built-in content is office-safe, with fictional people and synthetic buildings only. |

### 5.1 Acceptable use

| ID | Requirement |
|---|---|
| NFR-USE-01 | The game MUST NOT be used to simulate violence or harm. No mechanic or built-in content depicts either. |
| NFR-USE-02 | A world MUST NOT include a real person (name, likeness, voice or personal details) without their consent. Quiz questions MAY state public facts about public figures. |
| NFR-USE-03 | Real building data and real people's details are fed to an AI only if its model is approved for that data's classification. |

The README states these rules, and the Create from AI instructions carry NFR-USE-01 and 02.

## 6. Acceptance

The build is accepted when: `npm run ci` and `npm run smoke` pass; `9to5.html` plays from
`file://` with no network; the Full World Test can be played Monday to Friday (scripted in
`test/e2e/full-week.test.ts`); every bundled world loads with no errors; and the user manual
describes what the player sees.

## 7. Diagnostics spikes

About → Diagnostics runs two browser checks, one by one or with **Run all**: (1) IndexedDB
persists across sessions on `file://`, (2) WebGL 2 performance with 10k instanced boxes.
`npm run spikes` runs them headlessly.

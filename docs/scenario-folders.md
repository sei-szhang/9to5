# Scenario folders and the `.scnr` package

This page is for people and for any AI asked to write or package a 9to5 scenario (SCR-050). For a diagram of how the files depend on each other see `docs/scenario-map.md` (the Scenario Editor shows it behind its Help button).

## Words we use

A scenario has three **sections**, and each section holds **elements** (one JSON file each, plus the
GLB models that the Assets element names). Use these words in the app, the docs and AI prompts.

| Section       | Folder | Holds                                                |
| ------------- | ------ | ---------------------------------------------------- |
| **Blueprint** | `bp/`  | The building                                         |
| **Manifest**  | `cfg/` | How each variant uses the Library                    |
| **Library**   | `lib/` | Content shared by every variant                      |

The `.scnr` package sits above the sections and lists their files. "Manifest" was called "Config"
before SCR-400. The folder name `cfg/` and the `config` key of a variant keep their old names, so
existing scenarios load unchanged.

## Layout

```
content/
  test/<name>/     shipped scenarios that try and test features (read-only in the app)
  premade/<name>/  shipped scenarios made to be played (read-only in the app)
  user/<name>/     your own scenarios (git-ignored)
```

`content/` holds only those three folders, one for each list filter (Test, Premade, User), and each holds nothing but scenario folders (and a README). Shipped
scenarios have the id `preset/<name>` in either folder, so links and progress survive a move between
them, and a name is used in only one of the two. A scenario
folder looks like this:

```
content/user/my-office/
  my-office.scnr           the package: metadata and the path of every file of the scenario
  bp/blueprint.json        the blueprint (the building), in bp/ next to cfg/ and lib/
  lib/                     the Library: banks shared by every variant
    furnishing-bank.json  people-bank.json  dialogue-bank.json  task-bank.json
    social-question-bank.json
    schedule-bank.json  trivia-bank.json  decoration-bank.json  sudoku-puzzles-bank.json
    <game>-puzzles-bank.json   one for each minigame the tasks use
    image-bank.json  images/*  pictures for walls and floors (optional)
    assets/*.glb           furnishing models (the furnishing bank names them as assets/<file>.glb)
  cfg/                     the Manifest: how a variant uses the Library
    variants.json            the variants (who plays, where, with which elements)
    setup.json  furnishings.json  player-schedule-setup.json
    gameplay-rules.json  building-finishes.json  access.json  pictures.json  endings.json
```

The `.scnr` file is named after its folder (`my-office/my-office.scnr`) and works like a C#
`.csproj`: it is the one file that ties the folder together. Every other file is found through it,
by its path relative to the folder, so the names inside `lib/` and `cfg/` are up to you. A folder
with only a `.scnr` and a blueprint is playable (walk the building, no gameplay).

## The `.scnr` file

JSON, format `9to5-scenario`, version 3. Code: `src/workweek/package.ts` (zod schema); the JSON Schema
`docs/workweek/schemas/scenario.v3.schema.json` is generated from it (`UPDATE_SCHEMAS=1 npm test` rewrites
it; a test fails when they differ). The Scenario Editor's version check and the whole-scenario Create
from AI zip use it like every other schema.

| Field         | Required | Meaning                                                                   |
| ------------- | -------- | ------------------------------------------------------------------------- |
| `format`      | yes      | `"9to5-scenario"`                                                          |
| `version`     | yes      | `3`                                                                        |
| `name`        | yes      | Title shown in the lists                                                   |
| `description` | no       | One or two sentences                                                       |
| `author`      | no       | Person, team or tool that made it                                          |
| `source`      | no       | Where the content came from (hand-written, AI and prompt, generator, ...)  |
| `created`     | no       | `YYYY-MM-DD`                                                               |
| `modified`    | no       | ISO timestamp (set by the Editor on save)                           |
| `blueprint`   | yes      | Path of the blueprint (`bp/blueprint.json`)                                 |
| `library`     | with variants | Paths of the banks (below)                                            |
| `variants`    | with library | Path of the variants file (`cfg/variants.json`, below); none means blueprint only |

Paths are relative to the folder, lower-case, `/` between folders, ending in `.json`, never `..`.

**`library`**: `furnishingBank`, `peopleBank`, `dialogueBank`, `triviaBank`, `taskBank`,
`scheduleBank` (required), `decorationBank` (optional, used by building finishes), `socialQuestionBank` (optional, SCR-160: the questions of the offline social test; without it one built-in question is used) and
`imageBank` (optional, SCR-550: pictures for walls and floors) and
`puzzleBanks` (a list of `{ "gameType": "sudoku-4x4", "file": "lib/..." }`, one per game: `sudoku-4x4`,
`sudoku-6x6`, `inbox-sort`, `cable-connect`, `stapler-timing`, `spreadsheet-sum`, `meeting-memory`,
`copier-jam`, `coffee-run`, `spot-the-typo` or `calendar-tetris`).

**`variants`**: each variant uses the same Blueprint and Library with its own Manifest elements and
its own player. Variant ids are unique, lower-case words with dashes.

| Field                   | Meaning                                                                    |
| ----------------------- | -------------------------------------------------------------------------- |
| `id`                    | `alice`                                                                    |
| `helpCooldownHours`     | Task Help Request cooldown in in-game hours, 1 to 8, default 2 (SCR-130). The difficulty knob: a longer wait means less help. Help is ready again at the start of every day. |
| `player.name`           | The player's name                                                          |
| `player.title`          | Job title                                                                  |
| `player.startRoom`      | `{ "floorId", "spaceId" }`: the run starts at a start computer (`canStart`) in this room every morning. Without it the run seed picks among all start computers. |
| `config.setup`          | `9to5-setup` version 3: coworker placements and bindings (no file list)    |
| `config.furnishingLayout` | Furnishings layout                                                     |
| `config.playerSchedule` | Player schedule setup                                                      |
| `config.rules`          | Gameplay rules                                                             |
| `config.finishes`       | Building finishes (optional)                                               |

**The variants file** (`cfg/variants.json`, format `9to5-variants`, version 2; JSON Schema
`docs/workweek/schemas/variants.v2.schema.json`, also generated from `src/workweek/package.ts`) holds
`{ "format", "version", "id" (optional), "avatars": [...], "variants": [...] }`. The Scenario Editor
shows it as the Variants tab under Manifest. **Avatars** are who the player is; **variants** are how a
run plays (each uses the same Blueprint and Library with its own Manifest elements). Any avatar can be
played in any variant. Avatar ids and variant ids are each unique, lower-case words with dashes. Best
scores and banked EP are kept per variant, whichever avatar is played. Wherever a text of the scenario
(intro, dialogue, task, mail, ending) says `{player}`, the chosen avatar's name is shown.

| Avatar field | Meaning |
| ------------ | ------- |
| `id`         | `alice` |
| `name`       | The player's name |
| `person`     | Looks (SCR-052): `height` short/medium/tall, `size` small/medium/large, `skinColor`, `clothingColor` (the "body color"), `hair` true/false, `hairColor`, `face` sad/neutral/happy. Colors are `#RRGGBB`. Every field is optional; a missing one takes the default figure's. The same `person` object is allowed on each entry of `lib/people-bank.json`, so coworkers look different too. |
| `adjust`     | Optional strengths and weaknesses (SCR-620): `reputation` and `social` (any of the four axes), each -30 to 30, added to the variant's starting values and kept within the scales. Without it the avatar is neutral. The editor warns when an avatar meets a Monday goal before the day begins, or starts below a Monday Reputation floor. |

| Field                   | Meaning                                                                    |
| ----------------------- | -------------------------------------------------------------------------- |
| `id`                    | `alice`                                                                    |
| `helpCooldownHours`     | Task Help Request cooldown in in-game hours, 1 to 8, default 2 (SCR-130). The difficulty knob: a longer wait means less help. Help is ready again at the start of every day. |
| `title`                 | Job title; also what the variant is called in lists                         |
| `startRoom`             | `{ "floorId", "spaceId" }`: the run starts at a start computer (`canStart`) in this room every morning. Without it the run seed picks among all start computers. |
| `avatar`                | Optional id of the avatar picked when none is chosen; else the first        |
| `intro`                 | Optional text of the variant popup shown before a run (SCR-120, SCR-532): `background` (the story), `level` (what this level is), `role` (who you are; defaults to the avatar name and job title) and `goal` (what to do). Keep each under about 600 characters. Put a start computer (`canStart`) in `startRoom`, close to where the player stands, because the start-of-run popup tells new players to click it. |
| `difficulty`            | Optional author's rating: `easy`, `medium` or `hard` (SCR-530). |
| `start`                 | Optional starting values (SCR-530): `reputation` (in place of the gameplay rules' start) and `social` (any of the four axes, -100 to 100). |
| `objectives`            | Optional daily objectives (SCR-530), see "Daily objectives" below. |
| `carryOver`             | Optional `{ percent, max }` (SCR-530): that share of a day's PP above its PP goal, at most `max`, comes off the next day's PP goal. |
| `config.setup`          | `9to5-setup` version 3: coworker placements and bindings (no file list)    |
| `config.furnishingLayout` | The Furnishings layout: where each furnishing goes. One layout takes any mix of `paletteId` values, so a scenario needs one, shared by its variants |
| `config.playerSchedule` | The Schedule: which schedule entries the player's day uses                 |
| `config.rules`          | Gameplay rules (no day length: that is a game setting)                     |
| `config.finishes`       | Building finishes (optional)                                               |
| `config.access`           | Locked doors and closed floors (optional, SCR-201)                         |
| `config.pictures`         | Which pictures hang on walls and lie on floors (optional, SCR-550)         |
| `config.endings`          | The texts a finished week ends with (optional, SCR-572)                    |

The Full Scenario Test's package and its variants file, shortened:

```json
{
  "format": "9to5-scenario",
  "version": 3,
  "name": "Full Scenario Test",
  "author": "9to5 project",
  "blueprint": "bp/blueprint.json",
  "library": {
    "furnishingBank": "lib/furnishing-bank.json",
    "decorationBank": "lib/decoration-bank.json",
    "peopleBank": "lib/people-bank.json",
    "dialogueBank": "lib/dialogue-bank.json",
    "triviaBank": "lib/trivia-bank.json",
    "taskBank": "lib/task-bank.json",
    "scheduleBank": "lib/schedule-bank.json",
    "puzzleBanks": [{ "gameType": "sudoku-4x4", "file": "lib/sudoku-puzzles-bank.json" }]
  },
  "variants": "cfg/variants.json"
}
```

```json
{
  "format": "9to5-variants",
  "version": 2,
  "avatars": [
    {
      "id": "alice",
      "name": "Alice",
      "person": {
        "height": "short", "size": "small", "skinColor": "#f1c9a5", "clothingColor": "#7A4FA3",
        "hair": true, "hairColor": "#6b3e26", "face": "happy"
      }
    },
    { "id": "joy", "name": "Joy", "adjust": { "reputation": 4, "social": { "warmth": 5 } } }
  ],
  "variants": [
    {
      "id": "alice",
      "helpCooldownHours": 2,
      "title": "Analyst",
      "startRoom": { "floorId": "f1-floor", "spaceId": "f1-office-west" },
      "avatar": "alice",
      "config": {
        "setup": "cfg/setup.json",
        "furnishingLayout": "cfg/furnishings.json",
        "playerSchedule": "cfg/player-schedule-setup.json",
        "rules": "cfg/gameplay-rules.json",
        "finishes": "cfg/building-finishes.json",
        "access": "cfg/access.json"
      }
    }
  ]
}
```

### Daily objectives

`objectives` lists at most one entry per weekday; a day left out asks for nothing. A day that is
not passed ends the run.

| Field     | Meaning |
| --------- | ------- |
| `day`     | `mon` to `fri`. |
| `goals`   | What the day asks for. `kind` is `pp` (`min`: PP earned that day), `task` (`taskId` finished by the end of the day), `epic` (`epicId`), `reputation` (`min` at the end of the day) or `social` (`axis`, `min`). |
| `pick`    | Choose your path: how many of `goals` must be met. All of them when left out. |
| `bonus`   | Optional goals (same kinds) that pay `ep` when met. Missing one never fails the day. |
| `limits`  | Rules to keep all day: `reputation-floor` (`min`) or `help` (`max` uses; 0 forbids Help). |
| `checkIn` | `{ "at": "HH:MM" }`: a notice at that time if the day is not on track. |
| `goHome`  | Going home early (SCR-571): `{ "tasks": [ids] }`. Once the objectives are met and those tasks finished, the computer offers to end the day. `tasks` may be left out. |

### Places and endings

A `trivia` or `minigame` task with `"placeKey"` (an `objectBindings` key of the setup) is played at
that object (SCR-570). A variant's `config.endings` names a `9to5-endings` file (SCR-572):
`headlines` (`id`, `title`, `text?`, `when?`; the first match is shown, the last has no `when`) and
`lines` (`id`, `text`, `when?`; every match is shown). `when` lists conditions that must all hold:
`choice` (`promptId`, `choiceId`), `task` (`taskId`), `epic` (`epicId`), `reputation` or `pp`
(`min?`, `max?`; PP of the whole week) and `social` (`axis`, `min?`, `max?`). The ending shows on the
last day's scorecard when that day is passed.

Bob, the second variant, starts in `f1-office-east` and looks different. A file the package names
that is missing, a wrong path, a duplicate variant id or a start room with no start computer are
reported when the scenario loads (Scenario Inspector, Play). Play uses the variant picked in the
lobby, or the one in the link (`#/play/preset%2Ffull-scenario-test?variant=bob&avatar=joy`; `avatar` may be left out).

**Old files.** `9to5-floorplan` files (now `9to5-blueprint`), `.scnr` version 2 and `floor-spec.json`
are flagged by the editor's version check; convert them by hand or with Create from AI.

## The Full Scenario Test and its coverage

`content/test/full-scenario-test/` is the baseline for testing every schema and element (round 3,
14a). When a feature changes or adds a schema field or enum value, put a sample of it in this
scenario in the same change. `test/presets/full-scenario-coverage.test.ts` walks each schema
against the scenario's files and fails for any property, enum value or `const` the schemas offer
and the scenario does not use. It lists each exception with its reason (a building has one scale
method; two variants cannot show three values of a look field; the legacy finishes `decorationBank`).
It also fails when a newly bundled schema has no file in the scenario.

**Building** (36 m by 14 m, three floors (floor 3 covers only the north part), `fb-full-scenario-test`). One long corridor runs along y = 6 to 8 on every floor; both start
rooms are on it.

| Floor 1 (west to east)                                                                                  | Floor 2 (west to east)                                                              |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| West office 101 (Alice), East office 102 (Bob), Team office 103                                          | Hoteling 201, Large conference 202 (double door), Break room 203                    |
| Stairwell 107 (stairs up), Elevator (elevator door), **Lobby** (kind lobby, double door to outside)      | Stairwell (stairs down), Elevator, IT room 204                                      |
| Small conference 104, Break room 105, Restroom 106                                                       | Open work area 205 (kind `open`, 8 m `opening`), Unlabeled room 206 (`unknown`)    |
| Supply storage 108             , Mail 109, Copy 110                                                     | Utility 207 and a void over the mail and copy rooms                                  |

It also holds a column, a fixed counter, a planter (`other`) and a shaft (obstacles), every POI kind,
the stairs and elevator connectors, notes, wall and floor heights, and the wall kinds. Routes from
Bob's desk (x 12): break room 4 m, the east wing (stairs, lift, storage) 14 to 24 m along the
corridor, lobby 22 m. Floors 2 and 3 are reached by the stairs or lift at x 25 to 28. Floor 3 has Lounge 301, Library 302 and Corner office 303; the stairs there go both up and down on floor 2 (it has a stairs-up and a stairs-down badge).

**Finishes**: the default preset has white walls (`#FFFFFF`) and gray floors (`#8C8C8C`). Five
rooms use slightly different presets (conference blue, warm kitchen, stone lobby, a darker floor in
the IT room); the restroom and the second-floor conference room have their windows off.
`proceduralWindows` is on (SCR-180): each room with an exterior wall gets one window per exterior side, except the two opted-out rooms. Four manual `windows` cover every `side` and each optional field: the west office's north wall (offset 3 m, 2.4 m wide, 1.2 m high, sill 0.8 m), the conference room's south wall and west wall (offset 2 m) and the copy room's east wall. A manual window replaces the procedural one on that side. Windows are glass and frame only: no collision, no effect on navigation, hidden with their wall when the wall fades or lowers, shown in first person. The Scenario Inspector reports a manual window on an interior wall, over a door or past the end of its wall.

**Content**: every difficulty (easy, medium, hard) has a trivia question, a Sudoku and a task; a
task offer or schedule email deadline falls on each weekday; a conversation offer carries a
reputation range; a furnishing placement uses an absolute `at`; definitions use `color` and `modelKey`.

Check a package outside the game with `python docs/workweek/tools/check_example.py [path/to.scnr]`
(needs Python 3.9+ and `jsonschema`; it checks every variant and defaults to this scenario).

## For an AI writing a scenario

1. Make one folder named in lower-case words with dashes (`my-office`).
2. Write the blueprint by `docs/blueprint-spec/authoring-handoff.md` as `bp/blueprint.json`, the banks
   into `lib/` and the Manifest elements into `cfg/` by `docs/workweek/authoring-guide.md`. The setup is
   version 3: leave out `files` and `puzzleBanks` (they are in the `.scnr`), and building finishes
   need no `decorationBank` field.
3. Write `my-office.scnr` as above, with at least one variant. Do not copy counts or element lists
   into it.
4. Return the folder as separate files with their paths, or as a .zip of the folder.

## Where your scenarios are kept

- **Connected folder** (Chrome and Edge): **Connect content/user folder** on the Scenario Inspector
  or Play screen asks for your `content/user/` folder (picking `content/` or the repository folder
  works too). The game then reads it on Refresh, and Save, Create, Import and Delete change files
  there. The browser remembers the grant; after a reload it may ask once more (**Reconnect**).
- **This browser**: without a connected folder (other browsers, or the GitHub-hosted page) your
  scenarios are kept in browser storage. **Export zip** downloads one.
- The status line under Refresh says which one is in use. Presets are built into `9to5.html`;
  your own scenarios are not.

## Using a scenario

- **Play** lists every scenario with a Play button; presets are read-only.
- **Scenario Inspector** (the list) has **Create scenario** (a `.scnr` and a small blueprint) and
  **Import scenario**: pick a `.scnr` file. If it is already in the connected `content/user/`
  folder it is opened; otherwise the browser asks for the folder around it (the folder picker opens
  there) and the folder is copied into your scenarios, with the `.scnr` renamed to match its new
  folder. Browsers without File System Access import a `.zip` of a scenario folder instead.
  **Inspect** opens it in the **Scenario Editor** (SCR-054):
  - Tabs: **Blueprint**, **Manifest** (`cfg/`), **Library** (`lib/`) and **Create from AI**. Sub-tabs
    use short names from each file's format (Furnishings, Decor, People, Dialogue, Tasks, Schedule,
    Trivia, Puzzles; Coworkers, Furnishings, Schedule, Rules, Finishes, and Variants); the file name is in bold inside.
  - The `.scnr` shows in a box above the section buttons on every tab. Name, description, author and
    source are editable.
  - Each element has Validate JSON, search, and its own Save and Discard. The section button reads
    "Save Manifest", "Save Blueprint" or "Save Library". Leaving with unsaved edits asks first.
  - **Create from AI**: every element, and the whole scenario, has **Download spec** (a zip with the
    schema, an example, the current JSON and the elements it depends on) and **Copy AI instructions**.
  - A version check lists files whose `format` or `version` does not match the current schemas;
    fix them by hand or give them to an AI with the zip.
- **Delete** removes a user scenario's whole folder (or its copy in this browser).

## Focused test presets (SCR-150)

Besides the Full Scenario Test, `content/test/test-minigames/` ("Test: Minigames") and `content/test/test-social-reputation/` ("Test: Social & reputation") reuse its blueprint (an identical copy in `bp/`, checked by `test/e2e/play-presets.test.ts`) with their own `cfg/setup.json`: three coworkers stand next to Alice's start desk. `content/test/test-npc-behaviours/` ("Test: NPC behaviours", SCR-111) does the same for walking coworkers: Devon stays put, Priya walks to random rooms, Theo walks a route and Lena walks a route at fixed times, all starting in or beside the west office. `content/test/test-meetings/` ("Test: Meetings", SCR-140) keeps the Full Scenario Test coworkers and has, every day, an Inbox invitation to a 9:10 meeting in conference room 104 and an unannounced 9:40 meeting in team room 103 that appears at 9:05. Be in the room while one is starting to join it: the morning sync has opening lines, two quizzes and a reputation question, the huddle a Sudoku and a quiz (SCR-210). `content/test/test-access/` ("Test: Access", SCR-201) has a door that unlocks at 09:20, a storage door and floor 2 that open as task rewards, a copy room that an answer in Sam's work talk opens, a room whose door starts open, and floor 3 closed until Tuesday. `content/test/test-epics/` ("Test: Epics", SCR-240) has a three-task epic by the start desk: a sign-in quiz, a parcel errand that unlocks the supply storage and a stock count inside it; finishing all opens floor 2. `content/test/test-objectives/` ("Test: Objectives", SCR-531) has the Full Scenario Test content and two variants with daily objectives: Nia starts at Reputation 25 and builds up, Vic starts at 75 with high social capital and limits to keep. `content/test/test-day-features/` ("Test: Places, going home, endings", SCR-570 to 572) has one short task a day, each at a place, going home early every day and an ending picked by Devon's Monday question. A thread that changes a preset sets `modified` in its `.scnr` to the current time (a full ISO timestamp, SCR-191), so the lobby shows "Updated" until it is played again.

# 04 — World Format

For people and for any AI asked to write or package a 9to5 world. JSON Schemas in
[`schemas/`](../schemas) define each file's structure and are the authority for field names and
ranges; this document gives the meaning and the cross-file rules. The building file is described in
[`blueprint-spec/`](../blueprint-spec/README.md). For a diagram of how the files depend on each other
see [`world-map.md`](world-map.md) (the World Editor shows it behind its Help button).

**Contents:** [Words we use](#words-we-use) · [Layout](#layout) ·
[Names every file carries](#names-every-file-carries) · [The `.world` file](#the-world-file) ·
[Manifest elements](#manifest-elements) · [Library elements](#library-elements) ·
[Rules across files](#rules-across-files) · [How to write a world](#how-to-write-a-world) ·
[For an AI writing a world](#for-an-ai-writing-a-world) ·
[The Full World Test and its coverage](#the-full-world-test-and-its-coverage) ·
[Tutorial worlds](#tutorial-worlds)

## Words we use

A world has three **sections**, and each section holds **elements** (one JSON file each, plus the
GLB models that the Objects element names). Use these words in the app, the docs and AI prompts.

| Section       | Folder | Holds                                                |
| ------------- | ------ | ---------------------------------------------------- |
| **Blueprint** | `bp/`  | The building                                         |
| **Manifest**  | `cfg/` | How each scenario uses the Library                    |
| **Library**   | `lib/` | Content shared by every scenario                      |

The `.world` package sits above the sections and lists their files. The folder name
`cfg/` and the `config` key of a scenario hold the Manifest.

## Layout

```
content/
    tutorial/<name>/   shipped worlds that each teach and test a feature (read-only in the app)
  story/<name>/      shipped worlds made to be played (read-only in the app)
  challenge/<name>/  shipped tests of skill or knowledge (read-only in the app)
  user/<name>/       your own worlds (git-ignored)
```

`content/` holds only those four folders, one for each list filter (Tutorial, Story, Challenge, User), and each holds nothing but world folders (and a README). Shipped worlds have the id `preset/<name>` in any of the shipped folders, so links and progress survive a move between them. A world
folder looks like this:

```
content/user/my-office/
  my-office.world           the package: metadata and the path of every file of the world
  bp/blueprint.json        the blueprint (the building), in bp/ next to cfg/ and lib/
  lib/                     the Library: banks shared by every scenario
    furnishing-bank.json  people-bank.json  dialogue-bank.json  task-bank.json
    question-bank.json
    schedule-bank.json  trivia-bank.json  decoration-bank.json  image-bank.json
    audio-bank.json  audio/*.mp3|ogg|wav|m4a
    <game>-puzzles-bank.json   own minigame levels, only where the built-in ones will not do
    assets/*.glb           furnishing models (the furnishing bank names them as assets/<file>.glb)
  cfg/                     the Manifest: how a scenario uses the Library
    scenarios.json            the scenarios (where and how a run plays, with which elements)
    characters.json             the characters (who the player can be)
    setup.json  furnishings.json  player-schedule-setup.json
    gameplay-rules.json  building-finishes.json  access.json  pictures.json  endings.json  collectibles.json  perks.json
    sounds.json
```

The `.world` file is named after its folder (`my-office/my-office.world`) and works like a C#
`.csproj`: it is the one file that ties the folder together. Every other file is found through it,
by its path relative to the folder, so the names inside `lib/` and `cfg/` are up to you. A folder
with only a `.world` and a blueprint is playable (walk the building, no gameplay).

## Names every file carries

Every JSON file of a world, the `.world` and the blueprint included, has a `simplename`: the short
name its tab and its **Dependencies** buttons show ("People", "Sudoku 4×4"). Files of an older
format version still load without one.

## The `.world` file

JSON, format `9to5-world`, version 3. Code: `src/workweek/package.ts` (zod schema); the JSON Schema
`docs/schemas/world.v3.schema.json` is generated from it (`UPDATE_SCHEMAS=1 npm test` rewrites
it; a test fails when they differ). 

| Field         | Required | Meaning                                                                   |
| ------------- | -------- | ------------------------------------------------------------------------- |
| `format`      | yes      | `"9to5-world"`                                                          |
| `version`     | yes      | `3`                                                                        |
| `simplename`  | yes      | The tab name (`"Package"`)                                                 |
| `name`        | yes      | Title shown in the lists                                                   |
| `description` | no       | One or two sentences                                                       |
| `author`      | no       | Person, team or tool that made it                                          |
| `source`      | no       | Where the content came from (hand-written, AI and prompt, generator, ...)  |
| `created`     | no       | `YYYY-MM-DD`                                                               |
| `modified`    | no       | ISO timestamp (set by the Editor on save)                           |
| `days`        | no       | Days played from Monday, 1 to 5; 5 when left out                   |
| `style`       | no       | Default rendering style (07 §10); `lifelike` when left out         |
| `startingPoint` | no     | The starting point's name and mark, when not a computer (below)   |
| `blueprint`   | yes      | Path of the blueprint (`bp/blueprint.json`)                                 |
| `library`     | with scenarios | Paths of the banks (below)                                            |
| `scenarios`    | with library | Path of the scenarios file (`cfg/scenarios.json`, below); none means blueprint only |
| `characters`     | with scenarios | Path of the characters file (`cfg/characters.json`, below); left out only with a version 1 or 2 scenarios file |

Paths are relative to the folder, lower-case, `/` between folders, ending in `.json`, never `..`.

**`startingPoint`** (all parts optional; a part left out keeps the computer's):

| Field  | Meaning                                                                          |
| ------ | -------------------------------------------------------------------------------- |
| `name` | A singular noun that reads well after "your" and "the" (`"order board"`)         |
| `mark` | One character or emoji overhead and on the maps, in place of "@" and the monitor |

It changes words and the mark only. The object is the `canStart` workstation of the furnishing
bank, of any shape and size: it is used from its approach point or close to its middle, and a click
anywhere on its footprint counts. The desktop, the apps and the Menu have the same names in every
world. The World Editor edits these fields, and its checks warn when a file's own text still says
computer although the world calls that something else (question and puzzle banks are not checked).

**`library`**: `furnishingBank`, `peopleBank`, `dialogueBank`, `triviaBank`, `taskBank`,
`scheduleBank` (required), `decorationBank` (optional, used by building finishes), `questionBank` (required: work talk and the questions of the offline social test) and
`imageBank` (optional, pictures) and
`puzzleBanks` (a list of `{ "gameType": "sudoku-4x4", "file": "lib/..." }`, one bank per game).

**The scenarios file** (`cfg/scenarios.json`, format `9to5-scenarios`, version 3; JSON Schema
`docs/schemas/scenarios.v3.schema.json`) holds `{ "format", "version", "id" (optional), "scenarios": [...] }`.
**The characters file** (`cfg/characters.json`, format `9to5-characters`, version 2; JSON Schema
`docs/schemas/characters.v2.schema.json`) holds `{ "format", "version", "id" (optional), "characters": [...] }`.
Both schemas are generated from `src/workweek/package.ts`, and the World Editor shows each as a tab
under Manifest. **Characters** are who the player is; **scenarios** are how a run plays (each uses the same
Blueprint and Library with its own Manifest elements). Any character can be played in any scenario. Character
ids and scenario ids are each unique, lower-case words with dashes. Best scores and banked EP are kept
per scenario, whichever character is played. Wherever a text of the world (intro, dialogue, task, mail,
ending) says `{player}`, the chosen character's full name is shown; `{first}` and `{last}` show one part.

A version 1 characters file (one `name` per character, `characters.v1.schema.json`) still loads: the first word
is the first name and the rest the last name. The visual editor writes version 2 on its first change.

**Thoughts.** A version 2 characters file may hold `thoughts` for everyone, and each character its own. A
thought is a cloud over the player's head and a line in the chat. `reputation` has lines at 0, 25, 40,
60, 75 and 100; `skill`, `vibe`, `power` and `rules` at -100, -75, -50, -25, -10, 10, 25, 50, 75 and
100; `break` is said after closing a minigame midway. Each is a list of up to 10 lines of up to 120
characters, one of which is picked. A character's own lines take the place of everyone's for that mark.
`{first}`, `{last}`, `{player}` and `{title}` (the scenario's job) are filled in. A value sets off a
thought when it reaches or passes a mark in either direction; when several do at once, the most extreme
one is said, and one that comes while a dialog is open waits for it to close. A mark without lines is
silent; without `break` lines the player thinks "Whew, I need a break." The visual editor keeps
thoughts but does not edit them.

Older scenarios files still load. Version 2 held `characters` beside `scenarios`; version 1 scenarios each
hold a `player` (name, title, start room, looks), and each player becomes a character that stays its
scenario's default. Such a world has no `characters` field in its `.world`, and its **Characters** tab offers
**Move the characters to their own file**. A world that names a characters file and still has `characters` in
its scenarios file is refused. Older versions of the setup (1, 2), decoration bank (1), furnishing bank
(1) and furnishing layout (1) also load; their schemas are in [schemas/](../schemas/).

| Character field | Meaning |
| ------------ | ------- |
| `id`         | `alice` |
| `firstName`  | Up to 30 characters; what NPCs call the player |
| `lastName`   | Optional, up to 30 characters |
| `person`     | Looks: `height` short/medium/tall, `size` small/medium/large, `skinColor`, `top` t-shirt/long-shirt/suit/hoodie/sleeveless/dress, `clothingColor` (the color of the top), `bottom` pants/shorts/skirt/long-skirt and `bottomColor` (both unused under a dress), `hair` true/false, `hairColor`, and `gender` and `voice` ("Music and sound"). Colors are `#RRGGBB`. Every field is optional; a missing one takes the default figure's. The same `person` object is allowed on each entry of `lib/people-bank.json`, so NPCs look different too. No one names a face: the player's follows Reputation (doc 05) and an NPC's is neutral. |
| `adjust`     | Optional strengths and weaknesses: `reputation` and `social` (any of the four axes), each -30 to 30, added to the scenario's starting values and kept within the scales. Without it the character is neutral. The editor warns when a character meets a Monday goal before the day begins, or starts below a Monday Reputation floor. |

Scenario fields:

| Field                   | Meaning                                                                    |
| ----------------------- | -------------------------------------------------------------------------- |
| `id`                    | `alice`                                                                    |
| `title`                 | Job title; what the scenario is called in lists when it has no `episode`      |
| `episode`               | Optional name in lists, for a world whose scenarios are episodes of one story |
| `character`                | Optional id of the character picked when none is chosen; else the first        |
| `startRoom`             | `{ "floorId", "spaceId" }`: the run starts at a starting point (`canStart`) in this room every morning. Without it the run seed picks among all starting points. |
| `intro`                 | Optional text of the scenario popup shown before a run (SCR-120): `background` (the story), `level` (accepted, not shown), `role` (who you are; defaults to the character name and job title) and `goal` (what to do). Keep each under about 600 characters. Put a starting point (`canStart`) in `startRoom`, close to where the player stands, because the start-of-run popup tells new players to click it. |
| `difficulty`            | Optional author's rating: `easy`, `medium`, `hard` or `extreme` (SCR-1990). |
| `start`                 | Optional starting values: `reputation` (in place of the gameplay rules' start) and `social` (any of the four axes, -100 to 100). |
| `objectives`            | Optional daily objectives, see "Daily objectives" below. |
| `carryOver`             | Optional `{ percent, max }`: that share of a day's PP above its PP goal, at most `max`, comes off the next day's PP goal. |
| `socialFrom`            | Optional weekday: the first day of social interaction. Before it no one asks a social question, the NPC panel has no "Get to know" choice and no circles, and a chat scores no social capital. Monday when left out. |
| `config.setup`          | `9to5-setup` version 3: NPC placements and bindings (no file list)    |
| `config.furnishingLayout` | The Furnishings layout: where each furnishing goes. One layout takes any mix of `paletteId` values, so a world needs one, shared by its scenarios |
| `config.playerSchedule` | The Schedule: which schedule entries the player's day uses                 |
| `config.rules`          | Gameplay rules (no day length: that is a game setting)                     |
| `config.finishes`       | Building finishes (optional)                                               |
| `config.access`         | Locked doors and floors (optional)                                         |
| `config.pictures`       | Wall and floor pictures (optional)                                         |
| `config.endings`        | Endings (optional)                                                         |

The Full World Test's package and its scenarios file, shortened:

```json
{
  "format": "9to5-world",
  "version": 3,
  "name": "Full World Test",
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
  "scenarios": "cfg/scenarios.json",
  "characters": "cfg/characters.json"
}
```

```json
{
  "format": "9to5-characters",
  "version": 2,
  "characters": [
    {
      "id": "alice",
      "firstName": "Alice",
      "lastName": "Park",
      "person": {
        "height": "short", "size": "small", "skinColor": "#f1c9a5", "clothingColor": "#7A4FA3",
        "top": "suit", "bottom": "skirt", "bottomColor": "#2b2f36",
        "hair": true, "hairColor": "#6b3e26"
      }
    },
    { "id": "joy", "firstName": "Joy", "adjust": { "reputation": 4, "social": { "vibe": 5 } } }
  ]
}
```

```json
{
  "format": "9to5-scenarios",
  "version": 3,
  "scenarios": [
    {
      "id": "alice",
      "title": "Analyst",
      "startRoom": { "floorId": "f1-floor", "spaceId": "f1-office-west" },
      "character": "alice",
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

A file the package names
that is missing, a wrong path, a duplicate scenario id or a start room with no starting point are
reported when the world loads (World Inspector, Play). Play uses the scenario picked in the
lobby, or the one in the link (`#/play/preset%2Ffull-world-test?scenario=bob&character=joy`; `character` may be left out).

## Manifest elements

What `cfg/` files can do, beyond what their schemas say.

### Daily objectives

`objectives` lists at most one entry per weekday; a day left out asks for nothing. A day that is
not passed ends the run.

| Field     | Meaning |
| --------- | ------- |
| `day`     | `mon` to `fri`. |
| `goals`   | What the day asks for. `kind` is `pp` (`min`: PP earned that day), `task` (`taskId` finished by the end of the day), `epic` (`epicId`), `reputation` (`min` at the end of the day), `social` (`axis`, `min`), `social-low` (`axis`, `max`: at or below it at the end of the day; one scenario asks a color for one way only), `collectibles` (`min` picked up in this run) or `games` (`min` of today's object games won; practice does not count). |
| `pick`    | Choose your path: how many of `goals` must be met. All of them when left out. |
| `bonus`   | Optional goals (same kinds) that pay `ep` when met. Missing one never fails the day. |
| `limits`  | Rules to keep all day: `reputation-floor` (`min`) or `help` (`max` hints; 0 forbids them). |
| `checkIn` | `{ "at": "HH:MM" }`: a notice at that time if the day is not on track. |
| `teaser`  | One short line about the next day (60 characters at most), shown with the results of this day once it is passed. It spoils nothing. Never shown after the last day. Story worlds have one on every day but the last. |
| `goHome`  | Leaving work early: `{ "tasks": [ids] }`. Once the objectives are met and those tasks finished, the starting point offers to end the day. `tasks` may be left out. With `"auto": true` the day ends by itself once the player has closed what was open; it needs a goal or a task. |

### Minimum Reputation

A scenario may set `minReputation`, within the rules' Reputation range; left out, it is 0, which the
scale cannot fall below. The moment Reputation is below it, on any day and from any cause, the run
is lost (doc 05); at the number is still fine. A character whose starting Reputation, after its
adjustment, is below it is an error. A perk that raises the start does not count.

### Challenge scenarios

A scenario with `challenge` is a Challenge (doc 05 §1): `missCost` (1 to 100) is the Reputation a
miss takes, `seconds` (5 to 120) the time for each quiz question, `ppPerRight` (0 to 100) the PP of
a right answer (a solved minigame pays it by speed), and `paths` the ways through, each a `finalTask` and a `trophy`
(a furnishing placement), and optionally a `collectible` that lies in the building only once that
path is done. The lives are the scenario's start Reputation and `minReputation`. Its
world has 1 day, an NPC offers every `finalTask`, every `trophy` exists, and it names no Perks
element; each of these is an error otherwise. A Challenge's layout may have no `canStart`
workstation: the run then starts at the blueprint's start point. A trivia question's `difficulty`
is optional. Shipped Challenge worlds are in `content/challenge/`, where every trivia question has
a `sourceUrl` (a test checks it). A world of minigames has a trivia bank with no categories or
questions.

### Locked scenarios

A scenario may set `requires`, the id of a scenario listed before it (so never the first). It is
locked until that scenario's week has been finished (doc 05 §9).

### Places and endings

A `minigame` activity names a `gameType` and picks its level with `selection` (`draw` 1, optionally
by `difficulty`, or `fixed` `puzzleIds`); `"seconds"` (5 to 30) shortens the level's time limit.
A `minigame` activity with `"repeatable": true` can be played again after it is finished (doc 05).

A `trivia` or `minigame` task with `"placeKey"` (an `objectBindings` key of the setup) is played at
that object. A scenario's `config.endings` names a `9to5-endings` file:
`headlines` (`id`, `title`, `text?`, `when?`, `farewell?`; the first match is shown, the last has no
`when`) and
`lines` (`id`, `text`, `when?`; every match is shown). `when` lists conditions that must all hold:
`choice` (`promptId`, `choiceId`), `task` (`taskId`), `epic` (`epicId`), `reputation` or `pp`
(`min?`, `max?`; PP of the whole week), `social` (`axis`, `min?`, `max?`) and `collection` (`setId`: every
item of the set found, in this run or an earlier one). The ending shows on the
last day's scorecard when that day is passed. A headline may set `epMultiplier` and `ppMultiplier`
(1 to 3, 1 when left out), which apply to the week reaching it (doc 05 §9). Its `farewell`
(`personId` of the people bank, 1 to 6 `lines`) is the goodbye chat said before the scorecard.

### Objects with games

The setup's optional `objectTasks` gives placed furnishings a minigame (doc 05 §7). Each names a
`placementId` of the furnishing layout (one task per placement), a `name`, one to six flavor
`lines`, an `activity` (`minigame` and a `gameType`; the only activity for now) and `days`: for
each rewarded weekday a `difficulty` and `ep` (1 to 10). Levels are the world's own of that game
and difficulty, else the built-in ones (`extreme` as in doc 05 §7).

A furnishing definition with `"modelKey": "game-<name>"` shows a model built into the game, so the
world carries no file: `game-sudoku` (both sizes), `game-inbox-sort`, `game-cable-connect`,
`game-stapler-timing`, `game-spreadsheet-sum`, `game-meeting-memory`, `game-copier-jam`,
`game-coffee-run`, `game-spot-the-typo` and `game-calendar-tetris`
(`tools/make-game-props.mjs`, `src/game/props/`). Any furnishing may hold a game, with or without
one of these models.

Everyday furniture comes from the **base library** the same way (SCR-2200): `"modelKey":
"base-<name>"` shows `src/game/props/base/<name>.glb` (the names are in the furnishing bank's
schema). An optional `tint` (`#rrggbb`) is mixed half and half into the model's colors, so the same
desk suits different worlds. A world keeps GLB files of its own in `lib/assets/` only for what the
base library does not have.

### Collectibles

A scenario's `config.collectibles` names a `9to5-collectibles` file: `sets` (`id`, `name`, `items`).
Each item has `id`, `name`, `hint` (shown until it is found), `flavor` (shown after), `imageId` (an
image bank picture), `floorId`, `spaceId` and `at` (plan meters) or `atPct` (percent of the room's
box; the middle when both are left out). It must lie in its room where the player can get close
enough to pick it up (doc 05 §12). A `fetch` activity may name `itemImageId`, the inventory picture
of its item.

The setup's optional `keptItems` are things the player takes and keeps with no task, such as a key
or a badge: each has an `id`, a `key` (an `objectBindings` key: where it is taken), a `label` and
optionally an `imageId` of the image bank and the `scenarios` it is in.

`"minigameLogo": true` in the setup shows the picture layout's `desktopImageId` behind every
minigame.

### Perks

A scenario's `config.perks` names a `9to5-perks` file (`cfg/perks.json`): `enabled` (players enable perks with EP),
`all` (with `enabled` false, everyone has every listed perk, `"enabled"`, or nobody does,
`"disabled"`, the default), `finishBonus` (share of a finished week's EP banked on top, 0.2 when
left out) and `perks` (entries of `id`, and optionally `name` and `costEp`; every perk when left
out). Without the file a scenario has no perks. A world can rename and reprice a perk; what it
does is built in (doc 05 §2). The ids are in `docs/schemas/perks.v1.schema.json`. A scenario pays EP
only with `enabled` true (doc 05 §2); there is no other setting for it.

### Things of one day, hints and insights

Three small options give players a reason to look around again (SCR-1061 to 1063):

- **`days`** (`["thu", "fri"]`) on a picture or a furnishing placement: it is there on these days
  only. Two pictures may take the same spot on different days, so that a chart or a note changes. A
  furnishing with `days` is not solid, is no starting point and is used by no task.
- **`days`** on a line of a line pool: said on these days only, and then before the pool's other
  lines. Use it for a greeting that hints at something the player can go and see. Speech bubbles
  show 60 characters, the player's name included. Every pool keeps a line without `days` or `after`.
- **`after`** (`["k-mugs"]`) on a line of a line pool: said only once all these tasks are finished,
  and then, with the day's lines, before the pool's other lines. Use it so that people speak of what
  the player has done (SCR-2510).
- **`insight`** on a prompt: `{ id, pictureId, text, reward, penalty }`, a fourth answer for a player
  who has looked at that picture (it needs a `popup`). Until then the dialog says that a look around
  could give a better answer.

### Music and sound

`cfg/sounds.json` (`9to5-sound-layout`) says what plays; `lib/audio-bank.json`
(`9to5-audio-bank`) holds the clips. Both are optional. A file that is there must be the kind
its name says, else it is a problem. Every listed clip needs its file: a missing sound is an
error, like a missing picture or model, so the world cannot be saved or played.

**Built-in clips** ship with the game, and a layout names them like its own: the music
`game-clock-in`, `game-first-light`,
`game-coffee-before-the-elevator` and `game-the-door-ajar` (ChatGPT), `game-desk-bell-routine`,
`game-before-the-first-cup`, `game-ink-and-morning-light` and `game-arrival-at-desk-four`
(Gemini), `game-paper-trail` and `game-window-seat` (Claude); the effects `game-<cue>` (plus `game-door-2`); and the
greetings below. A bank clip with the same id wins. An event or NPC with no file of the
world's own gets the built-in sound, so only music needs files or a layout.

**Greeting voices.** A `person` (a character, or anyone in the people bank) may give `gender`
(`female`, `male` or `neutral`, the default) and `voice`: a voice clip id, or `random` (also the
default), which picks one of the gender's voices at every greeting. A neutral person may have any
voice; others only their gender's, or a clip of the world's own. The
ElevenLabs voices are not under the MIT license ([NOTICE](../../src/game/sound/builtin/elevenlabs/NOTICE.md)).
A build without them greets in text only. Files that name the former `game-hello-low`, `-mid` or
`-high` still load, and count as `random`.

| Gender  | Built-in voices (`game-hello-…`)                                                            |
| ------- | ------------------------------------------------------------------------------------------- |
| female  | `soft-f`, `flat-f`, `surprise-f`, `energy-f` (ElevenLabs)                                    |
| male    | `rough-m`, `cheery-m`, `vibrant-m`, `profound-m` (ElevenLabs)                               |
| neutral | none of its own: a neutral person gets any of the above                                 |

- `music.floors[]` names a music clip per floor; `music.default` plays where none is named.
- `effects[]` gives clips per `cue` (several are variations): `door`, `door-locked`, `stairs`,
  `elevator`, `mail`, `task-done`, `points`, `minigame-win`, `minigame-miss`, `meeting-start`.
- `greetings.voices[]` are clips of the audio bank that NPCs without a `voice` share, one
  each; `greetings.people[]` fixes one for such a person. A person's own `voice` comes first.
- An NPC is heard when they greet the player, greet another NPC in the player's room, or
  are clicked. The player's character is heard when a chat message is sent and when picked in the
  start popup. The World Editor's Visualize view (characters and people) sets gender and voice and plays it.
- `mood` (layout) and each clip's `mood` go into the prompts an audio AI gets.

### Building finishes

The optional [finishes file](../schemas/building-finishes.v1.schema.json) is named by a scenario's `config.finishes`; without it the renderer's default colors apply. The decoration bank holds floor and wall color presets. The appearance file’s `buildingId` must equal the blueprint’s building ID. Its optional decoration-bank basename resolves relative to the appearance file. A default or room preset requires that bank. Reject duplicate or unknown floor/space overrides and unresolved preset IDs when validating an explicitly supplied appearance file.

For each surface color use the room preset’s field, then the building default preset’s field, then the existing renderer default. For a wall shared by rooms, each face uses the space it faces. One-sided or unassigned faces fall back to the building or renderer default. Furniture and physical decor remain explicit placements in the furnishing layout.

`proceduralWindows` defaults to false; a room override `windows: false` opts a room out. A top-level
`windows` array places windows by hand: `id`, `floorId`, `spaceId`, compass `side` (`north` is the top
of the plan), optional `offsetM` (game meters from the room's west or north edge; default centered on
the longest stretch), `widthM` (1.2), `heightM` (0.9), `sillM` (1.0). A manual window must be on an
exterior wall between doors and corners, and replaces the procedural one on that side. Placement and
look: doc 07 §6.

Door leaves take the default wood color unless `defaultDoorColor` or an entry of `doorColors`
(`connectionId`, `color` as `#RRGGBB`) names another. Openings and elevator doors have no leaf to
paint. `signColors` (`board` and `text`, each `#RRGGBB`) recolors the building's wall signs, so they
read on dark walls. A blueprint connection of kind `window-door` is a single door with a window in it: it opens,
locks and is named by Access like any door, and a little of the room behind it shows through the
window while the door is shut or locked.

### Furnishing placement

Schemas: [furnishing bank v2](../schemas/furnishing-bank.v2.schema.json) and [furnishing layout v2](../schemas/furnishing-layout.v2.schema.json).

**Bank.** `assetPath` references a bundled glTF 2.0 binary file relative to the bank. Resolve it locally. Bundled GLBs are static triangle meshes with flat material colors, meter units, +Y up, +Z forward and a floor-level pivot at the center of the declared footprint. Load each asset directly. A definition with an asset and an unresolved path is an error. Definitions without an asset continue to use their existing built-in visual path.

**Layout.** Supply exactly one of `at` or `atPct`. The former is a plan-meter point. The latter is `[xPct, yPct]` on 0–100 and resolves against the referenced space's axis-aligned bounding box in plan coordinates. Each axis resolves as min + (max − min) × percent / 100. Use the resolved point as the footprint center. `yawDeg` is clockwise from the plan +x axis. At yaw 0, GLB +X maps to plan +x, GLB +Z maps to plan +y, and GLB +Y is vertical. The local width axis follows yaw. Optional `scale` is one positive uniform multiplier, default 1. The same multiplier applies to the model, footprint, and bank approach offset. Keep the asset’s native size when only its percentage position changes.

**Palettes.** An optional placement `paletteId` selects a named `KHR_materials_variants` variant in its referenced GLB. The bundled assets provide `warm` and `cool`, with colors for all material slots. Omit `paletteId` to render the GLB’s original materials. Report an unknown palette or a palette on a built-in prop with the placement ID. Apply each selected variant to that instance so two placements sharing one geometry can show different colors. Palettes change materials only. Geometry, footprints and approaches stay the same.

**Interaction.** `interactionOffsetM` in the bank is a local `[width-axis, depth-axis]` offset from the pivot. Scale and rotate it with the asset so its approach follows the object. An explicit layout `interactionAt` overrides the bank default and is an absolute plan-meter point. Keep native meter sizes and offsets in the renderer's prop unit scale. The app verifies the resolved approaches and colliders in its actual navigation space.

**Fit.** The percentages select a point. Validate the entire rotated, scaled footprint against the actual room polygon, solid neighbors, and accessible door clearance in the app. A percentage point can lie outside an irregular room. Diagnose the offending placement if it cannot fit. Placement code does not silently move or resize it.

### Walking NPCs

An NPC placement may add `walk`; without it the NPC stays at `at` all day.

```json
"walk": {
  "where": { "type": "route", "rooms": ["f1-kitchen", "f1-conference", "f1-corridor"] },
  "when": { "type": "scheduled", "times": ["09:05", "10:30", "12:00"] }
}
```

- `where.type` `random`: each time they set off they head for a random room of `rooms` (never the room they are leaving, when there is a choice). `route`: the next room of `rooms` in order, starting again after the last (at least two rooms).
- `when.type` `random`: they set off after a random wait of `everyMinutes.min`..`max` game minutes, again and again until 17:00. `scheduled`: at each `times` entry (09:00 to 16:59).
- A room is a space id on the NPC's own floor, or `{ "floorId": "f2-floor", "spaceId": "f2-it" }` for any floor. Every walker starts the day at `at` (which must be free floor) at 09:00 and must be able to walk from there to each room.
- To reach another floor a walker takes the stairs or elevator on their way (the shortest walk to it and on from where it lets off), with locked floors and doors open to them. They are on the new floor as soon as they reach it; after a clock jump, or on a floor the game has not loaded yet, they are put straight in the room.
- An NPC named in `personBindings` must not walk: a task sends the player to find them where the setup puts them.
- Walkers stop somewhere free inside the room, walk at 1.3 m/s (the player walks at 2.2 m/s), give way to the player and stop for a few seconds, turned toward the player, when clicked or addressed in chat. Their times and rooms are drawn from the run seed, so a run replays the same.
- A walker's door is drawn open while they pass, but it does not explore the room for the player. Walkers are shown and hidden by the room they are in, like everything else in a room.

### Wandering NPCs

An NPC without a `walk` may add `"wander": true`. Now and then they stroll (at 0.8 m/s) from `at`
to an object of their own room, turn to it, and go on to one more or back; they never leave the
room. They rest 1 to 2 real minutes at `at`, so they are mostly found there, and 4 to 14 seconds at
an object. The objects are the two nearest `at` among the furnishings and blueprint props in the
room that day; a room with none has them stroll to any free spot. Give a wanderer's room two objects
or more. Without `wander` an NPC stands still. They start the day at `at`, which must be free floor,
do not block the floor, give way to the player and stop when clicked, like a walker. An NPC a task
sends the player to may wander,
since they stay in their room. `wander` and `walk` together are an error.

### Greeting NPCs

An NPC placement may add `"greets": true`. Once per game day that NPC says hello to the player, with no LLM: a bubble over their head and a line in the chat.

- An NPC who is walking greets when the player enters their frontal cone (35° either side, 4 m, same room). One who stands still (or is between walks) greets when the player is within 2.5 m in the same room.
- The line is drawn from the dialogue bank line pools with `"use": "greeting"` for the person, or else for their personality (all such pools are merged). Each greeter needs at least one of them with lines.
- Every greeting says the player's first name. A line that does not hold it (write `{first}` to place it) starts with it, as "Juno! Good shoes today."
- A greeting is not a conversation: no EP, no NPC interaction entry, no social capital.
- NPCs also greet each other (SCR-1111), with or without `greets`, from the same pools. Only lines without `days` and `after` are used (those speak to the player). `{first}`, `{last}` and `{player}` then name the NPC greeted, and a line without their first name starts with it.

## Library elements

### Favors

A setup person may name a `favor`: a `fetch` task of the task bank whose `recipientKey` is bound to
that person (so they stand still), with a `reward.reputation`, a `reward.capital` or both. Doc 05,
"Favors", says when it is offered and what it pays. `favorLow`, a task of the same shape, is offered
instead in a scenario that asks one of their colors to be low (`social-low`), where `capital` takes
that color down. A task's `reward.reputation` and
`reward.capital` are paid for a fully right result; `capital` goes to the colors of the personality
type of the person who offered the task.

### Entries of one scenario

Scenarios of one world share their config files. An entry that differs between them names the
scenarios that use it (`scenarios`, a list of scenario ids):

- line pools of the dialogue bank, and the questions of the question bank;
- a day of an NPC in the setup (`npcPlacements[].days[]`) and a day of an object task;
- a picture of the picture layout;
- a headline and a line of the endings.

An entry without `scenarios` is used by every scenario. A scenario plays the files without the
entries that do not name it, so every id its files point to must be left in. Entries that share an id
or a weekday must be for different scenarios. Order matters as before, among the entries the scenario
keeps. A meeting's question needs no `scenarios`: only a schedule with that meeting asks it. An
unknown scenario id is an error.

**Access, Schedule and Sounds** have one file per world. What one scenario has of its own goes
under `scenarios` in that file, by scenario id, and each field named there replaces the file's own
for that scenario: `doors` and `floors` (access), `days` (schedule), `mood`, `music`, `effects` and
`greetings` (sounds). Every scenario that uses one of these elements names the same file.

### Finishes, furnishings and pictures of one scenario

The finishes, the furnishing layout and the picture layout hold the **defaults of every scenario at
the top** and what a scenario changes under `scenarios`, by scenario id, so that a later scenario of
a story can look different in the same building without repeating the rest:

| File       | Under `scenarios.<id>`                                                                     |
| ---------- | ------------------------------------------------------------------------------------------ |
| Finishes   | `defaultPresetId`, `defaultDoorColor`, `signColors`, `proceduralWindows` (each replaces); `roomOverrides` (by room), `doorColors` (by door), `windows` (by id) |
| Furnishings | `placements` (by id), `remove`                                                            |
| Pictures   | `pictures` (by id), `remove`                                                               |

An entry of a list takes the place of the default with the same room, door or id, and is added when
there is none. It is written whole. `remove` lists ids of defaults the scenario does not have. Each
scenario is checked as it is played: its footprints, approaches and reachability, and the ids other
files name. So a placement that a task, a binding or the Access element names may be moved but not
removed.

```json
{
  "format": "9to5-furnishing-layout",
  "placements": [{ "id": "desk", "furnishingId": "desk-computer", "...": "..." }],
  "scenarios": {
    "the-sequel": {
      "placements": [{ "id": "trophy-shelf", "furnishingId": "supply-shelf", "...": "..." }],
      "remove": ["old-crates"]
    }
  }
}
```

### Social questions

An NPC asks their own questions when they have any, else their type's, else the ones that name
nobody. Give each at least two, since a player with Networker is asked a second one.

An answer's `result` sets its odds of landing on the colors of the NPC's type ([05](05-gameplay.md)).
Without results, good, okay and poor are given to the answers at random on the run seed.

### Personality types

A personality has an `id`, a `label` and what it stands for:

The four social capitals are `skill`, `vibe`, `power` and `rules`. Files that use the earlier names
(`competence`, `warmth`, `assertiveness`, `conventionality`) still load: they are renamed as they are
read.

- `capital`: one social capital (`skill`, `vibe`, `power`, `rules`); or
- `capitals`: a list instead, two for a pair (in any order) or none for a neutral type; or
- `color` only: a type that stands for no capital and changes nothing by itself.

With `capital` or `capitals` the type is shown in those bars' colors (a pair in both, a neutral one in grey) and `color` is not used.

The tutorial worlds use these types (a convention, not a rule of the format):

| Type       | Capitals                        |
| ---------- | ------------------------------- |
| Expert     | skill                      |
| Host       | vibe                          |
| Driver     | power                   |
| Keeper     | rules                 |
| Mentor     | skill, vibe              |
| Strategist | skill, power       |
| Auditor    | skill, rules     |
| Champion   | vibe, power           |
| Diplomat   | vibe, rules         |
| Captain    | power, rules  |
| Regular    | none                            |

Greetings, work talks and the AI chat manner follow the personality unless the person has their own:

- A conversation offer in the setup may name its `promptId`, for a talk that belongs to one day (a goodbye on Friday, a question that opens a door). It must be one this NPC could ask, may be named only once, and is never drawn for another day. Without it a prompt is drawn from the rest.
- `manner` on a person (people bank, up to 240 characters) replaces the personality label in chat prompts.
- `network` on a person (SCR-2670): `needs`, one or two of `{axis, min}` or `{axis, max}`, and `line`, what they say when networked. A one-color person has one need on their color, a two-color person one on each, and a neutral person any, with low values. A person without it cannot be networked. The rules are in doc 05, Networking.
- A greeting pool in the dialogue bank, or a work prompt in the question bank, names exactly one of `personalityId` and `personId`. A person who has greeting pools of their own uses only those; the same goes for work prompts. Meeting questions do not count.

## Rules across files

### Which element uses which

A schema's top-level `x-uses` lists the formats whose ids or keys that file names. It is the one
source of the editor's **Dependencies** buttons and the arrows of the Help map; world files do
not repeat it (an AI reads a world's actual links from its config files). Add to it when a schema
gains a field that names something in another element. The scenarios schema is generated, so its list
is `scenariosMeta` in `src/workweek/package.ts`.

### Files and what they own

| File | Owns | Resolves to |
|---|---|---|
| `bp/blueprint.json` | Building geometry, spaces, connections, start points | `blueprint-spec/` |
| setup.json (version 3) | NPC placements and weekday offers, room/person/object aliases | Blueprint, furnishing layout, gameplay banks and player schedule |
| furnishing-bank.json | Reusable furnishing types, metric footprints, collision and interaction metadata, and optional GLB paths | Bundled assets relative to the bank, or existing built-in visuals |
| furnishings.json | Fixed meter or percentage placements, yaw, optional scale and palette, approach overrides, eligible starting point instances | Plan IDs and furnishing definitions |
| decoration-bank.json | Reusable floor and wall color presets, with at least one color per preset | Loaded through the optional building finishes file |
| building-finishes.json | Optional building-wide default preset, room preset overrides and procedural window opt-in | Blueprint building/floor/space IDs and the optional decoration bank |
| access.json | Optional. Per door: `open`/`closed` and `locked`/`unlocked` at the start; per floor: accessible or not; an optional weekday and time when it unlocks; per door also `unlocksOnAccept`, a task whose acceptance unlocks it. A task's `reward.unlock` (fully right result) or a dialogue choice's `reward.unlock` (when it pays off) can open them too | Blueprint connection and floor IDs |
| question-bank.json | `reputation`: work talk prompts, signed Reputation choices and optional `insight`. `social`: questions for the offline social test, each with exactly three answers (`id`, `text`); an answer may say how it lands (`result`: `good`, `okay` or `poor`, all three or none) and what the NPC says back (`reply`). A question may belong to one person (`personId`) or one type (`personalityId`). See "Social questions"; fewer than two social questions repeat | Person or personality IDs, picture IDs |
| people-bank.json | Fictional people, personality types (see "Personality types"), optional `manner` for AI chat, optional `network`, optional looks (`person`: height, size, skin, clothing and hair colors, hair).  | Personality IDs |
| dialogue-bank.json | Ambient, follow-up and greeting pools | Personality or person IDs and follow-up pool IDs |
| trivia-bank.json | Category/subcategory taxonomy, five-choice questions, answer IDs and explanations; a trivia question, a work prompt and a social question may each set `seconds`, its time to answer (doc 05 §4) | Local taxonomy and optional source URLs |
| sudoku-puzzles-bank.json | Sudoku levels with givens and completed grids | Puzzle-bank envelope plus the Sudoku schema |
| task-bank.json | Reusable task activities, difficulty, EP, PP range and trivia/puzzle selection rules | Logical setup aliases, question/puzzle IDs and pools |
| schedule-bank.json | Reusable email text and meeting definitions, including ordered tasks. A meeting may hold `dialogue` (opening lines, each with the speaker's NPC name) and `briefing`: by task or prompt id of that meeting, what its sender says at the step (any other id is rejected). The bank may name `meetingImageId`, the picture shown while people talk | Task IDs for meeting activities; image ID |
| player-schedule-setup.json | Weekday email occurrences, task offer deadlines, meeting candidates and per-day counts | Schedule templates, task definitions, setup room aliases |
| gameplay-rules.json | Shared system constants and tunable defaults | Engine rules described in the gameplay guide |
| image-bank.json | Pictures, as SVG text (`svg`) or `.svg`/`.png`/`.jpg` files beside the bank (`file`, ≤ 2 MB; PNG and JPEG at most 4096 pixels a side) | None |
| pictures.json | Where pictures hang: a wall side (`side`, `offsetM`, `bottomM`) or the floor (`at` or `atPct`, `yawDeg`), `widthM`, `heightM`, optional `popup` `{title, text}`, optional `days` | Image ids, blueprint rooms |
| audio-bank.json | Clips: `kind` (`music`, `effect`, `voice`), a file beside the bank (≤ 8 MB), optional `mood` for the AI prompt, optional `credit` (who made it) | None |
| sounds.json | Music per floor, clips per event, greeting voices ([Music and sound](#music-and-sound)) | Clip ids, floors, people |
| `lib/assets/*.glb` | Models: one JSON chunk, at most 2 MB, all data inside the file (no `uri` other than `data:`) | None |
| `<game>-puzzles-bank.json` | Levels of one minigame (doc 05 §7). A world needs none: every game has built-in levels (doc 05 §7). A Meeting Memory level may name its faces in `people`: `{ "personId" }` for an NPC, or `{ "name", "person" }` (looks) for someone made up, such as a visitor | Puzzle-bank envelope plus the game's schema |
| endings.json | `headlines` and `lines` with `when` conditions | Tasks, epics, prompts, collectible sets |
| collectibles.json | Optional. Sets of things hidden in the building, each with a hint, a flavor text and a place | Image ids, blueprint rooms |
| perks.json | Optional. Whether players enable perks with EP, which ones and their prices | |

A JSON file of a world may be at most 2 MB. A file over a limit is reported as a problem, and the
world does not play.

A wall picture keeps its shape inside its box, lies on one unbroken stretch of wall and is clear of doors,
windows and other pictures. Wall offsets and sizes are in game meters; floor positions in plan
meters. `desktopImageId` (optional) names the image shown faintly behind the starting point's desktop,
such as the company's logo.

### References and coordinates

- Packaged files are loaded as data. IDs for new content use lowercase kebab case. Blueprint IDs are opaque and case-sensitive. Every floor and space has a `label` and may have a `description`; no two spaces of a floor share both. A wall sign shows the label large and the description small (corridors have none), and lists show "101 · West Office".
- A concrete space reference uses the setup building ID, floor ID and space ID. The same floor ID scopes entrance connection references. Layout and setup building IDs must equal the selected plan building ID. Preserve IDs during compile and rendering, including original IDs where runtime IDs differ. 
- Blueprint coordinates use meters, x right and y down. Convert placement centers and explicit approaches with the same plan-to-world transform used by the associated space. [Furnishing placement](#furnishing-placement) defines the room-relative option and asset alignment.
- The furnishing layout places every object explicitly, including plants. The separate appearance file applies color presets to surfaces.
- Keep instance IDs when moving or rotating an item. The floor plan continues to describe built geometry. Game content remains in the respective banks and setup.
- A task can use a logical room, NPC or pickup key independently of the building. These aliases are resolved once against setup. Unknown targets are errors, with no silent substitute room.
- A task may list `requires` (task ids finished first; no cycles, not on meeting tasks) and an `epicId`. Epics are declared in the task bank (`epics`: id, name, description, optional `reward` with `ep`, `pp`, `unlock`), paid once when all their tasks are finished. A finished task only makes the next offer available: each step still needs a mail or NPC offer that comes late enough.
- The `.world`'s `days` (1 to 5, five when left out) says how many days are played, from Monday. The NPC and schedule day arrays hold exactly those days, once each, in order, and no deadline or objective may fall after the last one. The last day ends the run: its ending, finish bonus and the unlock of a scenario that `requires` this one happen then. An NPC's omitted daily offer is ambient only. Exactly one offer may exist for a single NPC and day. The authored schedule allows zero or more fixed-time email records and a meeting candidate pool with an explicit draw count.
- All content IDs are unique within their collection. Question choice IDs and line IDs are local to their parent. Meeting candidate and email/offer occurrence IDs in the player schedule are unique across the week. NPC offer IDs are derived deterministically from NPC instance ID and weekday. Meeting task instance IDs use occurrence ID plus task index. Reusing a task template produces a distinct attempt for each offer.

### Validation beyond JSON Schema

Reject missing or incompatible files, duplicate IDs and weekdays, unresolved references, unknown game modules, invalid reward/reputation ranges, invalid question answer keys, invalid Sudoku solution grids or givens that disagree with the reference solution, empty or too-small task pools, and deadlines that are not strictly later than the offer time or are after 17:00. For an NPC slot use 09:00 as the earliest possible appearance. For meeting candidates enforce valid durations, earliest workday start, and latest end at 16:30. An invitation references a same-day candidate and must arrive before that candidate starts. An NPC day may offer a same-day candidate with `meetingOffer`. A candidate that neither an email nor an NPC offers gets an Inbox invitation written by the game at `appearsAt` (from 09:00, before its start; default 09:00). A meeting is on the calendar only once accepted.

Require at least one accessible author-marked workstation with a standable approach. Require all active NPCs, pickup points and meeting entrances to be reachable from each candidate start under the game's actual navigation rules and collision footprints. Validate furnishing footprints and approaches against plan geometry and other solids. Validate that an entrance connection touches its referenced room and has a walkable approach. Gaps and unmapped IDs need diagnostics naming the file and affected ID. 

**Access.** Anything not listed is closed, unlocked and accessible. The softlock check reports an
**error** only when the player is truly stuck (start floor closed, or the start room can never be
left, or only through a reward that can be missed); an unreachable meeting room, pickup, recipient
or NPC is a **warning**. The door in front of a meeting room must be open by the end of the
joining window. Problems name the file and the id. Saving refuses any broken reference (a file the
`.world` names that is missing, a failed schema, an unknown id or room, a missing start room, an
invalid GLB).

### Deterministic selection and availability

- Initialize a seeded run from a stable ordered candidate list. Derive random streams or persisted draws scoped by logical event, such as an offer ID. Unrelated ambient interactions must not change calendar or task selections.
- Fixed selectors preserve authored order. Draw selectors filter by the listed game type or trivia taxonomy and optional difficulty, then sample the declared count without replacement within that task. Across tasks, prefer unseen items when possible and allow reuse when the bank is too small; explicit selections override that preference. If a task pool cannot supply its count before applying any cross-task preference, fail setup validation. Persist the selected task data/IDs by instance and restore the same results on reload or reopen.
- Pick one eligible authored starting point at run start. Reuse its approach and instance all week. The blueprint start list is for blueprint-only play.
- Each day draw the specified count of meeting candidates, which may overlap. Sort eligible candidates by ID, seed-shuffle, and take the first ones. Reject a count larger than the pool. Save selected IDs for the week. An invitation to an unselected occurrence is suppressed. Calendar is a view of the selected occurrences.
- Resolve timed Inbox offers and NPC schedules from authored entries. Runtime randomizes eligible puzzle, question and conversation content and the candidate meetings. It keeps email times, furniture, finishes and NPC positions fixed. It does not generate new levels or resample a previously shown offer. See doc 05 §8 for the answered-prompt exception.

## How to write a world

1. Start from a copy of the Full World Test or **Create world**. Load the blueprint by itself and check the architecture and IDs.
2. Author the furnishing bank and fixed layout. Walk from each starting office to every interactive approach and test doors. Iterate on furnishing layout independently of the work schedule. Assign color presets with the separate building finishes file. Keep physical decor in the furnishing layout. Use plans, dimensions and stable placement IDs to describe wanted changes.
3. Add fictional people and personality types (a label with `capital` or `capitals`). Use one distinct work stance per personality and author plausible tradeoffs with both positive and negative Reputation choices. Add ambient and follow-up lines in their own role-specific pools. Avoid a universal “correct” Reputation response.
4. Author clearly tagged trivia and use prebuilt puzzle banks. Five plausible choices with one clear answer, an explanation, and a source when applicable make factual questions reviewable. Fit question subject and wording to the task context. Minigames need no authoring: name a game and a difficulty (doc 05 §7).
5. Create reusable tasks first, then wire them to weekday Inbox or NPC offers with visible deadlines. Put times and allowed meeting candidates in the player schedule, and room bindings and NPC offers in the setup. Chain tasks with `requires` and group them with `epicId` and an entry in `epics`; offer each step on the same day as, or after, the step before it. Offer meetings with an email (`meetingCandidateId`) or an NPC day (`meetingOffer`); only accepted meetings reach the calendar, and meetings may overlap.
6. Validate before sharing it. Test with fixed selections first, then add banks large enough for seeded variety. Load different seeds to verify diversity while the fixed layout stays consistent.
7. Keep authorship and runtime separate. An AI can propose or generate bank data offline during authoring. A reviewer approves accuracy, fairness, level solutions and tone. Player Chat and hints are runtime features. They have no role in authoring puzzle or trivia banks.

## For an AI writing a world

1. Make one folder named in lower-case words with dashes (`my-office`).
2. Write the blueprint by `blueprint-spec/authoring-handoff.md` as `bp/blueprint.json`, the banks
   into `lib/` and the Manifest elements into `cfg/` by "How to write a world" above. The setup is
   version 3: leave out `files` and `puzzleBanks` (they are in the `.world`), and building finishes
   need no `decorationBank` field.
3. Write `my-office.world` as above, with at least one scenario. Do not copy counts or element lists
   into it.
4. Return the folder as separate files with their paths, or as a .zip of the folder.

## The Full World Test and its coverage

`content/tutorial/full-world-test/` is the baseline for testing every schema and element. When a feature changes or adds a schema field or enum value, put a sample of it in this
world in the same change. `test/presets/full-world-coverage.test.ts` walks each schema
against the world's files and fails for any property, enum value or `const` the schemas offer
and the world does not use. It lists each exception with its reason (a building has one scale
method; two scenarios cannot show three values of a look field).
It also fails when a newly bundled schema has no file in the world.

**Building** (36 m by 14 m, three floors (floor 3 covers only the north part), `fb-full-world-test`). One long corridor runs along y = 6 to 8 on every floor; both start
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
`proceduralWindows` is on: each room with an exterior wall gets one window per exterior side, except the two opted-out rooms. Four manual `windows` cover every `side` and each optional field: the west office's north wall (offset 3 m, 2.4 m wide, 1.2 m high, sill 0.8 m), the conference room's south wall and west wall (offset 2 m) and the copy room's east wall. A manual window replaces the procedural one on that side. Windows are glass and frame only: no collision, no effect on navigation, hidden with their wall when the wall fades or lowers, shown in first person. The World Inspector reports a manual window on an interior wall, over a door or past the end of its wall.

**Content**: every difficulty (easy, medium, hard, extreme) has a trivia question, a Sudoku and a task; a
task offer or schedule email deadline falls on each weekday; a conversation offer carries a
reputation range; a furnishing placement uses an absolute `at`; definitions use `color` and `modelKey`.

Check a package with the World Inspector, which lists every problem.

## Tutorial worlds

Besides the Full World Test, `content/tutorial/` holds one small "Tutorial: …" world per mechanic (`tutorial-*/`). They serve both new players and developer testing, so each follows the same pattern:

- It teaches one mechanic and leaves the others out. Work talks appear only where the mechanic needs them: Social Capital, Reputation and Minimum Reputation (Reputation moves only through talks and meetings).
- It lasts one day and has one simple objective that shows the mechanic. The day ends by itself once it is met (`goHome.auto`), except in Leaving Work Early and Endings, where pressing Leave Work is the mechanic.
- Names are short (Bob, Carol, Dan) with the title "Coworker", and tasks are named for what they ask.
- It needs as little walking as possible: what it uses is in the starting room, unless leaving it is the mechanic (locked doors and floors, floor changes, walking NPCs, meetings). Such a start room is locked until 16:59 (a lock on a start room needs an unlock time). Perks and Collectibles stay open.

They use the Full World Test building: its ground floor alone, or all floors where the mechanic needs them (`test/e2e/play-presets.test.ts` checks the walls and rooms match). `test/e2e/tutorials.test.ts` checks that every objective can be met. The format asks for at least one NPC, work-talk prompt, task and quiz question, so a world that uses none of one keeps a single quiet one. Full World Test is the exception to all of this: it samples every feature for developers. Engine tests that need more than a tutorial teaches use frozen worlds under `test/fixtures/worlds/`. A change to a built-in world sets `modified` in its `.world` to the current time (a full ISO timestamp), so the lobby shows "Updated" until it is played again.

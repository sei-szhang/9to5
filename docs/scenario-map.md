# How a scenario fits together

A 9to5 scenario is one folder. This page shows which files it holds, what each one does and which
file depends on which. Use it when you edit a scenario in the Scenario Editor, or when you ask an
AI to write one.

## The big picture

```
                         my-office.scnr           the package: the one file that lists the rest
                               |
        +----------------------+-----------------------------+
        |                      |                             |
  bp/blueprint.json      lib/  (the library)           cfg/variants.json
  the building           banks every variant           who plays, where, and
  (floors, rooms,        shares                        which configs they use
  doors, stairs)              |                             |
        ^                     |                             v
        |                     |              cfg/ (the configs, one set per variant)
        |                     |                  setup.json            coworkers
        |                     |                  furnishings.json      furniture layout
        +---------------------+------------------ player-schedule-setup.json   the day
                              |                  gameplay-rules.json   rewards, timing
                              |                  building-finishes.json   colors of rooms
                              v
                    lib/assets/*.glb   3D models named by the furnishing bank
```

Read it from the top: the `.scnr` names every file, the **blueprint** is the building everything
else is placed in, the **library** holds the content, and the **configs** say how one variant
uses that content.

## The three kinds of file

| Kind | Where | What it is |
| ---- | ----- | ---------- |
| Package | `<name>.scnr` | Name, author, the path of every file and the variants file |
| Blueprint | `bp/blueprint.json` | The building: floors, walls, rooms, doors, stairs, elevators |
| Library | `lib/*.json`, `lib/assets/*.glb` | Banks of content that every variant shares |
| Config | `cfg/*.json` | How one variant uses the blueprint and the library |

## What depends on what

An arrow means "refers to ids in". If you rename or delete an id, fix everything to its left.

```
 people-bank ------> dialogue-bank
 social-question-bank (optional; no references, the offline social test maps people-bank ranges to its answers)
 task-bank --------> dialogue-bank, trivia-bank, sudoku-puzzles-bank
 schedule-bank ----> task-bank

 setup (coworkers) -> blueprint (rooms), people-bank, dialogue-bank, task-bank
 furnishings -------> blueprint (rooms), furnishing-bank (+ its GLB models and palettes)
 player-schedule ---> blueprint (rooms), schedule-bank, task-bank
 gameplay-rules ----> task-bank, schedule-bank
 building-finishes -> blueprint (rooms), decoration-bank
 access            -> blueprint (doors, floors); task-bank and dialogue-bank rewards `unlock` them
 variants ----------> blueprint (start room), and one setup / furnishings /
                      player-schedule / rules / finishes file each
```

## What each file does

**Library**

- `furnishing-bank.json`: the furniture and props that can be placed: size, color, GLB model.
- `decoration-bank.json`: wall and floor colors (presets).
- `people-bank.json`: the coworkers: name, title, personality and looks.
- `dialogue-bank.json`: what coworkers say, by personality, and the work-talk answers.
- `social-question-bank.json` (optional): the questions "Test social interaction" asks when no AI is connected, three answers each.
- `task-bank.json`: the tasks that can be offered: type, difficulty, rewards and timing.
- `schedule-bank.json`: the timed events of a day (mail, meetings) and the tasks they offer. A meeting template lists its trivia or minigame `taskIds`, optional opening `dialogue` and optional `promptIds` (reputation questions from `dialogue-bank.json`).
- `trivia-bank.json`, `sudoku-puzzles-bank.json`: the questions and puzzle boards that tasks draw on.
- `assets/*.glb`: the 3D models. Add them in the Library's **Assets** tab.

**Configs** (one file per variant, or shared)

- `variants.json`: the ways to play: player name, title, looks, start room and the config files used.
- `setup.json`: which coworker stands where (or walks around their floor, `walk`), and which dialogue and tasks they are bound to.
- `furnishings.json`: where each furnishing goes; any mix of palettes.
- `player-schedule-setup.json`: which schedule entries your day uses and where they happen.
- `gameplay-rules.json`: the numbers behind rewards, penalties and timing.
- `access.json` (optional): which doors start open or locked, which floors are closed, and when they unlock.
- `building-finishes.json`: which finish each room gets.

## When you save

The editor checks every link before it saves. A scenario with a broken link cannot be saved: it
names the files that are missing, the ids that no bank holds, the rooms the blueprint lacks and the
GLB models that are not in `lib/assets/`. Fix the list, then save again. Use **Save** in the
scenario header to save related files together.

## Editing outside the editor

The files are plain JSON. Edit them with any editor, then press **Refresh** in the Scenario Editor
to load them. If you also changed the same file in the editor, you choose which copy to keep. If a
file was deleted on disk, the editor still holds it, and Save writes it again.

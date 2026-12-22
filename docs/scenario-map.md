# How a scenario fits together

A scenario is one folder. The Scenario Editor shows it as tabs: **Blueprint** is the building,
**Library** holds content that every variant shares, and **Config** says how a variant uses it.

In the diagram, **yellow** boxes are Config tabs and **blue** boxes are Library tabs. An arrow
means "uses names from". If you rename or delete something, fix whatever points to it.

```mermaid
flowchart TD
  coworkers[Coworkers]:::config
  layout[Furnishings]:::config
  schedule[Schedule]:::config
  finishes[Finishes]:::config
  people[People]
  assets[Assets]
  events[Events]
  decor[Decor]
  tasks[Tasks]
  dialogue[Dialogue]
  trivia[Trivia]
  puzzles[Puzzles]
  coworkers --> people
  coworkers --> dialogue
  coworkers --> tasks
  coworkers --> layout
  layout --> assets
  schedule --> events
  schedule --> tasks
  schedule --> coworkers
  finishes --> decor
  dialogue --> people
  events --> tasks
  events --> dialogue
  tasks --> trivia
  tasks --> puzzles
  tasks -.-> coworkers
  classDef config fill:#fff3d6,stroke:#b7791f
```

The dotted arrow is for talk and fetch tasks, which name people, rooms and objects by keys that
**Coworkers** sets.

**Variants** (a Config tab) picks the Config files and a start room. **Coworkers**, **Furnishings**,
**Finishes**, **Access**, **Variants** and the rewards in **Tasks** and **Dialogue** also name rooms,
doors or floors of the **Blueprint**. In the editor, the **Go to** buttons next to **Validate JSON** open whatever
the current file uses.

## Blueprint and package

| Tab | File | What it holds |
| --- | ---- | ------------- |
| Blueprint | `bp/blueprint.json` | Floors, walls, rooms, doors, stairs and elevators |
| Box above the tabs | `<name>.scnr` | Name, author and the list of every file |

## Config

| Tab | File | What it holds |
| --- | ---- | ------------- |
| Variants | `cfg/variants.json` | The ways to play: player, looks, intro, start room, config files |
| Coworkers | `cfg/setup.json` | Where coworkers stand or walk, and their dialogue and tasks |
| Furnishings | `cfg/furnishings.json` | Where each piece of furniture goes, and its palette |
| Schedule | `cfg/player-schedule-setup.json` | When mail arrives and which meetings can happen, and where |
| Rules | `cfg/gameplay-rules.json` | Clock, Reputation range and meeting limits |
| Finishes | `cfg/building-finishes.json` | Wall, floor and door finishes and windows |
| Access | `cfg/access.json` (optional) | Locked doors, closed floors and when they open |

## Library

| Tab | File | What it holds |
| --- | ---- | ------------- |
| Assets | `lib/furnishing-bank.json`, `lib/assets/*.glb` | Furniture and props: size, color and 3D model (**GLB** sub-tab) |
| Decor | `lib/decoration-bank.json` | Finish and palette presets |
| People | `lib/people-bank.json` | Coworkers: name, title, personality and looks |
| Dialogue | `lib/dialogue-bank.json` | What coworkers say, and work-talk answers and what they unlock |
| Social | `lib/social-question-bank.json` (optional) | Questions for "Test social interaction" without AI |
| Events | `lib/schedule-bank.json` | Email texts and meeting templates |
| Tasks | `lib/task-bank.json` | Tasks and epics: type, difficulty, rewards, timing, unlocks and which tasks come first |
| Trivia | `lib/trivia-bank.json` | Multiple-choice questions |
| Puzzles | `lib/sudoku-puzzles-bank.json` | Sudoku boards |

## Saving and outside editing

A scenario with a broken link cannot be saved. The editor lists what is missing; fix it and save
again. If you edit the files in another editor, press **Refresh** to load them.

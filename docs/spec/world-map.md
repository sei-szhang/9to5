# How a world fits together

A world is one folder. The World Editor shows it as tabs: **Blueprint** is the building,
**Library** holds content that every scenario shares, and **Manifest** says how a scenario uses it. These three are the
world's **sections**, and each holds **elements**.

A file at the top of the folder, the **world package**, lists everything in it. In the
**World Inspector**, **Create world** makes a new one and **Copy** gives you your own copy of
any world, kept in `content/user/<name>/` or in this browser. **Inspect** opens one to view or
edit.

Each section has its own color, on its tab, its **Dependencies** buttons and in the diagram:
**light blue** is the Blueprint, **light green** the Manifest and **light orange** the Library. An arrow means "uses names from". If you rename or delete something, fix whatever points to it.

```mermaid
flowchart TD
  subgraph manifest [Manifest]
    scenarios[Scenarios]:::manifest
    characters[Characters]:::manifest
    colleagues[Colleagues]:::manifest
    layout[Furnishings]:::manifest
    schedule[Schedule]:::manifest
    finishes[Finishes]:::manifest
    access[Access]:::manifest
    pictures[Pictures]:::manifest
    sounds[Sounds]:::manifest
    rules[Rules]:::manifest
    collectibles[Collectibles]:::manifest
    perks[Perks]:::manifest
    endings[Endings]:::manifest
  end
  subgraph library [Library]
    events[Events]:::library
    dialogue[Dialogue]:::library
    tasks[Tasks]:::library
    assets[Assets]:::library
    decor[Decor]:::library
    images[Images]:::library
    audio[Audio]:::library
    people[People]:::library
    trivia[Trivia]:::library
    puzzles[Minigames]:::library
    social[Social]:::library
  end
  blueprint[Blueprint]:::blueprint
  scenarios --> characters
  scenarios --> colleagues
  scenarios --> layout
  scenarios --> schedule
  scenarios --> rules
  scenarios --> finishes
  scenarios --> access
  scenarios --> pictures
  pictures --> images
  pictures --> blueprint
  scenarios --> sounds
  sounds --> audio
  sounds --> people
  sounds --> blueprint
  scenarios --> endings
  endings --> tasks
  endings --> dialogue
  endings --> collectibles
  scenarios --> collectibles
  scenarios --> perks
  collectibles --> images
  collectibles --> blueprint
  scenarios --> blueprint
  scenarios --> tasks
  colleagues --> people
  colleagues --> dialogue
  colleagues --> tasks
  colleagues --> layout
  colleagues --> blueprint
  layout --> assets
  layout --> blueprint
  schedule --> events
  schedule --> tasks
  schedule --> colleagues
  finishes --> decor
  finishes --> blueprint
  access --> blueprint
  access --> tasks
  dialogue --> people
  dialogue --> blueprint
  dialogue --> pictures
  events --> tasks
  events --> dialogue
  tasks --> trivia
  tasks --> puzzles
  tasks -.-> colleagues
  tasks --> blueprint
  tasks --> images
  classDef blueprint fill:#cfe6fb,stroke:#1d5f99
  classDef manifest fill:#d5efd2,stroke:#2e7d32
  classDef library fill:#ffe0bd,stroke:#a85a00
```

The dotted arrow is for talk and fetch tasks, which name people, rooms and objects by keys that
**Colleagues** sets. **Social** has no arrows: it only supplies the questions for the social test
used without an AI.

**Colleagues**, **Schedule**, **Endings** and **Scenarios** name tasks, so their **Dependencies**
buttons also open the **Trivia** and **Minigames** that those tasks play.

**Scenarios** (a Manifest element) picks the Manifest elements and a start room. In the editor, the **Dependencies** buttons next
to **Validate JSON** open whatever the current element uses, in tab order. **↗** marks a button that
goes to another section.

## Blueprint and package

| Tab | File | What it holds |
| --- | ---- | ------------- |
| Blueprint | `bp/blueprint.json` | Floors, walls, rooms, doors, stairs and elevators |
| Box above the tabs | `<name>.world` | Name, author and the list of every element's file |

## Manifest

| Tab | File | What it holds |
| --- | ---- | ------------- |
| Characters | `cfg/characters.json` | Who the player can be: name, looks and strengths (**Visualize** sub-tab) |
| Scenarios | `cfg/scenarios.json` | The ways to play: default character, job, intro, start room, difficulty, starting values, daily objectives, minimum Reputation, Manifest elements |
| Colleagues | `cfg/setup.json` | Where colleagues stand or walk, and their dialogue and tasks |
| Furnishings | `cfg/furnishings.json` | Where each piece of furniture goes, and its palette |
| Schedule | `cfg/player-schedule-setup.json` | When mail arrives and which meetings can happen, and where |
| Rules | `cfg/gameplay-rules.json` | Clock, Reputation range and meeting limits |
| Finishes | `cfg/building-finishes.json` | Wall, floor and door finishes and windows |
| Access | `cfg/access.json` (optional) | Locked doors, closed floors and when they open |
| Pictures | `cfg/pictures.json` (optional) | Which pictures hang on walls and lie on floors (**Preview** sub-tab) |
| Sounds | `cfg/sounds.json` (optional) | Which music plays on each floor and which sound each event makes |
| Endings | `cfg/endings.json` (optional) | The text a finished week ends with |
| Collectibles | `cfg/collectibles.json` (optional) | Things hidden in the building, in sets, with a hint and a few words each |
| Perks | `cfg/perks.json` (optional) | Whether players enable perks with EP, which ones and their prices |

## Library

| Tab | File | What it holds |
| --- | ---- | ------------- |
| Assets | `lib/furnishing-bank.json`, `lib/assets/*.glb` | Furniture and props: size, color and 3D model (**GLB** sub-tab) |
| Decor | `lib/decoration-bank.json` | Finish and palette presets |
| Images | `lib/image-bank.json`, `lib/images/*` (optional) | Pictures for walls and floors: SVG text or files (**Preview** sub-tab) |
| Audio | `lib/audio-bank.json`, `lib/audio/*` (optional) | Music, sound effects and voices (**Preview** and **Create from AI** sub-tabs) |
| People | `lib/people-bank.json` | Colleagues: name, title, personality and looks |
| Dialogue | `lib/dialogue-bank.json` | What colleagues say, and work-talk answers and what they unlock |
| Social | `lib/social-question-bank.json` (optional) | Questions for "Test social interaction" without AI |
| Events | `lib/schedule-bank.json` | Email texts and meeting templates |
| Tasks | `lib/task-bank.json` | Tasks and epics: type, difficulty, rewards, timing, unlocks, which tasks come first and where one is played |
| Trivia | `lib/trivia-bank.json` | Multiple-choice questions |
| Minigames | `lib/sudoku-puzzles-bank.json` and one per minigame | Levels for Sudoku and each minigame |

## Saving and outside editing

A world with a broken link cannot be saved. The editor lists what is missing; fix it and save
again. If you edit the files in another editor, press **Refresh** to load them.

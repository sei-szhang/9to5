# How a world fits together

This page is the World Editor's **Help**. Each `##` heading is one of its sections.

**Contents:** [Start here](#start-here) · [The building](#the-building) · [Manifest](#manifest) ·
[Library](#library) · [How it fits together](#how-it-fits-together) ·
[Saving and playing](#saving-and-playing) · [Making content with AI](#making-content-with-ai) ·
[Working with files](#working-with-files)

## Start here

A **world** is one office you can play: the building, the people in it, their tasks and the rules.
In the **World Inspector**, **Create world** starts a new one and **Copy** gives you your own copy
of any world. **Inspect** opens one to look at or change. Built-in worlds are read-only, so copy
one first.

The editor has four tabs:

- **Blueprint** is the building.
- **Manifest** says how this world uses it: who stands where, what happens when, and the rules.
- **Library** holds the content itself: people, tasks, objects, pictures and sounds.
- **Create from AI** asks an AI to write the whole world.

The box above the tabs holds the world's name, description, author and source.

## The building

**Blueprint** has these views:

- **Edit**: the building as text. **Validate JSON** lists anything that is wrong.
- **View**: the map of each floor. Drag to move, zoom with the slider and click a room. Click it
  again to try the game from there.
- **Test**: pick a room, then **Play from** that room. Leaving the game brings you back here.
- **Create from AI**: describe your office, or show an AI a floor plan.

**View**, **Test** and **Create from AI** need your changes saved or discarded first.

## Manifest

| Tab | What you set there |
| --- | ------------------ |
| Characters | Who the player can be, with their looks and strengths |
| Scenarios | The ways to play: intro, start room, difficulty and daily objectives |
| NPCs | Where other people stand or walk, what they say and which tasks they give |
| Furnishings | Where each object goes and which colors it has |
| Schedule | When mail arrives and which meetings happen where |
| Rules | The clock, Reputation and meeting limits |
| Finishes | Walls, floors, doors and windows |
| Access | Locked doors, closed floors and when they open |
| Pictures | Which pictures hang on walls or lie on floors |
| Sounds | Which music plays on each floor and which sound each event makes |
| Endings | What a finished week says |
| Collectibles | Things hidden in the building, each with a hint |
| Perks | Which perks players can turn on, and their prices |

A world only needs the tabs it uses. **Visualize** and **Preview** show some of them as they look
in the game.

## Library

| Tab | What it holds |
| --- | ------------- |
| Objects | Furniture and props, with their 3D models |
| Decor | Wall, floor and color styles |
| Images | Pictures for walls and floors |
| Audio | Music, sound effects and voices |
| People | Names, titles, personalities and looks |
| Dialogue | Greetings and small talk |
| Questions | Work talk and social questions |
| Events | Emails and meetings |
| Tasks | What there is to do, what it pays and what it unlocks |
| Trivia | Multiple-choice questions |
| Minigames | Levels for Sudoku and each minigame, which you can try in **Preview** |

## How it fits together

Each tab has a color: **light blue** is the Blueprint, **light green** the Manifest and
**light orange** the Library. An arrow means "uses names from". If you rename or delete something,
fix whatever points to it.

```mermaid
flowchart TD
  subgraph manifest [Manifest]
    scenarios[Scenarios]:::manifest
    characters[Characters]:::manifest
    npcs[NPCs]:::manifest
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
    objects[Objects]:::library
    decor[Decor]:::library
    images[Images]:::library
    audio[Audio]:::library
    people[People]:::library
    trivia[Trivia]:::library
    puzzles[Minigames]:::library
    questions[Questions]:::library
  end
  blueprint[Blueprint]:::blueprint
  scenarios --> characters
  scenarios --> npcs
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
  endings --> questions
  endings --> collectibles
  endings --> people
  scenarios --> collectibles
  scenarios --> perks
  collectibles --> images
  collectibles --> blueprint
  scenarios --> blueprint
  scenarios --> tasks
  npcs --> people
  npcs --> dialogue
  npcs --> questions
  npcs --> tasks
  npcs --> layout
  npcs --> schedule
  npcs --> blueprint
  layout --> objects
  layout --> blueprint
  schedule --> events
  schedule --> tasks
  schedule --> npcs
  finishes --> decor
  finishes --> blueprint
  access --> blueprint
  access --> tasks
  dialogue --> people
  questions --> blueprint
  questions --> people
  questions --> dialogue
  questions --> pictures
  people --> audio
  characters --> audio
  events --> tasks
  events --> questions
  events --> images
  tasks --> trivia
  tasks --> puzzles
  tasks -.-> npcs
  tasks --> blueprint
  tasks --> images
  classDef blueprint fill:#cfe6fb,stroke:#1d5f99
  classDef manifest fill:#d5efd2,stroke:#2e7d32
  classDef library fill:#ffe0bd,stroke:#a85a00
```

The dotted arrow is for talk and fetch tasks, which name people, rooms and objects that **NPCs**
sets. In the editor, the **Dependencies** buttons under the file's name open what the current
tab uses, and **Used by** opens what uses it. A button's color is the tab group it opens.

## Saving and playing

- **Save** keeps your changes. **Discard changes** throws them away: hold it for a second.
- A world with a broken link cannot be saved. The editor lists what is missing.
- **Play** at the top runs the saved world. Leaving the game brings you back to the editor.
- A grayed button says why when you press it.
- **Export zip** downloads the whole world.

## Making content with AI

Each tab has **Create from AI**. **Download spec** and **Copy AI instructions** give any AI what
it needs. Paste its answer into **Edit** and press **Validate JSON**. If something is wrong, give
the list back to the AI. Save your changes before you start, so the AI sees what you see.

For sounds, the AI makes audio files instead. Put them in the world's folder, then press
**Add found sounds to the list** on the **Audio** tab's **Preview**.

## Working with files

Connect your `content/user` folder (top right of the World Inspector) to keep each world as files
on your computer. You can then edit them in any editor and press **Refresh** to load the changes.

3D models, pictures and sounds are added here, as files: put them in the world's folder, name them
in the matching tab, and press **Refresh**. A world that names a missing file cannot be saved or
played.

The world's folder holds these files:

| Tab | File |
| --- | ---- |
| Box above the tabs | `<name>.world` |
| Blueprint | `bp/blueprint.json` |
| Characters | `cfg/characters.json` |
| Scenarios | `cfg/scenarios.json` |
| NPCs | `cfg/setup.json` |
| Furnishings | `cfg/furnishings.json` |
| Schedule | `cfg/player-schedule-setup.json` |
| Rules | `cfg/gameplay-rules.json` |
| Finishes | `cfg/building-finishes.json` |
| Access | `cfg/access.json` (optional) |
| Pictures | `cfg/pictures.json` (optional) |
| Sounds | `cfg/sounds.json` (optional) |
| Endings | `cfg/endings.json` (optional) |
| Collectibles | `cfg/collectibles.json` (optional) |
| Perks | `cfg/perks.json` (optional) |
| Objects | `lib/furnishing-bank.json`, models in `lib/assets/` |
| Decor | `lib/decoration-bank.json` |
| Images | `lib/image-bank.json`, pictures in `lib/images/` |
| Audio | `lib/audio-bank.json`, sounds in `lib/audio/` |
| People | `lib/people-bank.json` |
| Dialogue | `lib/dialogue-bank.json` |
| Questions | `lib/question-bank.json` |
| Events | `lib/schedule-bank.json` |
| Tasks | `lib/task-bank.json` |
| Trivia | `lib/trivia-bank.json` |
| Minigames | `lib/sudoku-puzzles-bank.json` and one per minigame |

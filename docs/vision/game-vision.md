# Game vision

What Nine to Five is trying to be, what inspired it and where it could go. This page is about the
why. The exact rules are in [the gameplay spec](../spec/05-gameplay.md).

**Contents:** [What it is](#what-it-is) · [Who it is for](#who-it-is-for) ·
[Where it started](#where-it-started) · [What it borrows](#what-it-borrows) ·
[Design rules](#design-rules) · [What is not there yet](#what-is-not-there-yet) ·
[Where it could go](#where-it-could-go) · [How to help](#how-to-help)

## What it is

A game about a work week in an office. You take tasks from your starting point (a computer in many worlds) and from NPCs, play
quizzes and short minigames, go to meetings, keep an eye on your Reputation and try to finish Friday
with a good score. It is warm, a bit meta and safe to open at work.

The app is an engine. The building, the people, the story and the questions are data files, and the
files of one game are a **world**. Any AI that can write them, or any person, can make a new one.
The game is one HTML file that runs offline in Chrome, with nothing to install.

## Who it is for

Each of these counts as success, and no one of them comes first.

- **People who play it.** A short break that is easy to start on a work laptop.
- **People who make worlds.** Someone who has an idea and an AI, and does not want to write code.
- **People curious how it was built.** AI wrote the code, the worlds, much of the art and sound and
  this page, with a human who sets the direction and judges the result. See
  [software engineering best practices](../engineering/software-engineering-best-practices.md).

## Where it started

The first idea was to turn the floor plans of an office into a 3D level: walk a small character
around a place you know, through one compressed workday, dodging Meeting Bots on the way to your
desk. The camera looked down at an angle, as in Diablo.

The Meeting Bots are gone and the workday became a week. The building turned out to be one data file
among many, and that led to the better idea: the engine and its worlds. The wish that a world can
feel like _your_ office is still part of it.

## What it borrows

**From massively multiplayer online games** (MMOs), such as World of Warcraft and the first Guild
Wars. The game is for one player, but it is laid out like an online one.

| Borrowed                              | Here                                                                                                            |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| A screen with everything at its edges | You and your stats at the top left, the minimap at the top right, the chat window and a Menu at the bottom left |
| A chat window that is also the log    | Say something to the NPC in front of you; events and notifications share the window                             |
| Hotkeys                               | M for the map, T for tasks, H for your character sheet, and so on                                               |
| Quest givers with marks               | **!** over an NPC means something new, **?** means a goal is done here                                          |
| Quest chains and a tracker            | Tasks that lead to the next ones, grouped into epics and followed on screen                                     |
| A character sheet                     | Who you are, what you carry, what you have found and whom you know                                              |
| Fast travel                           | Teleports back to your desk, to rooms and to stairs, earned as perks                                            |
| A skill tree                          | The perk tree: spend the experience you banked, then choose one perk per tier                                   |
| A sense of progression                | New rooms and floors open, scores are kept and harder scenarios unlock                                          |
| Collecting                            | Small things hidden around the building, each with a line of text                                               |

**From other games**, as borrowed ideas or close relatives:

| Game          | What is alike                                                               | What is different                                                                      |
| ------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Persona       | A calendar that fills up, and relationships that are worth spending time on | A week, not a school year. NPCs have a personality type that says what they respond to |
| WarioWare     | Very short games with one instruction                                       | Office chores, and each one is part of a task somebody asked for                       |
| Job Simulator | The comedy of ordinary work                                                 | No headset, and the week has a score and a story                                       |
| Diablo        | The camera of the first design                                              | No combat at all                                                                       |

## Design rules

These have come out of playing it. A change that breaks one needs a good reason.

- **As little text as possible.** Help belongs in the manual, not on the screen. An empty list stays
  blank.
- **Show it, do not spell it.** A bar with a mark beats "you have 30 of 50".
- **Short and playable anywhere.** A minigame takes under 30 seconds and works with touch, mouse and
  keyboard.
- **A reason for every room.** Each one is worth a visit at least once in the week.
- **Secrets are a bonus, never a wall.** A curious player finds more; nobody else is held back.
- **No violence or harm,** no real people without their consent (public facts about public figures
  may appear in quiz questions), and no real building data in the
  repository. See [the rules for worlds](../../README.md#rules-for-worlds-and-contributions).
- **The engine owns the rules, AI writes the content.** A language model at play time is optional
  and only talks; it never changes what the game allows.

## What is not there yet

- **Breadth has run ahead of depth.** There are many systems (experience, productivity points,
  Reputation, social capital, perks, epics, collectibles) and the worlds do not all
  use them equally. A new
  player has a lot to take in.
- **Easy weeks have a lot of idle time.** In [simulated
  play](../engineering/simulated-playtesting.md), an average player spends about two thirds or more
  of an easy week with nothing required of them.
- **Few outside eyes.** It needs people who have never seen it to play it without help.
- **The main promise is not proven.** An outside AI has yet to write a full world from the guide
  that ships with the game.
- **Whether it is fun** is something only players can say.

## Where it could go

Ideas, not promises.

- **More Challenge worlds:** other quiz subjects, and minigames in place of questions. The
  [first one](../world-designs/challenge/challenge-worlds.md#video-game-1) is about video games.
- **More episodes** that continue a world's story, and scenarios that open for the ending you reached.
- **Visual editors** for every kind of file, so that a world can be made without reading JSON.
- **More worlds** in other workplaces or in places that are not workplaces at all: a school, a
  hospital, a space station.
- **Your own office**, from your own floor plans, kept on your own computer.
- **More from MMOs:** longer quest lines, titles and achievements, or records to compare with
  friends. There is no server today, so anything shared would start as a file you send.

## How to help

- **Play it** and say where you were lost or bored, in an issue on GitHub.
- **Make a world.** Use Create from AI, and report what the AI got wrong. Start from
  [best practices for world design](../world-designs/best-practices.md).
- **Build.** The visual editors and new Challenge worlds are good places to start. Read
  [the architecture](../spec/02-architecture.md) first.
- **Fork it.** It is under the MIT license, apart from the voice clips
  ([details](../../README.md#license-and-forking)).

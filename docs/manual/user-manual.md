# 9to5 user manual

The game shows this file behind the **Manual** button of the main menu. Comments such as
`help:tasks` in angle brackets pull in shared text there (the in-game Help! pages, the controls
list and the Scenario Editor's help), so edit those at their source.

## Welcome

9to5 turns an office building into a place you can walk around in, and runs a work week in it. You
are an employee: you take on tasks, talk to coworkers, go to meetings and try to finish Friday with
a good score.

![The main menu leads to Play, the Scenario Inspector, this manual, Settings and About](diagrams/app.svg)

| Main menu line         | What it is for                                               |
| ---------------------- | ------------------------------------------------------------ |
| **Play**               | Pick a scenario and a character, and start the week.         |
| **Scenario Inspector** | Look inside a scenario, check it, edit it or make a new one. |
| **Manual**             | This manual.                                                 |
| **Settings**           | Language model, graphics, day length and stored data.        |
| **About**              | Version, what your browser can do, diagnostics and the log.  |

9to5 is one HTML file that runs in your browser, preferably Chrome or Edge. Nothing is sent
anywhere unless you connect a language model in Settings.

## Quick start

1. Open `9to5.html` and choose **Play**.
2. Pick **Full Scenario Test**, choose a character and press **Play**.
3. Read the **Welcome** popup: it shows the first day's objectives, if any. The clock waits until you
   press **Start**.
4. Click the computer in front of you. Open **Help!** for a short tour, then **Inbox** for your
   first tasks.
5. Press **T** to see your tasks, do one, and watch your EP and PP grow.

![Open the game, pick a scenario, read the welcome, use the computer, do tasks](diagrams/start.svg)

## Choosing a scenario

A **scenario** is a building with its coworkers, tasks and schedule. A **variant** is one way to
play it: a character with their own desk, looks, story and difficulty.

- The **All**, **Preset** and **User** buttons filter the list. Presets come with the game; user
  scenarios are your own.
- **Blueprint**, **Manifest** and **Library** show how many parts the scenario has.
- Pick a character in the list, or **Random variant**, then press **Play**.
- **Record** shows that variant's best PP and furthest day, and the scenario's EP bank.
- **New** marks a scenario you never played. **Updated** marks one that changed since you did.
- **⚙** opens the scenario's settings: **Skills** (nothing to buy yet) and **Reset**, which clears
  the EP bank or the best PP, after asking.
- **Edit** appears on your own scenarios and opens the Scenario Editor.

### Presets that show one feature each

| Preset                    | What to try there                                          |
| ------------------------- | ---------------------------------------------------------- |
| Full Scenario Test        | Everything, on three floors, as Alice or Bob.              |
| Test: Minigames           | Quizzes and Sudoku from three coworkers next to your desk. |
| Test: Social & reputation | Work talks and social capital.                             |
| Test: Meetings            | Invitations and meetings from 9:10.                        |
| Test: Access              | Locked doors and floors, and the ways to open them.        |
| Test: Epics               | A chain of three tasks.                                    |
| Test: NPC behaviours      | Coworkers who walk around, change floors and greet you.    |
| Blueprint Schema          | A building only, for walking around.                       |

## The screen

![Avatar and scores top left, minimap and camera buttons top right, Menu and clock bottom](diagrams/screen.svg)

- **Avatar** (top left): click it, or press **H**, for your character sheet.
- **Scores** (beside it): EP, PP and Reputation, then your four **social capital** bars.
- **Minimap** (top right): click it for the full map. Under it are the **camera buttons**: reset the
  camera, first person, lock the camera behind you, and hide the minimap.
- **Menu** (bottom left): Map, Tasks, Calendar, People, Character sheet, Chat and
  Settings.
- **Clock** (bottom): the day, the time and how much of the workday has passed.
- **Chat window**: three tabs. **Chat** is what was said, **Notifications** (blue) is what asks for
  you, such as mail and meetings, and **Updates** (green) is what happened, such as rewards and
  unlocks.
- Notices pop up for new mail, rewards, unlocked doors and meetings that start. Every popup and
  window closes with the **×** at its top right, or **Esc**.

On a phone or a small window the screen is more compact and the chat window starts closed. You can
change the size of buttons and windows with **UI scale** in Settings.

### Character sheet

It has four tabs. **Identity** shows your Reputation and, in its own box, your social capital.
**Stats** has your numbers and when **Task Help Request** is ready again. **Inventory** lists what
you carry now and a log of pick-ups, deliveries and drops. **NPC interactions** is who you have
dealt with.

## Moving and looking

<!-- help:controls -->

<!-- controls -->

### First person

The eye button switches to a view at head height. Walk with W and S, turn with A and D, and step
sideways with Q and E. On a touch screen a joystick appears on the left. Right-drag to look around.

### Stairs, elevators and doors

Click stairs or an elevator to change floor; an elevator asks which floor. A floor loads the first
time you visit it. Doors open as you use them, and what is inside a room stays hidden until you
have opened it. Walls between you and the camera turn see-through.

## Maps

Press **M** or click the minimap. Click or tap a room, door, stairs, elevator, coworker or computer
for a popup that says what and where it is. **Go here** or **Go to floor** walks you there. The
search box finds rooms.

![On the full map, click a place, read its popup, then Go here](diagrams/map.svg)

A floor's map is drawn once you have been there; until then it reads **Undiscovered**, though the
search still lists its rooms. Each floor button has a dot, with words under the map: green for
unlocked, yellow for unknown, red for locked. A lock you have not met yet is only found out when you
walk to the stairs or elevator.

| On the map      | Meaning                                          |
| --------------- | ------------------------------------------------ |
| Orange mark     | Your computer                                    |
| Teal diamond    | An item you can use, once you have seen its room |
| Purple calendar | A meeting room                                   |
| Red padlock     | A locked door you have come across               |
| Green padlock   | That door after it unlocked                      |

## A day and a week

<!-- help:objective -->

A week is five workdays, 9:00 to 5:00. How long a day takes in real time is the **Work week
length** setting (6 minutes a day unless you change it). The clock stops while you are in a
meeting and at the end-of-day scorecard.

![Morning at your desk, tasks and meetings, 5 PM scorecard, next day, Friday ends the week](diagrams/week.svg)

The **scorecard** shows the day beside the earlier ones: EP, PP, tasks and more, your social
capital and whom you talked to. From it you start the next day or choose **End run**. After Friday
you can play the week again.

## Tasks

<!-- help:tasks -->

![A task is offered, accepted, then completed, abandoned or expired](diagrams/task-life.svg)

### Where tasks come from

- **Inbox**: open it on your computer. Some mail carries a task offer.
- **Coworkers**: click one to see what they offer today.
- **Meetings**: their tasks happen inside the meeting.

### Kinds of task

| Kind   | What you do                                                                            | How PP is judged        |
| ------ | -------------------------------------------------------------------------------------- | ----------------------- |
| Talk   | Go to a coworker and have the talk.                                                    | Done or not             |
| Fetch  | Use the named item to pick something up, then give it to the person or enter the room. | Done or not             |
| Trivia | Answer multiple-choice questions.                                                      | The share you got right |
| Puzzle | Solve a small Sudoku. It is not checked until you submit.                              | Solved or not           |

What you carry is listed in your character sheet's **Inventory**. Abandoning the task, or missing
its deadline, drops it. Items you can use have a yellow exclamation mark above them, and a map symbol.

### Task list

Press **T**. It is a table you can sort by any column and filter by status, type, difficulty or
text. It shows rewards, deadlines and what a task unlocks. Reopen or abandon a task there.

### Help

**Task Help Request** hides some wrong quiz answers, fills in most of a Sudoku, or improves your
odds in a work talk. It then needs a cooldown, which depends on the variant (1 to 8 game hours) and
is over again each morning. Your character sheet shows when it is ready.

### Task chains and epics

A task may need others finished first. An **epic** groups such a chain. Once you accept one of its
tasks, the list shows the epic, your progress and where to get the next step. Finishing all of it
can pay a reward.

![Finishing one step of an epic opens the next; finishing all pays the epic reward](diagrams/epic.svg)

## Scores

<!-- help:points -->

| Score              | What it measures                                               | Kept after the run             |
| ------------------ | -------------------------------------------------------------- | ------------------------------ |
| **EP**             | Experience: a fixed amount per submitted task                  | Yes, in the scenario's EP bank |
| **PP**             | Performance: how well you did, between a minimum and a maximum | Best score per variant         |
| **Reputation**     | How coworkers see your work, 0 to 100, starting at 50          | No                             |
| **Social capital** | How you come across, on four scales                            | No                             |

The EP bank counts each day of a variant once: playing Monday again adds only what you earn above
your best Monday.

## Coworkers

Click a coworker to open their dialog. Depending on the day it holds a **work talk**, a **task
offer**, a **meeting invite** or a delivery to hand over. Some coworkers walk around, and may take the stairs or elevator to other floors. They stop when
you click them or chat to them. Some greet you once a day.

![Click a coworker for work talk, offers and invites, or press Enter to chat](diagrams/coworker.svg)

### Finding people

Press **P** for the **People** directory, a list of every coworker that you can search: name, title,
their own room, where they are now, and what there is to do with them.

![Press P, search for a name, see where they are](diagrams/people.svg)

### Work talks and Reputation

A work talk offers three answers. Each shows what you can gain or lose in Reputation and the chance
of each. Some entries are locked until your Reputation is high enough; a bar shows where you stand.
Some answers open a door when they pay off.

### Chat

Press **Enter**, type, and press Enter again. The nearest coworker in front of you, in the same
room, hears it. Replies need a language model; a thought bubble shows while one is being written.

### Social capital

Four scales, each from -100 to 100, shown as colored bars: competence, warmth, assertiveness and
conventionality. With a language model, your chat messages are scored. Without one, use **Test
social interaction** in a coworker's dialog and pick an answer. One answer or message moves a scale by up to 10 points. Each coworker counts up to three
times per run; the circles by their badge show how many are used.

![With a language model chat is scored; without one a test question is used](diagrams/social.svg)

## Meetings and calendar

<!-- help:calendar -->

- Accept an invitation in your Inbox or from the coworker who invites you. You can accept until the
  meeting stops **Starting**.
- Only accepted meetings are on your calendar. An entry shows the room, time, length, tasks,
  possible rewards and who invited you; after you attend, what you earned.
- Meetings may overlap, but you attend one at a time. Click a time to list everything then.
- **Delete** removes a meeting for good. **Teleport** takes you to the room's door, once, while the
  meeting is Starting.
- To join, be in the room in its first 15 minutes. **Not now** puts you outside; walk in again to
  be asked again. Nobody joins later.
- A meeting cannot be closed, only abandoned. You keep the rewards of tasks you finished.

![Get an invitation, accept it, be in the room in the first 15 minutes, attend, the clock jumps to the end](diagrams/meeting.svg)

## Locked doors and floors

<!-- help:access -->

A task opens its lock only with a fully right result: every quiz answer, or a solved puzzle. A
worse result still pays EP, but the lock stays unless something else opens it. Walking coworkers
are not stopped by locks. Some answers in a work talk or meeting also open a door when they pay
off; the dialog says what opened or stayed locked. What you unlock stays unlocked for the rest of
the run.

## Your computer

Walk to your computer and click it.

| App         | What it does                                                                              |
| ----------- | ----------------------------------------------------------------------------------------- |
| **Inbox**   | Mail, task offers and meeting invitations                                                 |
| **Tasks**   | Your accepted tasks                                                                       |
| **AI Chat** | An assistant that knows the game state, with **How am I doing?** (needs a language model) |
| **Help!**   | A short tour of the game                                                                  |

## Saving and leaving

Runs are **not saved**. A run lasts while its scenario is on screen. The **Saves** tab in the
in-game Settings lets you go back to an earlier morning of the same run.

![Each day end writes EP and best PP; leaving drops everything after the last day end](diagrams/saving.svg)

Kept between plays: the scenario's EP bank, each variant's best PP and furthest day, your settings
and your own scenarios. **Quit anyway** asks first when you would lose something.

## Settings

Open **Settings** from the main menu, or press **G** during a run. Changes apply after **Save
settings**. **Restore defaults** asks first.

| Tab                      | What you set                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------ |
| **Language model**       | Server address, key, model (**Get models** lists them), timeout, **Test connection** |
| **Graphics and display** | Quality, low walls, camera turn speed, performance stats, UI scale, units            |
| **Game**                 | Work week length (applies to the next run)                                           |
| **Data**                 | What this browser keeps for 9to5, with a reset per kind or for everything            |

In a run, three more tabs appear: **Saves**, **Controls** and **Log** (filter it, copy it or export
it).

### Connecting a language model

The model is optional. 9to5 talks to any server with an OpenAI-compatible API, including one on
your own computer. It is used for chat with coworkers, social scoring and AI Chat. The key is kept
in this browser.

## The Scenario Inspector

It lists every scenario and whether its parts are there.

- **All**, **Preset** and **User** filter the list. **Blueprint**, **Manifest** and **Library** show
  how many parts each scenario has.
- **Inspect** opens a scenario in the Scenario Editor.
- **Create scenario** makes a new one with a small building.
- **Import scenario** copies one in: pick its `.scnr` file (or a .zip in browsers that cannot
  open folders).
- **Delete** removes one of your own; it asks twice.
- **Connect content/user folder** (Chrome and Edge) keeps your scenarios in that folder on disk.
  Without it they are kept in the browser.
- **Refresh** reads the files again.

![Presets are built in; your scenarios live in a connected folder or in the browser](diagrams/storage.svg)

## The Scenario Editor

<!-- scenario-map -->

### Editing a file

- **Edit** is the JSON itself, with search. **Go to** buttons open the files it names.
- **Schema** shows what the file must look like. **Validate JSON** lists each problem with its line
  and what was expected.
- **Save** and **Discard** work per file. Leaving with unsaved changes asks first.
- Every element has a tab, even one the scenario has no file for. It opens empty; if you save
  content there, the file is created and added to the scenario.
- The box above the tabs edits the scenario's name, description and author.
- **Export zip** downloads the scenario. Presets are read-only: use **Copy to my scenarios**.
- The Blueprint also has a **View** of the building, and Assets has a **GLB** preview of 3D models.

![Edit, validate, save, then play](diagrams/editing.svg)

## Creating content with AI

You do not have to write JSON by hand. Every file, and the whole scenario, has a **Create from AI**
tab.

1. **Download spec**: a zip with the schema, an example and your current files. Give it to any AI
   with your source material.
2. **Copy AI instructions** and paste them into the same chat. The AI asks what you want if that is
   unclear, then returns the JSON.
3. Paste the answer into the editor and press **Validate JSON**. Give any problems back to the AI.
4. **Save**, then play it.

![Download the spec, give it to an AI, paste the answer, validate, fix, save](diagrams/ai.svg)

For a new building, show the AI your floor plan. Do not share plans you are not allowed to.

## Scenario folders

A scenario is one folder. Its `<name>.scnr` file lists every other file.

![A scenario folder holds the .scnr file, bp, cfg and lib](diagrams/folder.svg)

To add one by hand, put the folder in `content/user/` and press **Refresh**.

## Troubleshooting

| Problem                              | What to do                                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| The game is slow                     | Settings: Graphics quality **Low**; turn on **Low walls**.                                              |
| Text or buttons are too small or big | Change **UI scale**.                                                                                    |
| AI Chat says it needs an endpoint    | Set up a language model in Settings and press **Test connection**.                                      |
| A scenario will not play or save     | Open it in the Scenario Inspector and read the problem list.                                            |
| My scenarios are gone                | Connect the `content/user` folder again (**Reconnect**), or check that you use the same browser.        |
| I cannot open a door                 | Walk up to it: it says when or how it opens.                                                            |
| I need to report a bug               | **About** has the version and diagnostics. The log exports from there, or from Settings → Log in a run. |

## Words used here

| Word     | Meaning                                        |
| -------- | ---------------------------------------------- |
| Scenario | A building with its people, tasks and schedule |
| Variant  | One character's way to play a scenario         |
| Run      | One play-through of a week                     |
| Section  | Blueprint, Manifest or Library                 |
| Element  | One part of a section, such as Tasks or Rules  |
| EP, PP   | Experience and performance points              |
| Epic     | A chain of tasks with a shared reward          |

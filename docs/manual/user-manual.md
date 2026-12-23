# 9to5 user manual

The game shows this file behind the **Manual** button of the main menu. Comments such as
`help:tasks` in angle brackets pull in shared text there (the in-game Help! pages, the controls
list and the Scenario Editor's help), so edit those at their source.

## Welcome

9to5 turns an office building into a place you can walk around in, and runs a work week in it. You
are an employee: you take on tasks, talk to coworkers, go to meetings and try to finish Friday with
a good score.

![The main menu: Play, Scenario Inspector, Manual, Settings and About, with a QR code at the top right and the music player at the bottom right](screenshots/main-menu.webp)

| Main menu line         | What it is for                                               |
| ---------------------- | ------------------------------------------------------------ |
| **Play**               | Pick a scenario, an avatar and a variant, and start.         |
| **Scenario Inspector** | Look inside a scenario, check it, edit it or make a new one. |
| **Manual**             | This manual.                                                 |
| **Settings**           | LLM API, display, sound, game speed and stored data.         |
| **About**              | Version, what your browser can do, diagnostics and the log.  |

9to5 is one HTML file that runs in your browser, preferably Chrome or Edge. Nothing is sent
anywhere unless you connect a language model in Settings.

Click or tap a picture or diagram to see it larger, then tap or pinch to look closer. **×** or
**Esc** goes back.

## Quick start

1. Open `9to5.html`. Click, tap or press a key on the welcome screen, then choose **Play**.
2. The list opens on **Premade**. Press **Play** on **Launch Week**, a gentle first week at a small
   toy company, choose an avatar and a variant in the popup and press **Start as …**. The **Test**
   button lists the scenarios that try out features.
3. Read the **Welcome** popup, which opens once the office has loaded: it shows the first day's
   objectives, if any. The clock waits until you press **Start**.
4. Click the computer in front of you. Open **Help!** for a short tour, then **Inbox** for your
   first tasks. In Launch Week the door opens once you accept your first task.
5. Press **T** to see your tasks, do one, and watch your EP and PP grow.

![Open the game, pick a scenario, read the welcome, use the computer, do tasks](diagrams/start.svg)

## Choosing a scenario

A **scenario** is a building with its coworkers, tasks and schedule. An **avatar** is who you are:
a name and looks, sometimes with strengths and weaknesses. A **variant** is how the week plays: a
job with its own desk, story and difficulty. Any avatar goes with any variant.

- The **All**, **Test**, **Premade** and **User** buttons filter the list, which starts on
  **Premade**. Premade scenarios are stories for players, test scenarios try out one feature, and
  user scenarios are your own.
- **Blueprint** shows the building's name, **Manifest** and **Library** how many parts the scenario
  has, and **Collectibles** how many you have found.
- **Source** says Test, Premade or User. While you have scenarios of your own, **Storage** says
  where each is kept: a **Local file** in your folder, or the **Browser cache**.
- **PP Record** is the best PP of any variant. Its **i** button says the furthest day, the date,
  the character and the variant. **EP** is the scenario's EP bank.
- **New** marks a scenario you never played. **Updated** marks one that changed since you did.
- **Perks** shows **Customize** where you spend EP on perks: enable them there, then equip one in
  each tier (see the **Perks** chapter). **Settings > Data** wipes EP, perks and PP.
- **Edit** appears on your own scenarios and opens the Scenario Editor.
- **Random play** picks a scenario from the list for you and opens its popup with both on **Random**.

### The start popup

**Play** opens one popup before the run starts. Pick your **avatar** in the row at the top and your
**variant** below it (beside its details on a wide screen). Either can be **Random**. The details
show the variant's difficulty, start room, record, background, your goal, who you are and each day's
objectives, and the
Reputation and social capital you start with. Those are the final values for the pair you picked, so
with a random avatar they may not be known yet. Picking an avatar for a variant is part of the
strategy. **Start as …** begins the run. Records and the EP bank are kept per variant, whichever
avatar you play. Where a scenario has perks, the three you equipped show beside the avatars; point
at or press one to read what it does.

![The start popup: avatars in a row, variants at the left, details at the right](screenshots/start-popup.webp)

### Test scenarios that show one feature each

| Test scenario                    | What to try there                                  |
| -------------------------------- | -------------------------------------------------- |
| Full Scenario Test               | Most features, on several floors, with variants.   |
| Test: Minigames                  | Every minigame: a coworker each, or all by mail.   |
| Test: Locked doors               | Locked doors and the ways to open them.            |
| Test: Locked floors              | Locked floors, stairs and the elevator.            |
| Test: Tasks at a place           | Tasks done at the copier, a shelf and a desk.      |
| Test: Leaving work early         | Ending the day before 17:00.                       |
| Test: Endings                    | The text shown when the week ends.                 |
| Test: Task chains                | Tasks that open one after another.                 |
| Test: Epics                      | Tasks grouped under one reward.                    |
| Test: Fetch tasks                | Carrying an item, and the marks overhead.          |
| Test: Meetings                   | Invitations and meetings from 9:10.                |
| Test: NPC walking                | Coworkers who walk around.                         |
| Test: NPC floor changes          | Coworkers who take the stairs and elevator.        |
| Test: NPC greetings              | Coworkers who greet you.                           |
| Test: Objectives                 | Daily objectives, limits and the midday check-in.  |
| Test: Variants and avatars       | Starting values and avatar strengths.              |
| Test: Social capital             | Work talks and the four social capitals.           |
| Test: Reputation                 | Risky answers, and what Reputation opens.          |
| Test: Personality types          | One coworker of each type, and the People filters. |
| Test: Object games               | Objects that offer a minigame.                     |
| Test: Collectibles and discovery | Hidden things to find and rooms to explore.        |
| Blueprint Schema                 | A building only, for walking around.               |

## The screen

![The screen during a run, with its seven parts numbered](screenshots/screen.webp)

1. **Avatar** (top left): click it, or press **H**, for your character sheet. Your face follows
   your Reputation, from very sad to very happy. Left of it are a mail
   icon (a red dot means unread mail, which you read at your computer) and, under that, a button that
   hides or shows the tracker.
2. **Scores** (beside the avatar): EP, PP and Reputation, then your four **social capital** bars.
3. **Tracker** (under them): today's objectives as bars, and your open epics and tasks. Click it for
   the task list.
4. **Minimap** (top right, with the floor named at its top and the room you are in at its
   bottom): click it for the full map. Above it, at the very top, are the **camera buttons**: first
   person, reset the camera, lock the camera behind you and the minimap. With the minimap hidden,
   the room name stays under the buttons.
5. **Chat window** (above the Menu): four tabs. **Chat** is what was said, **Notifications** (blue)
   is what asks for you, such as mail and meetings, **Updates** (green) is what happened, such as
   rewards and unlocks, and **Events** lists those two together. Notices also pop up in the bottom
   right corner.
6. **Menu** (bottom left): Map, **Tasks (n)** with your open tasks, Calendar, People, Me (your
   character sheet), Chat and Settings. A **!** on Calendar and Menu means a new meeting invitation.
7. **Clock** (bottom): the day, the time and how much of the workday has passed.

When you are next to something you can use, a purple button above the clock names it. Press it to
open the computer, talk, pick up or take the stairs or elevator, as if you had clicked the thing.

The arrow under you is white until your social capital changes, then takes the color of your highest.

Every popup and window closes with the **×** at its top right, or **Esc**.

On a phone or a small window the screen is more compact and the chat window starts closed; open it
from the Menu. A first-person joystick sits above the Menu button. You can change the size of
buttons and windows with **UI scale** in Settings.

The menus and game windows are light or dark as your device is.

### Sound

Menus play music, with a small player at the bottom right: previous, play or pause, next, repeat,
shuffle and mute. In a run a scenario may set music for each floor. Doors, lifts, mail, rewards and
other events have sound effects, so do apps, window tabs, collectibles, items you pick up and the
minigames, and coworkers greet you in wordless voices. A browser starts sound at your first click,
tap or key, such as the one on the welcome screen; until then the player shows **Play**. **Settings
→ Audio** mutes everything or sets the volume of music, effects and voices.

### Character sheet

![The character sheet's Identity tab](screenshots/character-sheet.webp)

Its window is called **Me**. **Identity** shows your looks, your Reputation and your social
capital. **Inventory** lists what you carry now and a log of pick-ups, deliveries and drops.
**Collectibles**, where a scenario has any, shows what you have found. **Encounters** is who you have
dealt with. **Perks**, where a scenario has them, shows the tree with the run's perks bordered.
**Stats** has your numbers. When **Task Help Request** is ready again shows at the top.

### Marks overhead

![The office from above with an @ over your computer and a ! over something new](screenshots/marks.webp)

| Mark | Over                             | Meaning                                                      |
| ---- | -------------------------------- | ------------------------------------------------------------ |
| !    | A coworker or a picture          | Something new: a task, meeting or work talk, or unread words |
| ?    | A coworker, item, object or room | A task or meeting of yours moves on there                    |
| @    | Your computer                    | Always shown                                                 |

No mark means there is nothing to do there now.

## Moving and looking

<!-- help:controls -->

<!-- controls -->

### First person

The eye button switches to a view at head height. Walk with W and S, turn with A and D, and step
sideways with Q and E. On a touch screen a joystick appears on the left. Right-drag to look around.

### Stairs, elevators and doors

Click stairs, an elevator or its round icon to change floor; an elevator asks which floor. Every
floor loads when the run starts. A door opens only when you head through it, and what is inside a
room stays hidden until you have opened it. A door with a window shows you a slice of the room.
Walls between you and the camera turn see-through. When you click to walk, a ring marks where you are going and a dotted line
shows the way.

### Pictures

Some scenarios hang pictures on walls or lay them on floors. One with a **!** has something to say:
click it from inside its room to see it up close and read it. Reading it gives no reward.

## Maps

Press **M** or click the minimap. Click or tap a room, door, stairs, elevator, coworker or computer
for a popup that says what and where it is. **Go here** or **Go to floor** walks you there. The
search box finds rooms. A **?** marks each task goal, on any floor; the minimap points to those on
other floors.

![The full map with the popup of the stairs: Go to floor, or Go here](screenshots/map.webp)

A floor you have not visited shows only its outline and task goals, though the search still lists
its rooms. A bar shows how much of the floor you have explored. Choose a floor from the list at the
top: it says **(unknown)** or **(locked)** after a floor's name where that applies, with a **?** for
a task goal, and a line says the floor's status. A lock you have not met yet is only found out when
you walk to the stairs or elevator.

With a teleport perk, a popup can also have **Teleport**: to your computer, to a room on this floor
you have entered before, or to stairs or an elevator on a floor you have visited.

A key under the map names every symbol.

| On the map      | Meaning                                                     |
| --------------- | ----------------------------------------------------------- |
| Orange mark     | Your computer                                               |
| Teal diamond    | An item or picture you can use, once you have seen its room |
| Question mark   | A task goal                                                 |
| Purple calendar | A meeting room                                              |
| Red padlock     | A locked door you have come across                          |
| Green padlock   | That door after it unlocked                                 |

## Exploring

<!-- help:explore -->

![An object's dialog with Play and Practice](screenshots/object.webp)

- **Rooms:** 1 EP for each room you first enter in a run, and 5 more for a whole floor.
- **Collectibles:** they have no mark and are not on the maps. **Me → Collectibles** shows a hint
  for each you have not found. Finds are kept across runs.
- **Objects with games:** **Play** pays EP once a day; **Practice** is free. A **!** means today's
  game waits.

## A day and a week

<!-- help:objective -->

A week is five workdays, 9:00 to 5:00. A day takes 6 real minutes at normal **Game speed**. The
setting has five steps, from Very slow to Very fast, and speeds up or slows down everything that
moves along with the clock, while minigame timers stay the same. The clock stops while you are at
your computer, in a window or a meeting, and at the end-of-day scorecard.

![Morning at your desk, tasks and meetings, 5 PM scorecard, next day, Friday ends the week](diagrams/week.svg)

### Daily objectives

Some variants set objectives for some days: PP, a task or epic, Reputation or social capital. A
popup shows them when the day starts, each as a bar with a mark at the target. The tracker and the
task list (**T**) show where you stand.

- A day may ask for all its goals, or let you choose, such as 2 of 3.
- **Limits** hold all day, such as a lowest Reputation or how often you may use Help.
- **Bonus** goals are optional and pay extra EP on a passed day.
- Some days send a check-in notice at a set time when you are not on track.
- PP above a day's goal may carry over and lower the next day's goal.

A day you do not pass ends the run at 5 PM: **Try … again** replays it from its morning, or
**End run**.

### Minimum Reputation

Some variants set a minimum Reputation, marked with a red tick on every Reputation bar. Fall below
it and the run ends at once, after the dialog that shows why: the day is a **Failure**, its EP is
not banked, and you can only replay the day or end the run.

![A day with objectives: meet them to reach the next day, or try the day again](diagrams/objectives.svg)

### Leaving work early

Your computer's desktop has a **Leave Work** app in its bottom row. It is gray while you can't leave;
hover over it or tap it to see why. On days that allow it, it opens once your work is done, shows
what you would miss, and **Leave now** ends the day. Mail, deadlines and timed unlocks still happen
up to 5 PM.

### The ending

Some variants end a passed Friday with a short text about your week. It depends on what you did,
such as answers you chose, tasks you finished and your scores.

Some endings multiply the week's EP, PP or both. Playing the week again for a better ending adds
only the difference to your EP bank. An ending reached with auto play counts for nothing.

Some variants are locked (🔒) until you have finished the week of an earlier one without auto play.

### The day's results

At 5 PM the results are titled **End of** the day, with **Success** or **Failure** beside it. The
objective bars show where you stood. **Stats** (the day beside the earlier ones: EP, PP, tasks and
more), **Social capital** and **Encounters** open when you press them. From here you start the next
day or choose **End run**. After Friday you can play the week again.

## Tasks

<!-- help:tasks -->

![A task is offered, accepted, then completed, abandoned or expired](diagrams/task-life.svg)

### Where tasks come from

- **Inbox**: open it on your computer and pick a message. Some mail carries a task offer; a **!**
  marks one that still has something to do, and mail from earlier days is grayed. An offer that
  unlocks a door when you accept it says so.
- **Coworkers**: click one to see what they offer today.
- **Meetings**: their tasks happen inside the meeting.

While a quiz or minigame from a coworker is waiting, their dialog also has **Start now**, which
opens it. If it is played at a place, the dialog says where to go.

### Kinds of task

| Kind     | What you do                                                                            | How PP is judged          |
| -------- | -------------------------------------------------------------------------------------- | ------------------------- |
| Talk     | Go to a coworker and have the talk.                                                    | Done or not               |
| Fetch    | Use the named item to pick something up, then give it to the person or enter the room. | Done or not               |
| Trivia   | Answer multiple-choice questions.                                                      | The share you got right   |
| Minigame | A short game, shown as **Minigame · name** (below).                                    | Solved, or the share done |

Some quizzes and minigames are played at one place. The offer says **Where**, a **?** marks the
object, and the task opens when you use it.

What you carry is listed in your character sheet's **Inventory**. Abandoning the task, or missing
its deadline, drops it. An item you still need to fetch has a **?** above it, and usable items have a map symbol.

### Minigames

![A minigame in its window: Cable Connect](screenshots/minigame.webp)

Each takes under half a minute and works by touch or mouse. A scenario may give a game its own
title and line, with its logo behind the board. Each comes in easy, medium and hard,
with 10 levels of each. Press **Start** when you are ready: when the time runs out, what you have is
handed in. Solving it in the first half of the time pays full PP; slower pays less, down to half,
and in Stapler Timing each miss costs a little. Closing the window keeps your progress and stops
the clock; **Resume** takes you back. **Abandon** ends the game for good.
A partly right result counts as done and pays part of the PP, but it does not open a lock.

Some minigame offers can be replayed. They say **Play** and open at once, and when you finish,
**Play again** draws a new puzzle until the deadline or 5 PM. Every play pays. A timed game shows
the time left in a bar at its bottom.

| Game            | What you do                                                               | Help                           |
| --------------- | ------------------------------------------------------------------------- | ------------------------------ |
| Sudoku          | Fill the grid. It is checked when you submit.                             | Fills most of the board        |
| Inbox Sort      | Swipe, tap or use ← → to file each email as Urgent or Later in time.      | Files the next six emails      |
| Cable Connect   | Drag or tap to join each pair of ports without crossing, then **Submit**. | Lays all the cables but one    |
| Stapler Timing  | Press **Staple!** or Space in the green zone. Get the hits it asks for.   | Widens the green zone          |
| Spreadsheet Sum | Pick the cells that add up to the target.                                 | Greys out the wrong cells      |
| Meeting Memory  | Flip two cards at a time to match pairs of faces.                         | Shows every card for 2 seconds |
| Copier Jam      | Tap sheets to slide them into order, 1 to 8.                              | Makes all but the last moves   |
| Spot the Typo   | Mark the typos in a memo, then **Submit**.                                | Highlights all typos but one   |
| Coffee Run      | Change lane with ◀ ▶ or ← → to dodge what is in the hallway.              | Clears all but one obstacle    |
| Calendar Tetris | Drag each meeting onto the day, or pick it and tap where it starts.       | Places all but one meeting     |

Cable Connect, Spreadsheet Sum, Inbox Sort, Stapler Timing, Meeting Memory, Spot the Typo and
Coffee Run can be partly right. Sudoku, Copier Jam and Calendar Tetris are all or nothing.

### Task list

![The task list, filtered to open tasks](screenshots/tasks.webp)

Press **T**. At the top are **Auto play** and **Hint** (below). It is a table you can sort by any column and filter by status, type, difficulty or
text. It shows rewards, deadlines and what a task unlocks. Reopen or abandon a task there.

### Auto play and hints

- **Hint** says what to do next and marks the place. It costs a help.
- **Auto play** works toward the day's objectives until you move or click, and leaves other work
  alone. A variant without objectives gets all its work done. You still close each day's results. A
  run that used it is not recorded: neither its EP nor its PP. The first start in a run asks you to
  confirm.

### Help

**Task Help Request** grays out some wrong quiz answers, helps with a minigame, or improves your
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
your best Monday. Finishing Friday banks a bonus on top, usually 20 % of the run's EP, again only
above your best for that variant. A bank never holds more than the price of every perk on offer.

## Perks

Some scenarios offer **perks**, which change the rules of a run in your favor.

In **Play**, **Customize** in the Perks column opens the perk screen. Its top line shows your unspent
EP and the price of every perk. Tiers are the columns and themes the rows. Press a perk to read what
it does.

- **+** enables a perk for its price, and **−** disables it and gives the EP back. **+ All** (when
  you can afford the rest) and **- All** do that for every perk.
- The box beside an enabled perk **equips** it. You can equip one perk in each tier; an equipped one
  has a green border.
- A run uses what was equipped when it started. No day objective or lock needs a perk, and your best
  PP is kept with the perks you scored it with.
- **?** explains perks on the screen itself.

The usual prices are 25, 50 and 100 EP for tiers 1, 2 and 3.

| Theme     | Perk                   | Tier | What it does                                                        |
| --------- | ---------------------- | ---- | ------------------------------------------------------------------- |
| Movement  | Brisk Walk             | 1    | Walk 10 % faster                                                    |
| Movement  | Second Wind            | 2    | Walk 25 % faster for 30 game minutes after finishing a task; stacks |
| Movement  | Back to Work           | 2    | Teleport to your computer                                           |
| Movement  | Room Hop               | 3    | Teleport to a room on this floor you have entered before            |
| Movement  | Express Pass           | 3    | Teleport to stairs or an elevator of a visited, unlocked floor      |
| Knowledge | Insider's Map          | 1    | All floor maps and lock conditions known from the start             |
| Knowledge | Process of Elimination | 1    | One wrong quiz answer starts grayed out                             |
| Knowledge | Early Word             | 2    | **People** lists what each coworker offers today                    |
| Knowledge | Treasure Sense         | 2    | The map stars rooms with a collectible you have not found           |
| Knowledge | Hold the Door          | 2    | An opened door stays open                                           |
| Knowledge | Remote Work            | 3    | The mail icon opens your computer from anywhere                     |
| Focus     | Grace Period           | 1    | Task offers last 2 game hours longer, never past 17:00              |
| Focus     | Two in the Tank        | 1    | Two Help charges                                                    |
| Focus     | Extra Seconds          | 2    | 5 more seconds in timed minigames, except Coffee Run                |
| Focus     | Quick Recharge         | 2    | Help and teleports recharge in half the time                        |
| Focus     | Better Hints           | 3    | Help removes three quiz answers and fills most of a Sudoku          |
| People    | First Impression       | 1    | Start with 10 more Reputation                                       |
| People    | Projecting Voice       | 1    | Chat reaches anyone within 4 m, through walls                       |
| People    | People Greeter         | 1    | **Walk there** in **People** takes you to that coworker             |
| People    | Thick Skin             | 3    | You lose half as much Reputation                                    |
| People    | Networker              | 3    | Four scored social questions per coworker instead of three          |

Each teleport is used from the map, takes 2 game hours to recharge and is ready again each morning.
A **Teleport** or **Walk there** button without its perk is grayed and reads **Unlocks with perk**
and the name.

## Coworkers

Click a coworker to open their dialog. Depending on the day it holds a **work talk**, a **task
offer**, a **meeting invite** or a delivery to hand over. Some coworkers walk around, and may take the stairs or elevator to other floors. They stop when
you click them or chat to them. Some greet you once a day, and they greet each other when one comes
to see another. Others stroll about their room.

Listen to those greetings: they can point to something worth seeing. If a work talk says that a look
around could give you a better answer, there is a picture in the building that gives it away. Read it,
come back, and a fourth answer waits, marked **You noticed this**. Some pictures and decorations
change from day to day.

![A coworker's dialog with a work talk: three answers with their odds bars](screenshots/coworker.webp)

### Personality types

Each coworker has a type, shown in their dialog with its color or colors. The colors are those of
your social capital bars, and they tell you where talking to that person can move you most.

| Type       | Scales       | How much they can move you |
| ---------- | ------------ | -------------------------- |
| Expert     | Skill        | A lot                      |
| Host       | Vibe         | A lot                      |
| Driver     | Power        | A lot                      |
| Keeper     | Rules        | A lot                      |
| Mentor     | Skill, Vibe  | Medium, on both            |
| Strategist | Skill, Power | Medium, on both            |
| Auditor    | Skill, Rules | Medium, on both            |
| Champion   | Vibe, Power  | Medium, on both            |
| Diplomat   | Vibe, Rules  | Medium, on both            |
| Captain    | Power, Rules | Medium, on both            |
| Regular    | None (grey)  | A little, on all four      |

This goes for test questions and for AI chat. A scenario may give one person their own strengths, or
use types of its own.

### Finding people

Press **P** for the **People** directory, a list of every coworker that you can search: name, title,
their type, their own room, where they are now, and what there is to do with them. A type reads
**Not met yet** until you have been in the same room as that person. The **Skill**, **Vibe**,
**Power** and **Rules** buttons show only the people you have met whose type has that capital.

![The People directory: each coworker's type, room, place and what you can do](screenshots/people.webp)

### Work talks and Reputation

A work talk offers three answers. Each has a bar split by chance: what you can gain in Reputation
on the left (**▲**) and what you can lose on the right (**▼**, striped). Some entries are locked until your Reputation is high enough; a bar shows where you stand.
Some answers open a door when they pay off.

### Chat

Press **Enter**, type, and press Enter again. The nearest coworker in front of you, in the same
room, hears it. Replies need a language model; a thought bubble shows while one is being written.

### Social capital

Four scales, each from -100 to 100, shown as colored bars: **Skill**, **Vibe**, **Power** and
**Rules**. One answer or message moves a scale by up to 10 points. There are two ways, counted
separately:

- **Test social interaction** in a coworker's dialog: pick one of three answers, shown like a quiz
  question. Your pick and the reply stay on screen; no answer is marked right or wrong. In many scenarios it
  matters which: think about who is asking and what they care about. A poor answer can cost points. Each coworker asks
  up to three per run; the gold circles by their badge show how many are used. It needs no language
  model.
- **Chat** (with a language model): one chat a day with each coworker can be scored, within the range that
  coworker's questions can give. Once today's chat has counted, a **blue circle** shows over their head until the next
  day. Repeating yourself scores nothing.

![Answer a test question, or with a language model chat once a day](diagrams/social.svg)

## Thoughts

Now and then your character thinks something in a bubble: when Reputation or a social capital
reaches a mark, or after you close a minigame midway. A thought changes nothing.

## Meetings and calendar

![The calendar with an accepted meeting](screenshots/calendar.webp)

<!-- help:calendar -->

- Accept an invitation in your Inbox or from the coworker who invites you. You can accept until the
  meeting stops **Starting**. **Decline** is final.
- Only accepted meetings are on your calendar. An entry shows the room, time, length, tasks,
  possible rewards and who invited you; after you attend, what you earned.
- Meetings may overlap, but you attend one at a time. Click a time to list everything then.
- **Delete** (hold for 1 second) removes a meeting for good. **Teleport** takes you to the room's
  door, once, while the meeting is Starting.
- To join, be in the room in its first 15 minutes. **Not now** puts you outside; walk in again to
  be asked again. Nobody joins later.
- A meeting cannot be closed, only abandoned. You keep the rewards of tasks you finished.

![Get an invitation, accept it, be in the room in the first 15 minutes, attend, the clock jumps to the end](diagrams/meeting.svg)

## Locked doors and floors

<!-- help:access -->

A locked door you have come across has a red border, green once unlocked, and so do the round icons
of stairs and elevators.

A task opens its lock only with a fully right result: every quiz answer, or a solved minigame. A
worse result still pays EP, but the lock stays unless something else opens it. Walking coworkers
are not stopped by locks. Some answers in a work talk or meeting also open a door when they pay
off; the dialog says what opened or stayed locked. What you unlock stays unlocked for the rest of
the run.

## Your computer

![The computer's desktop: apps above the line, the Menu's windows below it](screenshots/computer.webp)

Walk to your computer and click it. The clock is held while you are there. **×** and **Esc** leave
an app for the desktop, and the desktop for the game.

| App                                  | What it does                                              |
| ------------------------------------ | --------------------------------------------------------- |
| **Inbox**                            | Mail, task offers and meeting invitations                 |
| **AI Chat**                          | An assistant that knows the game state (needs an LLM API) |
| **Help!**                            | A short tour of the game                                  |
| **Map, Tasks, Calendar, People, Me** | Under the line: the same windows as in the Menu           |
| **Leave Work**                       | Bottom row: end the day early, on days that allow it      |

## Saving and leaving

Runs are **not saved**. A run lasts while its scenario is on screen, and going back or closing the
tab asks first where the browser allows it. The **Saves** tab in the
in-game Settings lets you go back to an earlier morning of the same run, with the chat window as it
was then.

![Each day end writes EP and best PP; leaving drops everything after the last day end](diagrams/saving.svg)

Kept between plays: the scenario's EP bank, each variant's best PP and furthest day, your settings
and your own scenarios. **Quit anyway** asks first when you would lose something.

## Settings

Open **Settings** from the main menu, or press **G** during a run. Changes apply after **Save
settings**. In a run you see low walls, performance stats, UI scale and the other display settings
change as you pick them, and closing without saving puts them back. **Restore defaults** asks first.

| Tab                     | What you set                                                                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Saves** (in a run)    | Go back to an earlier morning                                                                                                                                                                     |
| **Controls** (in a run) | The list of keys and clicks                                                                                                                                                                       |
| **Display**             | Quality, low walls, camera turn speed, performance stats, UI scale                                                                                                                                |
| **Audio**               | Mute all sound; music, effects and voice volumes                                                                                                                                                  |
| **LLM API**             | Server address, key (**Remember key on this device**, off at first: unticked, you type the key again after closing or reloading), model (**Get models** lists them), timeout, **Test connection** |
| **Game**                | Game speed                                                                                                                                                                                        |
| **Log** (in a run)      | Filter the game log, copy it or export it                                                                                                                                                         |
| **Data** (main menu)    | What this browser keeps for 9to5, with a reset per kind or for everything                                                                                                                         |

### Connecting a language model

The model is optional. 9to5 talks to any server with an OpenAI-compatible API, including one on
your own computer. It is used for chat with coworkers, social scoring and AI Chat. The key stays
on your device and goes only to your server. It is remembered after closing or reloading only if you
tick **Remember key on this device**, which saves it unencrypted in this browser.

## The Scenario Inspector

It lists every scenario and whether its parts are there.

- **All**, **Test**, **Premade** and **User** filter the list, which starts on **Premade**. **Blueprint**, **Manifest** and **Library** show
  how many parts each scenario has.
- **Inspect** opens a scenario in the Scenario Editor.
- **Create scenario** makes a new one with a small building.
- **Copy** makes your own copy of any scenario, under a new name, and shows the **User** list.
- **Config Size (Lines)** counts the lines of its JSON files. **File Size (KB)** is the size of all its
  files.
- **Delete** removes one of your own; hold the button for 1 second.
- **Open to Play** shows the same scenarios in **Play**, and **Help** shows which file uses which.
- When you connect a folder while scenarios are kept in the browser, the game offers to move them
  into it. **Move to folder** moves one at a time.
- The top right corner says where your scenarios are saved. **Connect content/user folder** there
  (Chrome and Edge) keeps them in that folder on disk. Without it they are kept in the browser.
- **Refresh** reads the files again.

![Presets are built in; your scenarios live in a connected folder or in the browser](diagrams/storage.svg)

## The Scenario Editor

![The Scenario Editor on the Coworkers element of the Manifest](screenshots/editor.webp)

<!-- scenario-map -->

### Editing avatars

**Manifest**, **Avatars** opens in **Visualize**, a form that edits the whole file without JSON.

- Pick an avatar, or use **Add avatar**, **Duplicate** or **Delete**.
- Choose a **Gender** and a greeting **Voice**, or a random one, and hear it with **Play voice**.
- Give a first name and, if you like, a last name. The figure turns as you change its height, size,
  clothes, colors and hair. Drag it to turn it. There is no face to pick: in a run it follows your
  Reputation.
- The sliders add strengths and weaknesses to **Reputation** and social capital. The table below
  shows what each variant starts that avatar with.
- What an avatar thinks in its bubbles is written in **Edit**.
- **Save** keeps your changes. An older scenario first offers to move its avatars into their own
  file.

### Editing coworkers

**Library**, **People** opens in **Visualize** too. It works like the avatar editor, with a job
title, personality and manner of speaking, and no strengths or weaknesses. You can add, duplicate
and delete people. A changed id is updated in every file that names the person, and someone a file
still names cannot be deleted.

### Editing a file

- **Edit** is the JSON itself, with search. The **Dependencies:** buttons open what it
  uses, in tab order and in the color of the section they open: light blue for the Blueprint, light
  green for the Manifest, light orange for the Library. **↗** marks one in another section.
- **Schema** shows what the file must look like. **Validate JSON** lists each problem with its line
  and what was expected.
- A tab with an eye icon has a preview or a visual editor.
- **Save** and **Discard** work per file. Leaving with unsaved changes asks first.
- The Library's **Minigames** tab has a tab for every game, with the built-in levels and the
  scenario's own. **Preview** there plays them with **Help** and **Restart**; nothing is scored.
- The Library's **Audio** element has a **Preview** that lists music and sounds apart, with each
  clip's length and size, and plays it, and a **Create from AI** with
  one prompt per sound file for any audio AI. The Manifest's **Sounds** says where each one plays.
- Every element has a tab, even one the scenario has no file for. It opens empty; if you save
  content there, the file is created and added to the scenario.
- The Library's **Images** and the Manifest's **Pictures** elements have a **Preview**; Images also
  has **Add image** (SVG, PNG or JPEG).
- The box above the tabs edits the scenario's name, description and author.
- **Export zip** downloads the scenario. Presets are read-only: use **Copy** in the
  Scenario Inspector.
- Assets has a **GLB** preview of 3D models.

### Looking over and testing the building

The **Blueprint** tab has two more tabs once its JSON can be read.

- **View** draws one floor. Pick it in the **Floor** list, which shows the floor's room and door
  counts beside it. Problems are listed to the side; click one to zoom to it.
- Drag to move the map, and scroll or pinch to zoom. **Whole floor** puts it back.
- Click a room and it flashes. Click it again to go to **Test** with that room picked.
- **Test** lists every room. Filter it, pick one and press **Test in Play** to start there. It needs a
  building with no errors. Save first, or you are asked whether to leave your changes.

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

For a new building, show the AI your floor plan.

Three rules hold for every scenario. Do not use it to simulate violence or harm. Do not put a real
person in it without their consent. Give floor plans of a real building, and personal details, only
to an AI model approved for that data.

The zip for the whole scenario also has **best practices** for a scenario that is good to play. The AI
shows you a short design first. Approve it before it writes the files.

## Scenario folders

A scenario is one folder. Its `<name>.scnr` file lists every other file.

![A scenario folder holds the .scnr file, bp, cfg and lib](diagrams/folder.svg)

To add one by hand, put the folder in `content/user/` and press **Refresh**.

## Troubleshooting

| Problem                              | What to do                                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| The game is slow                     | Settings: Graphics quality **Low**; turn on **Low walls**.                                              |
| Text or buttons are too small or big | Change **UI scale**.                                                                                    |
| AI Chat says **No LLM API**          | Set up a language model in Settings and press **Test connection**.                                      |
| A scenario will not play or save     | Open it in the Scenario Inspector and read the problem list.                                            |
| My scenarios are gone                | Connect the `content/user` folder again (**Reconnect**), or check that you use the same browser.        |
| There is no sound                    | Click once in the page, then check **Settings → Audio**.                                                |
| I cannot open a door                 | Walk up to it: it says when or how it opens.                                                            |
| I need to report a bug               | **About** has the version and diagnostics. The log exports from there, or from Settings → Log in a run. |

## Words used here

| Word     | Meaning                                        |
| -------- | ---------------------------------------------- |
| Scenario | A building with its people, tasks and schedule |
| Avatar   | Who you are: name, looks and strengths         |
| Variant  | One way to play a scenario's week              |
| Run      | One play-through of a week                     |
| Premade  | A scenario made for players, not for testing   |
| Section  | Blueprint, Manifest or Library                 |
| Element  | One part of a section, such as Tasks or Rules  |
| EP, PP   | Experience and performance points              |
| Epic     | A chain of tasks with a shared reward          |

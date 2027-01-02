# 9to5 user manual

The game shows this file behind the **Manual** button of the main menu. Comments such as
`help:tasks` in angle brackets pull in shared text there (the in-game Help! pages and the controls
list), so edit those at their source. Making worlds is in [World making](world-making.md).

**Contents:**

- [Welcome](#welcome)
- [Install and run](#install-and-run)
- [Quick start](#quick-start)
- [Choosing a world](#choosing-a-world)
- [Challenges](#challenges)
- [The screen](#the-screen)
- [Moving and looking](#moving-and-looking)
- [Maps](#maps)
- [Exploring](#exploring)
- [A day and a week](#a-day-and-a-week)
- [Tasks](#tasks)
- [Minigames](#minigames)
- [Talking to people](#talking-to-people)
- [Tips](#tips)
- [Meetings and calendar](#meetings-and-calendar)
- [Locked doors and floors](#locked-doors-and-floors)
- [Scores and perks](#scores-and-perks)
- [Saving and settings](#saving-and-settings)
- [Troubleshooting](#troubleshooting)
- [Studio](#studio)
- [Make your own world](#make-your-own-world)

## Welcome

You have a new job. Walk the office, take on tasks, talk to people, go to meetings, and make it to
the end of the week with a good score.

Press the magnifier beside a picture, or the picture itself, to see it larger.

## Install and run

Nothing needs installing to play. Use a current Chrome or Edge for the best result.

- **Online:** open `https://sei-szhang.github.io/9to5/`. It downloads each part as you need it.
- **Download a build:** on the project's GitHub page, open **Actions**, pick the latest run on `main`,
  and download `9to5-html-…` under **Artifacts** (you must be signed in to GitHub). Unzip it and open
  `9to5.html`. The one file holds the whole game and works offline.

To build and run it yourself, you need Node 22 or newer:

1. Download or clone the project from GitHub.
2. In its folder, run `npm ci` and then `npm run build`. On Windows, `scripts/build.sh` in Git Bash
   does both.
3. Open `dist/9to5.html`. For a copy that reloads as you edit, run `npm run dev` instead.

Your progress is saved in the browser, separately for the online game and the file.

## Quick start

1. Start the game, get past the welcome screen, and choose **Play**.
2. Press **Play** on a world, pick your character and scenario, and then **Start as …**.
3. Read the **Welcome** popup and press **Start**. A picture of the basic controls follows:
   click or tap anywhere. Short help also explains each first of a run, and the clock waits. Turn it
   off with **Show in-game help**, on it or in **Settings → Game**.
4. Click or tap your **starting point**, the thing in front of you (often a computer). Open **Help!**
   for a short tour, then **Inbox** for your first tasks.
5. Open the **Menu**, then **Tasks**<!--pc--> (or press **T**)<!--/pc-->, do a task, and watch your points grow.

## Choosing a world

A **world** is an office with its people and work. A **scenario** is how the week plays there: your
job, story and difficulty, from Easy to Extreme. A **character** is who you are. Any character goes with any scenario, and
some suit a scenario better than others. **About** tells you the story and who you are.

- The buttons above the list show **Story** worlds, **Challenge** worlds (pure tests of skill),
  **Tutorial** worlds (one thing to learn each), or your own (**User**). Story worlds are listed
  easiest first, each with an icon of the look it is drawn in.
- **Days** says how long the week is. **Played** is the time you have spent in a world. **Completion** is how much of the world's PP (productivity points) you have earned; **EP** (experience points) is what you have banked, in worlds with perks. **Network** and **Collectibles** count what you have collected: press a count to see it.
- A scenario with a 🔒 opens once you have finished an earlier one without auto play.

![The start popup: characters in a row, scenarios at the left, details at the right](screenshots/start-popup.webp)

## Challenges

A **Challenge** world is a test with no clock on the day, no hints, and no perks. Reputation is your
lives: a wrong answer or a timer that runs out takes some, and when it drops too low the run is over.

Finish a path and a trophy waits in the room beyond, with a collectible in front of it. **Take it**
to win and record your PP, or **Play on** to risk it for another path: that trophy is gone, and a
lost run records no PP.

## The screen

![The screen during a run, with its seven parts numbered](screenshots/screen.webp)

1. **You**<!--pc--> (or **H**)<!--/pc-->: your character sheet, named **Me**. Your face shows your Reputation. Beside
   it are your mail and the button that hides the tracker.
2. **Scores**: EP (experience points), PP (productivity points), Reputation, and your four social
   capitals.
3. **Tracker**: today's objectives and your tasks. Click or tap it for the task list.
4. **Minimap**: click or tap it for the full map. The camera buttons are above it.
5. **Chat window**: what was said, what needs you, and what happened.
6. **Menu**: the map, tasks, calendar, directory, you, chat, settings, and **Exit**<!--pc--> (**X**, then **X** again to leave)<!--/pc-->.
7. **Clock**: the day and the time.

Stand next to something you can use, in the same room, and a button above the clock names it: press it<!--pc--> or **F**<!--/pc-->. Every window closes with
**×**<!--pc--> or **Esc**<!--/pc-->, except a timed question, minigame, meeting, or result screen. A grayed button says why
when you press it.

## Moving and looking

<!-- controls -->

The eye button switches to first person.<!--phone--> A joystick appears where you press on the left half
of the screen, and dragging on the right half looks around.<!--/phone--> Click or tap stairs or an elevator to change floor. A door opens
when you head through it, and a room stays hidden until then. Doors to the outside stay locked until
you may leave work early.

## Maps

Open the map from the **Menu**<!--pc--> (or press **M**)<!--/pc-->. Click or tap a room, person, or door to see what it is, then **Go here** to walk there.
Search finds rooms you have discovered, and a flag marks your task goals. A room you have not been
in is gray, with no name. Drag to move the map, and zoom with the slider<!--pc--> or the wheel<!--/pc--><!--phone--> or a pinch<!--/phone-->.

![The full map with the popup of the stairs: Go to floor, or Go here](screenshots/map.webp)

## Exploring

<!-- help:explore -->

![An object's dialog with Play and Practice](screenshots/object.webp)

Watch the marks over people and things:

Collectibles are small sparkling things on the floor. Many lie by a wall, where only a turned
camera shows them.

![The office from above with an @ over the starting point and an i over an unread picture](screenshots/marks.webp)

| Mark  | Meaning                                                  |
| ----- | -------------------------------------------------------- |
| **!** | Something new                                            |
| **⚑** | A task of yours goes on here                             |
| **i** | A picture you haven't read                               |
| **@** | Your starting point, unless a world marks it its own way |

Read the pictures on the walls and listen to what people say. What you learn can unlock a better
answer. Keys, badges, and other things you take stay in your **Inventory**.

## A day and a week

<!-- help:objective -->

The day runs from 9 to 5, about 6 real minutes at normal **Game speed**. The clock stops at your
starting point, in talks, tasks, meetings, and **Settings**; it runs on under the other **Menu**
windows. The light follows it, from bright morning to dusk.

- **Objectives:** some days set goals. Meet them by 5 PM or play the day again. **Bonus** goals are
  extra: miss them freely, meet them for more EP. A goal that says **≤** wants one social capital low
  by 5 PM, so sometimes the answer that loses it is the one to pick.
- **Minimum Reputation:** where a red tick shows on your Reputation bar, falling below it ends the
  day at once.
- **Leave Work** on your starting point, or a door to the outside, ends the day early, on days
  that allow it. Some days end by themselves once their goal is met. A notice tells you when the
  primary objectives are done.
- **Results:** the day's points count up (press anything to skip), **New best** marks a record, and a
  line hints at tomorrow. **Idle time** under **Stats** is how much of the day you stood still.
- **Endings:** some weeks end with a story of how you did. A better ending can multiply your EP and
  PP. Someone may say goodbye first: the results follow after **Goodbye**.

## Tasks

<!-- help:tasks -->

Tasks come from your **Inbox**, from people, and from meetings. Some ask you to talk to someone,
fetch something, answer questions, or play a minigame. Once started, a task is finished or it
**expires** at its deadline; invitations cannot be declined, only left to lapse. The mail button can **Go here**, walking you back to your starting point, or teleport you there with
a perk.

- **Questions are timed.** Press **Start** when you are ready. If time runs out, an answer is
  picked for you.
- The **hint** button (a lightbulb) removes wrong answers, helps with a minigame, improves your
  odds, or says what to do next. It is ready again 4 office hours later. If you have two, each has its own button.
- **Auto play** (the robot in the task list) works toward the day's objectives until you take over.
  The run is then not recorded, and it finds no collectibles.
- An **epic** is a chain of tasks: finish one to open the next.

## Minigames

![A minigame in its window](screenshots/minigame.webp)

Press **Start**. Faster is worth more PP, and when time runs out what you have is handed in. Once
started, a game is played to the end. The end screen shows how you did, your PP multiplier
(**Perfect score** at the top), and what you earned.

| Game            | How to play                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------- |
| Sudoku          | Fill the grid, then submit.                                                                 |
| Inbox Sort      | <!--phone-->Swipe or tap<!--/phone--><!--pc-->Click, or use ← →<!--/pc-->: Urgent or Later. |
| Cable Connect   | Join each pair of ports without crossing.                                                   |
| Stapler Timing  | Press **Staple!**<!--pc--> or Space<!--/pc--> in the green zone. A miss costs a heart.      |
| Spreadsheet Sum | Pick the cells that add up to the target.                                                   |
| Meeting Memory  | Flip cards to match pairs.                                                                  |
| Copier Jam      | <!--phone-->Tap or swipe<!--/phone--><!--pc-->Click<!--/pc--> the sheets into order.        |
| Spot the Typo   | Mark every typo, then submit.                                                               |
| Coffee Run      | ◀ ▶<!--pc--> or ← →<!--/pc--> to change lane. One spill ends it.                            |
| Calendar Tetris | Fit every meeting into the day.                                                             |

## Talking to people

Click or tap someone to talk. A panel opens above the time bar with their face, what they say, and your
choices. They may have a **work talk**, a task, a meeting invite, or be waiting for a delivery. When
only **Goodbye** is left, click or tap anywhere.
<!--pc-->**Space** shows the whole line at once; number keys pick a choice. <!--/pc-->Set the pace with

**Interaction text speed** in **Settings**.

![Talking to a person](screenshots/npc.webp)

- **Work talk:** pick one of three answers. The bar under each shows how likely you gain (green,
  **+**) or lose (red, **−**) Reputation. The slider stops on which one you get.
- **Get to know:** press it and answer (some weeks offer it only from a later day). Each answer shows its chance of landing on each **social
  capital** color (**Skill**, **Vibe**, **Power**, and **Rules**) and a green gain or red loss. The
  color the slider stops on moves by that much. Think about who is asking; a hint turns the worst
  loss into a gain.
- **Types:** each person's colors show which capital they can move most. One color moves you a lot,
  two move you less each. Each person asks one of these a run.
- **Network:** when a person has nothing else, **Network (Req. ■ ≥ 10)** asks for social capital
  (the colored box) at or above (≥) or below (≤) a number. Meet it during the run and they are
  yours for good, marked with a heart. **Play → Network** shows who you have collected. Each
  character leans to different colors, so reaching everyone takes several runs.
- **Chat:** open it from the **Menu**<!--pc--> (or press **Enter**)<!--/pc--> and type to whoever is in front of you. Replies need a language model.
  The chat window fades when quiet; press **📌** to keep it up.
- **Emotes:** type `/bow`, `/wave`, `/clap`, `/facepalm`, `/dance`, `/cheer`, `/shrug`, `/nod`,
  `/point`, `/salute`, `/think`, `/spin`, or `/stretch` in chat. Moving stops one. Look down in
  first person to see yourself do it.
- The **Directory**<!--pc--> (**R**)<!--/pc--> lists the people you have talked with and where they are. It also says what each one has for you today.

## Tips

<!-- help:tips -->

- A red **!** on the **Menu** or a calendar entry means a meeting or task is waiting.
- Press anything grayed to learn why.

## Meetings and calendar

<!-- help:calendar -->

## Locked doors and floors

<!-- help:access -->

## Scores and perks

<!-- help:points -->

**Reputation** (0 to 100) is how others see your work. It and your social capital last for one run.
Pass the week and your Reputation is added to your EP and PP. Points you earn fly to their bars, a
loss shakes, and people react.

Short of a Reputation or social capital goal? Meet the day's other goals and people offer a
**favor**: a short delivery that always pays. It takes longer than a talk and is only there while you
are short.

**Perks** change the rules in your favor, in worlds that offer them, and only those worlds pay EP.
In **Play**, press **Customize** to spend banked EP: **+** enables a perk, **−** gives the EP back.
A **!** on **Customize** means you can enable one while a tier is empty. A perk needs the earlier
tiers of its row. Equip one perk in each tier. A run uses what you equipped
when it started.

## Saving and settings

Runs are **not saved**: leaving ends the run. In a run, **Settings → Saves** goes back to an earlier
morning. Your EP, records, settings, and worlds are kept.

Open **Settings** from the main menu, or from the **Menu** during a run<!--pc--> (**G**)<!--/pc-->. Set the look (**Style**,
quality), game and text speed, sound, and phone buzzing (**Vibrate on rewards**, not on iPhone).
**Default** style is each world's own. A run adds **UI**, which sizes the buttons and windows, all
at once or one screen area at a time.

A language model (LLM) is optional, for chat and **AI Chat**. Type your server and key under **LLM API**.
The key goes only to that server, and is remembered only if you tick **Remember key on this
device**, which saves it unencrypted.

**About** has a **Credits** button for who made the game and its music.

## Troubleshooting

| Problem                         | What to do                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| The game is slow                | Settings → **Display**: quality **Medium** or **Low**, **Low walls** on. A notice may offer this. |
| It looks different              | Each world has its look. Change it in Settings → Display → **Style**.                             |
| Text is too small or big        | In a run, Settings → **UI**.                                                                      |
| There is no sound               | Click or tap once in the page, then check Settings → Audio.                                       |
| A door will not open            | Walk up to it: it says when or how it opens.                                                      |
| The AI chat app says no LLM API | Set it up in Settings and press **Test connection**.                                              |
| My worlds are gone              | Connect your folder again, or use the same browser.                                               |
| I found a bug                   | **About** has the version, diagnostics, and the log.                                              |

## Studio

**Studio** on the main menu plays the music and sounds of every world. Filter or search, and follow
a world's link to see it in the editor.

## Make your own world

In **Editor** on the main menu, press **Create world** or **Copy** one, then **Edit** it. Every file has
a **Create from AI** tab: download the spec, give it to an AI with your idea or floor plan, paste
the answer back, and press **Validate JSON**. The editor's **Help** shows which file does what.

Do not use a world to simulate violence or harm, or put a real person in it without their consent.
Give a real building's floor plans and personal details only to an AI model approved for that data.

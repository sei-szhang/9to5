# 05 — Gameplay

What happens in a run. The files that configure it are in doc 04; the screens are in docs 06 and 09.

**Contents:** [1. A run](#1-a-run) · [2. Scores](#2-scores) ·
[3. The starting point](#3-the-starting-point) · [4. Tasks](#4-tasks) · [5. Hints](#5-hints) ·
[6. Objectives, access and places](#6-objectives-access-and-places) · [7. Minigames](#7-minigames) ·
[8. NPCs](#8-npcs) ·
[9. Daily objectives, leaving work, endings](#9-daily-objectives-leaving-work-endings) ·
[10. Marks and notices](#10-marks-and-notices) · [11. Meetings](#11-meetings) ·
[12. Collectibles and discovery](#12-collectibles-and-discovery) ·
[13. Auto play and hints](#13-auto-play-and-hints) · [14. Character sheet](#14-character-sheet) ·
[15. Music and sound](#15-music-and-sound)

## 1. A run

- The player picks a world, a character and a scenario. The character is who they are (name, looks and
  optional strengths and weaknesses that shift the starting Reputation and social capital); the
  scenario is how the run plays. A welcome popup shows the world name, the first
  day's objectives and "First time? Click the computer in front of you, then open the Help! app for a
  short manual." It closes with Esc or its button. While it or a later day's objectives popup is up
  the clock and the player stand still and no key opens anything behind it.
- The scenario's start room holds the starting point (`canStart`); the run seed picks one when there
  are several. Every morning starts there at 09:00,
  standing, also when the day ended in the middle of a walk: held keys, the mouse, the joystick and
  a walk under way are all let go.
- A run is Monday to Friday, or fewer days when the world's `days` says so (the last of them then stands for Friday below), 09:00 to 17:00. A day takes 6 real minutes at normal **Game speed**.
  The HUD clock shows seconds and a progress bar.
- **Game speed** (setting): Very slow ×0.6, Slow ×0.8, Normal ×1, Fast ×1.2, Very fast ×1.4. It
  scales the time of the whole world: the clock, the player's and NPCs' walking, their pauses,
  doors, stairs and elevators, first-person turning, on-screen animation and the pace of auto play.
  So a game hour holds the same distance at every speed. Minigame timers, speech bubbles and
  interface transitions keep real time. A change applies as soon as it is saved, also in a run.
- The clock stops while a dialog, the starting point, a minigame, a meeting, a task, Settings or the
  scorecard is open, and while the tab is hidden. It runs on under every other window of the
  **Menu** (the full map, Tasks, Calendar, Directory, the character sheet and Exit): the time bar
  stands over the window's backdrop, unfaded. The movement keys do nothing behind one of these
  windows, the map apart. Whatever needs an answer takes such a window's place: a meeting to join,
  the person or thing the player was walking to, the starting point.
- Clock advances, including jumps, process mail, deadlines, unlocks and meetings crossed, in time
  order. Nothing passes 17:00. An offer can be accepted only strictly before its deadline.
- At 17:00 the screen holds on the **scorecard**: **End of <day>** with **Success** (green) or
  **Failure** (red) beside it. Under it the day's **PP** and **EP** (EP only where the run earns it)
  and the **Reputation** count up one after another; any press or key shows them in full, as does
  asking the device for less motion. A **New best** stamp lands on the PP when a passed day takes the
  scenario's best PP above what it was before this run: once when the run first passes it, and again
  for a finished week above it. Never on a first play or with auto play. A passed day that is not
  the last also shows the day's **teaser**, one line about tomorrow (04-world-format). Then the
  objective results (§9) and three sections that start closed:
  **Stats** (one row each for EP, PP, tasks completed and accepted, emails, people talked to,
  distance, idle time, rooms visited, floor changes, AI messages, Reputation and the day's change on each of
  the four social capital axes, a column per weekday and a total) and **Encounters**. A day is a Failure when
  its objectives are not passed or Reputation fell below the minimum; any other day is a Success,
  also one that asked for nothing. From a successful day: **Start <next day>** or **End run**;
  after Friday, **Play the week again**.
  **Idle time** is the share, in percent, of the time the office clock ran in which the player stood
  still, also with a Menu window open. Dialogs, tasks, meetings and minigames stop the clock and
  count in neither part; a ride on stairs or an elevator is not idle.
- **Minimum Reputation:** every scenario has one (0 unless it says otherwise), a red tick on every
  Reputation bar. While Reputation is at or below it, the bar's solid part is in the danger color
  and flashes (not with reduced motion). The moment Reputation falls below it the run is lost. An open talk or meeting
  dialog first shows the answer that caused it; on closing it (or at once, when none is open) the
  day ends as a Failure. The only ways on are **Try <day> again**, from that morning, and
  **Restart the run** (on Monday the two are the same, so one button). The day's EP is not banked,
  no finish bonus is paid and no next morning is saved.
- While a run is on screen, going back (the browser's button or a phone's back gesture) asks
  "Leave this run?" with **Leave anyway** and **Stay**, and the game waits. Closing or reloading the
  tab brings up the browser's own question, where the browser has one.
- Runs are **not saved**. Leaving the world discards the run; the day-end writes of the EP bank,
  best PP and furthest day stay. The Saves tab can return to any morning of the current run (and to
  Monday 09:00). **Exit** (X, the Menu's last line) always asks, showing on a line each the EP
  and PP **Kept (earlier days)** and **Lost (today)**, and that nothing since auto play is recorded
  where that is so, then leaves for the menus. In that dialog X leaves too, so Esc, X, X quits; Esc stays.
  Returning to a morning also puts the chat window (Chat and the event tabs) and AI Chat back to
  how they were then. So do the explored rooms, the hint and teleport cooldowns and the doors Hold
  the door has open; what a perk gives from the start is there again.
- Explored rooms, open doors and the like reset as follows: doors close each morning; explored maps
  and unlocked locks last for the run.
- A world with no scenario is only a building, with no run: every floor and room is known from the
  start. The maps, stairs and elevator show nothing as unknown. Tasks, Calendar and the Directory are off.

### Challenge scenarios

A scenario with a `challenge` field (doc 04) is a test with a few lives, played in one sitting.

- **No day clock.** The time stays at 9:00 and the clock bar is not shown, so nothing expires.
- **Quiz and minigame NPCs.** An NPC's task has no offer to accept and no deadline: the dialog
  (titled **Quiz** or **Minigame**) has **Start**, which asks the question or opens the minigame. A
  question gives `seconds`; a minigame keeps its level's own time limit.
- **Misses.** A wrong answer, a timer that runs out (no answer is picked), and a minigame not solved each take `missCost` Reputation, counted over the whole run.
- **None of:** perks, hints, auto play, the social test, the AI chat bonus, Leave Work.
- **Fresh questions and levels.** Each attempt, **Try again** included, draws anew, and none comes
  twice in a run while the pool lasts. Answers come in a new order.
- **PP.** Each right answer pays `ppPerRight` at once. A solved minigame pays it by speed, as
  minigames are scored elsewhere: all of it within half the time limit, half of it at the limit. A
  game whose pace is fixed pays all of it. Tasks pay their EP as usual.
- **Trophy.** Once a path's `finalTask` is answered, right or wrong, its trophy shows a "!". Using
  it asks **Take it** or **Play on**, and says that playing on gives this trophy up and that a lost
  run counts no PP. A trophy played past cannot be used again. While the choice is there, Esc does
  not close the dialog. The last trophy still to be had cannot be given up: its dialog has **Take
  it** and **Not yet**, and Esc closes it. Before the path is done the trophy only says so. Shipped
  worlds keep each trophy in a room of its own behind the path's third room.
- **Path collectibles.** A path's collectible appears once its `finalTask` is answered, to show
  which paths were finished. It is picked up like any collectible and stays found between runs.
- **The end.** **Take it** at a trophy wins, and only then does the run's PP count as a record.
  Below the minimum the run is over: no PP counts, and it does not beat the scenario. Leaving the
  run counts no PP either, and the Exit dialog says so. The results open with no walk back to a
  computer: paths finished, right answers or games solved, misses, PP ("Not counted" for a lost
  run) and the EP banked, with **Try again** and **End run**.
- **No starting point needed.** Without a starting point the run starts at the blueprint's start point.
- **The start popup** lists the scenario's rules in place of the day and the first-time hint: the
  seconds a question, what a miss is, which miss ends the run, what an answer or game pays, and that
  PP counts only by a trophy.
- **In-game help** is the controls only.

## 2. Scores

| Score | Rule | Kept after the run |
|---|---|---|
| EP | The task's fixed EP for any submitted result, plus conversation EP, epic and bonus-goal EP | World EP bank |
| PP | `round_half_up(ppMin + quality × (ppMax − ppMin))`; may be negative | Best PP per scenario |
| Reputation | Rules' range (0–100), starting 50 or the scenario's `start.reputation`, plus the character's adjustment; changed by work talks and meeting questions | No |
| Social capital | Four axes −100…+100, starting 0 or the scenario's `start.social`, plus the character's adjustment | No |

**The player's face** follows Reputation, on the figure and every portrait of a run. It is where
Reputation sits between the scenario's minimum and the most this run can reach (the start plus the
best of every source in the scenario, never above 100), in five equal steps: very sad (tears and a
wail), sad (frown, one tear), neutral, happy (smile), very happy (:D and sparkles). The face only
changes once Reputation is more than 2 points in a hundred past a border, so it does not flicker.
The corner portrait hops when it changes; there is no notice. Outside a run it is neutral.

**Favors** are the sure way to a Reputation or social capital goal. Talks, meeting questions and
social questions are a matter of chance; a favor pays a fixed amount and takes longer. A person with
one (`favor` in the setup) offers it beside whatever else they have for the day once the day's
other goals are met, so only Reputation and social capital are left (on a day that asks for some of
its goals, once as many of the others are met as can count), and while the run is
below a goal (not a bonus goal) of today or a later day that it raises: a Reputation goal, or a goal
for a social capital their type stands for. In a scenario that asks one of their colors to
be low, their `favorLow` (the same errand, told to fit) takes the place of `favor`. It is a delivery back to them of an item some way off,
so it cannot fail. It is due the same day at 17:00, and can be asked for again as often as the goal
is short, one at a time per person. The panel
where a task has just been finished does not offer that person's favor again (SCR-2495). Once nothing is short, nobody offers it. It pays no EP and no PP:
the task's `reward.reputation`, and `reward.capital` to each social capital of the giver's type
(a type with none pays Reputation only). The capital moves each color the way the scenario asks for
it: up, or down where it has a low goal. Favors are not part of a scenario's max PP, and a
Challenge has none.

**EP bank:** at each day end only the EP above the most ever banked for that scenario's same day is
added. The results show earned, already banked and added. EP is spent on [perks](#perks). Where
perks are on, the pool (spent and unspent together) holds at most the price of every offered perk;
EP past that counts in the run but is not banked, and the day's results say the pool is full.

**EP is paid only where perks are enabled with it** (the Perks element's `enabled`). Elsewhere no
task, talk, discovery or goal pays any, and no EP is shown or banked: the HUD, rewards, notices and
results name PP alone, and the Play list shows "–". PP does not change.

### Completion

**Completion** shows how much of the PP there is has been earned. A scenario's **max** is every PP
its tasks and epics can pay, plus the scenario's starting Reputation, times the highest PP
multiplier of its endings. Every offer counts (email, person and meeting; of the meetings a day
draws from, those that pay the most). A Challenge pays by the right answer and adds neither
Reputation nor a multiplier: its max is one per question (or solved game) of all its tasks. Perks
and the character's adjustments do not change the max.

A scenario's percent is its best PP over its max, rounded down and never above 100; the best PP
itself is kept and shown as earned. A world's percent is the best PP of all its scenarios, each
capped at its max, over the sum of their max, so a surplus in one does not cover another and an
unplayed or locked scenario counts as 0. The max is never shown.

**Why it works this way.** A best PP alone does not say whether there is more to find. Reputation
gained above the start is slack, so 100 % does not ask for every last point.

### Perks

A scenario's Perks element (doc 04) turns perks on and lists them. A perk is enabled with banked EP
for the whole world (disabling it returns the full EP), once every listed perk of an earlier tier in
its theme is enabled; disabling one also disables the later ones that need it. While **+** is off it
says why: "Not enough EP.", "Requires enabling of perks in earlier tiers.", or both, a line each.
Perks are equipped one per tier, all on the
Customize screen (doc 06); a run uses what was equipped when it started. The character sheet's
**Perks** tab shows the tree with the run's perks bordered. Finishing Friday banks a bonus, 20 % of
the run's EP unless the world says otherwise, counted only above the scenario's best bonus. With
perks off, a run has all of the listed perks or none, as the world says; none is the default.

| Theme | Perk | Tier | Effect |
|---|---|---|---|
| Movement | Brisk Walk | 1 | Walk 15 % faster, on top of game speed |
| Movement | Errand Runner (`second-wind`) | 2 | Walk 5 % faster for each task finished in the run; adds to Brisk Walk before game speed applies |
| Movement | Back to Work | 2 | Teleport to the starting point |
| Movement | Room Hop | 3 | Teleport to any room on this floor entered before |
| Movement | Express Pass | 3 | Teleport to the stairs or elevator of a visited, unlocked floor |
| Knowledge | Insider's Map | 1 | Every floor's map and every lock's condition known from the start; rooms still pay EP only when entered |
| Knowledge | Process of Elimination | 1 | Two wrong quiz answers start grayed out; a hint then grays all the other wrong ones |
| Knowledge | Treasure Sense | 2 | The map stars rooms with a collectible not yet found, also undiscovered rooms of floors on the map |
| Knowledge | Future Sight (`early-word`) | 3 | The top of the task list, above the search box, reads *The future says: "…"*, the next step a hint would give; its hint button is off ("You can see the future already.") |
| Knowledge | Remote Work | 2 | The mail icon becomes a computer button that opens the starting point from anywhere (not during a dialog that covers the screen). The clock holds while it is open, as at the desk. Auto play still walks to the desk |
| Focus | Grace Period | 1 | Task offers are due at the end of their day |
| Focus | Two in the Tank | 1 | Two hint charges, refilling one at a time; both full each morning |
| Focus | Extra Seconds | 2 | 5 more seconds on a minigame's countdown, drawn in their own color; speed is scored on the original time, so finishing in the bonus counts as using all of it. Inbox Sort shares them over its emails; Coffee Run, a walk of fixed length, has none |
| Focus | Quick Recharge | 2 | Hints and every teleport recharge in half the time |
| Focus | Mastermind (`better-hints`) | 3 | A hint on a quiz, Sudoku or minigame finishes it with a perfect score and shows the result |
| People | First Impression | 1 | Starting Reputation +20 |
| People | Social Butterfly (`projecting-voice`) | 1 | Social capital never moves the wrong way: a loss counts as 0, or a gain on a color with a low goal |
| People | People Greeter | 1 | The Directory lists everyone; **Go here** walks to an NPC the player has met |
| People | Thick Skin | 2 | Reputation losses are halved, rounded up |
| People | Networker | 3 | **Teleport** in the Directory jumps to an NPC the player has met, unless a lock is in the way; two scored social questions per NPC instead of one; 4 h cooldown on the teleport |

Default prices are 25, 50 and 100 EP for tiers 1 to 3. A replaced perk keeps its id, so world files still name it. An owned perk whose price has dropped since it was enabled gives back the difference, one enabled without its earlier tiers is given back, and so is one the world no longer sells. A perk the game has removed is left out of a world file that still lists it. The saved pool is brought up to date this way as soon as the Play list shows it, and then held to the most the world can hold.

**Teleports** are used from the map: the room with the starting point (or its symbol) for Back to
work or, on that floor, Room Hop (either one is enough; a ready one is used, Back to Work first),
another room for Room Hop, stairs or an elevator for Express Pass. Every teleport by a perk, also
from the mail icon and the Directory, asks first and says how long the recharge is, with Quick
Recharge counted. Each recharges for 4 game
hours, shown on its **Teleport** button, and is ready again each morning. The legend marks what
teleports. A teleport plays a short effect over the screen (none with reduced motion). A world with perks shows the Teleport and Go here buttons without the perk
too, disabled, with "Unlocks with perk: [perk name]"; perks that only change text or behavior add no
hint.

**Why it works this way.** Perks give EP a use and a reason to play a week again: one per tier means
no run has everything, and a theme is climbed tier by tier, so a later perk costs a real commitment. Tiers
are set so that the good pairs can be worn together (Quick Recharge with a teleport or Two in the
tank, Process of Elimination with Mastermind). Walking to rooms
from the map and seeing NPCs on it are free for everyone, since taking them away would only
hurt a new player. No objective or lock depends on a perk, and a week that falls short of a price is
meant to be played again. A best PP is kept with the perks it was scored with. Auto play walks and
does not teleport.

## 3. The starting point

The **starting point** is what a run starts beside and works from: a computer, unless the world says
otherwise (`startingPoint` in its `.world`, doc 04). A world may give it its own object, name
and mark; the rules are the same, and every text that would say computer uses the world's word.
The desktop, the apps and the Menu have the same names in every world. This spec and pages about the game in general say
starting point (a blueprint's "start points" are another thing: where a run without one begins).
The names below are a computer's.

Click the starting point (within 1.8 m of its middle, or from its approach point). Its desktop shows its own apps, then a line, then the Menu's
windows as apps, then another line and **Leave Work** alone:

- **Inbox** (mail, task offers, meeting invitations), **Help!** (short
  paged manual that fits its window) and **AI Chat**. AI Chat needs an LLM; without one it is grayed
  out, and its tooltip says to add one in Settings. It gets only the day and time, the player, the place, active tasks and
  deadlines, EP, PP, Reputation, time left and the last five events, has a "How am I doing?" button,
  stamps each line with in-game time and cannot change the game.
- **Map**, **Tasks**, **Calendar**, **Directory** and **Me**: the same windows as the Menu's, with the
  same names. The clock stays stopped.

× and Esc leave an app for the desktop, and the desktop for the game; no app has a Back button. "Go
here" on the map and Teleport in the Calendar close the starting point. Behind the desktop is the
world's picture (`desktopImageId` of its picture layout), faint, or a plain "9to5" mark.

The Inbox opens with no mail selected, so the newest stays unread until picked. Read or unread is
shown as before; mail from earlier days is grayed in the list, and mail that still has a button to
press (an offer to take or play, an unanswered invitation) has a **"!"** beside it.

A mail icon (a computer with Remote Work) sits left of the player's character, over the button that
hides the tracker, with a dot while mail is unread. It opens a small popup with the unread count and
**Teleport to computer** (the Back to Work perk, or Room Hop on the starting point's floor; grayed with the reason without them), with **Go here** above it, which
walks back to the starting point across floors and needs no perk (SCR-2494). Mail is read at
the starting point; with Remote Work the icon opens the starting point directly.

## 4. Tasks

An **offer** comes from a scheduled email or from an NPC's entry for the day. It names a task in
the bank, a deadline and shows title, type, difficulty (color plus text), EP, PP range, deadline,
what it unlocks and, for a placed task, "Where". States: offered → active → completed (solved or
not) or expired. An offer cannot be declined and an accepted task cannot be abandoned: it is done,
or it expires at its deadline or 17:00 and pays nothing. Closing a panel keeps the attempt and its
entries. To the player a task's status is Open, Done or Expired; an expired one is no longer open
in the task list (which can be filtered by these), the Inbox or the on-screen tracker.

| Type | How it is done | Quality |
|---|---|---|
| Talk | Reach the named NPC and confirm | 1 |
| Fetch | Use the named item (`pickupKey`) to pick up; hand it to the person or enter the room (`recipientKey`) | 1 |
| Trivia | Multiple choice (five choices, one right, explanation after) | share correct |
| Minigame | One level of a game (§7) | per game |

- **Carrying** is logged in the character sheet's Inventory (pick-up, delivery, drop).
- **Placed tasks** (`placeKey`): accepted as usual but played only after using that object, which
  shows a flag while the task is active.
- **Repeatable minigames** (`repeatable`): the Inbox offer says **Play** and opens the game at once.
  A finished attempt offers **Play again** (on the offer and in its window) until the deadline and
  before 17:00, with a newly drawn puzzle and shuffle. Each play pays and counts again; while a
  replay is open the task counts as not finished.
- **Chains and epics:** a task with `requires` cannot be accepted until those are finished (any
  result). An epic groups tasks; it pays its reward once when all are finished. The list shows an
  epic heading once one of its tasks was accepted, with what finishing it pays under the EP and PP
  columns (with ✓ once earned) and what it unlocks beside the map legend's padlock, the others as "Locked" or "Open",
  with a hint where to get the next step. A notice says when finishing a task opens another.
- **Task list:** a sortable table (Task, Type, Difficulty, EP, PP, Status, Due) with a search box
  and under it quick filters for status (default Open). Unlocks and requirements carry the map
  legend's padlocks instead of words. A task that can be started from the list has the Menu's red
  "!" beside its **Start** or **Open**. The day's main goals are headed **Primary**. An epic's heading folds and opens its rows. Minigames show as "Minigame · <name>".
  It only lists accepted tasks, under today's objectives. Tasks and meetings start in the Inbox
  or with an NPC, never here.

**Same room (SCR-2490).** People, objects, pictures, collectibles, the starting point, stairs and
elevators are used only from the room they stand in, never through a wall: by the use prompt, a click
or tap and auto play alike. A walk up to something ends inside its room.

**The interaction panel.** Clicking a person, a named object with games, a picture or a
collectible opens a panel at the bottom center, right above the time bar: the portrait or the
object's picture on the left, what is said in the middle, the choices on the right (on an upright
phone, under the two). The world stays in view and the clock is stopped. Number keys **1**–**9**
take a choice, **Space** shows the whole line, **Esc** or the last button (**Goodbye**, **Step
away** or **Continue**) leaves. The line appears one word at a time at the `game.textSpeed`
setting; a long one scrolls inside the panel. A quiz, question or game started from the panel opens
in a window above it, and the panel shrinks to a strip with the picture and the line;
closing that window brings the panel back. On a screen 30rem high or lower a full-height game
hides the strip. A panel whose only choice is leaving (**Goodbye** and nothing else) also closes
on a click or tap anywhere on the screen.
The task list on screen stays up above the panel. A task on offer shows its name and what it pays
(EP, PP range, unlocks); its other facts are in the Inbox and the task list. All choices look
alike.

**Timed questions.** A quiz question, a work talk, a social question and a meeting's reputation
question each sit behind a **Start** button, wherever they are offered, and open in a window of their
own on top of that one; closing it goes back to where the player was (the person's panel, the
task list, the meeting, the task window). Before a work talk that can change Reputation, the NPC's
panel and the window say "Your reputation is on the line!"; one that cannot shows its EP instead. A quiz is asked one question at a time. While a question is
unanswered a time bar runs and the window cannot be closed: Esc and the window hotkeys do nothing,
and the only way out is to
answer. The time is the question's `seconds` (5–120),
else 10 s plus 0.4 s a word of question and answers, held within 15–60 s. When it ends, one of the
answers still open is picked at random, and the window says so.

A finished quiz ends on the minigames' result screen (§7), after the last explanation: performance
and the rewards. If the panel of the person who gave it is open, their line answers how it went,
right, wrong or in part, from built-in lines.

**Kept items.** A world may put things to take and keep on its objects (`keptItems`, doc 04). Using
the object takes the item, once a run; it needs no task, carries a "!" until taken, and stays
through the days. The Inventory lists it under **Carrying now** beside task items, with no limit on
either, and its log says when and where it was picked up. Holding one unlocks nothing yet.

## 5. Hints

Every task panel has one hint button, a round lightbulb (data and code call it `help`), with a
confirm popup naming the effect and cost (the one auto play uses). It starts one cooldown shared by all tasks and the task
list: 4 in-game hours in every scenario, ready again each morning. Only perks change it. A recharging
button is gray with a ring for the time left; pressing it says how long that is. With two charges
(Two in the Tank) there are two buttons. A hint that would change nothing is off: a quiz question
with one wrong answer left (none, with Process of Elimination), a Sudoku with fewer than two cells
to fill, a talk whose chances are at their cap, a board that already has what the hint would give.
Apart from Mastermind, a hint never changes grading. Trivia: hides about half the wrong answers of
the question asked (they stay, grayed out). Sudoku: fills about 75 % of the empty or wrong cells
(small boards: all but one). Minigames: §7. Work talk: raises each answer's reward chance by 5 to
25 points (cap 95 %) once for that prompt.

**Tester codes**, typed in chat (the line is not said to anyone; the chat says what it did):
`/epm` fills the EP pool, `/win` ends the last day as passed (a Challenge as won), `/unl` unlocks
every door and floor, and `/auto` lets a run with auto play bank EP and keep its PP. A run that used
`/epm`, `/win` or `/unl` sets no best PP or furthest day.

**Emotes.** Typing `/bow`, `/wave`, `/clap`, `/facepalm`, `/dance`, `/cheer`, `/shrug`, `/nod`,
`/point`, `/salute`, `/think`, `/spin` or `/stretch` in chat makes the player do it, in any world;
it is no tester code and changes no record. Walking or another emote ends it at once. NPCs make some
by themselves, and one who walks stops until it is done:

| Emote    | When an NPC makes it                                                             |
| -------- | -------------------------------------------------------------------------------- |
| wave     | Half the time they say hello, to the player or to each other                     |
| dance    | A task they gave is finished well                                                |
| clap     | The player leaves their panel with more Reputation than when it opened           |
| facepalm | The player leaves their panel with less Reputation than when it opened           |

A clap never cuts off a dance. Dance waits until no window covers the office.

## 6. Objectives, access and places

Objectives are in §9. **Access:** doors may start locked and floors closed. A lock can open at a
weekday and time, from a task's `reward.unlock` when the result is fully right (all answers right,
puzzle solved, talk or delivery done), or from a talk or meeting answer's `unlock` when that answer
pays off. A door with `unlocksOnAccept` also opens as soon as that task is accepted, or at the
deadline of the task's first offer if it never was; while it waits for a task offered by mail, the
starting point's mark pulses. The offer of such a task says that accepting it unlocks the door. Opened locks stay open for the run, with a notice. A locked door or closed floor refuses
with the reason and, if known, when it opens. It is named after the room on the other side from the
player (SCR-2590), in the refusal and, while they stand beside it, on the map. Walking NPCs ignore
locks.

**Ways out (SCR-2591).** Every door to `outside` is locked ("The way out is locked." and what is
still to do) until the day can be left early. Then walking into it, or clicking it, opens the Leave
Work window of the starting point; closing the window keeps the player inside, by the door. The door
itself never opens. Like other locks it is framed red or green, and marked on the map, once come
across. Both the starting point and such a door end the day.

## 7. Minigames

Each under 30 seconds, playable by touch, mouse and keyboard, opened in the starting point window with a
one-line instruction. Every step shows what happened (a mark, a flash or a short movement;
reduced-motion settings cut the movement). A partly right result earns PP in proportion and counts
as done, not solved.

**Result screen.** Every game, Sudoku included, ends on the same screen: how it went (Solved,
Partly done, Not solved), **Performance** (the quality), **PP multiplier** (the score, with a shining **Perfect score** tag beside it at ×1.00; left out
where the play pays no PP and in a Challenge), **EP Rewards** (only where EP is paid) and **PP
Rewards** as what it paid over the most it could ("+7 / 10"). A game that ends while its window is
open keeps its board up for about a second, taking no input, and the result screen then takes its
place. A game opened after it ended, and one solved by Mastermind, shows the screen at once. In its own window, **Done** closes the window, in one row at the bottom with **Practice** and **Play** (at an object) or **Play again**; a meeting goes on with **Next**. Timed games wait while the hint confirm is open, and show the time left in one shared timer
bar at the bottom of the game, the seconds written inside it. Meeting Memory deals nothing until
**Start**, on every level.

**Levels.** The game has 10 easy, 10 medium and 10 hard levels of every game (ids
`<gameType>-<difficulty>-01` … `-10`, data in `src/workweek/minigames/levels/`, made by
`npm run levels`), each asking more per second than the one before: harder content, less time or
both. A task names a game and a difficulty. It draws from the world's own levels of that game and
difficulty when there are any, else from the built-in ones; a task may also name one level (its own
first), and may set `seconds`, a shorter time limit (it never lengthens; Inbox Sort divides it over
its emails). `extreme` is the fourth difficulty of tasks, questions and
levels (SCR-1990). There are no built-in extreme levels: unless the world has its own, an extreme
task plays a hard one with 80 % of its time. A game without a clock of its own that has a time limit hides its board until **Start**;
when the time runs out, what is on the board is submitted. A level without `seconds` (a world's
own) gets 30. Every level must be winnable (schema
`schemas/<game>-puzzles-bank.v1.schema.json`).

| `gameType` | Play | Quality | Hint |
|---|---|---|---|
| `sudoku-4x4` (also `sudoku-6x6`) | Fill the grid; not checked until Submit, then locked. 4×4 has 2×2 boxes | solved or not | fills cells |
| `inbox-sort` | File each email (6–12), shown on a still mail card, Urgent or Later before its time ends | share right | files the next 6 |
| `cable-connect` | 5×5 to 7×7 grid, join 3–6 color pairs without crossing (drawn as cables), around blocked cells; joining the last pair hands the board in, and there is no Submit | share of cables | lays all but one |
| `stapler-timing` | Press while the sweeping marker is in the green zone; a level sets hits and presses, and may make the zone move or shrink and the marker change speed. An arrow under the bar marks where each press landed. Staples still to land show as black triangles, and one goes with each hit; the misses left show as red hearts, one going with each miss. The game ends when the hits are landed or the hearts are gone (presses − hits + 1 of them) | hits / hits needed | zone ×2.5 (max 80 %) |
| `spreadsheet-sum` | Each round, pick the two or three cells that add to the target (exactly one choice) | share of rounds | greys wrong cells |
| `meeting-memory` | Flip two cards, match 3–8 pairs of faces within the time: those the level names (`people`), else NPCs drawn by chance; a face-up card shows the first name. A level may show every card first, or swap two face-down cards after some misses | pairs found / pairs | shows all for 2 s |
| `copier-jam` | 3×3 sliding puzzle, 1–8 with the gap last; a sheet next to the gap is tapped, or swiped into it (it follows the finger and goes home past 30 % of the way); those that can move have a thick bright outline | solved or not | all but last two moves |
| `coffee-run` | Three lanes; dodge 4–30 obstacles carrying coffee, some two lanes wide. The first spill ends the walk | 1 without a spill, else the share of the walk survived (at most 0.95) | one obstacle left |
| `spot-the-typo` | Mark the 2–5 typos in a memo, then **Submit**, which works once as many words are marked as there are typos; a tap on a marked word unmarks it | typos found | highlights all but one |
| `calendar-tetris` | Drag every meeting block into the day grid (or pick it and tap where it starts); a dragged block is held by its middle, a placed one can be dragged or tapped back, and the last one placed ends the game | all placed or not | places all but one |

**Score.** PP scales with a score: the quality above, times a speed factor, times a care factor.
Speed: 1 while at most half the time limit is used, then falling evenly to 0.5 at its end (not for
Inbox Sort, Stapler Timing and Coffee Run, whose pace is fixed). Care: Stapler Timing loses 10 %
for each press that misses. Quality alone decides solved, partly done or failed, and what a result
unlocks. Cable Connect levels give a quarter less time than the others at the same step.

**Window.** Where the screen has room (at least 960 × 544 CSS px), the game window leaves the
corners free: the player, the minimap, the clock and the side controls stay visible behind a light
dimming. Every game is one centered column, top to bottom: what to do, its numbers, the board, its
buttons and the time bar. Only a window too short for that (a phone held sideways) moves the text to
a column on the left; the buttons stay with the board and the time bar runs along the bottom. The
time bar stays at the bottom when a window has to scroll.

**Start.** Every game first shows one **Start** button naming the level's difficulty; no seconds or
counts. Copier Jam and Spot the Typo have **Submit**; Cable Connect and Calendar Tetris end by
themselves or when the time runs out. A 4×4 Sudoku's keypad has 1 to 4 in two rows over **Erase**
and **Submit**. **Play again** sits centered at the foot of the window.

**In a meeting** the task count, title and description give way while a
game runs and while its result shows, and the time bar never lies over a control.

**Leaving.** Before **Start** the window can be closed. Once a game's clock runs it cannot: it is
played to the end, by solving it or running out of time.

**What to do.** Every game shows one short instruction above its board, and no other words: a world
cannot add a title or flavor text, and the interaction panel under a game stays blank.

With `"minigameLogo": true` the desktop picture (`desktopImageId`, the company logo) shows faintly
behind every board.

**Objects with games** (`objectTasks` in the setup, doc 04). A named object in a room offers one
minigame. Using it opens the panel (§4) with its picture, one of its lines, **Play** (tagged
with its EP) and **Practice**.

- **Play** is today's rewarded game: one per object per day, at the day's difficulty. A finished
  game pays its EP (in full, like a task) and never PP or social capital. Closing before its clock
  runs keeps it (**Resume**); 17:00 uses it up. It is not a task: it never appears in the Inbox,
  the task list, objectives or leaving work.
- **Practice** is always there, as often as wanted, with a new level each time, at today's
  difficulty (else the last earlier one, else the first). It pays nothing, and a hint in it is free
  and starts no cooldown.
- **Marks:** "!" while today's game is not started, a flag while it is under way, none otherwise.

## 8. NPCs

- An NPC is a person from the people bank at an authored placement. Over their head: name and
  title, and a quest mark (§10). Clicking (within 1.8 m) opens the panel (§4) with their portrait.
- **Personality type:** the person's personality, shown with its label and color. A type stands for
  one social capital, a pair or none (neutral): it shows those bars' colors (grey for none) and its
  ranges apply to everyone of the type who gives none of their own (doc 04). They decide how much an
  offline question or an AI chat can gain. The type is unknown ("Not met yet") until the player
  has been in the same room as that person (kept for the run, and in day save points).
- **Directory** (R): the people the player has **met**, that is talked with (their dialog opened or
  a chat answered), each with their picture. The first talk with a person pays 1 EP ("Met {name}:
  +1 EP."). With People Greeter it lists everyone.
  Under a person it lists what they have by kind, without names (Active task, Task offer, Meeting
  invitation, Work talk, Social interaction, Chat); one with a Reputation requirement today says it
  in parentheses and is grayed while unmet (SCR-2492).
- Each weekday a placement may offer one of: a work talk, a task offer or a meeting invitation,
  optionally gated by a Reputation minimum or maximum. A gated entry shows a bar with the accepted
  range, "YOU" and "REQ" marks and the day. Otherwise an ambient line.
- **Work talk:** the prompt the day names (`promptId`), else one drawn from the person's own prompts, or their personality's, that no day names; fixed for that NPC and day,
  retired for the run once answered (another NPC's unused copy is redrawn once). Three
  lettered answers, each with a Reputation **reward** and **penalty** and their percent chances
  (summing to 100), shown before choosing. A prompt's `insight` (doc 04) adds a fourth answer once
  the player has looked at the picture it names; what they have seen is kept in save points. One seeded roll applies one. The conversation pays its
  EP, shows a follow-up line and may unlock (§6). Closing it sounds the points cue, or the
  `minigame-miss` cue when Reputation was at stake and the answer backfired. Under each answer is one
  bar split by chance (no percents): the gain's number at its left, the loss's at its right. The
  picked answer's slider bounces along it, as a social answer's does, and stops in the part rolled;
  only then does the answer count. The result names the Reputation change, not the chance. A
  meeting's question is the same.
- **Starting from the panel:** while a quiz or minigame task this NPC gave is active, their
  panel lists it with **Start now**, which opens the game, or asks the quiz right there. A placed task says where to go instead. A repeatable minigame offered there says **Play** and opens at once.
- **Chat:** Enter, type, Enter. A person's `manner`, or their personality's label, sets how they
  speak. The nearest NPC within a 35° half-angle, 4 m cone in the same
  room answers through the LLM in one or two sentences, seeing only the last six lines; a thought
  bubble shows while waiting and further lines to them are refused. With no one in front: "No one
  in front of you. Face someone nearby and try again." With no LLM: "No one, not even AI, hears
  you...". A flashing triangle shows the cone while typing, wherever the player
  is.
- **Greetings** (`greets`): once a day, without an LLM, a bubble and chat line when the player
  enters a walking NPC's cone, or comes within 2.5 m of a standing one.
- **NPCs greet each other**: an NPC who comes to see another one (the same rule as for the
  player) says a greeting line of their own with the other's first name, as a bubble only, with no
  chat line. Not while either is in a greeting (6 s), and the same two not again for 45 s (one game
  hour). Only NPCs on the player's floor do.
- **Walking** (`walk`): doc 04. A click or chat stops a walker for 5 s, turned to the player.
  Walkers give way to the player for up to 3 s and use stairs and elevators.
- **Networking** (SCR-2670), not in a Challenge and not before social interaction starts. Once an
  NPC's panel has nothing left but Goodbye, a person with a `network` entry offers **Network
  (Req. ■ ≥ n)**: a colored box per social capital asked, at least (≥) or at most (≤). It is locked
  until every need is met by the social capital of that moment; while locked, a click anywhere still
  leaves. Choosing it shows the person's line, and a heart left of their dots from then on. A
  harder scenario asks further from zero: 3 more when medium, 6 when hard and 9 when extreme, except
  of a neutral person. A scenario's `networkStep` sets that number itself (SCR-2672). Networked people are the world's record, kept across runs like collectibles
  and cleared by the same reset; they give nothing else. Auto play sets no records: Network is off
  once it has been on. In the shipped story worlds no single run reaches everyone, and the
  characters lean to different colors (+20 on one, −10 on another), so that it takes several runs
  with different characters.
- **Social capital:** four axes with their own colors: skill (clueless–capable), vibe
  (cold–friendly), power (deferential–dominant), rules (rebel–corporate). One
  award moves each by −10…+10. There are two sources, counted apart.
  - **Get to know**, with or without an LLM: one per NPC per run (two with Networker), shown as
    gold circles under the NPC's portrait. It asks a three-answer timed question (§4), and the button goes once
    Under each answer, always on a line of its
    own, a strip in the four colors shows its chance of landing on each, and beside it the number at
    stake: a green **+n** or a red **−n**. The colors of the NPC's type together get 70 % from a
    good answer, 46 % from an okay one and 19 % from a poor one (the answer's `result`; by chance
    on the run seed when the answers name none), moved by up to 5 points per answer; the other
    colors share the rest. A neutral type has 25 % each. Each answer's number is drawn apart, a
    whole number from −10 to +10 but never 0, on the run seed: how good the answer is has no part
    in it, and all three may be losses. A legend of square color dots with the four names sits
    between the answers and the hint button. A hint, before answering, turns the biggest loss into
    a gain of the same size (off when there is no loss). Where one of the NPC's colors has a low
    goal and none has a high one, it turns the biggest gain into a loss instead. On a pick, a slider bounces along that
    strip, slows and stops within 1.8 s, with reduced motion too, since the bounce is how the roll
    is shown. Only the color it stops on moves, by the answer's number, with the sound of a right
    answer for a gain and of a wrong one for a loss; then the change and the NPC's reply show, and
    the award counts. With Social Butterfly a loss shows as 0 (there, a gain does).
  - **AI chat**, with an LLM: one scored chat per NPC per day. A second call scores the
    player's last message as that NPC would and must return exactly four integers in JSON;
    repeats (word overlap ≥ 0.6) are not scored. An all-positive score has its smallest axis set to
    0; each axis is then held within the range for the NPC's type, which the scorer is told: -6..+10
    on a single color, -4..+7 on both of a pair, -2..+4 on all four for a neutral type, and -1..+1
    elsewhere; all of it counts. A score that cannot be read, a repeat and a score of nothing are each said in the chat. An all-zero score leaves today's chat open. Once today's chat has counted, one blue circle shows beside any gold ones until the next day, over the head and in the panel. The chat bonus is a secret the player finds: no text in the game, Help! included, tells of it.
  - After an award, what was gained or lost with that NPC floats up from the panel for a few
    seconds, one chip per social capital; the portrait smiles or frowns with the change. Only the
    results are shown, never the range they came from. The character sheet has one row per NPC, all their awards added
    up with a Total column, the most recently talked to first. Neither shows anything before the
    first award.
  - The Directory has quick filters: All, Skill, Vibe, Power and Rules. A filter lists the
    people whose type stands for that capital; neutral types and people not met yet are left out.

## 9. Daily objectives, leaving work, endings

- A scenario may give each day **goals** (`pp`, `task`, `epic`, `reputation`, `social`, `social-low`,
  `collectibles`, `games`), `pick` (how
  many are needed), **bonus** goals paying EP, all-day **limits** (`reputation-floor`, `help` uses)
  and a midday **checkIn** notice. `carryOver` lowers the next day's PP goal by a share of the
  surplus. Objectives show in a popup at the start of a day (the world's name, the weekday under it) and atop
  the task list (there headed **Primary**), with a line between them and the tasks, and in the scorecard. Everywhere each goal,
  limit and bonus goal is one bar with a mark at the target. Beside a Reputation or social capital goal or a
  limit it says only the bound ("≥ 20", "≤ -20"); a count says `value / target`, and only the target in the
  scenario picker (SCR-2493). The task list and
  scorecard color it and add ✓ or ✗. With **Show in-game help** on (Settings → Game, default on), a **basic controls** overlay (move, walk or use, turn the camera, zoom; drawn for the mouse or the touchscreen) follows every run's first start popup; a click or tap anywhere off its switch, or Esc, removes it. A short **help dialog** with a picture of the part of the screen also explains, once per run, the first task accepted, collectible picked up, EP, PP, Reputation change, social capital change and primary objective met. Every one carries the setting's switch. The clock waits under them; they open one at a time once no other window is up, and never under auto play. A start popup opens once the office is loaded and drawn (for a later or reloaded day, once that morning has faded in). Until it is closed the clock stands at 9:00:00, the day's mail and meetings wait, and no key or click reaches the game. A day not passed ends the run: retry it from its morning or end (a day lost to the minimum Reputation, §1, cannot be ended this way).
- **Primary objectives done:** once a day, when the goals and limits are first met, a notice says
  so: "Primary objectives done. You can leave work early at the <starting point's name>." Where
  `goHome.tasks` are still open it names the first of them instead, and a second notice says when
  leaving is possible. A day with no `goHome` says nothing; one with `goHome.auto` says "Objective
  met." once it is ready. A morning played again says it again.
- **Leave Work:** every world's desktop has it, grayed with a short reason (hover or tap) while
  it cannot be used. When the objectives are met (and `goHome.tasks` finished) the app lists
  what would be missed and ends the day at 17:00 as usual. A day with `goHome.auto` ends this way by
  itself, once the player has closed what was open; on the last day the week ends with it.
- **Endings:** on passing the last day, the first matching headline and every matching line show on
  the scorecard. Conditions: a reputation answer chosen (whatever the roll), a task, an epic,
  Reputation, week PP, social capital.
- **Goodbye chat:** a headline may name a person and up to six lines (`farewell`). On passing the
  last day that person speaks them in the interaction panel, one at a time, and the scorecard shows
  after **Goodbye**, which can be pressed at any line. Auto play reads the chat through by itself. A
  headline without one, a day not passed and a Challenge go straight to the scorecard.
- **Reputation and ending bonuses:** passing the last day adds the final Reputation, as a bonus,
  to the week's EP and to its PP (bonus objective EP included), and the shown headline may then
  multiply each sum:
  week EP = (EP of all days + Reputation) × EP multiplier, and PP alike with its own multiplier
  (1 without one). The extra EP, that sum minus the days' EP, is banked on top of the days; a
  scenario keeps the most extra any week has given, so a later week adds only the difference. The
  finish bonus is not multiplied. The scenario's best PP is the multiplied PP. The scorecard shows
  both bonuses as a line and as table rows. Ending conditions are judged on PP before the bonuses.
  A Challenge has neither.
- **Beaten scenarios:** passing the last day, with any ending or none, marks the scenario beaten.
  A run auto play had a hand in does not. A scenario with `requires` shows a lock in the start popup,
  says which scenario to finish and cannot be started; "Random scenario" picks only open ones, and an
  address naming a locked scenario does not open. Resetting a world's scores forgets what was
  beaten.

## 10. Marks and notices

Overhead marks over NPCs, items and rooms: **"!"** something new (an offer, meeting or work
talk), **a flag** a goal is done here (talk or delivery target, item to fetch, destination room,
joinable meeting room, placed task), a blue **"i"** something to read that gives no task (an unread
picture), none when nothing. The flag wins. The starting point always shows **"@"**.

**A reward is felt** (no added text). When PP, EP, Reputation or a social capital rises in a day,
dots fly from the panel's portrait (else the open window, else the middle of the screen) to its
bar at the top left, which swells as they land; a bar that falls shakes red. Spending EP does
neither. The NPC who gave a finished task or a work talk, or with whom social capital moved, cheers
or slumps: their portrait in the panel hops or sinks, once no window covers it.
The phone buzzes once for a gain and three times for a loss alone, where the browser can
(iPhone browsers cannot), unless Settings → Game → **Vibrate on rewards** is off; the switch shows
only where it can. The flight, the swell and the shake play also with reduced motion, which many
phones have on; the hop or sinking of the panel's portrait does not.

Every reward, Reputation change, social capital award, unlock, finished meeting and discovery
is a notification. The chat window has tabs **Chat**, **Events** (notifications and updates
together, each keeping its color), **Notifications** (needs attention: mail, invitations, meetings
starting) and **Updates** (what happened), each line stamped with game time. Beside its close
button is a pin, off by default: an unpinned window fades out after 6 seconds without new lines,
pointer or typing, and comes back with a new line or when opened. It does not fade while the
pointer or the keyboard is in it.

The player thinks a line in a bubble when Reputation or a social capital reaches or passes a mark,
and after closing a minigame midway. The lines come from the characters file
([04](04-world-format.md)); a thought changes nothing.

## 11. Meetings

- At run start each day's `meetingsToSelect` candidates are drawn with the run seed (overlaps
  allowed); all end by 16:30.
- A meeting reaches the player by Inbox invitation, by an NPC's `meetingOffer`, or unannounced
  at `appearsAt` with a game-written invitation. It is on the Calendar only once **accepted**
  (until it stops being starting); the invitation then disappears. An
  invitation has only **Accept**; one left alone lapses.
- Status: Not started, **Starting** (first 15 minutes), Started, Done. A "starting" notice has a
  **Details** button to the Calendar.
- Calendar (C): Day view (one 9-to-5 column with a now line) and Week view (the days as columns), the details of
  the picked meeting at the right. An entry shows
  name, room, day, time, length, task count, reward range, who invited, and after attending what was
  earned. It has one button, **Teleport** (to outside the room's door, once, while starting, off
  with the reason if locked).
- **Join** from inside the room while starting; a dialog offers it, "Not now" puts the player
  outside and walking in asks again. No late joining, no penalty for missing.
- A meeting cannot be closed or left: it runs to its end. If the day ends during one, what was
  earned stays.
- **Talk:** people speak one at a time in the interaction panel, with their portrait, and
  **Continue** is the only choice. A small window above, from the line where dialogs start down to
  the panel, holds the world's meeting picture (`meetingImageId`, doc 04). Before
  the first step come the meeting's opening lines (`dialogue`); before any step, the sender's words
  about it (`briefing`: the email's sender or the NPC who offered it, else the first opening
  speaker who is an NPC).
- Then the step's window opens: tasks and reputation questions one at a time, each paying at once.
  After the last, the clock jumps to the scheduled end and the player stands outside the door.

## 12. Collectibles and discovery

**Collectibles.** A world may hide things in the building (Collectibles element). One lies
flat on the floor of its room as a small picture with sparkles (one placed inside furniture lies on
the free floor beside it, SCR-2491). In the story worlds most of them lie close to a wall, often one
that hides them until the camera is turned (SCR-2593). It has no overhead mark, no map or minimap symbol. Walking up
and using it picks it up, and it is gone until the next run, when every item lies in its place again.
A found item is recorded at once in the world's records, across runs, scenarios and characters, even
if the run is abandoned. The popup marks a first-ever find apart from a refind. The character
sheet's Collectibles tab (only where the world has collectibles) shows each set with a bar and one place per item: a hint until it is found, then
its picture and flavor text ("Found before" when not picked up in this run). The Play lobby's
Network and Collectibles columns, its last two, count found of total and open a popup: everyone's face, name and personality (gray until networked, then lit and beaming), or the character sheet's Collectibles tab. Resetting a world's collectibles (Settings > Data, for browser
progress) clears the record.

**Discovery.** A room is discovered once the player has been in it. Discovering a room pays 1 EP,
reaching a new floor 5 EP ("Discovered {floor label}: +5 EP.") and the last room of a floor 5 EP
more; the start room and its floor pay nothing. EP counts as other EP does: a repeated day banks
only what is above its best. The full map says "Discovered: N / M" per floor. The rooms counted are
those the player can ever reach: a room with no door, or behind a lock that never opens, does not
count. Nothing needs configuring.

## 13. Auto play and hints

The task list offers both, at the right of its "<weekday> objectives" line ([how the planner decides](autoplay.md)). Auto play walks and does each step toward the day's
objectives, leaving other work alone, until the player moves or clicks; the day results still wait for the player. Its first start in a run asks to confirm in a
popup, because any further EP and PP from the run, today's included, are not recorded. From then
on a robot icon marks EP and PP, the day's save slots say "Auto play used", and collectibles are
gone until the run is restarted (none can be picked up). A hint says the next step, marks the place and shares the hint cooldown (with Future Sight it is off, §2).

The task list stays open for a hint. The hint pops up over it (OK or Esc puts it away), and the rows
it is about flash until the list is closed or the task is no longer open; the filters go back to
Open so that they can be seen. A step with no row of its own, such as a work talk, only pops up. When the hint cooldown ends,
Updates gets one line, "Your hint is ready again." (not a notification).

## 14. Character sheet

**Me** (H, or the app on the starting point) has these tabs:

- **Identity:** height, size, skin, top, bottom and hair in words ("Blue long shirt", "Dress"; the
  face is in the picture), then EP, PP, **Speed** (walking pace, 100 without perks), Reputation and social capital, with a row of awards per
  NPC (§8).
- **Inventory:** what is carried now and the pick-up, delivery and drop log.
- **Collectibles:** only where the world has some (§12).
- **Encounters:** the log of dealings with NPCs.
- **Stats:** the scorecard so far, including AI messages.

## 15. Music and sound

- **Music** plays per floor where the world's sound layout names a track (doc 04). Outside a run
  the built-in tracks play.
- **Events** of a run (doors, stairs, mail, finished tasks, points, meetings) each have a sound, the
  world's own or a built-in one. Greetings have short wordless
  voices (doc 04, "Music and sound"): an NPC's when they greet or are opened, the player's when
  they send a chat message or pick the character.
- **The interface** has fixed sounds that a world does not name: the day's results (one for
  Success, one for Failure), opening an app (a double click),
  a tab or switch in a window (a soft key), finding a collectible (one for a first find, another for
  a repeat), picking up a task item (with a notice, by hand or by auto play) and the moves and
  results in minigames.

Volumes and mute are in Settings; the interface sounds follow the effects volume.

In the lobby's Perks popup, enabling, disabling, equipping and unequipping a perk each have an
interface sound of their own (SCR-2610).

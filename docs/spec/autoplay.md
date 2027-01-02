# Auto play and hints

Both come from one planner, `src/workweek/autoplay.ts`. A hint is auto play's next step, said
instead of done. Neither needs anything from the world's author.

**Contents:** [What the planner knows](#what-the-planner-knows) ·
[What it aims for](#what-it-aims-for) · [How it picks a step](#how-it-picks-a-step) ·
[Random results](#random-results) · [The plan made while loading](#the-plan-made-while-loading) ·
[Auto play](#auto-play) · [Hints](#hints) · [What it cannot do](#what-it-cannot-do)

## What the planner knows

The run (mail, offers, tasks, meetings, locks, objectives, Reputation and social capital), the
world's files (when mail and meetings are due, when doors unlock), the rooms the player can
reach with the locks as they are, and where the NPCs stand. It does not read the outcome of a
roll that has not happened, and a hint says where to go, not the answer.

## What it aims for

The day's objectives and nothing else (`src/workweek/aims.ts`): pass each day, meet its bonus
goals, and break no limit. It is not a collector of points. Work counts when:

- a goal or bonus goal from today on names it: a task, a task of a named epic, or what either
  requires;
- it is one of a day's main tasks (`goHome.tasks`);
- today's PP goal asks for more than that work can pay (then only as much extra as needed);
- it raises Reputation or social capital while a goal still asks for more of it, or lowers a color
  while a low goal still asks for less of it (of an "any N"
  day, only the N easiest goals are worked on; when one of them is Reputation, which can run out of
  chances, the easiest social goal left is worked on too);
- it opens a lock that keeps the player from such work.

A person's favor (doc 05, "Favors") comes last: they are offered once the day's other goals are met,
and auto play asks for one only while today's goals are
not yet met, it raises one of them and there is nothing else to do right now. It takes one at a
time, the one that raises the most open goals first, and finishes one the player asked for.

Collectibles, errands, newsletters and optional meetings that do none of this are left alone. The
games of objects are played only for a `games` goal, and a `collectibles` goal is left to the
player. A scenario with no objectives has nothing to aim at, so all of its work counts. It is
a good greedy player, not a proof: it does not try every possible week.

## How it picks a step

1. The meeting that is on, or starts within 30 game minutes.
2. Anything due today: finishing accepted tasks, accepting mail and invitations at the starting point,
   NPCs' offers, work talks and social chats. Equally urgent steps go to named work before
   extra PP, then nearest first.
3. Otherwise wait for the next mail, meeting or unlocking door, or leave work.

Overlapping meetings: the one worth more points. Replaying a repeatable minigame is left out, since
it could be done without end.

## Random results

Reputation answers are picked by their expected value, never one that could break the day's
Reputation floor, and a chance to open a lock counts for much more. A social answer is picked only when
its odds and number, both on the screen, are expected to help a social goal; the rest is left. A rehearsal and the real run
use the same seed, but the plan only decides *when* to finish tasks, never which answer to give.
The scenario's minimum Reputation comes first: the answer least likely to drop Reputation below it
is picked, and a work talk that could drop it there is skipped. Once the run is lost, auto play
stops.

## The plan made while loading

`planWeek` (`rehearse.ts`) plays a copy of the run to its last day without walking. When a day falls
short, it tries leaving a task open until that day (a task due later that pays that day's PP goal)
and keeps the change if more days pass. Each rehearsal is one step of a generator, so the game
spreads them out and the first screen is not held up. In play the planner starts from the present
state every time, so acting on your own, or a roll going the other way, needs no new plan.

## Auto play

Its button (a robot) is on the task list; the first start of a run asks to confirm. `src/game/autopilot.ts` walks to the step, turns to it and does it. It passes every dialog except the end of the
day, which the player closes. Moving or clicking stops it, as with auto walk, and it resumes from
the task menu. With nothing to do until later (the next mail, meeting or door, a meeting's
start, or 5:00 PM) it says it is waiting and the clock runs there in 2 seconds, the time bar
filling; stopping it on the way leaves the clock where it got to. Coworkers walk through the
skipped time, ending where they would have been. While it runs, the character has a thought now and then. Nothing of a run
that used it is recorded, neither EP nor PP (PP still counts inside the run, for the objectives),
and it has no collectibles until restarted.

## Hints

A hint given from the task list pops up over it and flashes the rows of its step (`stepTaskIds`):
the task, or the turned-in items' tasks, or an offer's row in a started epic.

A hint from the task list shares the cooldown of quiz and minigame hints, and counts against a
day's hint limit (`help` in the data). Future Sight shows the same next step without a cost.

## What it cannot do

- An offer that needs a *lower* Reputation is not pursued by answering badly.
- AI chat is not used: it needs a model.

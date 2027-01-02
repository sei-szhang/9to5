# Simulated play testing

How to find out how hard a world is before anyone plays it, and how to back a design choice with
numbers. Auto play plays the whole week many times in the headless game, as players of three skill
levels, and `npm run difficulty` prints where each day's time goes and how often each day is passed.

It finds days that cannot be won, days that nobody can lose and numbers that do nothing. It does not
find out whether the week is fun: a person still has to play it.

**Contents:** [Run it for a world](#run-it-for-a-world) · [The players](#the-players) ·
[What it prints](#what-it-prints) · [Easy, normal or hard](#easy-normal-or-hard) ·
[Networking](#networking) · [What it cannot tell](#what-it-cannot-tell) ·
[Worked example: Topple & Co.](#worked-example-topple--co)

## Run it for a world

1. **Write the objectives first** in the [world design](../world-designs/README.md), with the
   difficulty you aim for.
2. **Build the world**, then measure it. It needs the repository and Node, but no browser.

   ```sh
   npm run difficulty -- content/story/<name> --seeds 25
   ```

3. **Check that it can be won:** the perfect player passes every day, with every character.
4. **Compare with the bands** below, for the whole week and for each day.
5. **Change one thing and measure again.** A patch file tries numbers without editing the world.
   It replaces the fields it names (`objectives`, `start`, `carryOver`, `minReputation`) in every
   scenario, so give each list in full.

   ```sh
   npm run difficulty -- content/story/<name> --patch try.json
   ```

6. **Record the result** in the world's design: the table, the seeds, the date and the commit.
   Say why each target is what it is.
7. **Measure again** after a change to the objectives, tasks, schedule, locks or to a game rule. Then
   let a person play it.

### All the work, and perks

By default auto play does only what the objectives need. Two options measure what a player after
100 % Completion can reach:

```sh
npm run difficulty -- content/story/<name> --all --perks brisk-walk,back-to-work,room-hop
```

- `--all` takes up every task and meeting on offer, so **Completion** says how close the week gets to
  the scenario's max PP (doc 05, Completion). Games at objects and collectibles pay no PP and are left
  out.
- `--perks` equips perks, at most one per tier. Ids are those in `src/workweek/perks.ts`; the world's
  `perks.json` must offer them. The heading says what EP it takes to enable them, the earlier tiers of
  their themes included (doc 05, Perks).

The line under each player gives the idle share of the week, the weeks passed and the Completion, so
it can be set against the ranges of the [story world designs](../world-designs/README.md).

What the players do with perks: they walk at the perks' pace, take Back to Work, Room Hop and
Networker teleports for long walks, use the computer from anywhere with Remote Work, spend Mastermind
when a game is going badly, lose less to Process of Elimination and Extra Seconds, and the run's rules
do the rest (Grace Period, Thick Skin, Social Butterfly, First Impression, extra social questions).
Express Pass, Insider's Map, Treasure Sense, People Greeter and Future Sight change nothing here.
Teleports are used greedily, so a person who plans them can do a little better.

Other options: `--players average,careless` to measure some players only, and `--scenario <id>` to
measure one scenario (run several at once, one per processor core). With no folder, Topple & Co.
is measured. Each player and character takes `--seeds` weeks, 20 by default, and a week takes a few
seconds. Run at least 100 weeks per player (25 seeds with four characters) before you record a number.
With 100 weeks, a pass rate is good to about 10 points either way, so do not tune for less than that.
The same seeds give the same result.

## The players

Auto play chooses what to do for all three. It works only toward the day's objectives and main tasks.
**The numbers are assumptions, not measured from people.** They are in `tools/difficulty/players.ts`.

| Player   | Quiz answer wrong | Minigame lost | Minigame time used | Talk answers at random | Walks |
| -------- | ----------------- | ------------- | ------------------ | ---------------------- | ----- |
| perfect  | never             | never         | none               | never                  | ×1    |
| average  | 1 in 5            | 1 in 10       | 40 to 80 %         | half                   | ×1.5  |
| careless | 2 in 5            | 1 in 4        | 60 to 100 %        | all                    | ×2    |

- **Perfect** is the check that the week can be won.
- **Average** is the player the difficulty is set for: some mistakes, some guessing, some detours.
- **Careless** is the floor: someone who does not read and plays in a hurry.

When real play disagrees with them, change the numbers and measure every world again.

## What it prints

| Column       | Game minutes of the day's 480                                 |
| ------------ | ------------------------------------------------------------- |
| Walking      | On the way somewhere                                          |
| Meetings     | From joining a meeting to its end                             |
| Wait mail    | Nothing to do until new mail or an invitation                 |
| Wait meeting | Nothing to do until a meeting starts                          |
| Wait door    | Nothing to do until a door opens by itself                    |
| Left over    | Nothing to do until 17:00                                     |
| Idle         | The four columns above together, with the 10th and 90th value |

The clock holds during tasks, talks, mail and dialogs, so those take no game minutes; the table
counts them instead. **Margin** is how far the last goal the day needed got (1.00 is just met), and
**Passed** is the share of runs that passed the day at the first try. A run whose Reputation falls
below the scenario's `minReputation` stops there: **Below minimum** is the share of such runs, and
each later day counts as not passed in the character table (the day table counts only days played).

## Easy, normal or hard

Judge by the **share of weeks with every day passed first time**. These bands are a starting
judgement from one world, not from real players. Adjust them as worlds are played.

| Difficulty | Perfect | Average     | Careless     |
| ---------- | ------- | ----------- | ------------ |
| Easy       | 100 %   | 95 % and up | 60 % and up  |
| Normal     | 100 %   | 80 to 95 %  | 20 to 60 %   |
| Hard       | 100 %   | 50 to 80 %  | under 20 %   |

- **Perfect under 100 %** means luck or a character can make a day impossible. Fix that first.
- **Average under 50 %** is more frustrating than hard.
- **One day far below the others** is a spike: move some of its demand to another day.
- **A character far below the others** needs a look, because every character should be a fair choice.
- **A margin far above 1** for the perfect player marks a goal that asks for very little.

### Idle time

Idle time says how much room there is to wander, retry and explore. **It is not a measure of
difficulty by itself.** It falls when a scenario asks for more work (higher PP goals). It does not move
when Reputation or social goals get stricter, although those days are then passed much less often. An
average player with under an hour idle on a day has little room for the extras.

## Networking

`npm run difficulty:network -- content/story/<name> --seeds 25` prints, per scenario, how many runs
it takes to network with everyone (doc 05, Networking). It does not walk the week: a run starts with
the character's social capital, answers every social question to push one capital up or down, and
takes the favors the day's social goals need. Runs are then picked greedily, each the character and
push that adds the most people. Check that **Best single run** is below **People** in every
scenario, that **Never** says none, and that harder scenarios do not take fewer runs than easy ones
by much; where one does, set its `networkStep` (doc 05). AI chat is left out; it makes
networking easier.

## What it cannot tell

- **Fun, story and clarity.** Whether a goal is understood or a room is worth visiting.
- **Getting lost.** Every player knows where to go and what to do next, so real new players walk more
  and wait less.
- **Minigame and quiz difficulty.** The chance of losing is the same for an easy and a hard game.
- **Help, replays and extras.** No player asks for Help (except Mastermind), replays a game or
  takes the games at objects and collectibles. A limit on Help therefore changes little here.
- **The best possible play.** Auto play is greedy. A day it cannot pass may still be possible.
- **Real time.** Tasks take no game time, so the numbers say nothing about how long a sitting lasts.

## Worked example: Topple & Co.

The question was whether less idle time means harder, and what a second, harder scenario should ask.

**1. The first scenario.** Out of 2400 game minutes in a week:

| Player   | Idle per week | Every day passed |
| -------- | ------------- | ---------------- |
| perfect  | 1835          | 100 %            |
| average  | 1615          | 100 %            |
| careless | 1310          | 78 %             |

That is easy, as intended: the average player always passes, the careless one mostly does.

**2. Testing the idea** with two patches:

| Change                              | Idle, perfect | Every day passed, average |
| ----------------------------------- | ------------- | ------------------------- |
| Much higher PP goals                | 1520          | about 50 %                |
| Stricter Reputation and social only | 1825          | about 50 %                |

Both are about as hard, and only one shows it in idle time.

**3. The harder scenario,** The Relative, after three rounds of patches. The last patch is
`tools/difficulty/examples/topple-and-co-the-relative.json`:

```sh
npm run difficulty -- --seeds 25 --patch tools/difficulty/examples/topple-and-co-the-relative.json
```

| Player   | Idle per week | Every day passed |
| -------- | ------------- | ---------------- |
| perfect  | 1580          | 99 %             |
| average  | 1170          | 68 %             |
| careless | 570           | 5 %              |

That is hard: an average player retries a day or two. It also shows what the check is for. With one
character, Milo, the perfect player misses Wednesday in about 1 week in 25, so that day's Reputation
target needs settling when the scenario is built. The [design](../world-designs/story/topple-and-co.md)
records the targets and the choice.

The numbers in this example were measured on 2026-12-23. They move when the game or the world
changes, so run the commands again before relying on them.

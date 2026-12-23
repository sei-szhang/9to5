# Measuring difficulty

`npm run difficulty` plays a scenario with auto play, many times, in the headless game, and prints
where each day's 480 game minutes go and how often the days are passed.

```sh
npm run difficulty                                   # Launch Week, 20 runs per avatar and player
npm run difficulty -- content/test/test-objectives   # another scenario
npm run difficulty -- --seeds 50 --players average
npm run difficulty -- --patch try.json               # try numbers without changing the scenario
```

A patch file replaces fields of every variant: `objectives`, `start`, `carryOver`,
`helpCooldownHours`, `minReputation`.

## The columns

| Column       | Game minutes                                                  |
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
below the variant's `minReputation` stops there: **Below minimum** is the share of such runs, and
each later day counts as not passed in the avatar table (the day table counts only days played).

## The players

Auto play chooses what to do for all of them. The numbers are assumptions, not measured from people.

| Player   | Quiz answer wrong | Minigame lost | Minigame time used | Talk answers at random | Walks |
| -------- | ----------------- | ------------- | ------------------ | ---------------------- | ----- |
| perfect  | never             | never         | none               | never                  | ×1    |
| average  | 1 in 5            | 1 in 10       | 40 to 80 %         | half                   | ×1.5  |
| careless | 2 in 5            | 1 in 4        | 60 to 100 %        | all                    | ×2    |

None of them is ever unsure where to go, so real new players will walk more and wait less.

## Which numbers say how hard a variant is

1. **Pass rate of the average player,** per day and for the whole week. It counts everything that
   can make a day hard.
2. **Pass rate of the perfect player** should be 100 % for every avatar. Anything less means luck or
   an avatar can make the day impossible.
3. **Idle time** says how much room there is to wander, retry and explore. It falls when a variant
   asks for more work (higher PP goals). It does **not** move when Reputation or social goals get
   stricter, although those days are passed much less often. Read it beside the pass rates, never
   instead of them.

# Best practices for world design

What makes a 9to5 world good to play, for any building and any theme. It is written for whoever
designs one, a person or an AI. The schemas say what a file may hold; this page says what to put in
it. It grows after each world: see [Lessons per world](#lessons-per-world) at the end.

The numbers here are starting points that worked. Change them when the world needs it.

**Contents:**

- [Where to put your effort](#where-to-put-your-effort)
- [Work in this order](#work-in-this-order)
- [Story](#story)
- [The first day and the pace](#the-first-day-and-the-pace)
- [The building](#the-building)
- [People](#people)
- [Doors and movement](#doors-and-movement)
- [Thoughts and music](#thoughts-and-music)
- [Work talks and choices](#work-talks-and-choices)
- [Lines of this week](#lines-of-this-week)
- [Quizzes](#quizzes)
- [Minigames](#minigames)
- [Objectives and points](#objectives-and-points)
- [Characters and scenarios](#characters-and-scenarios)
- [Locks and paths](#locks-and-paths)
- [The ending](#the-ending)
- [Measure how hard it is](#measure-how-hard-it-is)
- [Tuning a week](#tuning-a-week)
- [Hard and extreme weeks: making 100 % need perks](#hard-and-extreme-weeks-making-100--need-perks)
- [Before you hand it over](#before-you-hand-it-over)
- [Lessons per world](#lessons-per-world)
- [A look for each scenario](#a-look-for-each-scenario)

## Where to put your effort

Players remember the story, the people and the moments that surprised them. Spend most of your effort
there: who works here, what is going wrong this week, what the player finds out, and what the quizzes
ask about it.

Do not spend it on minigame puzzles. An `extreme` task needs no puzzles either: it plays a
hard level with less time. For a minigame task, choose the game and the difficulty that
suit the moment. Write a level of your own only when its text is part of the story, such as a memo
with a clue in it.

## Work in this order

1. **Agree on the idea.** Ask the person for the theme, the player's role, the tone, the difficulty
   and the length. Suggest one clear idea if they have none.
2. **Write a one-page design** and let the person approve it before you write any JSON. Use the
   outline below.
3. **Building, then furniture.** Keep a building the person gives you as it is. Fit the story to
   its real rooms.
4. **People and what they say.**
5. **Tasks, quizzes and mails, day by day.**
6. **Objectives, starting values, locks and endings.** They depend on the points above.
7. **Check** with the list near the end, then let the person play it.

**Outline of a design:** the idea in three sentences; the player's role; each day with its title,
objective, main tasks, extras and what opens next; the people with their type and place; the locks
with how and when each opens; the points per day; the ending.

## Story

- **One question for the whole week.** Something is wrong or missing, and each day brings one part of
  the answer. Finish the week with the event everyone has been preparing for.
- **A choice near the end.** Give two or three good answers, none of them wrong. The ending should
  remember which one the player chose.
- **Hide the answer in plain sight.** A picture, an old memo or a remark early in the week can hint
  at it. A curious player feels clever, and nobody else is held back.
- **Every task has a reason in the story.** "Unjam the copier, the test forms are stuck in it" is
  better than "Play Copier Jam".
- **Invent the company and the people.** Do not use real people or private details, unless the person
  asks for it and only they will play.
- **Jokes are about things and situations,** never about a person's looks, background or job.

## The first day and the pace

- **Teach one new thing at a time.** Start with the starting point and one short talk close by. Leave
  meetings, other floors, chains and hard choices for later days.
- **Do not let a new player walk off with nothing to do.** Lock the start room's door until the
  first task that leads out of it is accepted (`unlocksOnAccept`). The door says what to do, the
  player learns the starting point and locks at once, and the task shows where to go next. Pick a task
  offered at the start of Monday.
- **Three to five main tasks a day** and two to four extras. Main tasks carry the story and always fit
  in the day. Extras are for players who want more.
- **Mix the kinds of task.** Avoid two quizzes or two of the same minigame in a row. Follow a task at
  the desk with one that makes the player walk.
- **Each day opens a new place.** A new room or floor each day is a reward in itself.
- **The last day teaches nothing new.** It uses what the player knows and gives every thread an end.
- **Send mail in the morning,** and at most once more in the day. Mail is read at the
  starting point, so every extra mail is a walk back.

## The building

- **Give the starting point its own words** in the `.world` (`startingPoint`,
  [world format](../spec/04-world-format.md)) and its own object as the `canStart` workstation in the
  furnishing bank. The editor's checks list texts that still use the computer's words.

- **Give every room a sign.** Set each room's `label` in the blueprint: its room number, or else its
  name. The game shows it beside the door, and a room without one has no sign. Stairs, elevators and
  corridors need none.
- **Curved walls** are runs of short straight pieces (there are no arcs; 12 to 32 to a circle).
  Put each door on one piece at least 0.4 m longer than the door is wide. Windows need a straight
  piece of 1.6 m or more. Pictures may cross pieces on a gentle curve.
- **Change the shape, not only the walls:** a different outline, size, floor count and way round
  from the other worlds. In a building with several floors, give each floor its own plan.
- **Keep stairwells small,** with the door at the landing. Stairs fill a room of type `stair` with
  solid treads, so a large one is a staircase nobody can cross, and someone who arrives on the treads
  cannot walk away. For stairs in an open space, type the room `lobby` and place a stair model.
- **Type short, bent or angled passages `lobby`,** not `corridor`. A short diagonal corridor measures
  narrow, and the game then enlarges the whole plan, which moves every distance and picture.
- **A meeting in a room without a door** needs a door that leads into it.
- **A loop is better than a dead end.** With two ways to a room, walking feels like exploring. A
  small floor needs only one corridor around a few inner rooms.
- **Give each floor its own colors** and each important room one large thing you recognize from the
  door.
- **Hang something in every hallway.** It is where players spend most of their walking time. Reuse a
  few pictures in different spots, and keep them clear of doors, windows and corners.
- **Use `open-work` only for areas without a door.** The game hides what is inside a room until its door
  opens, and an open area with an open passage always shows.
- **No pointless rooms.** Give every room a reason to visit it at least once: a person, something a task
  needs, a task's destination, or a small thing to read. List rooms and days in a table before you
  build. A room without a reason is better left out, if the building is yours.
- **Change something every day.** A countdown, a tally or a note that is different each morning makes a
  known hallway worth another walk. Give pictures `days`, and let them tell a small joke in steps.
- **Give a few quiet rooms an object with a minigame** (`objectTasks`). Make it a character with a name
  and dry jokes, let the game fit the thing, and raise its difficulty during the week. Pay less than any
  task, and leave busy rooms without one.
- **Mix the reasons.** If every spare room holds the same kind of thing, they feel empty again.
- **Furnish the rooms the story uses most** and keep the others simple. Leave a clear path from every door.
- **Put people where their work is,** in different rooms. Let at most two of them walk around, and never
  someone the player must find for a main task.
- **Keep tasks that follow each other close,** except when the walk is the point.

## People

- **Six to ten people with a part in the story,** and a few to chat with who give no tasks.
- **A voice each.** Give everyone their own greetings, remarks and `manner`, so that two people of the
  same personality type still sound different. Read three lines without the names: can you tell who
  is speaking?
- **Use the personality types to spread the social capital.** A type raises the capital it is named
  after:

  | Type       | Raises         | Type           | Raises               |
  | ---------- | -------------- | -------------- | -------------------- |
  | **Expert** | Skill          | **Strategist** | Skill and Power      |
  | **Host**   | Vibe           | **Auditor**    | Skill and Rules      |
  | **Driver** | Power          | **Champion**   | Vibe and Power       |
  | **Keeper** | Rules          | **Diplomat**   | Vibe and Rules       |
  | **Mentor** | Skill and Vibe | **Captain**    | Power and Rules      |
  |            |                | **Regular**    | A little of all four |

- **For new players, use only the four single types:** Expert, Host, Driver and Keeper. Add pairs and
  Regular when the player has to plan who to talk to.
- **Know how a social answer pays.** Each answer shows its odds of landing on each color and a gain
  or loss from 1 to 10. Only the color it lands on moves. A single type leans to its color, a pair to
  both, and a Regular to none. Set `capital` or `capitals`.
- **Make social questions worth reading.** Give each NPC at least three questions of their own,
  with a good, an okay and a poor answer (`result`) and a short `reply` to each. The good one fits what
  this person cares about: a Host wants kindness, an Expert facts, a Driver a decision, a Keeper the
  proper way. The poor one should be right for somebody else, not silly. Mix the order of the answers.
- **Mark every answer's `result`.** It sets the odds of the person's color: good 70 %, okay 46 %,
  poor 19 %. The number at stake is drawn by the game, gain or loss, whatever the result. Set social
  goals low: they are won by picking the good offers and passing on the losses, not by answering well
  alone.
- **Let the player meet every type early,** before an objective asks for social capital.
- **Write "you" to the player.** Use `{player}` for the name. Never use a fixed name, a pronoun or a
  remark about looks, because the player picks the character.

- **Dress everyone differently.** `top`, `bottom` and their colors tell people apart from across the
  room. Let the clothes fit the job, and give the characters outfits nobody else has.

## Doors and movement

- In a story world, everyone who stays in one room may `wander`, so the building feels alive. Put at
  least two objects in their room to walk to. Challenge worlds keep people still.
- Paint doors by area or purpose, and use a `window-door` where a glimpse of the room should draw
  the player in, such as a locked room worth earning. Keep secrets behind solid doors.

## Thoughts and music

- **A story world has its own song**: written in `tools/music/songs/<name>.mjs`, made by
  `node tools/make-world-music.mjs <name>` into `lib/audio/`, and named in `world.music`. The
  builder keeps `lib/audio/` and writes the audio bank.
- **Write thoughts in the world of the world.** In a toy company a bad day is a loose spring, not a
  bad day. Fill every mark, make lines stronger toward the ends, and give the marks players reach most
  (Reputation 40 and 60, capitals 10 and 25) more than one line.
- **Laugh with the player.** Even the lowest marks should make them smile, and never mention looks.
- **Give each character a few lines of their own** that fit who they are, starting with `break`.
- **One theme is enough for the music.** Describe its mood and one musical idea taken from the story.
  Versions per floor can come later: a floor without its file plays the theme.
- **It plays for minutes,** so ask for a gentle track that loops without a gap.

## Work talks and choices

- **Three answers that a sensible person could give.** One bold with a high reward and a high risk,
  one in the middle, one safe with a small reward.
- **No answer that is always best.** Change the order too, so that the safe one is not always last.
- **Tie important talks to a day** with `promptId`, so that they fit what has just happened.
- **Let NPCs point at things.** A greeting with `days` can say what is worth seeing that day. Keep
  it under 45 characters, and only hint at what is really there and open.
- **Reward a good eye.** An `insight` adds a better answer for a player who has read a picture. Put the
  picture where it can be reached before the talk, make the answer follow from it, and never need it.
- **One thing per person per day.** Someone offers a task, a talk or an invitation on a day, not two of
  them. Plan this in a small table of people and days.

## Lines of this week

Do not write filler. Every greeting, chat line and social or work question should make sense only in
this world and this scenario. Replace a general line; do not add more text.

- **Name what is at stake:** the week's object, its deadline, the rooms and the other people.
  "Three cakes, one good oven" beats "Busy week!".
- **Remember what the player did.** A line with `after` is said once that task is finished: "Ambrose
  has the two mugs. Nobody is jealous yet." Give everyone at least one in each scenario.
- **Claim only what happened.** A line about something the player did always has `after`. A line
  about a day ("Demo day!") has `days`.
- **Plain lines are for anyone.** NPCs say them to each other too, so they must work without the
  player: no "you did".
- **One week, one voice.** When scenarios tell different weeks, write each person's greetings, small
  talk and at least one work talk and one social question for each, so nobody talks about another
  week. Keep the kind of answer that is best the same, so the balance does not move.
- A world built with the builder keeps these in `tools/worlds/<name>/lines.mjs`.

## Quizzes

- **Every question is about this company and this week.** No general knowledge.
- **Ask only about what every player has seen:** main tasks, mails that all players get, and clue
  pictures. Never about an extra.
- **Test memory more as the week goes on.** On the first day the answer is in the mail in front of
  you. On the last day, ask what was carried, for whom and who said what.
- **Wrong answers should be possible** but clearly wrong to someone who paid attention. Use things
  that appear elsewhere in the story. Say why the right one is right.
- **Give a larger set than the task draws,** so a second run is different.

## Minigames

- **Match the game to the moment:** Inbox Sort for a full mailbox, Meeting Memory for new faces, Spot
  the Typo for a memo, Calendar Tetris for a busy day.
- **Start easy.** Use easy levels on the first days, medium in the middle, and hard ones only for
  extras or a hard world. Less time makes the same content harder.
- **Use each game once or twice,** and give the second time a harder level.
- **Play it where it belongs.** A task can wait at an object (`placeKey`), such as the copier or a
  workbench.

## Objectives and points

- **Ask for a quarter to a half of what the day's main tasks can pay.** The objective keeps the
  player going; it should not decide every step.
- **Introduce one new kind of goal a day:** first points, then a chain of tasks, then a choice of
  goals, and social capital last.
- **Let the player choose.** "Two of these six" lets different players win in different ways.
- **Warn in time.** Set the `checkIn` notice early enough to do something about it.
- **Do not take points away in an easy world.** Let `ppMin` be 0, so that trying is always worth
  it.
- **Pay extras well, but less than the main tasks.**
- **Be careful with objectives that need a quiz or a minigame.** One wrong answer, one unsolved
  game or one Abandon can leave the day impossible to pass. Give such a day a choice of goals, or
  a second way to the points.
- **Know why Abandon is no way out of a Challenge.** It counts every question left as a miss.
  Otherwise a player could leave a hard quiz and draw another, and the path would test nothing.

- **Give a sure way to every Reputation and social goal.** Talks and social questions are chance.
  Set `favor` on people: a fetch task that ends with them, with its item about 25 m away and behind
  no lock, paying `reputation` 5 and, for a person whose type has a color, `capital` 6. Every
  social capital a goal asks for needs a person of that color with a favor. Favors are offered only
  once the day's other goals are met and cost walking time, so set goals that the chances alone can
  miss. Leave time for two favors after the other work: where stairs or tunnels are slow, raise the
  kit world's floor distance for favors (see tools/worlds/favor-rules.mjs) so that items stay on the person's floor.
- **Document where Reputation and social capital come from.** Each story design carries a table per
  scenario, written from the built world by `test/e2e/standing-docs.test.ts`. After changing a
  world, rewrite it with `WRITE_DOCS=1 npx vitest run test/e2e/standing-docs.test.ts`.

## Characters and scenarios

- **A character is a small strategic choice.** One is balanced; each of the others is ahead in one
  thing and behind in another. That makes one objective easier and another harder. In a story
  world they lean +20 and −10 on social capital, so that each can network with different people
  ([networking](story/story-worlds.md#networking-and-characters)).
- **Every character must be able to win every scenario.** Check the hardest pair for each objective.
- **All scenarios of a world go in its one design,** with a proposed one marked as proposed.
- **Harder means more to do or a higher bar.** Higher PP goals use up free time. Higher Reputation
  and social goals make days fail without using any, so free time alone does not say how hard a
  week is. Play it with players who make mistakes and count the days they pass.
- **A scenario changes how the week plays:** starting values, objectives and limits. Hints are ready every
  4 hours in every scenario. One good scenario is better than three that feel the same.

## Locks and paths

- **Every lock also opens by itself.** Give it a time, before the first main task that needs the
  place. A failed puzzle must never close off the story.
- **A lock is a reward, not a wall.** Doing well opens the place earlier than the clock does.
- **Never put the way to open a lock behind that lock.**
- **Two or three optional paths** of about three steps each, with one person per path, add more than
  many loose extras. Let each path open something early and add a line to the ending.

## The ending

- **Build it from what the player did:** a headline from the big choice, a line for each finished path,
  and one for a high Reputation.
- **There is always a headline,** also for a player who skipped the choice.
- **Someone says goodbye.** Give every headline a `farewell`: the person that ending touches most,
  two or three short lines in their own voice, about what happened.
- **Close with the theme** of the first day.

## Measure how hard it is

Before a world is handed over, play it many times with simulated players, check the results against
the difficulty you aimed for, and put them in the world's design.

- **This needs the 9to5 source repository.** An AI or a person who has only this package cannot run
  it. Say so, do not guess the numbers, and ask the person to have it measured.
- With the repository, run `npm run difficulty` and follow
  [simulated play testing](https://github.com/sei-szhang/9to5/blob/main/docs/engineering/simulated-playtesting.md).

## Tuning a week

Idle time and pass rates are two different dials. Set them in this order, and measure after each.

1. **Idle time.** Tasks take no game time, so a quiz, a talk or a fetch close by fills none of the
   week. Meetings and long walks do. Medium, hard and extreme weeks need a meeting every day, often of
   one and a half to three hours, the longer the smaller the building. A meeting pays PP, so raise the
   PP goals with it. Decide every day's meetings while designing.
2. **The bonus goal sets how busy a player is.** Auto play counts it as work to do: raising bonus PP
   lowers idle time, lowering only the pass goals does not. A bonus that sends the player to games at
   objects adds walking, a Reputation bonus adds none.
3. **Pass rates.** Then set the PP, Reputation and social goals. A PP goal near what the main work pays
   separates careless players from average ones. Starting goals in a design table are usually far too
   low.
4. **Social goals come from the worst seed.** What an answer pays is drawn by chance and each person
   gives only a few social questions a week, so read each day's lowest value before choosing. Do not
   require both social goals, even in extreme: let the day's `pick` skip one. A player can then skip
   the PP goal too, so keep the other goals high.
5. **The perfect player last,** on every character and at least 12 seeds, one by one and not as a
   rounded total. One point too many shows only on some seeds, most often on the last day.
6. **Task paths and order change everything.** A forced order of tasks can halve idle time and pass
   rates in a hard week. Keep tasks free there, or retune every goal for the order.

- **Longer easy weeks:** optional errands fill them only if they arrive during the day. Errands in
  the morning mail are done on one round.
- **After any change of a goal,** play every week through again with every character.

## Hard and extreme weeks: making 100 % need perks

Completion counts the week's PP, Reputation included, against every PP the tasks can pay plus only
the starting Reputation. So Reputation earned during the week is slack, and a perfect player may skip
that much work. Ordinary optional work changes nothing, because tasks take no time.

1. Add one errand a day that arrives by mail shortly before 17:00: a fetch with its own send time and
   PP (20 works). No objective uses it.
2. Make each one too far to run: the way from the starting point to the item and on to the person,
   less 5 m, is longer than the time left at the hurry speed (3.3 m/s; one game minute is 0.75 real
   seconds). Walk the way in a test. A straight line ignores stairs and lifts.
3. Together the errands must be worth more than the slack, at least the most Reputation can rise from
   the start.
4. Check each one with the movement perks on. A perk only saves an errand if the pickup's room has
   been visited and the way from it to the person is short, so swap the pickup and person pair until
   it works.

## Before you hand it over

- [ ] All main tasks of each day fit before 17:00, with walking, and most of the extras too.
- [ ] A player who gets every quiz and puzzle wrong still reaches every main meeting.
- [ ] Every objective can be met by every character.
- [ ] The difficulty is measured and written in the design, or the person knows it was not.
- [ ] A task that waits for another is offered on the same day or later, and its deadline can be met.
- [ ] Nobody has two offers on one day, and nobody a task needs is walking around.
- [ ] Every quiz answer appears in something all players have seen.
- [ ] No text has a fixed player name, a pronoun for the player or a real person.
- [ ] Every lock has a time when it opens.
- [ ] Every room has a reason to visit it, on a day when it is open.
- [ ] The ending has text for every choice, and for no choice.
- [ ] Names, places and times are the same in mails, tasks, quizzes and signs.

## Lessons per world

After each world, add an entry here: what worked, what did not, and what you would do differently.
When a lesson holds for any world, move it into a section above and keep one line here.
Write the lesson, not the world's facts: counts, names and lists go out of date when it changes.

### Topple & Co.

- A person who walks a round cannot be sent to or delivered to. Let them offer a task instead.
- Completion counts the ending with the most PP, so check 100 % with that ending: auto play does not
  aim for it.
- A new player who walked away from the computer without a task was lost. Their door now stays
  locked until they accept the task that sends them to their first NPC.

- A week with one mystery made every task easier to write: each one could say what it added.
- The first player found the social questions pointless: every answer paid about the same, so there
  was no reason to read them. Now an answer can gain or lose, and the odds depend on who asks. The
  same goes for any choice: if you can't lose by not reading, reading has no value.
- One person can offer only one thing a day. A table of people and days, made first, saves rewriting.
- Furniture that overlaps and pictures over windows were the most common mistakes in the files. Leave
  more space than you think, and place the windows and doors first.
- Rows of chairs, a rug and one large object make a room look right. Many small things do not.
- Long mails need scrolling on a phone. Keep them to two or three short paragraphs.
- An automated player that goes through the whole week is worth having. It showed that every path fits
  in the day and that a player who fails still gets to the end.
- The odds of a Reputation goal are worth calculating. Six careful answers reached it nearly every
  time, six bold ones only one time in three. That is a fair difference.

### Designing a set of worlds

- Give each world one thing its week is mostly made of, and one thing it has little of. Worlds that
  blend everything feel alike.
- Change the building, not only the walls: a different shape, size, floor count and way round. In a
  building with several floors, give each floor its own plan.
- More free time must not mean less to do. An easy week still holds enough optional work to fill it
  twice.
- Write the day table with the person who gives each task before any file. It shows at once when one
  person offers two things a day, or too few are left to talk to.

### Building a story world with the builder

This needs the 9to5 source repository.

1. Copy `tools/worlds/two-names/` to the new world's name. `world.mjs` holds the building,
   furniture, pictures and collectibles, `people.mjs` the people, their lines and the characters,
   `s1.mjs` to `s3.mjs` one scenario each, `models.mjs` the world's own models and `art.mjs` its
   pictures, drawn with `tools/worlds/studio.mjs` in the world's own style (D-2250).
2. Write the day table first, as data: each task once, with its giver or its mail. The builder
   writes the offers, gives everyone without one a work talk, and stops at two offers for one
   person on a day.
3. `node tools/build-world.mjs <name>`, then load it in a test and read the problem list. Never
   edit the built folder in `content/story/` by hand: the next build replaces it.
4. Measure with 3 or 4 seeds while tuning and 25 for the numbers you record. One process per
   scenario, side by side, saves most of the wait.
5. Copy `test/e2e/two-names.test.ts`: it passes every week with every character, takes up every
   task, and reaches every collectible, object game and late errand.
6. Add the world to the lists in `src/app/worlds/worlds.test.ts` and
   `test/e2e/play-presets.test.ts`.

Where the builder keeps what (D-2572):

| File in `tools/worlds/`            | Holds                                                          |
| ---------------------------------- | -------------------------------------------------------------- |
| `kit.mjs`                          | The order in which a world is made, and nothing else           |
| `kit/week.mjs`, `kit/tasks.mjs`    | One scenario's days, and the task of each kind                 |
| `kit/people.mjs`                   | Coworkers, characters and their lines                          |
| `kit/favors.mjs`                   | The favors that make a Reputation or social goal reachable     |
| `kit/blueprint.mjs`                | The blueprint: one floor of rooms, or floors on top of another |
| `kit/furnishings.mjs`, `decor.mjs` | Furniture, pictures and decorations                            |
| `kit/setup.mjs`, `scenarios.mjs`   | The manifest, the library and the scenario files               |
| `parts.mjs`                        | Short helpers every world's files use                          |
| `geometry.mjs`                     | Points, walls and doors worked out from room shapes            |

The kit draws one floor of rooms with doors. Several floors, stairs, tunnels and odd shapes come from
a world's own building file, made with the helpers of `kit/blueprint.mjs`: see the `blueprint.mjs` of Bitmap Basement, and the `geometry.mjs` of The
Millwheel Bakery.

**What the checks catch**

- A solid plant or beanbag needs no approach point: give decoration none.
- An object's approach point must have room: turn things by a side wall to face into the room.
- One counter can block a narrow neck of a room. Put furniture first where nobody has to pass.
- Picture offsets measure to the middle of the picture.
- A meeting's question takes no `scenarios`, and a meeting needs three answers.
- Everyone needs an entry for every day, also the person who only sends the invitation.
- Task and meeting ids share the mail ids, so none may repeat.
- A quiz question needs five choices, and a personality without a capital needs a `color`.
- A room behind a locked room is locked too, and no first-day task may need a locked one. Check each
  day's givers against the whole path to them.
- A character's starting adjustments may already meet a Monday goal. Keep Monday's goals above them.

**What takes long** is the text. A week of three scenarios is over a hundred tasks, their mails and
dozens of quiz questions. Settle the people and the facts the quizzes ask about before writing days.

### Each world

- **Two Names on the Door:** a day table and a builder keep many files consistent.
- **The Millwheel Bakery:** round walls work when rooms are polygons and walls follow their edges.
  A small round landing has no side long enough for a door.
- **The Little Museum:** a small building cannot reach medium's idle time by walking.
- **Capeside Support:** a lift makes walks short, so meetings carry the idle time.
- **Bitmap Basement:** walking across two floors costs meetings; shorten the longest routes first.
- **The Harbor Gazette:** ordered tasks and games at objects both moved idle time more than expected.
- **Skyport Nine:** a large building makes morning meetings impossible, so start them at 11:00 or
  later.

## A look for each scenario

A later scenario gets its own look in the same building: a look beside the scenario (room finishes,
moved, added and removed furniture, pictures), which the kit writes under `scenarios` in the world's
files ([format](../spec/04-world-format.md#finishes-furnishings-and-pictures-of-one-scenario); the
fields are listed in `tools/worlds/kit/looks.mjs`).

- Change the starting room most: move the starting point to another wall, give it a strong color
  (the drawn styles wash colors out), move the furniture and add what the last week left behind.
- What changes through a week is a picture or a non-solid object with `days`.
- Keep collectibles uncovered and placements that tasks name (move them, never remove them).
- Each scenario is checked as it is played. Measure difficulty before and after; a moved starting
  point changes walking.

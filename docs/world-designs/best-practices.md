# Best practices for world design

What makes a 9to5 world good to play, for any building and any theme. It is written for whoever
designs one, a person or an AI. The schemas say what a file may hold; this page says what to put in
it. It grows after each world: see [Lessons per world](#lessons-per-world) at the end.

The numbers here are starting points that worked. Change them when the world needs it.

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

- Let a few people who stay in one room `wander`, so the building feels alive. Leave some still.
- Paint doors by area or purpose, and use a `window-door` where a glimpse of the room should draw
  the player in, such as a locked room worth earning. Keep secrets behind solid doors.

## Thoughts and music

- **A story world uses the built-in music** (`game-…` clips) and ships no audio files of its own
  (decisions log D-2031).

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

## Characters and scenarios

- **A character is a small strategic choice.** One is balanced; each of the others is ahead in one
  thing and behind in another, by 5 to 15 points. That makes one objective easier and another
  harder.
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
- **Close with the theme** of the first day.

## Measure how hard it is

Before a world is handed over, play it many times with simulated players, check the results against
the difficulty you aimed for, and put them in the world's design.

- **This needs the 9to5 source repository.** An AI or a person who has only this package cannot run
  it. Say so, do not guess the numbers, and ask the person to have it measured.
- With the repository, run `npm run difficulty` and follow
  [simulated play testing](https://github.com/sei-szhang/9to5/blob/main/docs/engineering/simulated-playtesting.md).
- **Curved walls** are runs of short straight pieces (there are no arcs; 12 to 32 to a circle).
  Put each door on one piece at least 0.4 m longer than the door is wide. Windows need a straight
  piece of 1.6 m or more. Pictures may cross pieces on a gentle curve.
- **Less idle time comes from meetings and distance.** Tasks take no clock time. A meeting's length
  does, as do long walks: hard and extreme days need meetings of 60 to 105 minutes, a large building
  and goals that need most of the work (measured in decisions log D-2030).
- **Perfect play passes every day with every character.** Judge difficulty by how often an average
  player passes the week. Free time alone does not say it.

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

### Two Names on the Door

The first world built from a day table with the builder in `tools/worlds/` (needs the repository).

**The steps that worked**

1. Copy `tools/worlds/two-names/` to the new world's name. `world.mjs` holds the building,
   furniture, pictures and collectibles, `people.mjs` the people, their lines and the characters,
   `s1.mjs` to `s3.mjs` one scenario each, `models.mjs` the world's own models and `art.mjs` its
   pictures.
2. Write the day table first, as data: each task once, with its giver or its mail. The builder
   writes the offers, gives everyone without one a work talk, and stops at two offers for one
   person on a day.
3. `node tools/build-world.mjs <name>`, then load it in a test and read the problem list. Never
   edit `content/story/<name>/` by hand: the next build replaces it.
4. Measure with 3 or 4 seeds while tuning and 25 for the numbers you record.
5. Copy `test/e2e/two-names.test.ts`: it passes every week with every character, takes up every
   task, and reaches every collectible and object game.

**Tuning**

- Set idle time first, with meeting length and PP goals; then pass rates, with the Reputation and
  social goals, which do not change idle time. Medium took meetings of 75 to 105 minutes, hard 120.
- A careless player earns less PP, so a PP goal near what the main work pays already separates
  players. A day with no meeting is mostly idle.
- Look at the perfect player on every seed and character, not at the rounded total. The last day
  was the one that failed, because its Reputation and social goals were highest.
- Print the values players reach on each day's goals before guessing new targets.

**What the checks caught**

- A solid plant or beanbag needs no approach point: give decoration none.
- An object's approach point must have room: turn things by a side wall to face into the room.
- Picture offsets measure to the middle of the picture.
- A meeting's question takes no `scenarios`, and a meeting needs three answers.
- Everyone needs an entry for every day, also the person who only sends the invitation.
- Room types and the blueprint's one start point are required.

**What took long:** the text. A week of three scenarios is about 130 tasks, their mails and 70
quiz questions. Settle the people and the facts the quizzes ask about before writing days.

**Hard and extreme weeks: making 100 % need perks**

Completion counts the week's PP, Reputation included, against every PP the tasks can pay plus only
the starting Reputation. So Reputation earned during the week is slack: in Two Names a perfect
player ends 40 to 60 PP above what 100 % needs before the ending's multiplier, and may skip that
much work. Tasks also take no game time, so adding ordinary optional work changes nothing.

1. Add one errand a day that arrives by mail shortly before 17:00: in the builder a `fetch` with its own
   send time and PP. Two Names uses 16:38 and 20 PP, 100 PP in the week. No objective uses it.
2. Make each one too far to run: the way from the starting point to the item and on to the person,
   less 5 m, must be longer than the time left at the hurry speed (3.3 m/s; one game minute is
   0.75 real seconds). At 16:38 that is 54 m; Two Names uses ways of 66 to 78 m.
3. Together they must be worth more than the slack: at least the most Reputation can rise from the
   start, 70 in One Year On.
4. Test it: copy the courier tests in `test/e2e/two-names.test.ts`, then measure with
   `--all --perks`.

Measured on One Year On (perfect player, all work, 4 characters, 3 seeds): 91 to 94 % with no perks,
100 % with Brisk Walk, Back to Work and Room Hop. Auto play walks and rarely meets people, so it
does not show what other sets (Networker, Remote Work, Errand Runner) reach for a person.

## The Millwheel Bakery

The first world with round walls and several floors (`tools/worlds/millwheel-bakery/geometry.mjs`).

- Describe rooms as polygons and derive the walls from their edges, cut at every corner that lies on
  them and joined again where they run straight on. Curved rooms then need no wall list.
- Start and end a straight room on a corner of the circle, and choose the hall's width to suit.
- A landing with a door on each side is a polygon with one corner at each wall between rooms. A
  small round landing has no side long enough for a door.
- One counter can block a narrow neck of a room. Put furniture first where nobody has to pass, and
  load the world after each move.
- A room of type `stair` with a stairs stop gets solid treads. On a landing, place a stair model of
  your own.
- Without meetings an easy week's idle target is met, but goals do not bring a medium week near its
  own. One meeting of 90 to 105 minutes a day took this medium week from 79 % idle to 51 %. A
  meeting pays PP, so raise the PP goals with it (46 became 56).
- Completion is measured against the ending with the highest PP multiplier. Check 100 % with that
  answer: the simulated perfect player takes the first one.
- Without meetings a careless player passes as often as an average one on Reputation and social
  goals, because there is time for every talk. A PP goal well above what the main tasks pay is what
  separates them.

### The Little Museum

- A small building cannot reach medium's idle time by walking. With one meeting a week a medium
  scenario was 82 % idle; a two hour meeting on every day brought it to about 52 %. Decide the
  meetings of every day while designing, not while tuning.
- A room behind a locked room is locked too. Check each day's givers against the whole path to them.
- Every quiz question needs five choices, and a personality without a capital needs a `color`.
- Auto play's other seeds can lose a day the measured perfect player wins: run the end to end test
  again after every change of a goal.
- To give an easy week “plenty to do”, add optional errands and let some arrive in the afternoon.
  Errands in the morning mail are done on one round and add little time. One timed errand on three of
  the five days made doing everything take about twice as long as passing; two a day made it three
  times.

### Capeside Support

A tower of five floors with a lift, one of them round (`tools/worlds/capeside/geometry.mjs`).

- A small building with a lift makes walks short, so tasks and walking fill little of the day. A
  meeting every day is what brings idle time down, and its length is the dial: two and a half hours
  for medium, three and a quarter for hard.
- A late courier in such a tower must arrive later (16:46) and still be longer than the time left.
  Measure the way by walking it in a test, not as a straight line, which ignores stairs and lift.
- Perks only save a courier if the pickup's room has been visited and the way from it to the person
  is short. Try pickup and person pairs in the playtest harness rather than guess.
- A meeting in an open room with no door needs a door that leads into it.
- Locks in a ring or maze are easy to get wrong: check that no Monday task needs a locked room.
- With `pick`, a player can skip the points goal and pass on the others. Hard weeks need their other
  goals high as well.

### Bitmap Basement

- **More than one floor, or tunnels:** the kit draws one floor of rooms with doors. This world
  brings its own blueprint (`tools/worlds/bitmap-basement/blueprint.mjs`) with stairs and open
  joins, and gives each room a `level`.
- **Keep stair rooms small** (6 m × 9 m) with the door at the landing. The stairs fill a `stair`
  room, so a large one becomes a staircase nobody can cross.
- **A small square `corridor` makes the game enlarge the whole plan.** Type a short spur as `lobby`.
- **Walking across two floors costs meetings.** Auto play leaves 30 minutes ahead; if it misses one,
  shorten the longest routes first.
- **Raise PP goals before anything else.** Tasks take no game time, so starting goals from a design
  table are usually far too low. Extreme social goals cannot exceed what the worst seed can reach,
  because each person awards a social test at most three times a week.
- **The bonus sets how busy a player is, not the goal to pass.** Auto play counts a bonus objective
  as work to do. Lowering the pass goals alone left idle time exactly where it was; lowering the
  bonus PP raised it. Keep the bonus a few points above the goal.
- **Extreme weeks, in this order.** First set the bonus PP until the average player is idle 22 to
  29 % (here 46 to 60 a day, down from 62 to 80, moved idle from 17 to 28 %). Then set the pass
  rate with Reputation and social goals, which depend on answers and not on time, to 25 to 50 %.
  Last, run the perfect player alone with `--seeds 12`: one Reputation point or one social point too
  many shows only on some seeds. Social goals cannot exceed what the worst seed can reach, because
  each person awards a social test at most three times a week.

### The Harbor Gazette

- **Stairs are a `lobby` with a drawn flight.** A `stair` room fills with treads and blocks
  everything behind it.
- **Task and meeting ids share the mail ids.** A meeting `a-print` clashed with a task `a-print`.
- **A meeting every day** was what brought idle time into range: quizzes, talks and fetches take no
  game time.
- **Do not require both social goals, even in extreme.** What an answer pays is drawn by chance, and
  some seeds cannot be won. Use `pick`.
- **Late errands across floors** need a recipient far from the item. Measure the path through the
  stairs, not the straight line.
- **A `games` bonus costs walking time**, because auto play goes to the objects. It dropped extreme
  weeks under their idle target. A Reputation bonus costs none.
- **Ordering the main tasks (a task chain) moves idle time a lot.** `sign-off` pushed the extreme weeks
  under target, so this world keeps free paths.

### Skyport Nine

Four floors of angled rooms, one of them a ring, all three weeks extreme
(`tools/worlds/skyport-nine/geometry.mjs`).

- **A stair room of type `stair` gets solid treads**, and a player who arrives by a connector that
  stands on them cannot walk away. Where the lift and stair are not exactly as the kit draws them,
  type the stair room `lobby`.
- **Type angled or bent passages `lobby`, not `corridor`.** A short diagonal corridor measures
  narrow and the game enlarges the whole plan, which moves every distance and picture.
- **A large building makes morning meetings impossible.** Start them at 11:00 or later.
- **Check every courier with the perks on.** Back to Work and Room Hop reach some pickup and person
  pairs and not others. Swap the pair, not the perks.
- **Set social goals from the worst of 25 seeds, not a few.** With three or four sources of a
  capital, one seed in a hundred stays near zero. Read each day's lowest value before choosing.
- The "sign-off" task path is too harsh for an extreme week: it halved idle time and pass rates.
  Keep tasks free there, or retune every goal for it.
- A world tint only colors models copied from Topple; a world with all its own models needs none.

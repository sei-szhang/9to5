# Story worlds: shared rules

What the eight story worlds have in common. Each world's own file holds its cast, building, days,
endings, targets and music, and relies on the rules here. Approved by the human on 2026-12-27.

**Keep this folder tidy:** one Markdown file per story, plus this page. No drawings, images or other
loose files: put a plan in its story's file as text or a table, and update that file in place.

**Contents:** [The set](#the-set) · [Sizes](#sizes) · [Difficulty levels](#difficulty-levels) ·
[Reputation and social capital](#reputation-and-social-capital) ·
[Plenty to do, and perks for 100 %](#plenty-to-do-and-perks-for-100-) ·
[How to read a world file](#how-to-read-a-world-file) ·
[Keep the worlds different](#keep-the-worlds-different) · [Bonus goals](#bonus-goals) ·
[Starting points](#starting-points) · [Building a world](#building-a-world) ·
[Game support](#game-support)

## The set

One world per rendering style, three scenarios each. A world's scenarios share one building, so
buildings differ between worlds. Each scenario opens once the one before it is passed. The world sets
its style as the default, and the player can still change it.

| World                                       | Style      | Levels | Days | State |
| ------------------------------------------- | ---------- | ------ | ---- | ----- |
| [Topple & Co.](topple-and-co.md)            | Lifelike   | E E E  | 5    | Built |
| [The Millwheel Bakery](millwheel-bakery.md) | Storybook  | E E M  | 3    | Built |
| [The Little Museum](little-museum.md)       | Papercraft | E M M  | 5    | Built |
| [Two Names on the Door](two-names.md)       | Sketch     | M M H  | 5    | Built |
| [Capeside Support](capeside.md)             | Comic      | M H H  | 5    | Built |
| [Bitmap Basement](bitmap-basement.md)       | Pixel      | H H X  | 4    | Built |
| [The Harbor Gazette](harbor-gazette.md)     | Noir       | H X X  | 5    | Built |
| [Skyport Nine](skyport-nine.md)             | Cyber      | X X X  | 5    | Built |

[Night Shift](night-shift.md), [Opening Night](opening-night.md) and [Storm Lodge](storm-lodge.md)
need new mechanics. They are not part of this set and are not approved for building.

## Sizes

Topple & Co. is the smallest story building and Skyport Nine the largest. The others grow in the
order below, so that a later world never feels cramped and none is mostly walking. The area is that
of every room on every floor, and `test/e2e/story-buildings.test.ts` holds the order.

| World                 | Area (m²) | Scale |
| --------------------- | --------- | ----- |
| Topple & Co.          | 1482      | 1     |
| Two Names on the Door | 1600      | 1.364 |
| The Little Museum     | 1702      | 1.904 |
| Capeside Support      | 1800      | 1.145 |
| The Millwheel Bakery  | 1903      | 1.762 |
| Bitmap Basement       | 2143      | 1     |
| The Harbor Gazette    | 2349      | 1.34  |
| Skyport Nine          | 4563      | 1     |

A world sets `scale` in its `world.mjs`. The kit (`tools/worlds/scale.mjs`) then moves walls, doors,
stairs and pictures by that length factor, while furniture keeps its size and stays by its wall or
with its group. The plans and tables in the world files give the sizes before scaling.

Longer walks take free time, so meetings were shortened with the growth. Measured at the built sizes
with `npm run difficulty -- content/story/<name> --seeds 8` (32 weeks per player, 2026-12-29). The
"Measured" tables in the world files are from before.

| World                 | Scenario                | Level   | Idle, average | Passes every day: perfect / average / careless |
| --------------------- | ----------------------- | ------- | ------------- | ---------------------------------------------- |
| Two Names on the Door | Integration Coordinator | medium  | 49 %          | 100 / 97 / 31 %                                |
| Two Names on the Door | Project Coordinator     | medium  | 52 %          | 100 / 88 / 25 %                                |
| Two Names on the Door | Office Lead             | hard    | 39 %          | 100 / 63 / 0 %                                 |
| The Little Museum     | Junior Curator          | easy    | 71 %          | 100 / 100 / 100 %                              |
| The Little Museum     | Registrar for the Week  | medium  | 47 %          | 100 / 97 / 50 %                                |
| The Little Museum     | Gallery Guide           | medium  | 49 %          | 100 / 100 / 53 %                               |
| Capeside Support      | Support Technician      | medium  | 52 %          | 100 / 100 / 100 %                              |
| Capeside Support      | Records Clerk           | hard    | 37 %          | 100 / 100 / 9 %                                |
| Capeside Support      | Onboarding Lead         | hard    | 37 %          | 100 / 81 / 3 %                                 |
| The Millwheel Bakery  | New Apprentice          | easy    | 64 %          | 100 / 100 / 100 %                              |
| The Millwheel Bakery  | Night Baker             | easy    | 75 %          | 100 / 100 / 100 %                              |
| The Millwheel Bakery  | Head Baker              | medium  | 46 %          | 100 / 97 / 6 %                                 |
| Bitmap Basement       | Playtester              | hard    | 37 %          | 100 / 100 / 22 %                               |
| Bitmap Basement       | Producer                | hard    | 37 %          | 100 / 94 / 13 %                                |
| Bitmap Basement       | Debugger                | extreme | 24 %          | 100 / 75 / 0 %                                 |
| The Harbor Gazette    | Temporary Copy Editor   | hard    | 40 %          | 100 / 100 / 50 %                               |
| The Harbor Gazette    | Lead Reporter           | extreme | 22 %          | 100 / 75 / 9 %                                 |
| The Harbor Gazette    | Night Editor            | extreme | 24 %          | 100 / 75 / 0 %                                 |

A stair or lift icon needs clear floor all round it on every floor it serves (0.75 m), or it shows
under a wall and can be used from the next room.

## Difficulty levels

E is easy, M medium, H hard and X extreme. Idle time is the share of the week in which an average
player, without perks, has nothing required of them.

| Level   | Idle, average player | Passes every day first time: average / careless | What else sets it                                             |
| ------- | -------------------- | ----------------------------------------------- | ------------------------------------------------------------- |
| Easy    | 65 % or more         | 95 % or more / 60 % or more                     | No minimum Reputation, easy games                             |
| Medium  | 50 to 57 %           | 80 to 95 % / 20 to 60 %                         | A choice between a Reputation and a social goal, medium games |
| Hard    | 36 to 43 %           | 50 to 80 % / under 20 %                         | A minimum Reputation, medium and hard games                   |
| Extreme | 22 to 29 %           | 25 to 50 % / near 0 %                           | Minimum close to the start, no choice of goals, short timers  |

Hints are ready every 4 hours at every level, in every world; only perks change that.

**Favors** (SCR-2250, SCR-2270): everyone who stands still has one, offered once the day's other
goals are met. A player with time left passes a Reputation or social goal with them, so finishing
the other work early matters. The goals are not retuned for this until more play testing.

A perfect player passes every day at every level with no perks. Idle time alone does not measure
difficulty: stricter Reputation or social goals make days fail without changing it, so tune both
columns.

## Reputation and social capital

Each story design lists, for every scenario, what each source gives and how often. These hold in all
of them:

- **Work talks and meeting questions** move Reputation by chance: a bolder answer gains more and
  misses more often.
- **Social questions** move one social color by a random amount, up or down. Each person asks three
  in a run.
- **The AI chat** is scored once a day per person, mostly on that person's colors.
- **Favors** are the only sure source. They cost walking time and are offered only once the day's
  other primary goals are met, while a goal they raise is still unmet.
- **Perks:** First Impression starts you 20 Reputation higher, Thick Skin halves Reputation losses,
  Social Butterfly stops social capital from moving the wrong way and Networker adds a social question.

### Networking and characters

Everyone in a story world can be networked with (doc 05, Networking). A one-color person asks about
25 of their color (or at most −14, for someone who likes the low end), a two-color person about 12
of each, and a neutral person very little. The first character is balanced; the other three start +20 on one color and
−10 on another, one of them also +15 on the fourth color, so the characters reach different people.
A lean gives way where it puts a day goal out of reach (Nika in Skyport Nine, who starts +10 Vibe). The needs are in
`tools/worlds/network.mjs`; check them with `npm run difficulty:network`.

## Plenty to do, and perks for 100 %

- Idle time is never a shortage of things to do. Every scenario holds at least as much PP in optional
  work as in main tasks and meetings, plus games at objects and collectibles.
- On easy, doing everything takes at least twice the time of just passing.
- 100 % Completion needs no perks on easy, gains from them on medium, needs well-chosen perks on hard,
  and needs the best perks and a near-perfect week on extreme.
- **One perk tree and one set of prices in all worlds.** Each world's `cfg/perks.json` is Topple's
  with its own `id`: perks enabled, every perk offered, nothing renamed or repriced. EP and enabled
  perks are kept per world. One perk per tier is worn in a run.
- A scenario opens by passing the one before, never by completing it. The first scenario of an
  extreme world must be passable without perks.

## How to read a world file

- **Tasks** are written as `Title (kind, giver)`. Kind is talk, fetch, quiz (a `trivia` activity) or a
  minigame by name. A task with no giver arrives by mail.
- **PP** (`ppMax`, with `ppMin` 0): talk 4, fetch 6, quiz 8, minigame 10, meeting 12. The goals in the
  tables assume these. **EP** is 3 to 5 a task, more for a harder one, as in Topple. An epic (path)
  pays 2 or 3 EP.
- **Game difficulty:** easy scenarios use easy games, medium ones medium, hard ones medium and hard,
  extreme ones hard games with fewer `seconds`.
- **Meetings** are written as title, time, room and who invites. The invitation comes from that person
  that morning. Give each meeting one or two quiz or opinion steps.
- **Opens:** where the cell is empty, nothing is locked. Add locks only where the story asks for one,
  following the [best practices](../best-practices.md#locks-and-paths).
- **Objectives:** the last column is the day's `pick`; the bonus is the day's bonus goal. The first
  goal of a day is PP.
- **Work talks and chat.** The tables leave them out. Every person without a task or an invitation
  that day offers a work talk, with answers that move Reputation both ways, and every person has
  questions that move social capital. Without them the Reputation and social goals cannot be met. One
  person offers only one thing a day.
- **Text** (dialogue, mails, quiz questions, endings) is written at build time, from the idea, tone and
  people in the world file. Everything is invented: no real people or places.

## Keep the worlds different

Each world has to feel like its own week. Before building or changing one, compare it with the other
seven, and give it its own:

- **Names.** No first name or surname used in another world, players' characters and people in quizzes
  and meetings included.
- **Building.** A plan of its own, floors that differ from each other, and angled or round walls
  somewhere: not every room is a box.
- **Bonus goal.** One thing of its own each day besides the extra PP.
- **Task paths.** How tasks hang together: free, paths taken in order, main tasks taken in order, or a
  last task that waits for the others.
- **Talk.** How much the bold and middle answers of a work talk win and lose, where the balance allows.
- **Looks and things.** Its own models for what the story is about, and its own color of furniture for
  the desks and chairs that worlds share.
- **Words.** Greetings, questions, meetings, mails and endings that only this world's people would say.

| World                 | Walls                | Bonus of its own        | Task paths          |
| --------------------- | -------------------- | ----------------------- | ------------------- |
| Topple & Co.          | square, three floors | none                    | free                |
| The Millwheel Bakery  | round, eight-sided   | the day's special order | main tasks in order |
| The Little Museum     | leaning, cut corners | ticket stubs found      | paths in order      |
| Two Names on the Door | leaning on one side  | both social scales      | free                |
| Capeside Support      | one round floor      | Friday: Reputation      | free                |
| Bitmap Basement       | eight-sided, tunnels | Thursday: machine game  | free                |
| The Harbor Gazette    | wedge, angled        | byline Reputation daily | free                |
| Skyport Nine          | angled, four floors  | Friday: a whole story   | free                |

The kit's `chain`, `bonus`, `odds` and `tint` set these (`tools/worlds/kit.mjs`).

## Bonus goals

A bonus goal pays EP by how hard it is to reach:

| Level   | Extra PP | The world's own bonus |
| ------- | -------- | --------------------- |
| Easy    | 5        | 5                     |
| Medium  | 10       | 5                     |
| Hard    | 15       | 10                    |
| Extreme | 20       | 15                    |

A whole story cleared pays as much as the extra PP. Topple & Co. pays 5 early in the week and up to 8
on Friday. Perk prices and the most EP a pool holds (the price of every perk) are unchanged.

## Starting points

Each new world has its own starting point in place of the computer: its own object, with its own
name and mark. The player uses it exactly as the computer, so the rules are unchanged, and the
desktop, the apps and the Menu have the same names in every world. Topple & Co. keeps its computer.

- Text in a world uses its own name for the object: mails, hints, tips and dialogue never say
  computer where the world has another word.
- Manuals and shared docs, which speak of all worlds, say **starting point**.

## Building a world

1. Read the world's file, this page, [best practices](../best-practices.md) and
   [the world format](../../spec/04-world-format.md). One blueprint per world, in
   `content/story/<name>/`.
2. Draw the building from the floor tables. Where floors differ, keep them genuinely different.
3. Give every new interactable, minigame and task an end to end test
   ([playtest harness](../../engineering/playtest-harness.md)). Every minigame plays well on a phone
   and takes under 30 seconds.
4. Measure with `npm run difficulty`
   ([simulated play testing](../../engineering/simulated-playtesting.md)) and tune the goals to the
   level's targets. Put the results in the world's file and mark it built.
5. Add the lessons to [best practices](../best-practices.md#lessons-per-world).

## Game support

- **Extreme** is in the format. A task, question or game may be `extreme`. There are no extreme
  minigame levels: an extreme task plays a hard one with 80 % of its time, so set no `seconds` for it.
  Write extreme quiz questions yourself: hard ones do not stand in.
- **The difficulty check** takes `--all` (optional work too) and `--perks a,b,c`, and reports idle share
  and Completion ([simulated play testing](../../engineering/simulated-playtesting.md)).
- **Hard and extreme idle ranges** are reached with meetings of 60 to 105 game minutes, a large
  building and goals that need most of the work (decisions log D-2030). No new rule.
- **Curved and angled walls** work as short straight pieces
  ([best practices](../best-practices.md#the-building)).
- **Music:** each world has its own song in `lib/audio/`, listed in its audio bank and made by
  `tools/make-world-music.mjs`. A rebuild keeps the songs.
- **A world's own starting point** is `startingPoint` in the `.world` (doc 04): its object's name and
  mark.

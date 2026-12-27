# Story worlds: shared rules

What the eight story worlds have in common. Each world's own file holds its cast, building, days,
endings, targets and music, and relies on the rules here. Approved by the human on 2026-12-27.

## The set

One world per rendering style, three scenarios each. A world's scenarios share one building, so
buildings differ between worlds. Each scenario opens once the one before it is passed. The world sets
its style as the default, and the player can still change it.

| World                                       | Style      | Levels | Days | State                                          |
| ------------------------------------------- | ---------- | ------ | ---- | ---------------------------------------------- |
| [Topple & Co.](topple-and-co.md)            | Lifelike   | E E E  | 5    | Ep. 1 and 2 built; the three easy ones are not |
| [The Millwheel Bakery](millwheel-bakery.md) | Storybook  | E E M  | 3    | Not built                                      |
| [The Little Museum](little-museum.md)       | Papercraft | E M M  | 5    | Not built                                      |
| [Two Names on the Door](two-names.md)       | Sketch     | M M H  | 5    | Not built                                      |
| [Capeside Support](capeside.md)             | Comic      | M H H  | 5    | Not built                                      |
| [Bitmap Basement](bitmap-basement.md)       | Pixel      | H H X  | 4    | Not built                                      |
| [The Harbor Gazette](harbor-gazette.md)     | Noir       | H X X  | 5    | Not built                                      |
| [Skyport Nine](skyport-nine.md)             | Cyber      | X X X  | 5    | Not built                                      |

[Night Shift](night-shift.md), [Opening Night](opening-night.md) and [Storm Lodge](storm-lodge.md)
need new mechanics. They are not part of this set and are not approved for building.

## Difficulty levels

E is easy, M medium, H hard and X extreme. Idle time is the share of the week in which an average
player, without perks, has nothing required of them.

| Level   | Idle, average player | Passes every day first time: average / careless | What else sets it                                                                |
| ------- | -------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| Easy    | 65 % or more         | 95 % or more / 60 % or more                     | Help every 4 hours, no minimum Reputation, easy games                            |
| Medium  | 50 to 57 %           | 80 to 95 % / 20 to 60 %                         | A choice between a Reputation and a social goal, medium games                    |
| Hard    | 36 to 43 %           | 50 to 80 % / under 20 %                         | Help every 6 hours, a minimum Reputation, medium and hard games                  |
| Extreme | 22 to 29 %           | 25 to 50 % / near 0 %                           | Help every 8 hours, minimum close to the start, no choice of goals, short timers |

A perfect player passes every day at every level with no perks. Idle time alone does not measure
difficulty: stricter Reputation or social goals make days fail without changing it, so tune both
columns.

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

## Starting points

Each new world has its own starting point in place of the computer: its own object, a name for its
desktop and a name for every app, the AI one included. Each world file lists them. The player uses it
exactly as the computer, so the rules are unchanged. Topple & Co. keeps its computer.

- Text in a world uses its own names: mails, hints, tips and dialogue never say computer, desktop,
  inbox or app where the world has another word.
- Manuals and shared docs, which speak of all worlds, say **starting point**.
- App names stay short enough to fit under an icon on a phone.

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

## Game changes needed

- **An `extreme` level.** The format has `easy`, `medium` and `hard`. It needs a fourth rating with its
  label and color. Minigame levels stop at `hard`, so extreme uses hard levels with shorter `seconds`
  (5 to 30). Needed by Bitmap Basement, The Harbor Gazette and Skyport Nine.
- **A difficulty tool that does optional work and uses perks.** Simulated play does neither today, so
  it cannot show that 100 % is possible, or that hard and extreme need perks for it.
- **Angled and curved walls** pass the blueprint check as many short straight walls (there are no
  arcs), but no world has one yet. Walking and drawing them is untested. Needed by The Millwheel
  Bakery, The Harbor Gazette and Skyport Nine.
- **The hard and extreme idle ranges may be out of reach.** The lowest measured so far is 49 %. Tasks
  take no clock time, so only walking, meetings and fewer waits fill the day. If large buildings and
  many meetings are not enough, tasks would need to cost clock minutes, which is a new rule for the
  human to decide.

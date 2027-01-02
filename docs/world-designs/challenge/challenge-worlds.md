# Challenge worlds: design

- **Status:** built (SCR-1630, four paths SCR-1670). A brief for writing one with an AI is in
  [challenge-brief.md](../challenge-brief.md).
- **First world:** [Video Game 1](video-game-trivia.md). This page holds what every
  Challenge world shares; each world has a design of its own beside it.
- **Folder:** `content/challenge/<name>/`, shown under the **Challenge** filter.

## The idea

A story world is about a week in an office. A **Challenge** world is for a player who wants the test
without the office: no real workplace, little story, and nothing to help you. You get through it or
you do not, in one short sitting.

| Story world                            | Challenge world                         |
| -------------------------------------- | --------------------------------------- |
| A workplace and a story                | Paths of rooms                          |
| A five-day week                        | One sitting                             |
| Help, perks, hints and auto play       | None of them                            |
| A wrong answer costs some points       | A wrong answer costs one of a few lives |
| Retrying a day builds on what you know | Every attempt draws new questions       |

## How it plays

- The run starts in a room with one door per **path**. Each path has its own subject, rooms, people
  and decor, and the wall beside its door shows what is behind it.
- A path is a few quiz NPCs, a locked door, more quiz NPCs and a **master**, whose boss question
  comes last. Behind the master, a door opens on the **trophy room**.
- Every path is open from the start, in any order, and a run may play them all.
- Ordinary doors start closed and open as the player walks through, as in any world. Only the
  locked door inside each path holds the player back.
- There is no starting point: the run starts in the middle of the first room.

### Misses

Reputation is the life bar. A **miss** takes some of it away, and when it falls below the scenario's
minimum the run is over, with no PP counted. Misses count across the whole run, so going on to another path for more
points is a real risk. A miss is a wrong answer or a timer that runs out.

A timeout must be a miss here. Elsewhere in the game an answer is picked at random when time runs
out, and a lucky pick would spoil the test.

### Time

Every question gives 30 seconds. A world has two scenarios that differ only in lives: **Three Lives**
ends on the third miss and **Sudden Death** on the first. Three Lives opens Sudden Death. How hard a
question is depends on where it is asked, not on the scenario.

### Collectibles

PP does not tell which paths were played, so each path has a keepsake of its own subject, lying
in front of its trophy once the path is done. It stays in the inventory between runs, like every
collectible, and is picked up like any other.

### Score and the end

Each right answer pays PP at once, but it **counts only if the player leaves with a trophy**. Once a
path's last question is answered, the door to its trophy room opens. The path's keepsake lies in
front of the trophy. The trophy asks: take it, which ends the run and records the PP, or play on,
which gives this trophy up for good. Playing on is the risk: a run lost afterwards counts nothing.
The last trophy left cannot be given up, so no run is stranded.

## Questions

- **A pool much bigger than one run:** six for each quiz NPC and master, and as many in every
  trivia world (216). Each attempt draws new ones, including **Try again**, and no question comes twice in a run.
- **Answers in a new order** each time, so that position is not a clue.
- **Real people.** A question may ask about public facts about public figures, such as who
  designed a game. Nothing private, and no real person ever appears as a character in the world.

### Checking facts

AI gets trivia wrong, and a wrong answer key costs a player a life. No question ships unchecked.

1. Every question carries a `sourceUrl`, a page that states the fact. The trivia bank already has
   the field; in a Challenge world it is required.
2. A checker other than the writer (another AI session, or a person) **opens the page**. Memory does
   not count.
3. The checker confirms that the marked answer is right and that each of the other four is wrong.
4. Prefer the maker's own pages and established reference works. A forum post is not a source.
5. Drop what cannot be confirmed, what sources disagree on and what can change ("the best-selling
   game"), unless the question names the date.
6. A build check fails on a question in `content/challenge/` without a source. A player who finds a
   mistake reports it in an issue.

## The shape of a trivia path

[Video Game 1](video-game-trivia.md), [Sports 1](sports-1.md), [Cinema 1](cinema-1.md) and
[Culinary 1](culinary-1.md) share it.

- A path is **three rooms of three NPCs** and a trophy room, with a locked door between one room and the next. Rooms
  one and two hold quiz NPCs only. Room three holds two quiz NPCs and the master. Behind it, the
  trophy room holds the keepsake and the trophy.
- A door opens when the room before it is done, right or wrong. The master still waits for every
  other question of the path.
- Each NPC has a subject of their own.
- The four paths are the four subjects of the world. The worlds share one building shape, each with
  its own room labels, floor colors, decor, people and keepsakes.
- A room has one label, in title case. The world's description says what the world is about and
  nothing that belongs to a scenario, such as the lives.

## Beyond video games

The same shape works for any subject: history, science, geography, film, music, sport. A new world
is a new set of paths and a new question bank. Public figures may be asked about, within the
rule under [Questions](#questions).

It works for **minigames** too: [Minigames 1](minigames-1.md). Each NPC gives a minigame, the
master a harder one, and a miss is a game not solved. The built-in levels are enough, so
there are no questions to write or check, and speed raises the score.

## What the game already has

| Need                                  | Existing feature ([world format](../../spec/04-world-format.md))                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------- |
| Paths behind locked doors             | The blueprint and the Access file                                                           |
| A door that opens when a room is done | An epic per room. Its `unlock` needs only that its tasks were answered, right or wrong      |
| A master who waits for the others     | The boss task `requires` the other tasks of the path, and its offer stays hidden until then |
| Questions by subject                  | Trivia bank categories, and a task that draws from one                                      |
| Lives                                 | The scenario's starting Reputation and `minReputation`                                      |
| A harder scenario that unlocks        | A scenario's `requires`                                                                     |
| No perks                              | A scenario without a Perks element                                                          |

## How it is built

One sitting is a world with one day (`days` in the `.world`). A scenario becomes a Challenge with
its `challenge` field (`missCost`, `seconds`, `ppPerRight`, `paths`;
[world format](../../spec/04-world-format.md)); the rules it switches on are in
[gameplay](../../spec/05-gameplay.md). Another Challenge reuses all of it: a path is named by its last
task and its trophy, and a layout without a starting point starts at the blueprint's start point.
The world itself is configuration only ([how a world gets made](../README.md#how-a-world-gets-made)).

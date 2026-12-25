# Challenge worlds: design

- **Status:** built (SCR-1630, four paths SCR-1670). A brief for writing one with an AI is in
  [challenge-brief.md](../challenge-brief.md).
- **First world:** the Video Game Trivia Challenge (`content/challenge/video-game-trivia/`).
- **Folder:** `content/challenge/<name>/`, shown under the **Challenge** filter.

## The idea

A themed world is about a week in an office. A **Challenge** world is for a player who wants the test
without the office: no real workplace, little story, and nothing to help you. You get through it or
you do not, in one short sitting.

| Themed world                           | Challenge world                         |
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
  comes last. Its **trophy** stands behind the master.
- Every path is open from the start, in any order, and a run may play them all.
- There is no start computer: the run starts in the middle of the first room.

### Misses

Reputation is the life bar. A **miss** takes some of it away, and when it falls below the scenario's
minimum the run is over. Misses count across the whole run, so going on to another path for more
points is a real risk. A miss is a wrong answer, a timer that runs out, or an abandoned question.

A timeout must be a miss here. Elsewhere in the game an answer is picked at random when time runs
out, and a lucky pick would spoil the test.

### Time

The scenarios differ only in the seconds each question gives, never in how hard the questions are:
difficulty is a matter of who is asked. Each scenario opens the next.

### Collectibles

PP does not tell which paths were played, so each path has a keepsake of its own subject, lying
beside its trophy once the path is done. It stays in the inventory between runs, like every
collectible, and taking any trophy picks up the keepsakes of the finished paths.

### Score and the end

Each right answer pays PP at once, so the PP record is the high score. Once a path's last question
is answered, its trophy can be taken: that ends the run and wins it, and the dialog says when other
paths still have PP to earn. A run that ends on a miss keeps its PP but does not count as beaten.

## The first world: Video Game Trivia Challenge

Three misses are allowed and the fourth ends the run. Steady gives 30 seconds a question, Quick 20,
Lightning 12.

| Path (side)                  | Rooms                                 | Subjects                               |
| ---------------------------- | ------------------------------------- | -------------------------------------- |
| Arcade and retro (north)     | The Arcade, The High Score Vault      | Arcade, early consoles, handhelds      |
| Role-playing and adventure   | The Tavern, The Dragon's Keep         | RPGs, online worlds, adventure games   |
| Action and shooters (south)  | The Level Select, The Boss Arena      | Platformers, action, shooters          |
| Indie, puzzle and simulation | The Puzzle Workshop, The Indie Studio | Indie games, puzzle games, simulations |

Each path's master asks about the people who made its games. No path needs another, so a player who
never saw an arcade can win on any of the other three. Characters, rooms and art are original: the
world names real games in its questions and copies nothing from them.

## Questions

- **A pool much bigger than one run,** at least four times as many for each quiz NPC and master.
  Each attempt draws new ones, including **Try again**, and no question comes twice in a run.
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

## Proposed: longer trivia paths

**Draft for review, not built.** [Sports 1](sports-1.md), [Cinema 1](cinema-1.md) and
[Culinary 1](culinary-1.md) are designed to this shape. Everything not listed here stays as above.

- A path is **three rooms of three NPCs**, with a locked door between one room and the next. Rooms
  one and two hold quiz NPCs only. Room three holds two quiz NPCs and the master, and the trophy.
- A door opens when the room before it is done, right or wrong. The master still waits for every
  other question of the path.
- Each NPC has a subject of their own, and a pool of at least four times what they draw.
- The four paths are the four subjects of the world. All four worlds can share one building shape,
  each with its own room labels, floor colors, decor and people.
- A room has one label, in title case. The world's description says what the world is about and
  nothing that belongs to a scenario, such as the number of misses.

**To decide in review:** a run now holds far more questions than the first world did, and the same
three misses would have to cover them. Keep three misses and play test it, or allow more. The draft
keeps three.

## Beyond video games

The same shape works for any subject: history, science, geography, film, music, sport. A new world
is a new set of paths and a new question bank. Public figures may be asked about, within the
rule under [Questions](#questions).

It works for **minigames** too. Each quiz NPC gives a minigame, the master a hard one, and a miss
is a game not solved or abandoned. The built-in levels are enough, so there are no questions to
write or check, and speed can raise the score.

## What the game already has

| Need                                  | Existing feature ([world format](../../spec/04-world-format.md))                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------- |
| Paths behind locked doors             | The blueprint and the Access file                                                           |
| A door that opens when a room is done | An epic per room. Its `unlock` needs only that its tasks were answered, right or wrong      |
| A master who waits for the others     | The boss task `requires` the other tasks of the path, and its offer stays hidden until then |
| Questions by subject                  | Trivia bank categories, and a task that draws from one                                      |
| Lives                                 | The scenario's starting Reputation and `minReputation`                                      |
| Harder scenarios that unlock          | A scenario's `requires`                                                                     |
| No perks                              | A scenario without a Perks element                                                          |

## How it is built

One sitting is a world with one day (`days` in the `.world`). A scenario becomes a Challenge with
its `challenge` field (`missCost`, `seconds`, `ppPerRight`, `paths`;
[world format](../../spec/04-world-format.md)); the rules it switches on are in
[gameplay](../../spec/05-gameplay.md). Another Challenge reuses all of it: a path is named by its last
task and its trophy, and a layout without a start computer starts at the blueprint's start point.
The world itself is configuration only ([how a world gets made](../README.md#how-a-world-gets-made)).

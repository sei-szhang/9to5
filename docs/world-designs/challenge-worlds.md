# Challenge worlds: design

- **Status:** the idea and its rules are agreed with the human. Not built. It is built after Ep. 2 of
  [Topple & Co.](topple-and-co.md), and the points under [Open questions](#open-questions) are still
  to be settled.
- **First world:** the Video Game Trivia Challenge.
- **Folder:** `content/challenge/<name>/`, shown under the **Challenge** filter.

## The idea

A themed world is about a week in an office. A **Challenge** world is for a player who wants the test
without the office: no real workplace, little story, and nothing to help you. You get through it or
you do not, in one short sitting.

| Themed world                           | Challenge world                         |
| -------------------------------------- | --------------------------------------- |
| A workplace and a story                | A string of rooms                       |
| A five-day week                        | One sitting                             |
| Help, perks, hints and auto play       | None of them                            |
| A wrong answer costs some points       | A wrong answer costs one of a few lives |
| Retrying a day builds on what you know | Every attempt draws new questions       |

## How it plays

- The building is a row of rooms, with a locked door between each and the next.
- Each room has a few quiz givers and one **master**.
- Answer every quiz giver's question, and the master offers a **boss question**, a harder one.
- Once the boss question is answered, the door to the next room opens.
- The run is won after the last master.

### Misses

Reputation is the life bar. A **miss** takes some of it away, and when it falls below the scenario's
minimum the run is over. The red tick on the Reputation bar shows where that is, and the player's
face shows how close it is.

A miss is a wrong answer, a timer that runs out, or an abandoned question. A missed boss question
costs the same, and the door still opens if you have a life left. With a start of 50 and 10 lost per
miss, the scenarios differ only in their minimum:

| Scenario (proposed names) | Minimum | Misses survived | The miss that ends it |
| ------------------------- | ------- | --------------- | --------------------- |
| Contender                 | 30      | 2               | third                 |
| Expert                    | 40      | 1               | second                |
| Sudden death              | 50      | 0               | first                 |

Harder scenarios may also draw harder questions. The proposal is that Expert opens after Contender
is beaten, and Sudden death after Expert.

A timeout must be a miss here. Elsewhere in the game an answer is picked at random when time runs
out, and a lucky pick would spoil sudden death.

### Score

PP is awarded once, at the end of a run that is won: the fewer the misses, the higher. A world may
add optional extra questions, off the main path, and then the score counts right answers, so that
looking for more pays. A lost run scores nothing. The results show how far you got.

## The first world: Video Game Trivia Challenge

| Room             | Theme                                         | Who is there                   |
| ---------------- | --------------------------------------------- | ------------------------------ |
| Entrance         | The rules, and the computer the run starts at | Nobody to beat                 |
| The Arcade       | Arcade and early console games                | Quiz givers and a master       |
| The Level Select | Platformers and action games                  | Quiz givers and a master       |
| The Tavern       | Role-playing and online games                 | Quiz givers and a final master |

The entrance has an open door to the first room. The other doors are locked. Room themes and the
number of rooms are a starting proposal; a later world, or a later scenario, can swap in puzzle,
strategy, racing or sports games.

Each quiz giver asks from their own part of the room's theme, so one room does not repeat itself.
Characters, rooms and art are original: the world names real games in its questions and copies
nothing from them.

## Questions

- **A pool much bigger than one run,** at least four times as many for each quiz giver and master.
  Each attempt draws new ones, including **Try again**, and no question comes twice in a run.
- **Answers in a new order** each time, so that position is not a clue.
- **About games, not people.** The project's rules keep real people out of a world without their
  consent. Ask about titles, characters, studios and mechanics.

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

## Beyond video games

The same shape works for any subject: history, science, geography, film, music, sport. A new world
is a new set of rooms and a new question bank. Subjects that are mostly about people need the
[open question](#open-questions) on real people answered first.

It works for **minigames** too. Each quiz giver gives a minigame, the master a hard one, and a miss
is a game not solved or abandoned. The built-in levels are enough, so there are no questions to
write or check, and speed can raise the score.

## What the game already has

| Need                                  | Existing feature ([world format](../spec/04-world-format.md))                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------- |
| Rooms behind locked doors             | The blueprint and the Access file                                                           |
| A door that opens when a room is done | An epic per room. Its `unlock` needs only that its tasks were answered, right or wrong      |
| A master who waits for the others     | The boss task `requires` the other tasks of the room, and its offer stays hidden until then |
| Questions by theme and difficulty     | Trivia bank categories, and a task that draws from one                                      |
| Lives                                 | The scenario's starting Reputation and `minReputation`                                      |
| Harder scenarios that unlock          | A scenario's `requires`                                                                     |
| No perks                              | A scenario without a Perks element                                                          |

## What has to be built

One sitting of one day comes from worlds having one to five days, which is being built separately,
as are timers on questions and questions that cannot be closed. The rest is new:

| #   | Feature                          | What it does                                                                                        |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1   | Cost of a miss                   | A scenario says how much Reputation a missed quiz or minigame takes                                 |
| 2   | Misses from timeouts and Abandon | Both count as a miss and as answered, so the room can still be finished                             |
| 3   | Quiz givers                      | Walk up and press **Start**: no offer to accept, no deadline, nothing in the Inbox                  |
| 4   | Fresh questions                  | A new draw on every attempt (today **Try again** repeats it), no repeats in a run, shuffled answers |
| 5   | Challenge switches               | No Help, hints or auto play (which would play for you), and no social test or chat bonus            |
| 6   | Final score                      | PP from the whole run, awarded when the last master is beaten                                       |
| 7   | Ending the run there             | The results open after the last boss, with no walk back to the computer                             |
| 8   | Source check                     | The build check of step 6 under [Checking facts](#checking-facts)                                   |
| 9   | Create from AI                   | A brief for a Challenge world, with these rules                                                     |

Each is a general feature with a sample in a test world, and the world itself stays configuration
only ([how a world gets made](README.md#how-a-world-gets-made)).

## Open questions

1. **Real people in trivia.** Much of history, film or sport is about people. Proposed: allow public
   facts about public figures in Challenge questions only, never as a character in the world. Until
   the human decides, ask about works and events.
2. **Names and unlocking** of the harder scenarios, as proposed above.
3. **Size:** how many rooms and quiz givers make one sitting. Start with the table above and play it.

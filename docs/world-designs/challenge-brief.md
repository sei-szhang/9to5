# Writing a Challenge world

Read this only when the world asked for is a **Challenge**: a short test with a few lives and no
help, instead of a week in an office. It goes on top of the best practices and the schemas.

## Shape

- One day (`days` is 1). A start room with a door to each of up to four **paths** (a "+" on the
  map), each with its own subject. No start computer: the blueprint's start point is in the start
  room. Pictures on the walls beside each door show the subject behind it.
- A path is two rooms with a locked door between them: two quiz NPCs in the first, one quiz NPC and
  a master in the second, and a trophy behind the master (a `pickup` furnishing with `modelKey`
  `game-trophy`). Every NPC offers one task on Monday, with a deadline of 17:00. A trivia task draws
  one question; a minigame task works too.
- The master's task `requires` the other tasks of the path.
- A collectible per path (`cfg/collectibles.json`, an original object on its subject), in the end
  room beside the trophy, named by the path's `collectible`.
- An epic per first room holds its two tasks and unlocks the next door (`reward.unlock`, with `ep`
  and `pp` of 0). Locked doors have no unlock time.
- Each scenario has `challenge` (`missCost`, `seconds`, `ppPerRight` of 1, `paths` with each
  master's task as `finalTask` and its `trophy`) and no Perks element. `minReputation` sets the
  misses allowed in the run: starting at 50 with 10 a miss, a minimum of 20 allows three.
  Scenarios differ only in `seconds`, and each `requires` the one before.
- Characters have no `adjust`: it would change the number of lives.
- Task `ppMin` and `ppMax` are 0: PP comes from right answers.
- Give each path its own people, room names, floor colors and decor that fit its subject.

## Questions

- At least four times as many as each NPC draws, each NPC with a subcategory of their own.
- One clearly right answer of five, and nothing that can change over time. Questions need no
  `difficulty`: aim for variety, and do not let one path need another's knowledge.
- Every question has a `sourceUrl`, a page that states the fact: the maker's own pages or an
  established reference work. Give only pages you have opened.
- Ask me to have a second checker (another AI session, or a person) open every page and confirm the
  marked answer and that the other four are wrong. Do not call a question checked without that.
- Public facts about public figures are fine; nothing private, and no real person as a character.

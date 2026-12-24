# Writing a Challenge world

Read this only when the world asked for is a **Challenge**: a short test with a few lives and no
help, instead of a week in an office. It goes on top of the best practices and the schemas.

## Shape

- One day (`days` is 1). A row of rooms with a locked door between each and the next. The start
  computer is in an entrance with an open door to the first room.
- Each room has two or three quiz NPCs and one master. Every NPC offers one task on Monday, with a
  deadline of 17:00. A trivia task draws one question; a minigame task works too.
- The master's task `requires` the other tasks of the room.
- An epic per room holds its tasks and unlocks the next door (`reward.unlock`, with `ep` and `pp`
  of 0). Locked doors have no unlock time.
- Each scenario has `challenge` (`missCost`, `finalTask` = the last master's task, `pp`) and no
  Perks element. `minReputation` sets the lives: starting at 50 with 10 a miss, a minimum of 30
  survives two misses, 40 one, 50 none. Harder scenarios `requires` the one before.
- Characters have no `adjust`: it would change the number of lives.
- Task `ppMin` and `ppMax` are 0: PP is paid once, on winning.

## Questions

- At least four times as many as each NPC draws, each NPC with a subcategory of their own.
- One clearly right answer of five, and nothing that can change over time.
- Every question has a `sourceUrl`, a page that states the fact: the maker's own pages or an
  established reference work. Give only pages you have opened.
- Ask me to have a second checker (another AI session, or a person) open every page and confirm the
  marked answer and that the other four are wrong. Do not call a question checked without that.
- Public facts about public figures are fine; nothing private, and no real person as a character.

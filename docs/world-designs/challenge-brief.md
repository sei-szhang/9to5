# Writing a Challenge world

Read this only when the world asked for is a **Challenge**: a short test with a few lives and no
help, instead of a week in an office. It goes on top of the best practices and the schemas.

**Contents:** [Shape](#shape) · [Questions](#questions)

## Shape

- One day (`days` is 1). A start room with a door to each of up to four **paths** (a "+" on the
  map), each with its own subject. No starting point: the blueprint's start point is in the start
  room. Pictures on the walls beside each door show the subject behind it.
- A path is three rooms of three NPCs with a locked door between one room and the next: quiz NPCs
  only in the first two, and two quiz NPCs and a master in the third. Every NPC offers one task on Monday,
  with a deadline of 17:00. A trivia task draws one question; a minigame task works too.
- Behind the third room, a locked door to a small fourth room with no NPCs: the trophy (a `pickup`
  furnishing with `modelKey` `game-trophy`) against its far wall.
- The master's task `requires` the other tasks of the path.
- A collectible per path (`cfg/collectibles.json`, an original object on its subject), in the end
  fourth room, in front of the trophy, named by the path's `collectible`.
- An epic for each of the three rooms holds its three tasks (the master in the third) and unlocks the next door
  (`reward.unlock`, with `ep` and `pp` of 0). Locked doors have no unlock time.
- Each scenario has `challenge` (`missCost`, `seconds`, `ppPerRight` of 1, `paths` with each
  master's task as `finalTask` and its `trophy`) and no Perks element. `minReputation` sets the
  lives in the run: starting at 50 with 10 a miss, a minimum of 30 ends it on the third miss and a
  minimum of 50 on the first.
- Two scenarios: **Three Lives**, and **Sudden Death**, which `requires` it. They differ only in
  `minReputation`.
- Characters have no `adjust`: it would change the number of lives.
- Task `ppMin` and `ppMax` are 0: PP comes from right answers.
- Give each path its own people, room names, floor colors and decor that fit its subject.

## Questions

- At least six times as many as each NPC draws, each NPC with a subcategory of their own, and as
  many in every world of a set.
- Questions get harder the deeper they are in a path: `difficulty` `easy` in the first room, `medium`
  in the second, `hard` in the third and for the master.
- One clearly right answer of five, and nothing that can change over time. Do not let one path need
  another's knowledge.
- Every question has a `sourceUrl`, a page that states the fact: the maker's own pages or an
  established reference work. Give only pages you have opened.
- Ask me to have a second checker (another AI session, or a person) open every page and confirm the
  marked answer and that the other four are wrong. Do not call a question checked without that.
- Public facts about public figures are fine; nothing private, and no real person as a character.

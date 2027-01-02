# Minigames 1: design

- **Status:** built (SCR-2390).
- **Folder:** `content/challenge/minigames-1/`, written by
  `node tools/worlds/minigames-1/build.mjs`.
- **Rules:** what every [Challenge world](challenge-worlds.md) shares.

## The building

A tower of four floors. Each floor is the trivia worlds' "+" with the fourth arm replaced by a
stairwell: a crossroads and three paths. A run starts on the first floor, and every floor and path
is open from the start. Stairs go one floor at a time.

| Floor | Paths                                      |
| ----- | ------------------------------------------ |
| 1     | Sudoku 4×4, Inbox Sort, Stapler Timing     |
| 2     | Cable Connect, Spreadsheet Sum, Copier Jam |
| 3     | Coffee Run, Spot the Typo, Meeting Memory  |
| 4     | Sudoku 6×6, Calendar Tetris, The Gauntlet  |

Each path has its own floor and wall colors, a sign and a picture beside its door, the game's
machines along its walls and a keepsake in front of its trophy.

## A path

Three rooms of three players, with a locked door between one room and the next. A door opens once
the room before it is played, solved or not.

| Room | Players            | Levels                                           |
| ---- | ------------------ | ------------------------------------------------ |
| 1    | three              | easy                                             |
| 2    | three              | medium                                           |
| 3    | two and the master | hard, then extreme (a hard level with less time) |

The master waits for the eight others, and the door to the trophy room waits for the master's room to be done. A path plays one game,
from the built-in levels. The Gauntlet plays a different game at each of its nine players.

Each path ends in its own trophy room, in the order of the table: The Answer Key, The Golden Mailbag, The Golden Staple, The Green Light, The Balanced Books,
The Clean Copy, The Last Drop, The Final Proof, The Reunion, The Final Square, The Day Off and The
Winners' Circle.

## Misses and points

A miss is a game not fully solved, whether it timed out or was partly right. A solved
game pays up to 10 PP: all of it within half the time limit, falling to half at the limit. Games
with a fixed pace pay all of it. **Three Lives** ends on the third miss and **Sudden Death**, opened
by it, on the first. All 108 games solved quickly is 1,080 PP, which alone is 100%.

## Adding a minigame

Add the game to the game code, then a line to `PATHS` in the build script. A thirteenth path starts
a fifth floor.

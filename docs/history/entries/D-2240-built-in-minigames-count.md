## D-2240: A world without its own minigame levels is not missing a file

The World Editor counted the puzzle bank as a missing Library file and opened an empty
`sudoku-puzzles-bank.json` tab, although minigame levels are built in. The Library count now includes
it, and the Minigames tab shows only the built-in games (and a world's own banks, if it has any).

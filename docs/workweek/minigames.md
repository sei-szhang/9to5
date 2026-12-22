# Minigames — MVP and roadmap

## Current games (SCR-500)

Sudoku and nine more are implemented: `inbox-sort`, `cable-connect`, `stapler-timing`, `spreadsheet-sum`, `meeting-memory`, `copier-jam`, `coffee-run`, `spot-the-typo` and `calendar-tetris`. All play by touch. A partly right result earns PP in proportion where the game allows one, and counts as done, not solved. Rules and solvers are in `src/workweek/minigames/`. The sections below are the earlier plan: its hold on other games and its list of candidates are superseded.

## Minigame scope (round 3)

Every minigame should be solvable in under 30 seconds, and the set should mix genres (puzzle, action and so on). Sudoku stays, as a 4×4 grid with 2×2 boxes and 4–6 blanks (game type `sudoku-4x4`). The 6×6 grid (`sudoku-6x6`, 2×3 boxes) is still supported by the code, schema and checker but no longer used by the demo. All other proposed minigames are on hold until the human picks from `plans/minigame-proposals.md`. Help fills all but one blank of a Sudoku.

## Work Week subphase 1.1 — Sudoku (originally 6×6)

Use the prebuilt levels in [sudoku-puzzles-bank.json](../../content/preset/full-scenario-test/lib/sudoku-puzzles-bank.json). Both were generated offline for this fixture and have one solution. The [shared bank schema](schemas/puzzle-bank.v1.schema.json) checks the envelope and the [Sudoku schema](schemas/sudoku-puzzles-bank.v1.schema.json) checks grid shape and values. The offline checker verifies each completed grid, consistency of givens, and uniqueness.

Implement a 4×4 grid with 2×2 boxes (6×6 with 2-row by 3-column boxes also works). Each row, column and box must contain every number from 1 to the grid size exactly once. A zero in the givens array marks an editable cell. Givens are immutable. Let the player edit or erase entries, and enable Submit once the board is filled. A valid submitted grid solves the puzzle, an invalid submitted grid is a failed attempt, and explicitly abandoning before submission gives no reward. Keep the office clock paused in the puzzle UI. In Work Week 1.2 the task system applies EP and PP. The puzzle panel adds Chat and Ask for help through the configured local LLM. The Work Week 1.1 module uses the same supplied fixtures.

The implementation deliverable is the game rules, UI, fixture loading and task integration. The offline fixture builder or converter is separate work. Use the existing example tasks in Inbox to load the two different puzzle IDs through the same module.

## Only five formats are candidates

Order below is the planned implementation order based on basic control and validation complexity. Only the first is in Work Week 1.1. Use original 9to5 presentation and offline generated boards for future games. The LinkedIn game names are references for the puzzle families.

| Order | Format | Bank or offline source | Scope |
|---|---|---|---|
| 1 | Small-grid Sudoku | [Scaled Sudoku Instances](https://github.com/zayenz/scaled-sudoku-instances), MIT-licensed 6×6 data and easier variants. | Use the supplied two-level fixture for implementation. For a larger bank, curate easier 6×6 puzzles, attach solved grids offline, and validate. |
| 2 | Queens-style region puzzle | [queens-generator](https://github.com/gitars/queens-generator), MIT-licensed generator and solver. | Generate new boards offline. A schema will need a region map and solution positions. |
| 3 | Tango-style binary logic | [tango-generator](https://pkg.go.dev/github.com/jpadley18/tango-generator/pkg/generator), published as MIT. | Candidate generator. Verify output before adopting it. A bank needs given cells, same/different edge relations, and the reference board. |
| 4 | Zip-style numbered path | [puzzle-generation-algorithms](https://github.com/onGEew/puzzle-generation-algorithms), MIT-licensed Hamiltonian path generator. | Starting point for original cover-all paths. Prepare numbered checkpoints, walls if enabled, and validated reference paths offline. The source is not a ready-made bank in this format. |
| 5 | Patches-style rectangle partition | [Simon Tatham's Rectangles](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/), part of the MIT-licensed collection. | Consider a rectangle-only game. Bank data needs clue coordinates, areas, and a reference partition. Freeform shapes are outside the planned scope. |

Each module uses a typed JSON bank with level IDs, difficulty, puzzle data and reference answers. Keep upstream version and license notices with converted or generated content as applicable. Use a module's own rules to validate gameplay outcomes. The host owns clock and task integration. Adding a future module requires a separate approved implementation slice and a prebuilt bank supplied to Claude. The previous word-puzzle roadmap is superseded.

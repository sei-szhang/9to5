## D-2410: Retired perk ids are listed in the code

- Date: 2026-12-28
- A removed perk's id goes in `RETIRED_PERKS` (`src/workweek/perks.ts`), which drops it from a world
  file before the schema check. Accepting any unknown id instead would have hidden typos. Saved
  pools need no list: whatever the world does not sell is given back.

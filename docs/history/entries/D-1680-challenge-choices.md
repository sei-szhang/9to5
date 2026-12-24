## D-1680: Choices made while building the first Challenge

Where the design left something open, or did not say:

- Scenario names and unlocking as proposed: Contender, Expert (after Contender), Sudden death
  (after Expert).
- Three rooms after the entrance, each with two quiz NPCs and a master: nine questions a run, from
  a pool of five each.
- All three scenarios draw from the same pools; no harder questions for the harder ones.
- PP: Contender 100 less 25 a miss, Expert 150 less 50, Sudden death 200.
- EP: 1 a quiz question and 2 a boss question, banked as usual on a won run. A lost run banks none.
- The clock stands still and is hidden: one sitting has no time limit beyond each question's timer.
- Abandoning a quiz task counts one miss for each question left.
- One `challenge` object switches every rule on, rather than a switch for each.
- The build check of question sources is a test over `content/challenge/`, not an error in
  the app, so that a player's own Challenge loads without sources.
- Optional extra questions were not built.

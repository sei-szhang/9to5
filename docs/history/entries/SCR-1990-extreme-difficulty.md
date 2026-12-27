## SCR-1990: A fourth difficulty, extreme

- Date / milestone: 2026-12-27, groundwork for the story worlds.
- Status: implemented-pending-spec (docs 04 and 05 updated).
- Spec sections affected: doc 04 (scenario rating, task, trivia, puzzle and object-task schemas), doc 05 §7.
- Change: `extreme` joins `easy`, `medium` and `hard` wherever a difficulty is named: the scenario
  rating, tasks, trivia questions, puzzle levels, draw selections and object tasks.
- No built-in extreme minigame levels were added. An extreme task draws the world's own extreme
  levels when it has any, else the built-in hard ones with 80 % of their time (rounded to whole
  seconds; Inbox Sort divides it over its emails). Extreme trivia has no fallback: a world writes it.
- Reason: the Story worlds design has hard and extreme scenarios, and the hard levels with less time
  are all still winnable (tested), so 330 more levels would add work and little else.

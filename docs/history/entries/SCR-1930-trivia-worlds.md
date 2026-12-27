## SCR-1930: Three more trivia worlds; two scenarios a world

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec
- Spec sections affected: Challenge world designs and brief
- Change: Sports 1, Cinema 1 and Culinary 1 are built in `content/challenge/`. Every trivia world,
  Video Game 1 included, has 216 questions, six for each asker, easy in a path's first room, medium
  in its second and hard in its third. Each world has two scenarios, Three Lives (the third miss ends
  the run) and Sudden Death (the first), 30 seconds a question; Steady, Quick and Lightning are gone,
  and best scores kept under them no longer show. PP and Completion needed no change: a Challenge
  already pays one PP a right answer and nothing else, and a test now holds that only a perfect run
  is 100%.
- Reason: human asked.
- Impact on other modules / phases: none; configuration, docs and tests only.

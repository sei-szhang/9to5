## SCR-1610: Colleague is now NPC

- Date / milestone: 2026-12-23
- Status: implemented-pending-spec
- Spec sections affected: all of docs/spec/, docs/schemas/, the manual and the content
- Change: the element SCR-1530 named **Colleague** is named **NPC**, in the screens, the code, the
  docs and the file formats: `colleaguePlacements` and `colleagueId` are `npcPlacements` and `npcId`.
  Format versions are unchanged, and so is the blueprint. What people in the story say or write
  (dialog, mail, questions, task and scenario texts) keeps "colleague" or "coworker".
- Old world files no longer load: the human said nothing but a v2 blueprint exists.
- Reason: the human's feedback: "colleague" was a bad name for it.
- Impact on other modules / phases: everything that reads or writes world files.

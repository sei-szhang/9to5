## SCR-2540: No abandoning or declining

- Date: 2027-01-02
- Status: implemented
- Spec sections affected: 01 FR-MTG-04; 04 minigame activities; 05 tasks, timed questions,
  minigames, objects, meetings; task bank schema.
- Change: a task, quiz, work talk, social question, game or meeting, once started, cannot be
  abandoned, and no task or meeting invitation can be declined. A task is done or expires; an
  invitation left alone lapses. `retryAfterAbandon` is removed from the task bank. In Challenge
  worlds a task is finished as it is started.
- Reason: human feedback. Abandoning no longer had a use, confused players and could leave an
  objective with no way to finish it.
- Impact: every timed question and game still ends when its time runs out, so nothing can stick.

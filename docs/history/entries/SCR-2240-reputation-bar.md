## SCR-2240: Reputation answers look and roll like social answers

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 05 (Work talk), 09 (offers and odds)
- Change: a reputation question's bar (work talk and meeting) sits under its answer, shows the
  chances as widths only, with "+N" and "−N" at the ends. The picked answer's slider bounces along
  the bar and stops in the part rolled; the answer counts when it stops. The result line no longer
  gives the chance. The run can roll an answer without applying it (`rollPrompt`,
  `rollMeetingPrompt`), on the same seeded stream, so outcomes are unchanged.
- Reason: human asked.
- Impact on other modules / phases: none.

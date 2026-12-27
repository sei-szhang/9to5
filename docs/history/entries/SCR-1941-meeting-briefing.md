## SCR-1941: The sender briefs each meeting step

- Date / milestone: 2026-12-26, feedback round, worlds
- Status: implemented
- Spec sections affected: 04 (schedule bank), 05 §11; `schedule-bank.v1.schema.json`
- Change: a meeting may hold `briefing`, words by task or prompt id, said at that step by whoever
  sent the meeting. Optional, so older worlds load. Topple & Co. has a line for every step.
- Reason: human's feedback: a meeting's task had no context and nobody talking.
- Impact: Create from AI asks for briefings.

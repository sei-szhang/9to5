## SCR-2220: A goodbye chat before the week's results

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 04 (endings file), 05 §9.
- Change: an endings headline may carry `farewell` (a `personId` of the people bank and 1 to 6
  lines). Passing the last day opens a chat with that person in the interaction panel; the scorecard
  shows after Goodbye. Every story world's headlines have one.
- Reason: human request: the results popped up too suddenly.
- Impact on other modules / phases: the endings schema gains an optional field and now uses the
  people bank. Auto play stays on until the chat has ended.

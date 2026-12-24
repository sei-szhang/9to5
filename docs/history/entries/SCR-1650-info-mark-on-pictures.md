## SCR-1650: unread pictures get a blue "i" overhead

- Date / milestone: 2026-12-24.
- Status: implemented.
- Spec sections affected: docs/spec/05-gameplay.md §10, docs/spec/07-world-rendering-camera.md §2
  (marks); changes the mark of SCR-550 and SCR-560.
- Change: a picture with a popup that has not been read shows a white "i" on a blue disc instead
  of "!". It goes once read. "!" is left for things that offer something to do (offers, work
  talks, meetings, object games), "?" for goals, "@" for the computer.
- Reason: human feedback: "!" reads as "gives a task", and a picture gives none.
- Impact on other modules / phases: none. Maps draw no "!", and no world data changes.

## SCR-1951: The hint button asks in the same popup as auto play

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 05, autoplay.md (Hint)
- Change: pressing a hint button opens a confirmation popup over the screen, the one auto play uses,
  instead of a box inside the window. Esc cancels it.
- Reason: feedback.
- Impact on other modules / phases: `game/ConfirmPopup.tsx` is shared by both.

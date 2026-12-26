## SCR-1731: a switched-off button says why when pressed

- Date / milestone: 2026-12-26, batch 1 bugs
- Status: implemented-pending-spec
- Spec sections affected: doc 06, doc 09 (buttons), manual
- Change: a button or tab that cannot be used now stays pressable and answers with a small popup that gives the reason. This replaces the reason written under a grayed desktop app. Busy buttons, finished minigame pieces and form fields are unchanged.
- Reason: human feedback.
- Impact on other modules / phases: new `off()` and `watchOff()` in `ui`.

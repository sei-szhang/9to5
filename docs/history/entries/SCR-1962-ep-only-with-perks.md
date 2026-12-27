## SCR-1962: EP only where perks are enabled with it

- Date / milestone: 2026-12-26
- Status: implemented
- Spec sections affected: 04-world-format.md (Perks), 05-gameplay.md (EP bank)
- Change: a scenario whose Perks element does not have `enabled` true (or that has none) pays no EP:
  none from discovery, people, talks, tasks, epics, goals or the Reputation and ending bonuses, and
  no EP is shown or banked. No new setting; PP is unchanged.
- Reason: human's feedback: EP cannot be spent where there is no perk tree to customize.
- Impact on other modules / phases: test worlds without a Perks element no longer show EP.

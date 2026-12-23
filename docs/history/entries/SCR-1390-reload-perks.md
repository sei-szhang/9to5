## SCR-1390: A reloaded morning puts back what the perks hold

- Date / milestone: 2026-12-23 / perk feedback.
- Status: implemented.
- Spec sections affected: spec/05-gameplay.md §1.
- Change: returning to a morning from the Saves tab or a scorecard showed none of the start room's
  symbols, lost Insider's map, kept Hold the door's doors open and could leave Help recharging. Each
  is now as it was that morning. A day save keeps the held doors and the Help cooldown.
- Reason: human bug report.
- Impact on other modules / phases: `RunSave.doors`, `RunSnapshot.helpFullAt`.

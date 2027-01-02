## SCR-2591: Doors out of the building are for leaving work

- Date / milestone: 2027-01-01 wave, point 48
- Status: implemented
- Spec sections affected: docs 05 §6, 08
- Change: human decision. Doors to `outside` are locked until the day can be left early, then ask the same
  Leave Work question as the starting point. Declining keeps the player inside.
- Reason: a second, natural way to go home.
- Impact on other modules / phases: no data format change: any connection to `outside` is such a door, so blueprints
  need no update. Auto play still leaves from the starting point.

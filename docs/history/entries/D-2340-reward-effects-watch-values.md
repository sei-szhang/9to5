## D-2340: Reward effects watch the values, not the events

- Date: 2026-12-27.
- Decision: flights, shakes and the buzz come from comparing the HUD's numbers before and after, not from the run's reward events. Only the NPC's reaction uses events, since it needs to know who.
- Why: every source of points (now and later) is covered at once, and several events in one change make one effect. The numbers in the flight carry no text, so the notice stays the only wording.
- Consequence: a new day, the start popup and the day's results move nothing.

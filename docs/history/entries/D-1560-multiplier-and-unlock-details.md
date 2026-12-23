## D-1560: Details of ending multipliers and variant unlocks

- Multipliers are at least 1, so EP already banked at day ends never has to be taken back.
- The extra EP is kept per variant like the finish bonus (the most ever given), and the finish
  bonus is worked out from EP before multiplying.
- `requires` must name a variant listed earlier, which rules out cycles and a locked first variant.
- Weeks finished before this change are not counted as beaten: older progress does not say whether
  a week was passed.
- Test: Endings gained a locked second variant; the Full Scenario Test's Coordinator requires its
  Analyst, to sample both fields.

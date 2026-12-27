## SCR-2090: One hint cooldown in every scenario

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented.
- Spec sections affected: 04 (scenario fields), 05 §5.
- Change: a hint is ready again 4 in-game hours after it is used, in every scenario, and every
  morning. The scenario field `helpCooldownHours` (SCR-130) is removed; a scenarios file that still
  has it no longer loads. "Upgrade a copy" and `tools/upgrade-world.mjs` delete it. Perks that
  shorten or double up the cooldown are unchanged.
- Reason: the cooldown for a hint should be the same at every difficulty.
- Impact: difficulty now comes from goals, minimum Reputation, game difficulty, meetings and
  timers. Weeks that had 6 or 8 hours offer more hints. The simulated players take no hints without
  Mastermind, so the measured idle and pass numbers do not change.

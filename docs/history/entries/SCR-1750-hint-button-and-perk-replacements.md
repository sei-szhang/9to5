## SCR-1750: one hint button, 4 hour cooldowns and new perks

- Date / milestone: 2026-12-26, feedback batch 3.
- Status: implemented.
- Spec sections affected: 05 §2 (perks), §5 (hints), §14; 04 (`helpCooldownHours`); autoplay.
- Change: the base hint and teleport cooldown is 4 game hours. Five perks are replaced under their
  old ids (Errand Runner, Future Sight, Mastermind, Social Butterfly; Networker gains a teleport),
  Thick Skin moves to tier 2, and others are retuned as in 05 §2. Every help control is one
  lightbulb hint button. The character sheet drops the help status and shows Speed.
- Reason: human feedback.
- Impact on other modules / phases: no data format change. The maximum EP of a pool is 50 lower.

## SCR-2582: Rewards fly with reduced motion too

- Date: 2027-01-02.
- Status: implemented.
- Spec sections affected: 05 §10, 09 §2.
- Change: the dots that fly to the Reputation and social capital bars, the swell and the shake play
  also when the device asks for reduced motion.
- Reason: human feedback: on a phone only a border showed around the bars. That outline was the
  reduced motion rendering.
- Impact: `rewards/fly.ts`, `rewards/rewards.css`.

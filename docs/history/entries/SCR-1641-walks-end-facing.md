## SCR-1641: Walking up to something ends in front of it, facing it

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 08 (click to move), autoplay
- Change: every walk to an NPC, item, picture or computer (a click, the People panel, a map popup,
  auto play) ends about 0.9 m in front of it, or at its authored approach point, and the player
  turns to it on stopping. Using something already in reach turns to it too. Steering or another
  walk gives up the turn. Before, a walk to an NPC ended on them and only auto play turned.
- Reason: human.
- Impact: `GameSession.walkUpTo`, `stand-spot.ts`, the auto play body.

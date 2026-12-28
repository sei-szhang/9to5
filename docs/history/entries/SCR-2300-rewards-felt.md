## SCR-2300: Rewards are felt

- Date / milestone: 2026-12-27, approved polish list.
- Status: implemented-pending-spec
- Spec sections affected: 03 §6, 05 §10.
- Change: Points that rise fly to their bar at the top left and a bar that falls shakes; the NPC involved cheers or slumps, as a figure and a portrait; the phone buzzes where it can. New setting `game.vibrate`, on by default. Reduced motion keeps only an outline on the bar.
- Reason: human approved "rewards you can feel": points fly to their bar, the NPC reacts, phones buzz.
- Impact on other modules / phases: `src/game/rewards` (new), the interaction panel, `src/render` figures; settings gain one field with a default; no world format change. The notices are unchanged.

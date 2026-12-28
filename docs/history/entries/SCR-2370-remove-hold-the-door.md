## SCR-2370: Hold the Door is removed, and saves drop removed perks

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 05 §2 "Perks", 08 (doors), perks schema
- Change: the Hold the Door perk is gone, so doors close again once the player is away. Every world
  that offers all perks now holds 50 EP less (1100 → 1050). A saved pool gets back what was paid
  for a perk its world no longer sells (also unequipped), is then held to the new most, and is
  written back when the Play list shows it. A world file that still lists a retired perk loads
  without it.
- Reason: human feedback: many doors held open would cost performance.

## SCR-2050: Stair treads are drawn in stairwells only

- Date / milestone: 2026-12-27, The Millwheel Bakery
- Status: implemented
- Spec sections affected: blueprint spec (stairs connectors)
- Change: a stairs stop draws treads only when it lies in a space of type `stair`. A stop on a
  landing or in a room gets the up or down badge and keeps its floor free.
- Reason: treads fill the space they are in and are solid. On a round landing or in an open loft they
  blocked the doors. A world there places its own stair model.
- Impact: none on existing buildings, whose stops all lie in stairwells.

## SCR-1730: every part of a door moves with it

- Date / milestone: 2026-12-26, batch 1 bugs
- Status: implemented-pending-spec
- Spec sections affected: doc 07 (doors)
- Change: a door's leaf, knobs and glass are placed from one open amount per frame. Before, each part advanced the swing again, so knobs floated off moving doors or stayed in empty doorways, and window doors stopped short of shut.
- Reason: human feedback.
- Impact on other modules / phases: none.

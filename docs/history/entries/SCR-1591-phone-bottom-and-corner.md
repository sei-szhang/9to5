## SCR-1591: Bottom center, clock bar, camera buttons and tracker headings

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 07 (camera buttons), 09 (screen layout)
- Change: the prompt for what the player can do stands right above the clock bar as part of the
  bottom center, on every screen. On an upright phone the clock bar runs to the right edge, and ends
  short of a notice while one shows (without its percentage). The camera buttons are one row, and
  wrap only if they are wider than the minimap. The tracker names its two parts "Objectives" and
  "Tasks".
- Reason: human's phone feedback.
- Impact: Play screen styles and `Tracker.tsx`.

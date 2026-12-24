## SCR-1596: The upright phone's clock bar fills its row

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 09 (screen layout)
- Change: on an upright phone the clock bar ends one margin short of a notice beside it, and reaches
  the right edge whenever none stands in its row: closed, faded, hidden by an open window, or moved
  above. SCR-1591 kept it short while a hidden notice was in the page, and capped it on wide phones.
- Reason: human: the bar still stopped short.
- Impact: `notices.ts`.

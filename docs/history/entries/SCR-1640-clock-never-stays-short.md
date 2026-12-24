## SCR-1640: The upright phone's clock bar cannot stay short

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 09 (screen layout), no change to what it says
- Change: with no notice in the page a style rule gives the clock bar its whole row, over any
  measured width. The bottom row is also measured again once a second, for changes that nothing
  reports, such as a notice hidden or shown by an attribute.
- Reason: human saw the bar stay short once after a notice left. The cause was not found.
- Impact: `notices.ts`, `compact.css`.

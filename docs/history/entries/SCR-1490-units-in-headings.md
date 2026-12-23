## SCR-1490: Units are in the column heading

- Date: 2026-12-23
- Spec sections affected: doc 06 (Scenario Inspector, audio preview), doc 09 §3
- Change: tables name a column's unit once, in its heading: "Config Size (Lines)", "File Size (KB)".
  Each sound list is a table with "Length (s)" and "Size (KB)". Columns of numbers line up on the
  right. A table whose rows measure different things keeps the unit in the cell.
- Reason: human request.
- Impact on other modules / phases: none for data.

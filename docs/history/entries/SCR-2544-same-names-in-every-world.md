## SCR-2544: The same menu and app names in every world

- Date: 2027-01-02
- Status: implemented
- Spec sections affected: 04 starting point; 05 starting point; world schema.
- Change: the menu, the desktop apps and the computer desktop carry the same names in every world,
  those of Topple & Co. A world's `startingPoint` keeps only its `name` and `mark`; `desktop`,
  `apps` and `icons` are removed, and text tokens are `{station}`, `{Station}` and `{mark}`.
- Reason: human feedback. Custom names caused more confusion than they were worth.
- Impact: world files with the removed fields no longer load; the editor shows name and mark only.

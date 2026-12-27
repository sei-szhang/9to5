## SCR-1960: Upgrade a copy wherever an old blueprint is

- Date / milestone: 2026-12-26
- Status: implemented
- Spec sections affected: 06-screens-and-editor.md (World Editor)
- Change: a user world holding a version 2 blueprint offers **Upgrade a copy** also when it has no
  `.world` file, or one that does not name the blueprint. Only the blueprint is upgraded then; the
  copy gets a `.world` like any copy. The version message names the button.
- Reason: human saw the version message and no button.
- Impact on other modules / phases: none.

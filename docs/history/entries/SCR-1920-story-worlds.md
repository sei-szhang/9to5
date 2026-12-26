## SCR-1920: Themed worlds are now Story worlds

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec
- Spec sections affected: 01 (FR-PLY-02, FR-SCN-07), 04 (content folders), 06 (Source column)
- Change: the **Themed** world list and filter are **Story**, `content/themed/` is `content/story/`
  and `docs/world-designs/themed/` is `docs/world-designs/story/`. The folder alone says what a world
  is, so no world file stores it: world formats, ids and saved progress are unchanged, and no world
  needs upgrading.
- Reason: human asked, to keep world types apart from rendering styles.
- Impact on other modules / phases: branches that add a world or design under the old folders move it.

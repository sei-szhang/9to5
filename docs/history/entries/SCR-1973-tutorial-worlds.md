## SCR-1973: The Test worlds are Tutorial worlds

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: docs/spec/01-requirements.md (FR-PLY-02), 04-world-format.md (tutorial worlds)
- Change: the list filter **Test** is **Tutorial**, `content/test/` is `content/tutorial/`, and each
  small world `test-<feature>` is `tutorial-<feature>`, named "Tutorial: …". Full World Test keeps
  its name under the new filter. Records kept under the old ids no longer show.
- Reason: human asked.
- Impact on other modules / phases: links to `preset/test-*` no longer resolve.

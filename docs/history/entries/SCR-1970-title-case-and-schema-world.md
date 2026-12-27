## SCR-1970: Title-case task and epic names; no blueprint schema world

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: docs/spec/04-world-format.md (shipped worlds)
- Change: every task title and epic name of a shipped world is title case, and a test holds it. The
  "Blueprint Schema" world is no longer shipped or listed. The blueprint schema example stays in
  `docs/blueprint-spec/`, which Create from AI and the schema tests use.
- Reason: human feedback.
- Impact on other modules / phases: none.

## SCR-2420: a scenario may start social interaction on a later day

- Date / milestone: 2026-12-28, first outside playtest
- Status: implemented-pending-spec
- Spec sections affected: docs/spec/04-world-format.md (scenario fields)
- Change: scenarios file version 3 gains an optional `socialFrom` weekday. Before it no one asks a
  social question, the NPC panel has no "Get to know" choice and no circles, and an AI chat scores no
  social capital. Topple & Co.'s first scenario sets `tue`.
- Reason: a new player could not tell whether the social question was required, and it crowded out
  the first tasks.
- Impact: Monday asks for PP only there, and questions are counted per run, so later social goals are
  as reachable as before.

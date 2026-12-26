## SCR-1741: one question bank, shared Access, Schedule and Sounds, simple names

- Date / milestone: 2026-12-26, batch 2 world and blueprint formats
- Status: implemented
- Spec sections affected: doc 04, doc 05
- Change: every world JSON file has a `simplename` for its tab. A question bank replaces the social question bank and takes the work talk prompts from the dialogue bank. Access, Schedule and Sounds have one file per world, with a scenario's differences under `scenarios`. NPCs no longer set a face, and a person no longer sets social capital ranges; both follow Reputation and the personality type. Dependencies buttons show what an element uses and what uses it. A test checks every shipped JSON file against its schema.
- Reason: human feedback.
- Impact on other modules / phases: worlds made for the old formats must be converted.

## SCR-1740: blueprint version 3, labels and descriptions

- Date / milestone: 2026-12-26, batch 2 world and blueprint formats
- Status: implemented
- Spec sections affected: doc 04, blueprint-spec
- Change: floors and spaces have a `label` (required) and an optional `description` in place of `name`. Wall signs show the label large and the description small, corridors have no sign, and the elevator, stairs and map show the floor's label and description. Labels and names are in title case. A building may set the colors of its signs (`signColors`). `tools/upgrade-world.mjs` converts a version 2 blueprint or world once.
- Reason: human feedback.
- Impact on other modules / phases: every blueprint must be converted.

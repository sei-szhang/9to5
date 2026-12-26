## SCR-1831: The World Editor upgrades worlds of the older format

- Date / milestone: 2026-12-26, feedback round, World Editor
- Status: implemented
- Spec sections affected: 06 §5
- Change: a user world of the older format shows **Upgrade a copy** in the World Editor. It makes a
  new world named "... (upgraded)", with the records, and never writes to the original. The
  converter moved to `src/workweek/upgrade.ts`; `tools/upgrade-world.mjs` uses the same one.
- Reason: human's feedback, so worlds saved in a browser, or by someone without the tools, can be
  upgraded.
- Impact: none on formats. Changes older than blueprint version 2 are still not converted.

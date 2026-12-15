# content

Content packs (doc 13, doc 14, ADR-012): schema, loader, validator, selectors, conditions and
effects vocabulary. Area: **Simulation**.

- **Public API** (`index.ts`): pack schema (`schema/`), `validate` (reference, balance and
  vocabulary checks in `validate/`), `load`, condition evaluation, room and POI selectors, time
  helpers (`parseClock`, `isWorkday`).
- **Imports**: `core` only. DOM-free.
- **Owns**: the content pack format. Changes to it are SCRs.
- **Tests**: `npx vitest run --project unit src/content`; `npm run content:validate` checks
  `content/sample-engineering.9to5pack.json`.

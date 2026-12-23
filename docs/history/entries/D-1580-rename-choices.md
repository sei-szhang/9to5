## D-1580: choices made in the rename

- Date: 2026-12-23
- The word "world" already meant the built 3D office in the code. That type and its variables are now
  `office` (`src/workweek/office.ts`). The geometry module `src/world/` and the blueprint field
  `worldScale` keep their names, so blueprints are unchanged.
- "Variant" stays where it means something else: button styles, glTF material variants.
- Older entries in docs/history/ keep the words they were written with.

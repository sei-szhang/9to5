# Test fixtures

Synthetic data only: no real floor plan, room name or layout may ever be added.

The game no longer imports images. What is still used here is `truth/` (hand-made descriptions of two
invented floors), from which `npm run presets` (`tools/make-presets.mjs`) generates the test
buildings in `buildings/`, used by world and simulation tests. CI fails if they are out of date.
`source/`, `png/`, `suite/` and `suite-v2/` are left over from the removed image importer.

# Test fixtures

Synthetic data only: no real floor plan, room name or layout may ever be added.

`truth/` holds hand-made descriptions of two invented floors, from which `npm run presets`
(`tools/make-presets.mjs`) generates the test buildings in `buildings/`, used by world and simulation
tests. CI fails if they are out of date. `suite-v2/` is ChatGPT's set of synthetic floor plans with
their expected results, made for the image importer the game no longer has; nothing reads it.

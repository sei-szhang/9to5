# Work Week fixture and schemas

Load [content/preset/full-scenario-test/full-scenario-test.scnr](../../content/preset/full-scenario-test/full-scenario-test.scnr) as the entry to the synthetic office. In the app, use **Play → Work Week Demo** for the supplied synthetic scenario. The setup references floorplan v1 and the required gameplay files. The demo loads [building-finishes.json](../../content/preset/full-scenario-test/cfg/building-finishes.json) separately for appearance. Its [furnishing bank](../../content/preset/full-scenario-test/lib/furnishing-bank.json) references seven prebuilt GLBs in `example/furnishing-assets/`. The [layout](../../content/preset/full-scenario-test/cfg/furnishing-layout.json) demonstrates percentage placements, including two differently rotated instances of the same computer desk. Every GLB also includes the named palettes `warm` and `cool`. The default layout samples both, and [setup-furnishing-palettes.json](../../content/preset/full-scenario-test/full-scenario-test.scnr) uses the [alternate layout](../../content/preset/full-scenario-test/cfg/furnishing-layout-palettes.json), which swaps the palettes at the same positions. For the same room finishes, pass the same optional `building-finishes.json` when comparing the two setups. The original floorplan schema is in [floorplan-spec](../floorplan-spec/9to5-floorplan.v1.schema.json). The new [schemas](schemas) are Draft 2020-12. A puzzle file must satisfy both the common envelope and its game-type specialization.

## Walkthrough for implementation

- Start at either the West or East office. Use the authored computer, accept one of the three Monday morning offers and visit Devon or work through a desk activity. At 11:30 the follow-up puzzle arrives in Inbox. Its level differs from the morning puzzle.
- Find Devon and Mira in the team office at the east end of the corridor. A Monday response to Devon can reach either Tuesday Reputation gate. At low Reputation, Mira offers the notebook fetch. At high Reputation, Devon offers a seeded planning question.
- Visit the break room fountain or food counter to restore Sustenance. The restroom is at the southeast end. The conference room is at the southwest end.
- On Wednesday, resolve one of two possible meetings. The active invitation points to the chosen optional candidate. The primary Sprint Planning variant uses two ordered quiz tasks and is the late-cap test fixture.

## Verification

Run **python docs/workweek/tools/check_example.py** from the archive root. It requires Python 3.9+ and jsonschema. A custom setup path can be supplied as an argument. Add `--finishes path/to/building-finishes.json` to validate an independently supplied appearance file. The checker validates authored data, bundled GLB presence and headers, placement palette names, and fixture geometry. The production plan validator, collision, actual navigation and runtime flows are verified during app implementation.

Time and meter values here are initial test settings. The [gameplay guide](gameplay-design.md) defines behavior. The [content contract](content-formats.md) describes semantic checks that complement JSON Schema.

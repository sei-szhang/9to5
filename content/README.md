# content/

Everything the game can load. `content/` has one folder for each list filter in the app (Test, Premade, User), and each holds one
folder per scenario:

| Folder     | What it is                                                                                |
| ---------- | ----------------------------------------------------------------------------------------- |
| `test/`    | Scenarios that ship with the game to try and test features. Read-only in the app.         |
| `premade/` | Scenarios that ship with the game and are made to be played. Read-only in the app.        |
| `user/`    | Your own scenarios, one folder each (`content/user/my-office/`). Git ignores this folder. |

Shipped scenarios (`test/` and `premade/`) use synthetic data only. Both have the id
`preset/<name>`, so a scenario can move between the two without breaking its link or progress, and a
name may be used in only one of them.

Bundled into `9to5.html` at build time (`test/` and `premade/`):

| Test folder             | What it is                                                                        |
| ----------------------- | --------------------------------------------------------------------------------- |
| `full-scenario-test/`   | "Full Scenario Test": the synthetic scenario with Blueprint, Library, Manifest, GLBs and two variants (Alice, Bob) |
| `test-*/`               | "Test: …" scenarios, each showing one feature: minigames, social and reputation, meetings, access, epics, NPC behaviours, objectives, and places, going home and endings |
| `blueprint-schema/`    | "Blueprint Schema": the blueprint schema example (blueprint only; uses every kind and type the schema allows; copy of `docs/blueprint-spec/schema-example.json`) |

The Play and Scenario Inspector lists filter by All, Test, Premade and User, and start on Premade.
The folder decides which one a scenario is under; Premade is empty so far.

A **scenario** is one folder. It holds:

- `<folder>.scnr`: the package (format `9to5-scenario` version 3): metadata and the path of every file of the
  scenario, including `cfg/variants.json`. Every scenario has one; `docs/scenario-folders.md` describes it.
- The blueprint (`9to5-blueprint`) in `bp/blueprint.json`. A folder with only the `.scnr` and a blueprint is playable.
- `lib/`: the banks and `lib/assets/*.glb`, shared by every variant.
- `cfg/`: the Manifest, each variant's elements (setup v3, furnishing layout, player schedule, rules, finishes).

The Play screen and the Scenario Inspector show which of these elements each scenario has (this is
worked out from the files the `.scnr` names):

| Element           | Files (formats)                                                      |
| ----------------- | -------------------------------------------------------------------- |
| Blueprint        | the blueprint (`9to5-blueprint`)                                    |
| Furnishings       | furnishing bank and layout, plus `lib/assets/*.glb`                  |
| Finishes          | `building-finishes` and its decoration bank                          |
| People            | people bank (coworker placements are in `cfg/setup.json`)            |
| Dialogue          | dialogue bank                                                        |
| Tasks             | task bank                                                            |
| Schedule          | schedule bank and the player schedule                                |
| Rules             | gameplay rules                                                       |
| Quizzes & puzzles | trivia bank and puzzle banks                                         |

The formats are documented in `docs/workweek/content-formats.md`, the package in
`docs/scenario-folders.md`, and the JSON Schemas in `docs/workweek/schemas/` (setup version 3 is
`setup.v3.schema.json`). Use synthetic data only in committed folders.

## Refresh, save, import, delete

Your scenarios are not built into `9to5.html`. In Chrome or Edge, **Connect content/user folder**
(Play or Scenario Inspector) gives the game your `content/user/` folder: **Refresh** re-reads it, and
**Save**, **Create scenario**, **Import scenario** and **Delete** change files there. The browser
remembers the folder; after a reload it may ask once more (**Reconnect**). Without a connected
folder (other browsers, or the GitHub-hosted page) your scenarios are kept in this browser and
**Export zip** downloads one. The line under Refresh says which is in use. No local server is
needed (the old `npm run serve` scenario API is gone).

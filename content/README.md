# content/

Everything the game can load. `content/` has one folder for each list filter in the app (Test, Themed, Challenge, User), and each holds one
folder per world:

| Folder     | What it is                                                                                |
| ---------- | ----------------------------------------------------------------------------------------- |
| `test/`    | Worlds that ship with the game to try and test features. Read-only in the app.         |
| `themed/` | Worlds that ship with the game and are made to be played. Read-only in the app.        |
| `challenge/` | Worlds made as a pure test of skill or knowledge, not set up like a real office. None yet. Read-only in the app. |
| `user/`    | Your own worlds, one folder each (`content/user/my-office/`). Git ignores this folder. |

Shipped worlds (`test/`, `themed/` and `challenge/`) use synthetic data only. Both have the id
`preset/<name>`, so a world can move between them without breaking its link or progress, and a
name may be used in only one of them.

Bundled into `9to5.html` at build time (`test/` and `themed/`):

| Test folder             | What it is                                                                        |
| ----------------------- | --------------------------------------------------------------------------------- |
| `full-world-test/`   | "Full World Test": the synthetic world with Blueprint, Library, Manifest, GLBs and two scenarios (Alice, Bob) |
| `test-*/` | "Test: …" worlds, each holding only what one feature needs, all of it reachable from the first morning |
| `blueprint-schema/`    | "Blueprint Schema": the blueprint schema example (blueprint only; uses every kind and type the schema allows; copy of `docs/blueprint-spec/schema-example.json`) |

The Play and World Inspector lists filter by All, Test, Themed, Challenge and User, and start on Themed.
The folder decides which one a world is under.

A **world** is one folder. It holds:

- `<folder>.world`: the package (format `9to5-world` version 3): metadata and the path of every file of the
  world, including `cfg/scenarios.json`. Every world has one; `docs/spec/04-world-format.md` describes it.
- The blueprint (`9to5-blueprint`) in `bp/blueprint.json`. A folder with only the `.world` and a blueprint is playable.
- `lib/`: the banks and `lib/assets/*.glb`, shared by every scenario.
- `cfg/`: the Manifest, each scenario's elements (setup v3, furnishing layout, player schedule, rules, finishes).

The Play screen and the World Inspector show which of these elements each world has (this is
worked out from the files the `.world` names):

| Element           | Files (formats)                                                      |
| ----------------- | -------------------------------------------------------------------- |
| Blueprint        | the blueprint (`9to5-blueprint`)                                    |
| Furnishings       | furnishing bank and layout, plus `lib/assets/*.glb`                  |
| Finishes          | `building-finishes` and its decoration bank                          |
| People            | people bank (colleague placements are in `cfg/setup.json`)            |
| Dialogue          | dialogue bank                                                        |
| Tasks             | task bank                                                            |
| Schedule          | schedule bank and the player schedule                                |
| Rules             | gameplay rules                                                       |
| Quizzes & puzzles | trivia bank and puzzle banks                                         |

The formats are documented in `docs/spec/04-world-format.md` and the JSON Schemas in `docs/schemas/`
(setup version 3 is `setup.v3.schema.json`). Use synthetic data only in committed folders.

## Refresh, save, import, delete

Your worlds are not built into `9to5.html`. In Chrome or Edge, **Connect content/user folder**
(Play or World Inspector) gives the game your `content/user/` folder: **Refresh** re-reads it, and
**Save**, **Create world**, **Import world** and **Delete** change files there. The browser
remembers the folder; after a reload it may ask once more (**Reconnect**). Without a connected
folder (other browsers, or the GitHub-hosted page) your worlds are kept in this browser and
**Export zip** downloads one. The line under Refresh says which is in use.

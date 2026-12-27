# content/

Everything the game can load. `content/` has one folder for each list filter in the app (Tutorial, Story, Challenge, User), and each holds one
folder per world:

| Folder     | What it is                                                                                |
| ---------- | ----------------------------------------------------------------------------------------- |
| `tutorial/` | Worlds that ship with the game to teach and test features. Read-only in the app. |
| `story/` | Worlds that ship with the game and are made to be played. Read-only in the app.        |
| `challenge/` | Worlds made as a pure test of skill or knowledge, not set up like a real office. Read-only in the app. |
| `user/`    | Your own worlds, one folder each (`content/user/my-office/`). Git ignores this folder. |

Shipped worlds (`tutorial/`, `story/` and `challenge/`) use synthetic data only. All have the id
`preset/<name>`, so a world can move between them without breaking its link or progress, and a
name may be used in only one of them.

All three are bundled into `9to5.html` at build time. `story/` lists its worlds in its own
README, `challenge/` holds trivia worlds, and `tutorial/` holds:

| Tutorial folder         | What it is                                                                        |
| ----------------------- | --------------------------------------------------------------------------------- |
| `full-world-test/`   | "Full World Test": the synthetic world with Blueprint, Library, Manifest, GLBs and two scenarios (Alice, Bob) |
| `tutorial-*/` | "Tutorial: …" worlds, each teaching one mechanic in one day with one simple objective |

The Play and World Inspector lists filter by All, Tutorial, Story, Challenge and User, and start on Story.
The folder decides which one a world is under.

A **world** is one folder. It holds:

- `<folder>.world`: the package (format `9to5-world` version 3): metadata and the path of every file of the
  world, including `cfg/scenarios.json`. Every world has one; `docs/spec/04-world-format.md` describes it.
- The blueprint (`9to5-blueprint`) in `bp/blueprint.json`. A folder with only the `.world` and a blueprint is playable.
- `lib/`: the banks, shared by every scenario, and the world's own models (`lib/assets/*.glb`) and songs
  (`lib/audio/`). Everyday furniture and sounds come from the game's base library and are not copied
  into a world (`src/game/props/`, `src/game/sound/builtin/`).
- `cfg/`: the Manifest, each scenario's elements (setup v3, furnishing layout, player schedule, rules, finishes).

The Play screen and the World Inspector show which of these elements each world has (this is
worked out from the files the `.world` names):

| Element           | Files (formats)                                                      |
| ----------------- | -------------------------------------------------------------------- |
| Blueprint        | the blueprint (`9to5-blueprint`)                                    |
| Furnishings       | furnishing bank and layout, plus `lib/assets/*.glb`                  |
| Finishes          | `building-finishes` and its decoration bank                          |
| People            | people bank (NPC placements are in `cfg/setup.json`)            |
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

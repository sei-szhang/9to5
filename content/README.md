# content/

Everything the game can load. `content/` has exactly two folders, and each holds one folder per
scenario:

| Folder      | What it is                                                                                            |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| `preset/`   | Scenarios that ship with the game. Read-only in the app. Synthetic data only.                         |
| `user/`     | Your own scenarios, one folder each (`content/user/my-office/`). Git ignores this folder.             |

Bundled into `9to5.html` at build time:

| Preset folder           | What it is                                                                        |
| ----------------------- | --------------------------------------------------------------------------------- |
| `work-week-demo/`       | "Full Scenario Test": the synthetic scenario with floor plan, setup, banks, layout, finishes, GLBs    |
| `schema-example/`       | "Floor Spec Schema": the floorplan spec schema example (floor plan only; uses every kind and type the schema allows; copy of `docs/floorplan-spec/schema-example.json`) |

A **scenario** is one folder. It holds:

- `scenario.json`: the metadata file (format `9to5-scenario`, below). Every scenario has one.
- `setup.json` (format `9to5-setup`): names the files that make the scenario up. A folder with only
  a floor plan (`9to5-floorplan`) is still playable.
- The spec files and `furnishing-assets/*.glb`. Files sit directly in the scenario folder.

The Play screen and the Scenario Editor show which of these elements each scenario has (this is
worked out from the files, never written in `scenario.json`):

| Element           | Files (formats)                                                      |
| ----------------- | -------------------------------------------------------------------- |
| Floor plan        | the floorplan spec (`9to5-floorplan`), or a preset's `building.json`  |
| Furnishings       | furnishing bank and layout, plus `furnishing-assets/*.glb`           |
| Finishes          | `building-finishes` and its decoration bank                          |
| People            | people bank (coworker placements are in `setup.json`)                |
| Dialogue          | dialogue bank                                                        |
| Tasks             | task bank                                                            |
| Schedule          | schedule bank and the player schedule                                |
| Rules             | gameplay rules                                                       |
| Quizzes & puzzles | trivia bank and puzzle banks                                         |

The formats are documented in `docs/workweek/content-formats.md`, the metadata file in
`docs/scenario-folders.md`, and the JSON Schemas in `docs/workweek/schemas/`. Check a scenario with
`python3 docs/workweek/tools/check_example.py content/preset/<folder>/setup.json`. Use synthetic
data only in committed folders.

## Refresh, save, import, delete

A built `9to5.html` embeds `content/` at build time, so a new folder in `content/user/` shows up
after `npm run build`. Scenario files need no rebuild if the page comes from a local server: run
`npm run dev` (hot reload of the code too) or `npm run serve` (the built file) and open the page it
prints. **Refresh** then re-reads `content/user/`, **Save**, **Create scenario** and **Import
scenario folder** write there, and **Delete** removes a user scenario's whole folder. Opening
`9to5.html` straight from disk has no server (Refresh says so): Save, Create and Import then keep
the scenario in this browser, Export zip downloads it, and Delete hides a scenario built into the
file.

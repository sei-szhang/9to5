# Scenario folders and `scenario.json`

This page is for people and for any AI asked to write or package a 9to5 scenario.

## Layout

```
content/
  preset/<name>/   scenarios that ship with the game (read-only in the app)
  user/<name>/     your own scenarios (git-ignored)
```

`content/` holds only those two folders, and each holds nothing but scenario folders. A scenario
folder contains the spec files directly (no sub-folders except `furnishing-assets/` for GLBs):

```
content/user/my-office/
  scenario.json            metadata (this page)
  setup.json               9to5-setup: names the other files (optional for a floor-plan-only scenario)
  floorplan.json           the floorplan spec (any file name; found by its format)
  furnishing-bank.json ... the Work Week spec files (docs/workweek/content-formats.md)
  furnishing-assets/*.glb
```

A scenario with only a floor plan and `scenario.json` is playable. Preset building scenarios hold a
generated `building.json` instead of a floorplan spec.

## `scenario.json`

Format `9to5-scenario`, version 1. It says who made the scenario and where it came from. It holds
**nothing that the files already say**: floors, rooms, elements, people and task counts are worked
out from the contents.

| Field         | Required | Meaning                                                                  |
| ------------- | -------- | ------------------------------------------------------------------------ |
| `format`      | yes      | `"9to5-scenario"`                                                         |
| `version`     | yes      | `1`                                                                       |
| `name`        | yes      | Title shown in the lists                                                  |
| `description` | no       | One or two sentences                                                      |
| `author`      | no       | Person, team or tool that made it                                         |
| `source`      | no       | Where the content came from (hand-written, AI and prompt, generator, ...) |
| `created`     | no       | `YYYY-MM-DD`                                                              |
| `modified`    | no       | `YYYY-MM-DD`                                                              |

```json
{
  "format": "9to5-scenario",
  "version": 1,
  "name": "My Office",
  "description": "Our second floor, with the kitchen and two meeting rooms.",
  "author": "Alex",
  "source": "Floor plan written by an AI from a PDF, then corrected by hand.",
  "created": "2026-12-19",
  "modified": "2026-12-19"
}
```

A missing file is allowed (the folder name becomes the title); a wrong one is reported in the
Scenario Viewer's Info tab. The code is `src/app/scenarios/meta.ts`.

## For an AI writing a scenario

1. Make one folder named in lower-case words with dashes (`my-office`).
2. Write the floorplan spec by `docs/floorplan-spec/authoring-handoff.md`, and the other spec files
   by `docs/workweek/authoring-guide.md`.
3. Write `scenario.json` as above. Do not copy counts or element lists into it.
4. Return the folder as separate files with their names, so they can be saved side by side.

## Using a scenario

- **Play** lists every scenario; presets are read-only; yours can be deleted (Delete).
- **Scenario Editor → Inspect** opens the Scenario Viewer: an Info tab, a Floor Spec tab (with the
  floor-plan guide) and one tab per element. Quizzes and puzzles have a nested tab per file. Edit a
  JSON in place and press **Save scenario (zip)** to download the whole folder; unzip it into
  `content/user/` and Refresh.
- **Refresh**, **Open scenarios folder** and **Delete** are described in `content/README.md`.

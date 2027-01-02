# Visual editors for worlds: proposal

- **Status:** approved by human on 2027-01-01, and built one editor at a time, each reviewed before
  the next starts. The order is the simplest first, not the order below, and every editor has a
  read-only and an edit mode. Built: **Decor** (SCR-2600). Characters and People had theirs before
  (see [Screens and editor](../spec/06-screens-and-editor.md#5-world-editor)).
- **Request:** read-only viewers first ([issue #152](https://github.com/sei-szhang/9to5/issues/152),
  now closed; the work is in the project's tracker). Options A below match it.
- **Names:** written with today's names (world, scenario, NPC). Counts of elements and efforts are
  from the day it was written and are relative sizes from reading the code, not tested estimates.

Build one shared map view first, then drag and drop for Furnishings, then the full 3D editor.

**Contents:** [Suggested order](#suggested-order) · [Shared pieces](#shared-pieces) ·
[Furnishings](#furnishings) · [Other elements on the map](#other-elements-on-the-map) ·
[Elements in time](#elements-in-time) · [Content banks and settings](#content-banks-and-settings)

## Suggested order

Value means time saved and mistakes avoided for someone making a world. Effort: **S** one screen
from parts that exist, **M** a new screen with little new logic, **L** a new way of drawing or
interacting, **XL** several L pieces.

| Step | What you get                                                                                | Effort | Why here                                                                       |
| ---- | ------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------ |
| 1    | **Map view:** furniture, NPCs, collectibles and pictures on the floor plan, problems in red | M      | Hand-typed coordinates become visible. Every later map editor builds on it.    |
| 2    | **Week view:** emails, meetings, offers and NPC days on a Monday to Friday grid             | M      | The hardest thing to check in JSON, since it spans four files.                 |
| 3    | **Drag and drop on the map** for Furnishings, then NPCs and Collectibles                    | L      | The biggest saving: a story world has a couple of hundred placements.          |
| 4    | **Quick wins:** Finishes and Decor swatches, Access timeline, Trivia and Social cards       | S each | Cheap, and can fill gaps between bigger steps.                                 |
| 5    | **Story views:** task chains and dialogue                                                   | M to L | Finds dead ends and missing lines.                                             |
| 6    | **3D furnishing editor**                                                                    | XL     | The best showcase. It reuses the editing rules of step 3, so those come first. |
| 7    | The rest: Endings, Rules, Scenarios, Sounds, Package                                        | S to M | Small or rarely edited files.                                                  |

If the 3D editor matters more as a showcase than as a time saver, its look-only first stage can
move up to step 2.

## Shared pieces

| Piece                           | What it does                                                                             | Starts from                                    | Used by                                                             |
| ------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------- |
| **Map layer**                   | A floor plan with things drawn on it: rotate, pan, zoom, floor up and down, click a room | The Blueprint View tab (drag, wheel, pinch)    | Furnishings, NPCs, Collectibles, Pictures, Access, Finishes, Sounds |
| **Room or spot picker**         | Tap a room, or a point in it, to fill a field                                            | The map layer and the Blueprint Test room list | Start room, walking routes, task places, collectibles               |
| **Week grid**                   | Five days by time of day, with a day filter                                              | New                                            | Schedule, Events, NPC offers, Access unlock times, objectives       |
| **Reference chips and pickers** | An id shown as a name or picture, click to go there, choose from a list                  | The Dependencies buttons                       | Every editor                                                        |
| **Live problems**               | The checks that saving runs, shown on the item itself                                    | The world checks                               | Every editor                                                        |
| **Undo and redo**               | Step back after a wrong drag                                                             | New (there is only Discard)                    | Every editor                                                        |

Renaming an id updates every file that uses it. That belongs in the reference piece, so furniture,
tasks and rooms get it as people do.

## Furnishings

The file is a list of placements: which model, which room, a point in meters and an angle. Editing
means typing those numbers and saving to learn whether they fit. These are stages, each building on
the one before; C can ship in two steps, looking first and editing second.

| Stage                       | What you can do                                                             | Effort |
| --------------------------- | --------------------------------------------------------------------------- | ------ |
| **A. Flat map**             | See footprints by floor and day, problems in red, click to jump to the JSON | M      |
| **B. Drag on the flat map** | Drag, turn, add from the model list, duplicate, delete, undo                | L      |
| **C. Full 3D**              | The same edits in the game's own 3D view, with walls, finishes and pictures | XL     |

### Editor controls

For B and C. The editor is its own screen, with no player and no game interface. Everything stands
still.

| Control      | How it works                                                                   |
| ------------ | ------------------------------------------------------------------------------ |
| Camera       | Rotate, pan and zoom freely                                                    |
| Floors       | Up and down buttons                                                            |
| Rooms        | Click a room to see and edit what is in it: furniture, colors and pictures     |
| Snap or free | A switch between a 25 cm grid and free placement                               |
| Rotate       | 90° steps                                                                      |
| Resize       | Bigger or smaller, keeping proportions, with the file format's size multiplier |

### How the hard parts of C would work

| Topic                | Approach                                                                                       | Challenge                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Placing and turning  | Drag along the floor, on the grid or free; buttons or keys turn and resize                     | Dragging must not fight with turning the camera: select first, then drag                             |
| Walls and doors      | The outline turns red for: outside the room, overlapping a solid item, within 0.75 m of a door | The game reports problems and never moves things. The editor does the same, and Save keeps refusing. |
| Paths                | On drop, check that every computer and pickup can still be reached                             | The full walking check is slower, so it runs after the drop                                          |
| Several floors       | One floor at a time with floor tabs; a menu moves an item to another floor                     | Stairs and elevators need their space kept clear and visible                                         |
| Days                 | A day picker hides items that are not there; others are badged with their days                 | Only non-solid, unused items may have days, so a grayed control says why                             |
| Things in use        | "Used by" lists tasks, games and start computers                                               | Deleting or renaming must update or warn about those files                                           |
| Positions by percent | A percent placement stays percent when dragged                                                 | Easy to lose by writing meters back                                                                  |
| World scale          | Edit in plan meters, draw and check in game meters                                             | A scaled building keeps furniture at real size, so a gap on the plan can differ in play              |
| Tablet               | One finger drags the selected item, two pan, zoom and rotate; buttons turn and resize          | 70 items a floor: shadows off and redraw only on change                                              |
| Phone                | Look, and nudge the selected item with arrow buttons in top view                               | Too small for a model shelf and an inspector side by side                                            |

### What can be reused

- **From the game:** the 3D renderer and the layout checks for fit, overlap, doors and approach
  points.
- **From the Blueprint tab:** pan, pinch and click-a-room for the flat map.
- **From the Objects preview:** the model viewer, turned into thumbnails for a shelf.
- **New:** a camera and controls with no player, knowing which item was clicked, moving one item
  without redrawing the floor, and undo.

## Other elements on the map

| Element      | Options and effort                                                                                                                    | Main challenge                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| NPCs         | A: pins with name and personality (S after the map). B: drag them, draw walking routes, edit the week's offers (L).                   | One file holds places, offers, routes and object games, and points into four others |
| Access       | A: locks on the map (S). B: day and time slider, click a door to set it (M). C: which rooms can be reached each hour (M).             | Doors opened by tasks or dialogue have no fixed time                                |
| Finishes     | A: rooms painted with their colors (S). B: pick a preset and tap rooms; place windows (M). C: the same in 3D (M after the 3D editor). | Windows sit on an outside wall, clear of doors and corners                          |
| Pictures     | A: markers on the map (S). B: a straight-on view of each wall, drag along it (L). C: hang them in 3D (M after the 3D editor).         | Wall pictures need a side view                                                      |
| Collectibles | A: pins by set with their card (S). B: drag to place, pick the picture (M). C: show whether each can be reached (M).                  | An item must be close enough to walk up to                                          |
| Sounds       | A: music per floor and a list of events, each with a play button (S). B: pick clips by ear (M).                                       | Missing clips are allowed, so show what falls back to a built-in sound              |

## Elements in time

These are spread over several files, so one shared week grid helps most.

| Element   | Options and effort                                                                                                                           | Main challenge                                                     |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Schedule  | A: week grid, read only (M). B: drag entries between days and times (L).                                                                     | Meetings are drawn from candidates, so show them as "one of these" |
| Events    | A: emails as in the game inbox, meetings as agenda cards (S). B: edit in place (M).                                                          | Meetings contain ordered tasks                                     |
| Scenarios | A: one card each with start room, goals and files (S). B: form with pickers (M). C: rehearse the week and show if each goal can be met (L).  | "Can it be won?" depends on choices and random draws               |
| Endings   | A: headlines and lines in order with conditions in words (S). B: condition builder (M). C: set a pretend week result and see the ending (M). | The first matching headline wins, so unreachable ones get flagged  |

## Content banks and settings

| Element  | Options and effort                                                                                                                                                       | Main challenge                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| Tasks    | A: cards with type, reward and where offered (M). B: chain graph, dead ends flagged (M). C: edit by drawing links (L).                                                   | Many activity types, each with its own fields                   |
| Dialogue | A: chat bubbles by person or personality, missing lines flagged (M). B: edit in place with the length limit shown (M). C: conversation tree with rewards per answer (L). | Lines belong to a person or a type, and one overrides the other |
| Trivia   | A: question cards with the answer marked, filter by category (S). B: edit them (M). C: coverage chart by difficulty (S).                                                 | Little risk, a good first quick win                             |
| Social   | A: cards with three answers and how each lands (S). B: edit and see the odds (M).                                                                                        | The odds depend on the NPC's type                               |
| Objects  | A: a gallery with thumbnail, size and whether solid (M). B: edit size and standing spot on a top view (M). C: shape simple models from blocks (XL).                      | The size in the list must match the model file                  |
| Decor    | A: color swatches on a sample room (S). B: color pickers (S).                                                                                                            | Little risk                                                     |
| Rules    | A: form with plain labels and sliders (S). B: show what a sample day would earn (M).                                                                                     | Numbers only mean something next to the tasks                   |
| Package  | A: file checklist and world card (S). B: add, remove and rename files (M).                                                                                               | Renaming changes paths in other files                           |
| Perks    | A: grid by theme and tier with prices (S). B: tick which a scenario offers (M).                                                                                          | None noted                                                      |

Built-in worlds are read-only, so one is copied before editing.

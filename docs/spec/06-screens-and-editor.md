# 06 — Screens and World Editor

The non-play screens. Their look is in doc 09; the Play screen's HUD and windows are in doc 09 §4.

**Contents:** [1. Main menu, About, Manual](#1-main-menu-about-manual) ·
[2. Settings](#2-settings) · [3. Play lobby](#3-play-lobby) ·
[4. Editor (the list of worlds)](#4-editor-the-list-of-worlds) ·
[5. World Editor](#5-world-editor) · [6. Create from AI](#6-create-from-ai)

## 1. Main menu, About, Manual

Opening the game at the main menu first shows a welcome screen: the name over a picture of the Topple
& Co. team. Any click, tap or key goes on, which also lets the music start. A link to any other screen
skips it, and it does not return during the visit (SCR-1380).

The menu lists Play, Editor, Studio, Manual, Settings and About, each with a one-line
description, and the repository link with a QR code drawn in the page. About: version, build hash
and time, capability list, diagnostics, log, and a **Credits** button. It opens a dialog where the
credits scroll by themselves, as a game's do (SCR-2160): roles, then every song with its maker (the
menu's and each world's), voices, fonts and libraries. Holding it stops the roll, it can be scrolled
by hand, and with reduced motion it stands still.

**Studio** (`#/studio`, SCR-2611): every world's own music and sounds under the world's name (test
worlds last), then the built-in music, effects and greetings and the game's own sounds. Each row
gives the world it is from, its maker and where the world plays it. **All**, **Music**, **Effects**,
**Greetings**, a world picker (with **Built in**) and a search field cut the list down; the count
shows what is left. The player is the World Editor's Audio preview player, and no file or setting is
named. A world's sound has **Inspect** (or **Edit**, for your own), which opens that world on
Library → Audio → Preview. A sound file is loaded only when it is played; the hosted version lists
the shipped worlds' sounds without downloading a world. The menu music waits and its player is
hidden, as on the Audio preview.

The Manual: `manual/user-manual.md` by chapter with
contents, search, previous/next; comments such as `<!-- help:tasks -->` and `<!-- controls -->`
pull in the in-game Help! pages and the controls table so text is written once. It is a short
player's guide in the style of a video game manual: what a player needs in order to play, with no
list of worlds or other content.

**Controls are written for the player's own device only** (SCR-2440), in the first-play picture,
Help!, the Manual and Settings → Controls: a phone or tablet (the main pointer is a finger) reads of
taps, pinches and the joystick, a PC of the mouse and keys. In the Manual's source
`<!--pc-->…<!--/pc-->` and `<!--phone-->…<!--/phone-->` mark what only one reads, and "click or tap"
becomes the fitting word. `manual/world-making.md` holds the pages for world makers and is
not shown in the app. Diagrams are Mermaid sources committed as SVG.

Every screen but a run plays the built-in tracks, with a small player at the bottom center: previous, play or
pause, next, repeat, shuffle and mute, the title and maker, and a line that fills as the song plays
(no times, no dragging). It covers none of the main menu: the menu closes up on a short window, and on a
shorter one, a phone or a touch screen the player sits in the page.

## 2. Settings

Buttons at the foot of any dialog stay in view while the rest scrolls. Edits are a draft until **Save settings**; **Discard changes** and a confirmed **Restore defaults**
(open tab). The running game shows the draft's display settings at once; closing the dialog without
saving goes back to the saved ones. Tabs, in order: **Saves** and **Controls** (in a run; Controls shows the device's first-play controls picture above its list of controls),
**Display** (quality with a line describing each preset, style **Default**, which is each world's own, or one of eight, low walls, camera turn speed,
frame rate limit Off, 60, 30 or Auto, performance stats), **UI** (in a run only: the master UI scale and one per area of the screen), **Audio** (mute and volumes), **LLM API** (endpoint, key masked, model dropdown from
**Get models** or typed, timeout, enable, Test connection), **Game** (game speed slider with
five steps from Very slow to Very fast, default Normal, **Show in-game help**, and **Vibrate on rewards** where the device can), **Log** (in a run; level filter, Copy, Export) and
**Data** (main menu only; stored categories with per-kind and full reset, each a hold button, doc
09. **Reset everything** empties all that the browser keeps for the game, whatever its name, forgets
the folder grant and loads the game again from the welcome screen, as on a first run: the controls
picture shows again and every world is New; SCR-2441). The first tab opens. The in-run dialog (G) shows the world's name under its title (the full map
shows the building's, and has a legend of its symbols under it) and keeps its top in one
place while the tabs change its height.

## 3. Play lobby

Requirements FR-PLY-01–05. The start popup has a small character picker across the
top, a divider, then the scenarios at the left and
the selected scenario at the right (stacked on phones), showing what the two start with together (totals only, never the
character's adjustments). Character portraits are drawn in the style the world would be played in. An **About** button beside the scenario's name opens a popup with its Background, Your goal and Who you are. A chosen character
is pictured beside "Random scenario"; "?" stands only for both left to chance. "Random" (character) and "Random scenario" show only when there is more than one to pick from; a locked scenario does not count. A lone character or open scenario is already chosen.
Starting Reputation and all four social capitals are drawn as the bars of the character sheet.
Daily objectives have one tab per day, the first day open, as bars from the character's start.
The character sheet and the windows of a run are in doc 05.

Story worlds are listed from the lowest total difficulty to the highest (the scenarios' ratings
added up, easy 1 to extreme 4), here and in the Editor's list; ties go by name. In the lobby the first of
them, the easiest, shows **Start here!** beside its name, and each shows the name of the style it is
made in (Lifelike when it names none), before any New or Updated mark. **Played** is the real time spent in the world's runs, all scenarios together,
as `5h39m` (`39m` under an hour, "–" before any). It counts while a run is on screen, menus and
pauses included, and not while the tab is hidden.

The table is **Simple** (Play, world, Played, Completion, EP, Perks, Network, Collectibles; the last
two count what has been collected and open it, [05 §12](05-gameplay.md#12-collectibles-and-discovery)) or **Detailed** (source,
storage, floors, days and the world's parts as well); it opens Simple. **Play** is the first column,
beside the world's name and description (on a phone too), and it, **Random play** (at the far right above the table) and **Start as** are green.
Each picker has a Random choice; Random play opens with both on Random. The button reads **Start as
<character>**. The **Completion** column is the world's share of its max PP
([05 §2](05-gameplay.md)) as a bold percent. In the start popup, a played scenario shows its best
PP and its percent, never the max; the info button (hover or tap) lists the furthest day, the date,
the character and the perks, leaving out what an older save lacks. **EP** has its own column, a bold number.
**Source** is Tutorial, Story, Challenge or User. While the list shows a user world, a **Storage** column says
**Local file** or **Browser cache**. There is no text above the table. A row has no Edit button. The filter is shared with the Editor's list and is kept
while the page is open, so moving between the two, or back from a world, keeps it. **Perks** has a **Customize**
button for a world with perks (else "–"), with a red **!** after its text while the banked EP can
enable a perk there and then (earlier tiers included) and a tier has no perk equipped. It opens the
perk screen. Until the world has earned any EP (unspent or spent on perks), **Customize** is grayed
and a press says "Earn some EP by playing!" (SCR-2442). The top line reads
**EP: N / M** (unspent, and the price of every offered perk), with **+ All** (only when the unspent
EP covers every disabled perk), **- All** (disable every perk) and **?** (a help page on how
perks work, short enough not to scroll). The tree has tiers as columns, headed by the tier's price,
and themes as rows (on an upright phone a theme's tiers stack, each row labeled with its tier and
price). Each perk is a large icon with its name below; what it does pops up beside the icon while a
mouse or the keyboard is on it, or once tapped, and goes on leaving, on a press elsewhere, on scrolling
or on Esc (which closes only the popup). The popup is not a dialog and stays on screen. Left of the
icon are one button, **+** (enable) on a disabled perk and **−** (disable) on an enabled one, and
under it a checkbox that equips an enabled perk and unequips the others of its tier.
Disabled perks are grayed out; an equipped one has a green border. The character sheet's Perks tab
shows the same tree and widens the sheet to the popup's width, so a tier's perks share a line. The start popup has no tree: at
the top right, beside the characters (which scroll sideways when there are many), it shows the three
equipped perks, one place per tier, empty places dashed; pointing at or pressing one tells what it
does. Progress is wiped only in Settings > Data. In a run, perks add **Teleport** buttons to the map's popups, **Go here** to the Directory, a
Collectible star to the map and its legend, and a second color to a minigame's time bar (doc 05 §2).

## 4. Editor (the list of worlds)

The same table, always detailed and without Play's columns, with **Config Size (Lines)** (all JSON files, as the editor
shows them) and **File Size (KB)** (every file in the folder, whatever its kind), and the Blueprint column
shows the building's name (✓ when it gives none). Each row has
**Inspect** (**Edit** for a user world), **Copy** and, for user worlds, **Delete** (a hold button, doc 09). **Copy** makes a user
world with all the files and a name no other has ("Office (copy)", "Office (copy 2)"), and
switches the filter to User. Above the table: **Create world** (a `.world` and a small valid
blueprint), **Switch to Play** (the Play lobby, on the same filter) and **Help** (the
same popup as the editor's). There is no text above them. There is no import: a folder put into `content/user/` is listed. Both
screens show where worlds are saved, with the connect, reconnect or change folder button, at the
right of the page header. While they are saved to a folder, **Refresh** stands beside it and reads
the folder again without a status line; saving in the browser has no Refresh. An empty list says so; an empty Story list points to Tutorial.

A user world behaves the same whether it is a local file or in the browser cache. It stays where
it is until moved: after a folder is connected, reconnected or changed, the game asks whether to move
the browser ones, and each of them also has **Move to folder**. A move writes a new folder (never an
existing one), reads it back, then removes the browser copy, taking the records along. Floor plans that
older versions listed on their own become user worlds once, unless a world already holds the
same plan. **Test in Play** adds nothing to the lists. Such a run has no
scenario: "World Tester" shows under "You". It plays
the raw blueprint, which the Test tab says in one line; on its map every floor and room is shown and
each room offers **Teleport**, with no perk or wait. **Play** in the editor's header uses all configs.

## 5. World Editor

- An opened world's page is titled **World Editor** for a user world and **World Inspector** for a
  built-in one, which is read-only. The top bar's back button returns to the list. Under the world's name the header says whether it
  is a Tutorial, Story, Challenge or User world.
- Header: **Play** (green, off while anything is unsaved; leaving that run returns to the editor's
  Blueprint **Test** tab), **Export zip** (built-in worlds are read-only) and **Help**: searchable
  sections beside the one shown, with the world map diagram and, under "Working with files", the
  file list. At the right of the page header, a world kept in a folder has **Refresh** (rereads;
  files edited both here and on disk open a keep/use/cancel dialog; files deleted on disk stay as
  unsaved).
- **Discard changes** is held for one second, everywhere in the editor. **Create from AI** is off,
  for the world and for each element, while anything is unsaved, since it includes the current
  content.
- The editor adds no files. Models, pictures and sounds are put in the world folder on disk, and a
  world that names a missing one cannot be saved or played.
- A user world of the older format (blueprint version 2 and the files that went with it) says so
  under the header, with **Upgrade a copy** (off while anything is unsaved). It opens a new world,
  "... (upgraded)", with the records; the original is not changed. A missing file or bad JSON is
  named, and nothing is made. A version 2 blueprint is offered the upgrade also when the folder
  has no `.world`, or one that does not name it; the version message points to the button.
- A box above the tabs shows the `.world`; name, description, author and source are editable, as
  are the default **Style** ([07 §10](07-world-rendering-camera.md)) and the starting point's words,
  and mark ([04](04-world-format.md)).
- Tabs **Blueprint**, **Manifest**, **Library**, **Create from AI**. The three section tabs carry
  the section colors (doc 09). Every manifest and library
  format has a sub-tab, also when the world has no file for it (saving content then creates the
  file and names it). Sub-tab names: Scenarios, NPCs, Furnishings, Schedule, Rules, Finishes,
  Access, Sounds, Pictures, Perks, Endings, Collectibles, Characters; Objects, Images, Audio, People,
  Dialogue, Questions, Tasks, Events, Trivia, Decor, Minigames.
- **Minigames** has a sub-tab per game, Sudoku first, in every world. A game with a puzzle bank
  of the world's own opens that file, with the built-in levels listed read-only under its text.
  Any other game shows its built-in levels as a read-only file.
- Each file: **Edit** (JSON text with search, line and column, and **Validate JSON**), **Schema**,
  **Create from AI**. Between the file's name and its buttons (Validate JSON, Save, Discard), a
  **Dependencies** row has buttons for the files it uses (one **Minigames** button for all puzzle
  banks; a Manifest element that names tasks also gets Trivia and Minigames), and a **Used by** row
  has buttons for the files that use it. Both are in tab order, colored by the section they open.
  Nothing is parsed while typing. A file with a syntax error opens as text. Unsaved tabs and title
  show `*`.
- **Validate JSON** checks syntax, format, version and schema and lists each problem with path,
  line and expectation; older versions get a note on what to change.
- **Save** writes nothing unless the whole world as it would be on disk has no broken link.
  Softlock warnings are listed but do not block.
- **Characters** (Manifest) has a complete visual editor, **Visualize**, which is the tab it opens in:
  the characters as buttons with **Add character**, **Duplicate** and **Delete**; the picked one turning in 3D
  as the game draws it (drag to turn) with its HUD portrait; every field (first and last name, id, height, size, skin,
  top and bottom with their colors, hair, hair color (no face: it follows Reputation), and the Reputation and social adjustments,
  -30 to 30, on sliders drawn in the game's bar colors). The figure and every portrait stand on white; and the
  starting values each scenario gives it. Changes are written into the file's text at once, so **Edit**
  shows them, and **Save** writes them. Renaming or deleting a character updates the scenarios that default
  to it. On a narrow screen the figure stays at the top while the fields scroll. An older world shows
  one button that moves its characters out of the scenarios file.
- **People** (Library) opens in **Visualize** too, and edits an NPC as a character is edited: the
  same list, figure, voice and looks, plus name, id, job title, personality and manner of speaking,
  and no strengths or weaknesses. A new id is written into every file that names the person
  (placements, dialogue, social questions, greeting voices, minigame faces), which then shows `*`;
  **Save** there writes them together. An id that is empty, badly formed or taken is refused. A person
  whom a file names cannot be deleted. Social capital ranges are edited in **Edit**.
- **Decor** (Library) opens in **Visualize** (SCR-2600): the finishes as buttons with their two colors,
  with **Add finish**, **Duplicate** and **Delete**; the picked one on a sample room (two walls, floor,
  a door, furniture and a person; drag to turn) beside its name, id, and floor and wall color. Each
  color is **own color**, with a picker and swatches, or **not set**; at least one is set. A surface
  that is not set shows the default finish's color, else the game's, as in a run. A line under the room
  says whether it is the default finish and how many rooms use it. A used finish cannot be deleted; a
  new id is written into the Finishes that name it, and **Save** writes both.
- **Read-only worlds** show a visual editor with the same controls, all off.
- A tab whose element has a previewer (Blueprint, Characters, Decor, People, Objects, Images, Audio, Pictures,
  Minigames and each game) shows an eye beside its name. `worlds/previewers.ts` is the one list.
- **Blueprint** is one file, so it has no "Save Blueprint" bar. Its Edit tab has Validate JSON, Save
  and Discard above the text, like every other file. Validate also reports the geometry check.
- **Blueprint** adds **View** and **Test**, both off while the JSON does not parse or anything is
  unsaved (Validate JSON lists the geometry problems too).
  - **View**: a floor dropdown with that floor's counts (rooms, other areas, doors, openings,
    stairways, elevators), the floor map, and the problem list with Copy and Download. A legend
    under the map names its dots and shapes (door, opening, stairs or elevator, start, column).
    Drag moves the map; a slider, the mouse wheel or a pinch zooms it; **↺** or another floor resets
    it. A click on a room makes it flash; a second click on it opens **Test** filtered to that room
    (only with no errors).
  - **Test**: the filterable list of rooms and a green **Play from (room id)**. Leaving that run
    returns here with the room still picked.
- **Objects** adds **Preview**: the GLB models, one turning, with size and palettes. **Images** and
  **Pictures** have a Preview.
- **Audio** has a Preview that is a media player (SCR-2150). One panel lists the world's music and
  sounds, then the built-in music, effects, greetings and game sounds, each with its maker, where
  the world uses it, its length and size. **All**, **Music**, **Effects**, **Greetings** and a search
  field cut the list down; **Add found sounds to the list** names the files in `lib/audio/` that the
  world can use and does not list yet. The other panel is the player: the chosen sound, a position
  slider and its times, previous, play or pause, stop, next, repeat, shuffle, mute and volume.
  Pressing a row plays or pauses it. Music goes on to the next track shown; other sounds play once.
  Previous and next go through the sounds shown. On a narrow screen the player stays at the bottom,
  without the volume slider. While the Preview is open the menu music waits and its player is hidden;
  leaving the tab stops the sound and resumes the menu music, unless it was paused. Its Create from
  AI gives a prompt per file, not a schema.
- **Minigames** adds **Preview**: pick a level in one dropdown and play it on the game's own screen, with the hint button
  (no cost) and **Restart**. It lists the world's own levels, then the built-in ones. It plays the
  edited text, saved or not, and lists the problems instead
  when the text breaks the schema. Nothing is scored or stored.

## 6. Create from AI

**Download spec** gives one zip: schema, an example, the current JSON and every file it depends on
(all files of each format); the package pack includes every element. The whole-world pack also has
`BEST-PRACTICES.md`, a copy of [best-practices.md](../world-designs/best-practices.md), and its prompt
asks for a one-page design to approve first. **Copy AI instructions** gives
a short prompt that asks the AI to check what is unclear first (extend or new, what experience, floor
plans for a new building), states only rules a schema cannot check, and asks it to bring older files
up to date. Prompts name the format id, not versions. Source: `src/app/worlds/ai-prompts.ts`; a
test fails when packs or prompts drift from the schemas.

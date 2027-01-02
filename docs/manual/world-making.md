# World making

For people who make worlds: the Editor's world list, the World Editor, Create from AI and world folders.
The in-game [user manual](user-manual.md) is for players. The formats are in
[04 - World format](../spec/04-world-format.md).

**Contents:** [The world list](#the-world-list) · [The World Editor](#the-world-editor) ·
[Creating content with AI](#creating-content-with-ai) · [World folders](#world-folders)

## The world list

**Editor** on the main menu lists every world and whether its parts are there.

- **All**, **Tutorial**, **Story**, **Challenge** and **User** filter the list, which starts on **Story**. **Blueprint**, **Manifest** and **Library** show
  how many parts each world has.
- **Inspect** opens a built-in world in the **World Inspector**, which is read-only. **Edit** opens
  one of your own in the **World Editor**.
- **Create world** makes a new one with a small building.
- **Copy** makes your own copy of any world, under a new name, and shows the **User** list.
- **Config Size (Lines)** counts the lines of its JSON files. **File Size (KB)** is the size of all its
  files.
- **Delete** removes one of your own; hold the button for 1 second.
- **Switch to Play** shows the same worlds in **Play**, and **Help** shows which file uses which.
- When you connect a folder while worlds are kept in the browser, the game offers to move them
  into it. **Move to folder** moves one at a time.
- The top right corner says where your worlds are saved. **Connect content/user folder** there
  (Chrome and Edge) keeps them in that folder on disk. Without it they are kept in the browser.
- **Refresh** reads the files again.

![Presets are built in; your worlds live in a connected folder or in the browser](diagrams/storage.svg)

## The World Editor

The **Help** button of the editor and the world list shows [which file uses which](../spec/world-map.md).

### Editing characters

**Manifest**, **Characters** opens in **Visualize**, a form that edits the whole file without JSON.

- Pick a character, or use **Add character**, **Duplicate** or **Delete**.
- Choose a **Gender** and a greeting **Voice**, or a random one, and hear it with **Play voice**.
- Give a first name and, if you like, a last name. The figure turns as you change its height, size,
  clothes, colors and hair. Drag it to turn it. There is no face to pick: in a run it follows your
  Reputation.
- The sliders add strengths and weaknesses to **Reputation** and social capital. The table below
  shows what each scenario starts that character with.
- What a character thinks in its bubbles is written in **Edit**.
- **Save** keeps your changes. An older world first offers to move its characters into their own
  file.

### Editing NPCs

**Library**, **People** opens in **Visualize** too. It works like the character editor, with a job
title, personality and manner of speaking, and no strengths or weaknesses. You can add, duplicate
and delete people. A changed id is updated in every file that names the person, and someone a file
still names cannot be deleted.

### Editing decor

**Library**, **Decor** opens in **Visualize**: the finishes as color chips, and the picked one on a
3D sample room beside its name and floor and wall colors. A read-only world shows the same controls,
grayed out.

### Looking different in each scenario

The building finishes, furnishing layout and picture layout can change by scenario. Their defaults
come first, and a `scenarios` block after them lists only what differs. See
[World format](../spec/04-world-format.md#finishes-furnishings-and-pictures-of-one-scenario).

### Editing a file

- **Edit** is the JSON itself, with search. The **Dependencies** buttons open what it
  uses and the **Used by** buttons what uses it, in tab order and in the color of the section they open: light blue for the Blueprint, light
  green for the Manifest, light orange for the Library. **↗** marks one in another section.
- **Schema** shows what the file must look like. **Validate JSON** lists each problem with its line
  and what was expected.
- A tab with an eye icon has a preview or a visual editor.
- **Save** and **Discard** work per file; hold **Discard changes** for a second. Leaving with
  unsaved changes asks first.
- Models, pictures and sounds are added as files in the world's folder. A world that names a
  missing one cannot be saved or played.
- The Library's **Minigames** tab has a tab for every game, with the built-in levels and the
  world's own. **Preview** there plays them with the hint button and **Restart**; nothing is scored.
- The Library's **Audio** element has a **Preview** that works like a media player: one panel lists
  the world's and the built-in music and sounds, with filters and search, and the other plays them.
  It also has a **Create from AI** with one prompt per sound file for any audio AI. The Manifest's
  **Sounds** says where each one plays.
- Every element has a tab, even one the world has no file for. It opens empty; if you save
  content there, the file is created and added to the world.
- The Library's **Images** and the Manifest's **Pictures** elements have a **Preview**.
- The box above the tabs edits the world's name, description, author and source, its default
  **Style**, and its starting point: what stands where the computer does, with its own name and mark.
- A world of an older format offers **Upgrade a copy**, which leaves the original as it was.
- **Export zip** downloads the world. Presets are read-only: use **Copy** in the
  world list.
- **Objects** has a **Preview** of the 3D models.

### Looking over and testing the building

The **Blueprint** tab has two more tabs once its JSON can be read.

- **View** draws one floor. Pick it in the **Floor** list, which shows the floor's room and door
  counts beside it. Problems are listed to the side; click one to zoom to it.
- Drag to move the map, and scroll or pinch to zoom. The slider zooms too, and **↺** puts it back.
- Click a room and it flashes. Click it again to go to **Test** with that room picked.
- **Test** lists every room. Filter it, pick one and press **Test in Play** to start there. It needs a
  building with no errors. Save first, or you are asked whether to leave your changes. The test plays
  the blueprint alone, and each room on its map has **Teleport**. **Play** at the top of the editor
  uses every file.

![Edit, validate, save, then play](diagrams/editing.svg)

## Creating content with AI

You do not have to write JSON by hand. Every file, and the whole world, has a **Create from AI**
tab.

1. **Download spec**: a zip with the schema, an example and your current files. Give it to any AI
   with your source material.
2. **Copy AI instructions** and paste them into the same chat. The AI asks what you want if that is
   unclear, then returns the JSON.
3. Paste the answer into the editor and press **Validate JSON**. Give any problems back to the AI.
4. **Save**, then play it.

![Download the spec, give it to an AI, paste the answer, validate, fix, save](diagrams/ai.svg)

For a new building, show the AI your floor plan.

Three rules hold for every world. Do not use it to simulate violence or harm. Do not put a real
person in it without their consent. Give floor plans of a real building, and personal details, only
to an AI model approved for that data.

The zip for the whole world also has **best practices** for a world that is good to play. The AI
shows you a short design first. Approve it before it writes the files.

## World folders

A world is one folder. Its `<name>.world` file lists every other file.

![A world folder holds the .world file, bp, cfg and lib](diagrams/folder.svg)

To add one by hand, put the folder in `content/user/` and press **Refresh**.

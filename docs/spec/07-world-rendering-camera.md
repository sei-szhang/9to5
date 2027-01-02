# 07 — World, Rendering and Camera

Tunables are in `src/world/config.ts`, `src/render/camera-math.ts` and `src/render/palette.ts`.

**Contents:** [1. Floor model](#1-floor-model) · [2. World scale](#2-world-scale) ·
[3. Geometry](#3-geometry) · [4. Characters and marks](#4-characters-and-marks) ·
[5. Camera](#5-camera) · [6. Windows and pictures](#6-windows-and-pictures) ·
[7. See-through walls](#7-see-through-walls) · [8. Maps](#8-maps) ·
[9. Performance](#9-performance) · [10. Rendering styles](#10-rendering-styles) ·
[11. Light through the day](#11-light-through-the-day)

## 1. Floor model

Built floors are shared by everything on the page that loads the same floor (`world/cache.ts`): loading a
world again builds only floors whose data changed. The dozen used last are kept.

`world.buildFloorModel` turns one floor into game meters and derives: a **nav grid** (0.15 m cells;
walkable, wall, obstacle, outside, door, connector; walls at least 0.12 m, outside flood-filled), a
**room index**, **collision geometry** (walls as capsules, obstacle polygons, locked doors, bars
across exits; signed-distance query), **clearance** and **reach** maps, **doors**, **connector
zones** (1.2 m radius; arrival point ≥ 0.8 m in front), windows, pictures and renderer batches.

## 2. World scale

One factor `k` per building, applied to horizontal positions so plans feel roomy:

`k = clamp(max(1, 3 × 0.56 / corridorWidth, 1.8 × 0.56 / doorWidth), 1, 1.6)`

`corridorWidth` is the 10th percentile of corridor typical widths (twice the median distance to the
boundary along the middle), `doorWidth` the median single door. Heights, wall thickness, props, grid
size and movement do not scale. Doors still under 1.8 person widths are widened in place. A world
may pin `k`; furnishing sizes stay native and only their positions scale.

## 3. Geometry

| Element | Rule |
|---|---|
| Floors | Room polygons (earcut), color by room type or finishes; a footprint slab below |
| Walls | Boxes, 0.12–0.45 m thick, full wall height, split at doors and windows; corner ends extended by half a thickness, door ends not. Exterior walls 1.5× thicker with a darker cap. |
| Doors | Lintel from 2.1 m; 4 cm leaves swinging up to 80°; double doors two half leaves; `opening` none. Locked doors stay shut. |
| Ways out | Doors to `outside`: dark steel leaves with a daylight window, a push bar and a kick plate, no knobs, and a green mat inside (SCR-2592). They stay shut. |
| Elevator doors | Static frame with two panels parked open at the threshold; a locked one shows closed |
| Stairs | 8 treads in the stairwell (a room of type `stair`) rising away from the stop (down treads darker), and a round "STAIRS" floor label; a stop elsewhere gets the label alone (SCR-2050) |
| Connector labels | "STAIRS" or "ELEVATOR", dark disc with white ring at each stop, turned upright to the camera; clicking it uses the connector |
| Door knobs | On both faces of every leaf, 1 m up, 9 cm in from the free edge, turning with it; one instanced draw call per floor |
| Room signs | One for each room with a `label`, beside each door on a flat wall piece that fits it, else none. 0.64 × 0.36 m. The label large, and the description small under it; long text wraps and shrinks, never cut. A building may set its sign colors (`signColors`) |
| Obstacles | Columns and shafts full height; fixtures and counters as boxes |
| Furnishings | GLBs from the world (with palette variant) or built-in shapes; POIs are map markers only |

No ceilings in third person. A closed room hides its contents and darkens its
floor unless the player is inside or one of its doors is open. Corridors always show, and so does a
lobby or open work area with an open side (an `opening`, or no wall); with walls and doors all
around, it hides too.

## 4. Characters and marks

Low-poly figures from primitives, about 1.75 m, scaled by `height` (short 0.88, tall 1.12) and
`size`, tinted skin and hair. The head is large (radius 0.215 m, center 1.5 m) on short legs (hips
at 0.7 m), so faces and hair read from the default camera. The face is modelled: eyes, brows, ears
and a mouth. An NPC's is neutral; the player's follows
Reputation in five expressions ([05](05-gameplay.md)), drawn larger (the head also a fifth bigger and tipped up toward the camera), with tears at the bottom and
sparkles at the top that stand beside the head so they show from any side. Hair has a fringe. Hands and shoes end
the limbs. Clothes follow `top` (sleeve length; a t-shirt has a neckline, a long shirt a collar, a
suit a shirt front and tie, a hoodie a hood and drawstrings, a dress a skirt) and `bottom`
(trousers, shorts, or a short or long flared skirt over bare legs), each in its own color. Torso,
head and each limb are one mesh each with vertex colors, six draw calls a person.
Idle breathing and a distance-driven
walk cycle. Every figure stands on a flat navigation arrow that points where it faces: the player's
in the accent color, an NPC's in the personality color. NPCs also have a name and title
label. Sprites: speech bubbles, thought bubble, quest marks ("!" and the objective flag, yellow `#FFC21C`, "@" cyan
`#4FD8FF`, dark outline), the unread-picture mark (a white "i" on a blue `#2563EB` disc), gold social-question circles, the blue AI chat circle, the chat-cone triangle.

- **Facing arrow.** Under every person, the outline of an arrow in their accent color, 75% opaque,
  so the floor and anything on it show through.
- **Player color.** The arrow under the player, the target ring and the dotted path are a neutral
  type's grey until a social capital changes. Then they take the color of the highest capital above
  0. In a tie the one that got there first keeps it until another goes higher. A restored run keeps
  its color.
- **Door frames.** Once the player has come across a door's lock, the door has a border: red while
  locked, green once unlocked (two posts, a header and a threshold strip; lowered with the walls in
  the lowered-wall view).
- **Stairs and elevator icons.** The floor icon's ring is white until the player has reached that
  landing, then green if any floor it leads to is open to them and red if none is. The icon lies
  clear of the stair steps, and it is the connector's target: walking onto it, or clicking it (or
  the blue ring around it while in reach), uses the stairs or elevator.
- **Walking path.** While a walk ordered by a click or a map is under way, the destination has a
  small accent ring and a faint dotted line leads there; dots disappear behind the player, and
  both go when the walk stops or arrives.
- **Window doors.** A glazed leaf has a clear pane from 0.95 to 1.85 m. Its room hides like any other,
  except for a wedge of floor seen from the door (about 3.5 m deep, widening by 1 m on each side,
  made shallower where the room is small): the wedge is not shaded, and furniture and people standing
  in it are drawn. Looking through explores nothing.
- **Wall joints.** A wall end that meets another stops 4 mm short of the other wall's outer face, so
  no two faces share a plane and flicker.

## 5. Camera

Third person: perspective, vertical FOV 30°, yaw 45° (right-drag 0.008 rad per pixel times the
rotation speed setting; a reset button eases back and restores the zoom, and is off while the camera
is locked; leaving first person resets too), pitch 55°, distance 12–34 m (wheel or pinch),
starting and reset at 22 m, about halfway, critically damped follow (0.15 s). Buttons above the minimap: first
person, reset, lock behind the player, hide minimap, in one row.

First person: eye at 1.6 m × the height scale, FOV 70°, ceilings at wall height and every wall full
height. Right-drag looks up to 60° up or 75° down and turns the body; pitch eases level while moving
(time constant 0.9 s). Windows show sky and ground.

**The own body** shows when looking down, emotes included, without its head or floor marker. It is
drawn 0.14 m behind the eye and at 0.8 of its height, so a level view is clear of it. The styles
whose people are flat cards (Pixel, Papercraft) borrow the Lifelike figure for it.

Each room's ceiling is a light shade of its walls with trim in its floor's color, and the rendering
style in force draws and furnishes it; changing style changes it at once.

| Style      | Across the ceiling                                         | Lamps                    | Now and then     |
| ---------- | ---------------------------------------------------------- | ------------------------ | ---------------- |
| Lifelike   | Beams over warm floors, tiles over cool ones, else coffers | Panel, dome or pendant   | Fan or vent      |
| Comic      | Halftone dots                                              | Burst or bulb            | Hanging burst    |
| Pixel      | Checkerboard                                               | Block or cube lamp       | Item block       |
| Storybook  | Dark timbers                                               | Lantern or candle wheel  | Drying herbs     |
| Sketch     | Ruled squares                                              | Shaded bulb or sun       | Paper plane      |
| Noir       | Slats, all gray                                            | Cone lamp or globe       | Broad still fan  |
| Papercraft | Patched card                                               | Paper lantern or star    | Bunting or cloud |
| Cyber      | Neon seams                                                 | Neon frame or light bars | Holo rings       |

Lamps, one kind to a room, stand about 3.6 m apart, with at most one odd piece. The choice follows
the room's id, so a room looks the same every visit in the same style. Nothing hangs lower than
0.45 m under the ceiling.

In first person an NPC's labels (name, availability badge, social capital circles, quest mark,
speech bubble) show only while a sight line from the eye reaches their head or body. Walls,
lintels, shut doors and columns block it; open doors, windows and furniture do not. The whole set
shows or hides together, and a hidden label cannot be clicked (`render/sight.ts`).

**Emotes** (`render/emotes.ts`; who makes them is in doc 05): bow, wave, clap, facepalm, dance,
cheer, shrug, nod, point, salute, think, spin and stretch, 1.4 to 3.2 s each, blending in and out
over 0.2 s. A figure with limbs moves them, its head and its upper body; one without elbows reaches
from the shoulder; a card rocks, hops, ducks and flips instead.

## 6. Windows and pictures

With `proceduralWindows`, each room (not corridor, stair or elevator) gets, on each side with an
exterior wall, one 1.2 × 0.9 m window at a 1.0 m sill, centered on the longest clear stretch of at
least 1.6 m. Manual windows replace the procedural one on their side. A window is a real opening
with a frame and faint pane, visual only; a see-through wall keeps it, a lowered wall has none.
Pictures are textured planes on walls or floors (doc 04). A wall picture lies flat against its wall,
at the wall's own angle. On a curve it may span several pieces that meet end to end, as a chord set
in front of the outermost corner, as long as no corner is more than 0.25 m off the chord. A window
needs one straight piece, so short pieces get none (SCR-1992).

## 7. See-through walls

Walls between camera and player, and camera-side walls within 7 m, fade to 22 % opacity over 0.2 s
(drawn by a second instanced mesh without depth writes). With **Low walls** all walls drop to 0.9 m
instead. Faded walls take no clicks.

## 8. Maps

**Minimap:** 200 px canvas, north-up, room fills by type, walls, doors, connectors, player arrow,
view cone and symbols; the floor is named at the top inside its frame and a dark block above shows
the room. When a task goal waits on another
floor, a corner badge shows a flag with ▲ (above) and/or ▼ (below). Click opens the full map.

**Full map** (M or Tab): one floor, a floor dropdown however many floors there are, live player
and cone, and a search over the discovered rooms of all floors. A room is **discovered** once the
player has been in it (doc 05 §12). The map has two room colors: discovered rooms are light, the
others gray with no name and no symbol except locks, task goals and Treasure Sense stars (the
player's own starting point always shows). Names are bold. Insider's Map also names the undiscovered
rooms, which stay gray. Drag moves the map; a slider, a pinch or the mouse wheel zooms it up to 6
times the whole floor, and **↺** shows the whole floor again. On a phone it opens zoomed (at most
2.2 times) around the player when the whole floor would fill much less than the frame.
A floor not yet visited is a gray silhouette with "Undiscovered" in the middle and its task goals;
nothing on it can be picked. A floor with a task goal has a ⚑ after its name in the dropdown.

**Task goals** (yellow disc with a dark flag, legend "Task goal") mark exactly what has a flag overhead
([05-gameplay.md](05-gameplay.md) §10): a talk or delivery target (followed as they walk), an item
still to be fetched, the object a placed task is played at, the delivery room, or the room of a
meeting that can be joined now. They show whether or not the room is explored or the floor locked,
and replace the thing's usual symbol. On a visited floor their popups work and say "Task goal".

Symbols (only in discovered rooms unless stated; the minimap also shows those seen through an open
door): orange
starting point, NPCs, teal diamond usable item, purple calendar meeting room, pictures
with text, red padlock for a locked door the player came near (green once open). Clicking a room,
door, stair, elevator, person or item opens a popup with what and where it is, who is in a discovered
room (an undiscovered one is titled "Undiscovered"), any lock state met, and **Go here** / **Go to <floor>** (walking there across floors, one
connector at a time; input cancels). A compact legend under the map names the symbols.

## 9. Performance

Quality: **low** 75 % resolution, no shadows; **medium** pixel ratio up to 1.5; **high** up to 2 with
one shadow map. High is the default. Antialiasing always on. Instanced walls, merged static geometry, floor models and
geometry cached. A stats overlay is a setting.

A kind of built-in prop with more than 48 copies is one instanced mesh per 16 m floor tile, so tiles
out of view are not drawn. A frame rate limit setting (Off, 60, 30, Auto) skips screen refreshes;
Auto drops to 30 while frames keep coming late.

The game counts the frames it draws, per style and quality, by the time between them (up to 18, 34,
50 ms, longer; gaps over 250 ms are pauses). The tally is kept in browser storage under
`perf-record` for work on performance: it is not shown, never sent, and reset with the settings.

Furnishings that share a shape and a material are one instanced mesh (SCR-2326). In first person only
the ceilings that can be seen are drawn (SCR-2320): the player's room, open areas, rooms behind an
open door and rooms with glass to look in through; third person draws none. Shaders are compiled
while the loading screen is up (SCR-2322), and leaving a run gives its graphics context back at once.

When frames stay under 24 a second for 10 seconds (not counting the first 8 of a run) at High or
Medium, a notice suggests a lower quality, with a **Display** button that opens Settings on that tab
(SCR-2323). It comes at most once in 10 minutes. If the browser takes the graphics context away, a
notice says so. Load time, slow frames and a lost context are written to the log.

On phones and tablets (the main pointer is a finger) the shadow map is 1024 instead of 2048 pixels,
wall pictures 512 instead of 768, and shaders compile about four at a time (SCR-2382). Everywhere, a
floor's music starts once the office is on screen. When a page stops while the office loads, the next
one sets Graphics quality to Low and says so (SCR-2381), and its log begins with the end of the lost
page's log and the loading step it had reached (SCR-2380).

## 10. Rendering styles

The **Style** setting (Settings > Display) chooses how the world and the play screen are drawn:
**Lifelike**, **Comic**, **Pixel**, **Storybook**, **Sketch**, **Noir**, **Papercraft** or **Cyber**.
Switching while playing redraws the floor; the run, clock and position stay. A world's optional
`style` names its default (Lifelike when left out); a style the player picked wins over every
world's, and picking the current world's default again follows each world's. A style changes looks
only: same floor plan, collision, speeds, timers, words and meanings (lock and connector colors), and
world colors keep their hue.

`render/styles/` holds each style's skin (labels, signs, marks, floor markers, knobs), materials,
lights and figure. Lifelike: adult proportions, planks, carpet, tiles and plaster drawn in the
shader, warm light and the Inter font built into the file. High adds gloss, reflections and soft
shadows; Low keeps plain surfaces. The play screen wears the style's interface skin; the main
menu and editor keep their own.

Comic: cel shading in three steps, inked outlines (not on Low), halftone floors, chunky heroes.
Pixel: the picture is drawn 300 lines high, dithered and enlarged without smoothing, people are
sprites that face the camera, and there are no shadows. In both, labels and marks are drawn
afterwards at full size.

Storybook: a fantasy retelling with planks and flagstones, stone and timbered walls, robed guild
folk, rune circles, parchment and the Cinzel font. A lantern with a pool of light hangs on each side
of every door (bright materials, not lights); flames glow on Medium and High.

Sketch: pale surfaces, a second shaky pencil line and hatched shade, doodle people, ruled-paper
interface. Noir: surfaces drain to gray in their shaders (true reds stay), hard contrast and a
vignette; meaning colors (lock frames, connectors, labels, marks) are drawn unshaded and keep theirs.
Papercraft: grainy card with cut edges and soft drop shadows, people as flat cut-outs facing the
camera. Cyber: night surfaces with neon seams, runners with glowing visors, bloom on Medium and High.
On Low, Comic, Sketch, Noir, Papercraft, Storybook and Cyber drop their drawing pass.

Every style's interface has a light and a dark palette (following the device), one typeface and one
panel border width, so changing style never moves or resizes anything; the chat window wears it too.
World labels keep the style's own face, sized to the same width. Floors stay quieter and darker than
what stands on them.

Each style walks its own way from the same distance walked (Lifelike bends knees and elbows, Comic
bounces and squashes, Pixel hops in four frames, Storybook glides, Sketch jitters, Noir takes long
slow strides, Papercraft rocks, Cyber skates) and puts small particles in the air around the player
(dust, sparks, scraps, trails). Lantern flames flicker. Particles stop on Low; particles and flicker
stop when the device asks for reduced motion. On the play screen and in character select every
portrait is drawn in the style; the main menu and editor keep the plain portrait.

## 11. Light through the day

The world's light follows the workday clock (SCR-2290), in first and third person: bright and a
little cool at 9, plain from 11 to 1, golden through the afternoon and dusk by 5, with shadows
growing longer (High only casts them). What windows look out on, the ceilings, the ground outside
and the background take the same hour. Labels, marks, signs and speech bubbles are unlit and do not
change, and no hour is dim enough to hide a person.

Every style takes the change its own way: Noir only dims and stays gray, Sketch takes about half
(dim surfaces hatch), and Cyber, whose floors and walls light themselves, tints them too. A
Challenge has no time of day, so its light stays as at midday.

# 09 — UI Style Guide

Enough to rebuild an interface that looks like 9to5. Exact values are in `src/ui/theme.css`,
`src/game/styles/`, `src/game/compact.css` and `src/app/app.css`. Screenshots are in
[`ui/`](ui).

**Contents:** [1. Character](#1-character) · [2. Tokens](#2-tokens) ·
[3. Components](#3-components) · [4. Play screen](#4-play-screen) ·
[5. Windows in play](#5-windows-in-play) · [6. Phones and scale](#6-phones-and-scale) ·
[7. Writing](#7-writing) · [8. Logo](#8-logo)

## 1. Character

Two looks. **Menus and editors** read like an office directory on plan paper: white, thin rules,
purple accent, plenty of space. **In play**, dark translucent panels float over a bright low-poly
office, with solid windows for anything you read or answer. Friendly, flat, no gradients, no
images or web fonts, emoji only as small notice icons.

## 2. Tokens

| Token | Light | Dark |
|---|---|---|
| paper (page) | `#fbfbfa` | `#15181c` |
| surface | `#ffffff` | `#1d2126` |
| sunken | `#eeeff1` | `#111418` |
| line / strong | `#d5d8dc` / `#9aa0a8` | `#30363d` / `#59616b` |
| ink / muted | `#1e2226` / `#5a6169` | `#e6e8eb` / `#a2a9b2` |
| accent / on-accent / soft | `#6e44a6` / `#ffffff` / `#efe7f8` | `#b896e0` / `#1a1220` / `#2c2338` |
| ok / warn / danger | `#2a7a4b` / `#8a5a00` / `#b8102b` | `#6cc68f` / `#e3b55b` / `#ff7a8c` |
| focus | `#1f6feb` | `#58a6ff` |
| Blueprint section (light blue) | `#cfe6fb` | `#1c3b57` |
| Manifest section (light green) | `#d5efd2` | `#23432a` |
| Library section (light orange) | `#ffe0bd` | `#55381b` |

Themes follow the OS. Each status color has a soft background.

**Section colors** are used wherever a world section shows: its editor tab, the **Dependencies**
buttons (colored by the section they open), the world table headings, the map's headings and
diagrams. Ink on top, never color alone: each place names the section (a Dependencies button in
its tooltip). Use the tokens `--color-blueprint`,
`--color-manifest` and `--color-library`.

- **Fonts:** headings `Bahnschrift, "DIN Alternate", "Segoe UI", system-ui`; body `system-ui`;
  code `ui-monospace, "Cascadia Mono", Consolas`.
- **Type:** 12, 14, 16, 20, 25, 31, 49 px (ratio 1.25); line height 1.5; prose ≤ 72 characters.
- **Spacing:** 4, 8, 12, 16, 24, 32, 48 px. **Radius:** 4, 6, pill. **Motion:** 120 ms ease-out,
  off under reduced motion (reactions too, but not reward
  flights and shakes, [05 §10](05-gameplay.md)). **Focus:** 3 px outline, 2 px offset.
- **Overlay:** shadow `0 12px 40px` at 22 % black; scrim 45 %.

## 3. Components

| Component | Look |
|---|---|
| Button | 36 px (small 28), 1 px border, radius 6, 14 px semibold in the heading face, a 2 px darker bottom edge; its color says what a press does (below) |
| Hold button | For what cannot be undone (delete, reset): acts after 1 s held by pointer, touch, Space or Enter, a tint filling it left to right; let go earlier and it shows "Hold" and does nothing |
| Page zoom | The page itself never zooms on a phone, by pinch or double tap, popups included. Only views with a zoom of their own do: the camera, the maps, a zoomable picture. A page that is zoomed all the same (the browser's doing) can be pinched back |
| Zoomable picture | Every picture that carries information (screenshot, diagram, picture to read): a tap fills the screen with it on white, another tap or a pinch looks closer, × or Esc closes only the picture. Icons, portraits and backgrounds do not |
| Tabs | Text tabs over a 1 px rule; selected bold with a 3 px accent underline |
| Segmented | Joined options; selected soft accent with a 3 px accent inset bottom |
| Switch | 40 × 22 px pill, accent when on |
| Table | 14 px, muted bold headers, row rules, sortable headers. Numbers and units as below |
| Pill | 12 px bold with a dot (circle ok, diamond warn, square danger) |
| Dialog | Centered sideways, ≤ 512 px, padding 24, radius 6, sticky title row with a 40 px × at top right. Outside a run it sits between the page's top bar and the version bar, and scrolls inside |
| Result screen | A question's answer or a finished game has its own **Continue** or **Done** and no ×; the × stays on Menu windows and on the starting point's dialogs |
| Red "!" | Something to do: on **Menu**, on the menu entry, then on the thing itself (a task's Start or Open; a meeting that is starting, in Calendar) |
| Countdown in a tooltip | A reason that counts down (a hint's or a teleport's cooldown) changes while it is shown: the game's own popup, on hover too, not the browser's tooltip |
| Toast | Bottom right, text centered on the line of its ×, 4 px colored left edge; mail `#e8f1fc` / `#1f6fd0`, reward `#fff6d6` / `#c28a00`, always dark text |

**Button colors.** One style for every button, on menus and editors and in play (`theme.css`). No
button is gray.

| Meaning | Look | Class | Examples |
|---|---|---|---|
| Open, choose, go back | purple tint, accent border | (none) | Cancel, Not now, Customize, answer choices |
| Main action of a screen | filled accent | `ui-button--primary` | Save, Create, Run |
| Start or commit | filled green `#2e7d32` | `ui-button--go` | Start, Play, Accept, Submit, Join |
| Do it again | filled blue `#1d4ed8` | `ui-button--again` | Play again, Practice, Restart |
| Aid | filled amber `#f2b84b`, dark text | `ui-button--help` | Hint (lightbulb) |
| Lose something | red on soft red | `ui-button--danger` | Delete, Discard |
| A game's keys | blue tint | `ui-button--control` | Urgent, Later, Staple!, arrows, digits |
| Barely there | borderless | `ui-button--ghost` | secondary links |

A new button takes one of these; it gets no colors or font of its own. One that cannot be used now
fades but stays pressable, and answers a press with a small popup that says why (`off()` in `ui`).
Busy buttons, finished minigame pieces and form fields are simply disabled. Buttons
on a window's colored title bar are light, except those that start, help or lose something. Tabs,
filter chips, icons and game pieces (cards, cells, words) are not buttons in this sense.

**Units in tables.** A column whose values share a unit names it once, in its heading ("Config Size
(Lines)", "File Size (KB)", "Length (s)"), and its cells hold bare numbers. Each column keeps one
unit, rounded so the smallest real value still reads. Columns of numbers, headings included, line up
on the right. A table whose rows measure different things (a list of label and value, such as the
scorecard) keeps the unit in the cell.

Pages have a header with "‹ back" and a large title, and, where a screen needs one, a narrow lead paragraph (Play and the World Inspector have none).

The pictures below are retaken with `npm run screenshots ui/<name>`; every picture that shows the game
is listed in `tools/pictures.mjs`.

![Main menu](ui/main-menu.jpg)
![Play lobby](ui/play-lobby.jpg)
![Scenario popup](ui/scenario-popup.jpg)

The main menu is the logo (§8) at the top left, then a large "Nine **to** Five" wordmark ("to" in accent) over a dark directory board
(`#23272d`): one row per destination with a round purple icon, name and description. The QR code sits at the top right with the repository link under it. The version
bar stays at the bottom of the window.

## 4. Play screen

![Play HUD](ui/play-hud.jpg)

Background `#e9e7e2`; the 3D view fills the window and everything floats 16 px from the edges.

| Place | Element |
|---|---|
| Top left | 68 px character tile (`#2b3340`), then a 68 px stat box (black 45 %, white): EP, PP, Reputation bar (a red tick at the minimum, on every Reputation bar); Skill and Vibe; Power and Rules; then a mail icon with a red dot while mail is unread |
| Top right | 200 px column: 28 px icon buttons at the very top (first person, reset, lock, hide minimap), then the 200 px minimap with the floor name centered at the top inside its frame and the room name (`#cfc3e3` on dark) at the bottom; with the minimap hidden the room name stays under the buttons |
| Under the player block | Tracker, 14 rem wide, dark and translucent: "Objectives" over the day's objectives as small bars, then "Tasks" over the open epics (★, bold) with their tasks (◇) indented under them, one line per name. Hidden by its button beside the minimap's; scrolls when long. On phones 9.5 rem |
| Bottom left | **Menu** button; a start-menu list (240 px) with each entry's hotkey in a key cap; chat window above (≤ 416 × 224 px, dark 80 %) |
| Bottom center | Clock pill (≤ 480 px, dark 85 %): day and time with seconds, bar with `#f2b84b` fill, percent. Accent button above it naming what is usable here ("Use the computer (F)", without the key on phones and tablets, which show no shortcut keys anywhere (SCR-2471)); a press does what a click on the object does, as do F and the **Interact** button in the top right row. The auto play or hint banner stands above both. All three are in the middle of the screen at every size (SCR-2580): one column across the screen, the clock with the same room on both sides, as much as **Menu** takes. Nothing measures or offsets them from one side. The chat window ends above them |
| Bottom right | Toasts, stacked above the clock and never up to the minimap; the oldest drop out of view. Phones too |
| Where the thumb lands, left half | First-person joystick on touch screens: translucent, gone when let go (SCR-2470) |

**Menu music.** Outside a run the small player (doc 06 §1) sits at the bottom center, above the
version bar. **Mail.** The mail icon opens a small popup with the unread count, **Go here** and, under it,
**Teleport to computer** (the starting point's own word).

**Popup bounds.** Every dialog, window, map and menu starts just below the character and stat box and
ends above the clock bar at the latest. Its height follows its content up to that line, then it
scrolls inside. A day popup that scrolls keeps its button in view.

Stat bars are a thin gray track with a colored marker; a Reputation bar at or below its minimum is in the danger color and flashes. Social capital colors: skill `#3B82C4`,
vibe `#E07A3F`, power `#B5418A`, rules `#C7A008`. Chat line colors: you
`#ffe08a`, NPC `#bfe6ff`, system `#ff9fb0` italic; Notifications blue, Updates green.

![Start menu](ui/start-menu.jpg)
![Character sheet](ui/character-sheet.jpg)
![Full map](ui/full-map.jpg)

## 5. Windows in play

Anything read or answered is a window with a colored title bar and 10 px frame (radius 12), at most
720 × 480 px. Its body follows the light or dark theme (§2), with task labels lightened in dark mode;
title bars and minigame pieces keep their own colors. Bars: computer `#1f4e79` bar (frame `#1b2f45`), NPC brown `#5a3a1e` with a
serif face, task and minigame green `#1e4a2b`. Meeting, task list and calendar follow the same
pattern. Desktop apps are 52 px rounded purple icons (`#7e57c2`) with labels. Availability badges:
chat `#3d4652`, work talk `#2e6b57`, task `#8a5a14`, meeting `#5e35b1`. The NPC dialog's
title is that kind ("Chat", "Work talk", "Task offer", "Meeting invite") on a bar of that color.

**Minimal text:** help or manual text never sits in the game's screens; it belongs in Help! or the
manual. An empty list stays blank. A line is shown only when it warns of something the player would
lose or says why they are stuck. Prefer a picture (bars, dots) to a sentence.

The answers of a timed question read from the left and wrap, and its time bar is as wide as they are.

Offers are cards on the sunken color. Reputation odds sit under each
answer like a social answer's: one bar, green `#1f7a3d` gain and red `#b3261e` loss, no percents,
"+N" and "−N" at the ends. In the character sheet, Social capital, "Carrying now" and "Log" are each a
bordered box. Minigame pieces use `#1d4ed8` for player entries.

**3D palette:** floors base `#D9D6CF`, office `#C9CED6`, conference `#C6D3CB`, kitchen `#E3D7C1`,
restroom `#DDE3E6`; walls `#F2F1ED` with caps `#3A3F47`; doors `#B8875A`; background `#1E2226`;
flat Lambert shading, one hemisphere and one sun light.

## 6. Phones and scale

The **UI scale** setting (Auto, or 60–140 % in tens; default 100 %) sizes HUD and windows, not the 3D
view; Auto is 90 % when the short side is under 360 px and 110 % from 1300 px. On a phone (at most 640 px
wide or 480 px high) every setting is shown at 80 % of that, so 100 % there is 0.8 of the desktop
size. It covers text, dialogs and notices, on the Play screen and on the menu, Play list, Manual and
Settings screens. The World Inspector and Editor keep their size. The main menu is not shrunk.

In a run, Settings → UI holds that **Master UI Scale** and a scale for the top left, top right,
bottom left, center bottom and bottom right of the Play screen. An area's scale multiplies the
master's; "Auto" follows the master. Dialogs, menus and minigames follow the master only. The top
two blocks are held to what fits side by side.

Notices start in the bottom right corner, level with the Menu button, and stack upward. Where the
clock bar, the auto play or hint banner and the interaction panel leave too little of that corner,
they stand above them.

At ≤ 640 px wide or ≤ 480 px high: one closer set of text sizes (about 11 px at the smallest, small
headings), tight padding, small character and minimap, camera buttons in one row (two only when wider than the minimap), unlabeled social
bars, a thin clock bar in one row with Menu, chat starts closed, windows take the whole width between
the popup lines, controls ≥ 24 px with little room around the text (close buttons 26 px),
each task a block of its own on upright phones so that nothing is cut off, the clock bar in the middle, at most 20 rem wide
and clear of the Menu button and, by the same room, of the right edge. Toasts sit at the bottom right, level with Menu where there is room beside the clock and else above
the bottom center, small (two lines at most for mail and rewards),
and mail and reward toasts wait while a window is open. Tables of worlds become cards. iOS is kept from
enlarging text or zooming into a focused field. Nothing may overflow the window
(`tools/smoke-mobile.mjs` checks this).

![Phone HUD](ui/phone-hud.jpg)

## 7. Writing

Short, plain, second person where it helps. Button labels are verbs ("Start as Alice", "Go here").
Errors say what happened and what to do. Words: world, scenario, run, section (Blueprint,
Manifest, Library), element, EP, PP, epic.

![World Inspector](ui/world-inspector.jpg)
![World Editor](ui/world-editor.jpg)

## 8. Logo

![Logo](../../src/ui/brand/logo.svg)

A white clock face with two hands on a rounded purple square.

| | |
|---|---|
| Source | `src/ui/brand/logo.svg`, the only file to edit; `npm run icons` makes the rest |
| Sizes made | `logo-32.png` (tab icon fallback), `logo-180.png` (phone home screen, filled to the edges), and the copy each tutorial world shows as its company logo |
| Colors | purple `#6e44a6` (the light accent), white `#ffffff`; the same in both themes |
| Smallest size | 16 px |
| Backgrounds | light or dark; keep it whole, in these colors, with space of a quarter of its width around it |
| Used | main menu (left of the wordmark, as tall as the letters), browser tab, phone home screen, About, README, the starting point desktop of tutorial worlds and of any world without its own picture |

A world's company logo (such as the Topple & Co. one) belongs to its story and is not this logo.

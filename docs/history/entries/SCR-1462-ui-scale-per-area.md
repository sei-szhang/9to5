## SCR-1462: A UI tab with a scale for each area of the screen

- Spec sections affected: 06-screens-and-editor.md, 09-ui-style-guide.md, the settings schema.
- Change: the in-game Settings have a UI tab (not the main menu's). It holds Master UI Scale (moved
  from Display) and a scale for the top left, top right, bottom left, center bottom and bottom right,
  each a slider over 80, 90, 100, 115 and 130 % with an Auto box. An area's scale multiplies the
  master; Auto on an area follows the master. Dialogs, menus and minigames follow the master only.
  Changing the bottom right shows a test notice that no window or log records.
- Data: `ui.areas` is new in the settings, each "auto" by default, so saved settings look as before.
- Limits: the two top blocks are held to what fits side by side, and on a sideways phone the minimap
  column to the screen's height. The joystick follows the bottom left scale only, as it never
  followed the master.
- Reason: human asked for it.
- Impact on other modules / phases: `core`, `game`, `app`.

## SCR-2470: A floating joystick in first person (human feedback, 12-29)

The joystick fixed in the bottom left corner is gone. In first person on a touchscreen, a finger
that lands on the left half of the view holds a joystick there, and any other finger looks around.
It fades quickly on release, and a new press cancels the fade and shows it at the new spot. The
base follows a finger past the rim, there is a small dead zone, and a press under 0.3 s that stays
put still counts as a tap. Sideways on the stick still turns, as before (no strafing). The third
person keeps its controls. Code: `src/game/touch-controls.ts`.

## D-2250: story world pictures are drawn in their world's art style

- The wall, floor and collectible pictures of the eight story worlds were redrawn (human feedback:
  too simple). Ids, sizes, placements and every word a player can read in them stay.
- The seven built worlds describe each picture once, as shapes, lines and words;
  `tools/worlds/studio.mjs` (and `pixel.mjs`) paints it in the world's default style: sketch, pixel,
  comic, noir, papercraft, storybook or cyber. `tools/worlds/props.mjs` holds what they share.
- Topple & Co. is written by hand, so `tools/worlds/topple-finish.mjs` gives its pictures a
  Lifelike finish (lit and shaded colors, soft shadows, paper grain). Running it again changes
  nothing.
- A picture keeps its world's style when the player picks another style: it is the world's own art.

## SCR-1590: The full map zooms and drags, and opens close on phones

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 07 (full map)
- Change: the full map pinches and drags (up to 6 times the whole floor). On a phone it opens zoomed
  around the player when the floor would fill less than the frame, and a button switches between
  "Whole floor" and "Zoom in". Its header is one line, and a sideways phone puts the floor, search,
  status and legend in a column beside the map. A room search shows the whole floor.
- Reason: human: the map on an upright phone was too small to use.
- Impact: `floor-map.ts` (view maths), `map-view.ts` (gestures).

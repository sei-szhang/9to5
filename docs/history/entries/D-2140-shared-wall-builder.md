## D-2140: One wall builder for story worlds

`tools/worlds/geometry.mjs` builds walls and doors from room polygons for the kit, the Bakery and
Bitmap Basement, so a room is angled by giving it a `poly` while its `rect` still places its
furniture. A story world's bonus, chain, odds and tint are fields of the world, read by the kit.

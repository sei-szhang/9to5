## SCR-1840: Frame rate limit and tiled props on big floors

Settings > Display gets a frame rate limit: Off (the default), 60, 30 or Auto. Auto drops to 30
while frames keep coming late and lifts the limit once drawing is light again. A kind of built-in
prop with many copies is drawn as one instanced mesh per 16 m tile, so only the tiles in view cost
drawing time (human, 2026-12-26: huge floors, unsteady performance). Walls, floors and doors stay
whole: they are few triangles, and splitting them would add draw calls.

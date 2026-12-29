## D-2550: Story worlds write their lines per scenario

Each built world has `tools/worlds/<name>/lines.mjs`: greetings, small talk, one work talk and one
social question of each person for each scenario. The builder puts them in pools and questions kept
to that scenario (`scenarios`), in place of the shared ones, so each scenario asks as many questions
as before, with the same odds and the same kind of best answer. Topple & Co. is written by hand and
got its lines directly. A test (`test/presets/story-lines.test.ts`) checks that an `after` task
belongs to its scenario and that greetings fit a speech bubble.

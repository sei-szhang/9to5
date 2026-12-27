## D-2150: One music prompt per scenario, in one page

`docs/prompts/scenario-music.md` holds a prompt for each of the 24 story world scenarios, and the
world design files link to it instead of holding their own brief. The human asked for wordless
chants, crescendos and other musical ideas, so only sung or spoken words stay ruled out.

Each world also has a prompt for one track that fits all its scenarios, because the human found a
distinct song per scenario hard to generate.

The game needed no change: `cfg/sounds.json` already takes music per scenario (`scenarios`, as
Topple & Co. uses). The world builder now passes `music.scenarios` through, so a built world can
name its new tracks in its `world.mjs`.

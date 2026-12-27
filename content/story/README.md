# content/story/

Worlds made to be played. They ship with the game, are read-only in the app and are listed
under **Story**. One folder per world (`<name>/<name>.world`), with synthetic data only. The
folder name must not be one already used in `content/tutorial/`.

Each world has a design in `docs/world-designs/`, written before its files.

| Folder | World | Design |
| --- | --- | --- |
| `topple-and-co/` | Topple & Co.: three easy weeks at a toy company, for new players | `docs/world-designs/story/topple-and-co.md` |
| `two-names/` | Two Names on the Door: two architecture studios merge onto one floor | `docs/world-designs/story/two-names.md` |
| `bitmap-basement/` | Bitmap Basement: a 1987 game studio ships its cartridge | `docs/world-designs/story/bitmap-basement.md` |

`two-names/` and `bitmap-basement/` are written by `node tools/build-world.mjs <name>` from
`tools/worlds/<name>/`; change them there.

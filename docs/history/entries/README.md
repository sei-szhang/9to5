# New log entries

A new spec change request or decision is a file of its own here, so two branches never edit the same
lines. Do not add to the two logs directly.

- Name the file by its number and a few words: `SCR-1440-picture-zoom.md` or
  `D-1490-zoom-gestures.md`.
- Start it with the same number as a heading: `## SCR-1440: Pictures can be zoomed`. Below it, write
  what an entry in the [spec change requests](../spec-change-requests.md) or the
  [decisions log](../decisions-log.md) holds.
- Nothing else needs to list the file.

`node tools/fold-history.mjs` moves the entries into the two logs, in number order. Run it in a
branch of its own when no other branch is open, such as with the docs update at the end of a round
of changes.

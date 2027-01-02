## D-2590: How the hosted version is split

- Date: 2027-01-02

- One script and one stylesheet, not split by screen: together about 0.7 MB compressed, and a split
  would add downloads that can fail in the middle of a visit.
- File names carry a content hash, so a host may cache them for good. A page left open across a new
  publish can fail to download an old file; it then says to reload. (SCR-1280 kept song names stable
  for this; the catalog, songs and worlds now change together.)
- One file list per world, made at build time by the game's own code, and a catalog in the script, so
  that the Play and Inspector lists need no download.
- The drawings in the picture banks are not simplified: rounding their paths saved 0.4% of the
  single file and changed pixels visibly.

## SCR-2572: Minigames show instructions, not flavor text

- Date / milestone: 2027-01-02, feedback wave of 01-01
- Status: implemented
- Spec sections affected: doc 04 (setup), doc 05 §7; setup schema
- Change: the setup's `minigameText` is removed from the format and from every world. A game shows
  one short instruction (Sudoku gains one), and the interaction panel under it is blank.
- Reason: flavor text distracts new players.
- Impact: a world file that still has `minigameText` no longer matches the schema.

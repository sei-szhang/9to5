## SCR-2200: A base library of models that worlds reference

Asked by human: are assets copied into every world, and can a world bring its own and reference a
base library for the rest.

- Twenty everyday models (desk, chair, table, sofa and so on) were copied into up to 36 worlds. They
  are now in `src/game/props/base/`, once each. A furnishing names one with
  `"modelKey": "base-<name>"`, as minigame objects already name `game-<name>`.
- New optional field `tint` on a furnishing definition: a color mixed half and half into a base
  model's colors. The story world builder writes it in place of a tinted copy of the file.
- A world keeps its own GLB files (`lib/assets/`) for what only it has. A test fails if a shipped
  world copies a base model or repeats another world's model.
- GLB files under `content/` went from 7.9 MB to 2.8 MB, plus 0.7 MB for the base library.
- Library > Objects > Preview lists the base models a world uses after its own.
- A world with its own copies still loads as before.

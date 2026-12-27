## SCR-1950: A world names its default rendering style

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 04 (`.world` fields), 06 (Settings, character select), 07 §10
- Change: the `.world` takes an optional `style`, one of the eight rendering styles; left out means
  Lifelike. Settings stores only a style the player picked (`graphics.styleChoice`); picking the
  world's own style clears it. The colored button is the world's default. Character select portraits
  are drawn in the style in force for that world. The World Editor edits the field.
- Reason: feedback; the human expected the default style to be in the world file.
- Impact on other modules / phases: the old `graphics.style` setting is not read any more, so a
  stored pick is dropped once. Tutorial worlds may set `style`.

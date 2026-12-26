## SCR-1841: Rendering styles, and Lifelike as the default

Settings > Display gets a **Style**, switchable while playing. **Lifelike** is the new default;
**Toybox**, the first look, stays selectable until Lifelike has been checked on a phone (spec 07
§10). The settings gain `graphics.style`; world files gain nothing (human, 2026-12-26).

The built file's policy now allows fonts from data URLs (`font-src data:`), for the style's
embedded Inter font (SIL OFL, `src/render/styles/NOTICE.md`). Ambient occlusion is painted into
the wall shader rather than computed after drawing: a screen-space pass does not see lowered or
see-through walls and would darken the floor behind them.

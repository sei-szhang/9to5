## SCR-2430: the page does not zoom on phones

- **Date / milestone:** 2026-12-28
- **Status:** done
- **Spec sections affected:** 09
- **Change:** neither a pinch nor a double tap zooms the page, popups included. The camera, the maps
  and zoomable pictures keep their own pinch, and popups still scroll. A page the browser zoomed all
  the same can be pinched back. This ends SCR-961's and SCR-1733's "pinching still does".
- **Reason:** human feedback from the first outside player: an accidental zoom in a popup is very hard
  to get out of.
- **Impact:** `index.html` viewport tag, `theme.css`, `src/ui/page-zoom.ts`. Desktop browser zoom is
  unchanged. A player who relied on page zoom to read has the UI scale settings instead.

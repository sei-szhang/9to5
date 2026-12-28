## SCR-2380: A crash while the office loads

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 03, 07 §9
- Change: the end of the log is kept in `localStorage`, so the page after a crash can show it with the
  loading step reached (SCR-2380). After a crash while loading, Graphics quality is saved as Low and a
  notice says so (SCR-2381). Phones and tablets use a smaller shadow map and picture textures and
  compile about four shaders at a time; a floor's music waits for the office to be on screen
  (SCR-2382).
- Reason: human feedback: on an iPhone the browser showed the loading screen twice, then its "Can't
  open this page" screen. The browser had ended the page twice, and nothing was left in the log.

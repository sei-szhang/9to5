## SCR-2320: Lighter drawing, a slow-game notice and a load test

- Date / milestone: 2026-12-27, performance wave
- Status: implemented-pending-spec
- Spec sections affected: 07 §9
- Change: only ceilings that can be seen are drawn (SCR-2320); sound calls a browser refuses are
  taken quietly (SCR-2321); shaders compile behind the loading screen (SCR-2322); a slow game is
  told of, with a way to Display settings (SCR-2323); a lost graphics context is told and logged
  (SCR-2324); a load test plays world after world (SCR-2325); repeated furnishings are instanced
  (SCR-2326); draw counts include a style's extra passes (SCR-2327).
- Reason: the human saw the game lock up or not load properly once, and asked for load tests,
  optimizing from them, and a notice when performance suffers.
- Impact on other modules / phases: the renderer gained `ready`; the Settings form takes a tab to
  open on. Exit now releases the graphics context.

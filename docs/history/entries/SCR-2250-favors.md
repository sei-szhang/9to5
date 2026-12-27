## SCR-2250: Favors, a sure way to Reputation and social capital

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 04 (setup file, task bank), 05 §2, auto play.
- Change: a setup person may carry `favor`, a fetch task that ends with them. It is offered, again
  and again, while the run is below a day's Reputation or social capital goal that it raises. A
  task's reward may add `reputation` and `capital` (to the colors of the offering person's type),
  and its `ep` may be 0. Every story world, and three tutorial worlds, have favors.
- Reason: human request: goals that depend on chance need a deterministic route that takes longer.
- Impact on other modules / phases: setup and task-bank schemas gain optional fields; world checks,
  auto play and hints know favors; a social award may come from a task. Average and careless players
  pass more often.

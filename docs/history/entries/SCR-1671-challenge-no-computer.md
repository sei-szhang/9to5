## SCR-1671: A Challenge may have no start computer

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: doc 04, doc 05 §1
- Change: the layout of a Challenge needs no `canStart` workstation. The run then starts at the
  blueprint's start point, reachability is checked from there, and nothing opens a computer.
- Reason: the human's feedback: a start desk in a Challenge only confuses.
- Impact on other modules / phases: world checks, office checks, session scene, Play screen.

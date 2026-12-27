## SCR-1992: Walls at a slant can be slid along, and pictures hang on curves

- Date / milestone: 2026-12-27, groundwork for the story worlds.
- Status: implemented-pending-spec (docs 04, 07 and 08 updated).
- Spec sections affected: doc 08 §2 (collision), doc 07 §6 (pictures and windows), doc 04.
- Change: walking into a slanted wall slides along it instead of stopping. A wall picture follows
  its wall's angle, and may cross the pieces of a gentle curve.
- Reason: the story worlds have curved and angled walls. Walking with the keyboard stuck at every
  slanted wall, and a picture on one cut into it.
- Impact: none on formats. Axis-aligned walls behave as before. Windows on curves still need one
  straight piece.

## SCR-1732: camera reset, calendar cleanup

- Date / milestone: 2026-12-26, batch 1 bugs
- Status: implemented-pending-spec
- Spec sections affected: doc 05 (meetings), doc 07 (camera), manual
- Change: Reset camera also resets the zoom, leaving first person resets the camera, and the button is off while the camera is locked. Meetings can no longer be deleted. The calendar has no invitation banner, a meeting's tasks line is a number, and times read as 12-hour ones.
- Reason: human feedback.
- Impact on other modules / phases: `rsvp` loses `removed`.

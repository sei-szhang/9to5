## SCR-1733: phone layout and UI scale

- Date / milestone: 2026-12-26, batch 1 bugs
- Status: implemented-pending-spec
- Spec sections affected: doc 06, doc 09 (UI scale, phone layout)
- Change: UI scale offers Auto and 60 to 140 in tens (Auto's large size is 110). The day's end buttons stay in view while the results scroll. A double tap no longer zooms the page; pinching still does. On phones the chat window sits just above Menu, and a sideways phone centers the clock. Touch screens put the menu music player in the page. The World Inspector's title is sized like the others.
- Reason: human feedback.
- Impact on other modules / phases: a saved size that is no longer offered falls back to the default.

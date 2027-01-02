## SCR-2580: The bottom center is always in the middle

- Date: 2027-01-02.
- Status: implemented.
- Spec sections affected: 09 §3 (bottom center, phone layout, toasts).
- Change: the time bar, the interact button and the auto play or hint banner are one column across
  the screen, in the middle at every size. The chat window ends above them. The interact button is
  no longer hidden while the chat window is open on a phone-sized screen. On upright phones the
  clock no longer fills its row up to a notice (replaces SCR-1596): notices stand above it.
- Reason: human feedback. The clock kept a left edge clear of the chat window, so narrowing a
  window shrank it from the right and pushed it off center, then jumped beside **Menu**. Earlier
  fixes added an offset for each size and a measured width.
- Impact: the Menu button has a width of its own, its red mark on the corner; `play-screen/bottom.tsx` is new; `--clock-left` and `--clock-width` are gone. The smoke
  test narrows and widens the window and fails when either is off center.

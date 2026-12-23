## SCR-1460: Notices start in the bottom right corner

- Change: in Play, notices appear in the very bottom right corner, level with the Menu button, and
  stack upward, on desktop and on phones. Where the clock bar and the auto play or hint banner leave
  too little of that corner (auto play on an upright phone, large UI scales, narrow windows), they
  stand above those bars instead. An upright phone shortens the clock bar to make room.
- Reason: human feedback that they appeared too high. They ended where popups end, above the clock
  bar's height, although the corner itself was free.
- Impact on other modules / phases: replaces the notice position of SCR-1192 and SCR-1221. The phone
  smoke test checks that a notice covers neither the Menu button nor the clock bar.

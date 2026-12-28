## SCR-2431: Display and Game in the main menu's Settings again; a Default style

- **Date / milestone:** 2026-12-28
- **Status:** done
- **Spec sections affected:** 06
- **Change:** the main menu's Settings have the Display and Game tabs again (undoes that part of
  SCR-1912; UI stays in a run only). Style has a **Default** choice, selected unless the player picked
  one, which draws each world in its own style. No style is colored as the default any more (ends
  SCR-1950's mark). Picking the style a world already has now keeps it for every world.
- **Reason:** human feedback.
- **Impact:** game UI only; stored settings are unchanged (no `styleChoice` means Default).

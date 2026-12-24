## SCR-1550: One button style, colored by what a press does

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: doc 09 §3 (Button)
- Change: every button on menus, editors and in play shares one style in the heading face. Its color says
  what a press does (open, main, start, again, aid, lose, game key). No button is gray. Minigame Submit
  turns from blue to green, like every other commit button.
- Reason: feedback from the human: buttons looked different from each other and like boring gray buttons.
- Impact on other modules / phases: styles only; new buttons use a `ui-button--*` class.

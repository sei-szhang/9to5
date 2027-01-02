## SCR-2590: A locked door names the room on the other side

- Date / milestone: 2027-01-01 wave, point 1
- Status: implemented
- Spec sections affected: doc 05 §6
- Change: human decision. The refusal at a locked door, and its map label while the player stands beside it,
  name the room behind the door as seen from where the player is.
- Reason: the message could say the room the player was in was locked.
- Impact on other modules / phases: `AccessState.message` takes the name; `beyondDoor` finds it.

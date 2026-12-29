## D-2530: "Same room" means the blueprint's room

The rule of SCR-2490 compares the room under the player with the room of the thing, not a line of
sight: two halves of an open area that the blueprint draws as two rooms are two rooms. Every shipped
world keeps a place to stand for everything (`test/presets/reach-in-room.test.ts`).

// The mill's plan: round and eight-sided floors as short straight walls, around one spiral stair.
import { polar as around } from "../geometry.mjs";
import { blueprintFile, stackedFloors, throughAllFloors } from "../kit/blueprint.mjs";

export const C = [7.5, 7.5];

/** The point `r` meters from the mill's axis at `deg`. */
export const polar = (r, deg) => around(C, r, deg);

/** Points along a circle from `from` to `to` degrees in `n` straight pieces. */
export const arc = (r, from, to, n) =>
  Array.from({ length: n + 1 }, (_, i) => polar(r, from + ((to - from) * i) / n));

/** The stair is at one point of every floor, or at a point for each. */
export const blueprint = ({ name, building, floors, rooms, stair, start, exit }) =>
  blueprintFile({
    building,
    name,
    floors: stackedFloors({ floors, rooms, exit, signId: "f1-poi-0" }),
    connectors: [
      throughAllFloors(floors, "stairs", "Spiral stair", (i) =>
        Array.isArray(stair[0]) ? stair[i] : stair,
      ),
    ],
    start: { floor: "f1-floor", at: start },
  });

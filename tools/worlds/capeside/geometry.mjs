// A tower's plan: rectangular and round floors, with one stair and one lift through all of them.
import { blueprintFile, stackedFloors, throughAllFloors } from "../kit/blueprint.mjs";

/** `rooms` carry `level`, `poly` and `door: { to, at, width?, kind? }`. The start is upstairs. */
export const blueprint = ({ name, building, floors, rooms, stairs, lift, start, exit }) =>
  blueprintFile({
    building,
    name,
    floors: stackedFloors({ floors, rooms, exit, signId: "f1-poi-exit" }),
    connectors: [
      throughAllFloors(floors, "stairs", "Stairs", (i) => stairs[i]),
      throughAllFloors(floors, "elevator", "Lift", (i) => lift[i]),
    ],
    start: { floor: "f2-floor", at: start },
  });

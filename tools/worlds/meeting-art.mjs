// A world's meeting picture (SCR-2460): its own meeting room behind the table, and its own people
// round it, drawn from their looks. Each world gives the room; the people and the table are shared.
import { person } from "./props.mjs";
import { dark, light } from "./studio.mjs";

/** How one of the people bank's looks is drawn. */
export function figure(look = {}, extra = {}) {
  const long = look.top === "dress" || look.gender === "female";
  return {
    shirt: look.clothingColor,
    legs: look.bottomColor,
    skin: look.skinColor,
    hair: look.hairColor,
    style: look.hair === false ? "bald" : long ? "long" : "short",
    ...extra,
  };
}

/** Where heads stand, left to right: the middle one is a little further back. */
const SEATS = {
  2: [72, 168],
  3: [56, 120, 184],
  4: [42, 94, 146, 198],
  5: [32, 76, 120, 164, 208],
  6: [28, 65, 102, 138, 175, 212],
};

/**
 * A 240 by 180 picture: `room` draws what is behind the table, `cast` sits at it, `table` is its
 * color and `things` draws what lies on it (its top is at y 122).
 */
export function meetingPicture(S, { bg, room, cast, table, things }) {
  return S.picture(240, 180, { frame: "full", bg }, (a) => {
    room(a);
    const seats = SEATS[cast.length];
    cast.forEach((c, i) => {
      const middle = 1 - Math.abs(i - (cast.length - 1) / 2) / cast.length;
      person(a, seats[i], 156 - middle * 6, cast.length > 4 ? 0.72 : 0.84, c);
    });
    a.poly(
      [
        [18, 118],
        [222, 118],
        [240, 152],
        [0, 152],
      ],
      table,
    );
    a.rect(0, 152, 240, 10, dark(table, 0.3));
    a.rect(20, 162, 10, 18, dark(table, 0.45));
    a.rect(210, 162, 10, 18, dark(table, 0.45));
    a.line(
      [
        [22, 122],
        [218, 122],
      ],
      light(table, 0.25),
      2,
    );
    things(a);
  });
}

// Short forms the worlds are written with.
import { round } from "./kit/common.mjs";

export { round };

/** The corners of a rectangle. */
export const box = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** Tasks of a day. `giver` is a person who offers one; without it, `mail` brings it. */
export const mail = (sender, subject, body) => [sender, subject, body];
const task = (id, title, kind, rest) => ({ id, title, kind, ...rest });

export const talk = (id, title, to, rest) => task(id, title, "talk", { to, ...rest });
export const fetch = (id, title, from, to, item, rest) =>
  task(id, title, "fetch", { from, to, item, ...rest });
export const quiz = (id, title, q, rest) => task(id, title, "quiz", { q, ...rest });
export const game = (id, title, gameType, rest) =>
  task(id, title, "game", { game: gameType, ...rest });

/** How a person looks. No hair color means no hair. */
export const look = (
  height,
  size,
  skinColor,
  top,
  clothingColor,
  bottomColor,
  hairColor,
  gender,
  voice,
  bottom = "pants",
) => ({
  height,
  size,
  skinColor,
  top,
  clothingColor,
  bottom,
  bottomColor,
  hair: hairColor !== null,
  ...(hairColor === null ? {} : { hairColor }),
  gender,
  ...(voice ? { voice: `game-hello-${voice}` } : {}),
});

/** An object of the building. A solid one is used from in front, except a seat or a decoration. */
export const def = (id, label, kind, sizeM, extra = {}) => {
  const solid = extra.solid ?? true;
  return {
    id,
    label,
    kind,
    sizeM,
    solid,
    ...(solid && kind !== "seat" && kind !== "decor"
      ? { interactionOffsetM: [0, sizeM[1] / 2 + 0.55] }
      : {}),
    ...extra,
  };
};

/** A picture on a wall, `offsetM` meters along it; `popup` is its title and text when looked at. */
export const wall = (
  id,
  image,
  room,
  side,
  offsetM,
  popup,
  widthM = 1.5,
  heightM = 1.15,
  more = {},
) => [
  id,
  image,
  room,
  side,
  offsetM,
  widthM,
  heightM,
  { ...(popup ? { popup: { title: popup[0], text: popup[1] } } : {}), ...more },
];

/** A picture laid on the floor, its middle at `atPct` of the room. */
export const floor = (id, image, room, atPct, popup, widthM = 1.5, heightM = 1.1, more = {}) =>
  wall(id, image, room, "floor", atPct, popup, widthM, heightM, more);

/** Extras of a picture or object that is there on these days only. */
export const on = (...days) => ({ days });

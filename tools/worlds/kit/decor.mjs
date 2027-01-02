/** What makes the building a place: collectibles, pictures and music. */
import { round } from "./common.mjs";
import { scenarioParts } from "./looks.mjs";

/** Writes the collectibles, the images and where pictures hang. */
export function writePictures({ world, write, head, spot, scale }) {
  write("cfg/collectibles.json", {
    ...head("collectibles", "Collectibles"),
    sets: [
      {
        ...world.collectibles.set,
        items: world.collectibles.items.map(([id, itemName, hint, flavor, room, atPct]) => ({
          id,
          name: itemName,
          hint,
          flavor,
          imageId: id,
          ...spot.at(room),
          atPct,
        })),
      },
    ],
  });
  write("lib/image-bank.json", { ...head("image-bank", "Images"), images: world.images });
  /** A wall picture, or one on the floor when its side is "floor" (then `offsetM` is `atPct`). */
  const entry = ([id, imageId, room, side, offsetM, widthM, heightM, extra]) => ({
    id,
    imageId,
    ...spot.at(room),
    ...(side === "floor"
      ? { on: "floor", atPct: offsetM }
      : {
          on: "wall",
          side,
          offsetM: offsetM === undefined ? undefined : round(offsetM * scale),
          bottomM: 1,
        }),
    widthM,
    heightM,
    ...(extra ?? {}),
  });
  write("cfg/pictures.json", {
    ...head("picture-layout", "Pictures"),
    buildingId: world.building.id,
    desktopImageId: "logo-mark",
    pictures: world.pictures.map(entry),
    ...scenarioParts(world, (look) => ({
      pictures: (look.pictures ?? []).map(entry),
      remove: look.removePictures,
    })),
  });
}

/** Writes the world's song and what each scenario plays. */
export function writeMusic({ world, write, head }) {
  write("lib/audio-bank.json", {
    ...head("audio-bank", "Audio"),
    clips: [
      {
        id: world.music.clip,
        label: world.music.title,
        kind: "music",
        file: `audio/${world.music.clip}.mp3`,
        credit: "Claude",
        mood: world.music.mood,
      },
    ],
  });
  write("cfg/sounds.json", {
    ...head("sound-layout", "Sounds"),
    buildingId: world.building.id,
    mood: world.music.mood,
    music: { default: world.music.clip },
    // Per scenario id: what that scenario plays instead (see the sound layout schema).
    scenarios: world.music.scenarios,
  });
}

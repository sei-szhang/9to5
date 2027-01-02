// How each week of Bitmap Basement looks (docs/world-designs/story/bitmap-basement.md, "The look
// of each week"). The building as world.mjs has it is the first week's; see kit/looks.mjs.
import { floor, on, wall } from "../parts.mjs";

const F = "front";

export const LOOK_ART = [
  ["bb-gold", "calendar", "Gold by Thursday", "#C9423C", "#1A1A2E", "THU"],
  ["bb-bugs", "list", "Bugs left", "#C9423C", "#2E8B57"],
  ["bb-shipped", "rosette", "Square Dragon shipped", "#C9423C", "#F2C94C", "GOLD"],
  ["bb-boxes", "poster", "Box art: four ideas", "#7B4BC4", "#F2C94C", "4 KB"],
  ["bb-budget", "chart", "Bytes: who wants them", "#7B4BC4", "#C9423C"],
  ["bb-floor", "rug", "The title screen", "#7B4BC4", "#E86FA8"],
  ["bb-freeze", "warning", "Do not switch off", "#2F7F95", "#C9423C", "FROZEN"],
  ["bb-trace", "plan", "Where it hangs", "#2F7F95", "#C9423C"],
  ["bb-returns", "letters", "Cartridges sent back", "#9FD6E0", "#C9423C"],
  ["bb-burn", "scorch", "Where board three died", "#33343F", "#F2994A"],
];

export const LOOK_PRESETS = [
  { id: "boxart", label: "Box art: hot pink", floorColor: "#4A2048", wallColor: "#E88AC0" },
  { id: "freeze", label: "Frozen: cold teal", floorColor: "#16343C", wallColor: "#6FB8C4" },
  { id: "night", label: "Late nights", floorColor: "#23233A", wallColor: "#8B8FB8" },
];

const goingGold = {
  pictures: [
    wall("f-gold", "bb-gold", F, "north", 4, undefined, 1.5, 1.15, on("mon", "tue", "wed")),
    wall("f-bugs", "bb-bugs", F, "west", 3, undefined, 1.4, 1.1, on("tue", "wed", "thu")),
    wall("f-done", "bb-shipped", F, "north", 4, undefined, 1.5, 1.15, on("thu", "fri")),
  ],
  add: [["gold-bunting", "bunting", F, [5.5, 0.15], 0, on("thu", "fri")]],
};

const boxArtWar = {
  rooms: { front: "boxart", north: "night", south: "night" },
  move: {
    terminal: [F, [1.4, 4.4], 270],
    "front-sofa": [F, [10.4, 2.4], 90],
    "dot-printer": [F, [10.4, 6], 90],
    "front-cabinet": [F, [1.2, 0.4], 0],
  },
  add: [
    ["art-board", "whiteboard", F, [3.4, 0.2], 0],
    ["art-table", "light-table", F, [2.6, 5.2], 0],
    ["art-pizza", "pizza-stack", F, [6.5, 7.8], 0],
    ["shipped-boxes", "box-shelf", F, [0.35, 6.4], 270],
  ],
  pictures: [
    wall("f-shipped", "bb-shipped", F, "north", 4.6, [
      "Square Dragon",
      "Last week's box, framed. Someone has drawn a ninth level on the glass.",
    ]),
    floor(
      "f-title",
      "bb-floor",
      F,
      [52, 58],
      ["The title screen", "Lumen laid it out in tape at midnight. Nova trips on it."],
      2.6,
      1.9,
    ),
    wall("f-ideas", "bb-boxes", F, "east", 3, undefined, 1.4, 1.1, on("tue", "wed", "thu")),
    wall("f-bytes", "bb-budget", F, "west", 7, undefined, 1.4, 1.1, on("wed", "thu")),
  ],
};

const cursedCartridge = {
  rooms: { front: "freeze", north: "freeze", south: "freeze", pit: "night" },
  move: {
    terminal: [F, [2, 6.6], 180],
    "front-sofa": [F, [10.4, 2.2], 90],
    "front-plant": [F, [10.5, 8.4], 0],
    "dot-printer": [F, [0.4, 3], 270],
  },
  add: [
    ["dead-rack", "server-rack", F, [10.4, 5.2], 90],
    ["dead-reel", "cable-reel", F, [4.6, 5.6], 0],
    ["dead-reel-2", "cable-reel", F, [5.5, 7.6], 0],
    ["dead-tapes", "tape-shelf", F, [0.35, 5], 270],
    ["dead-foam", "foam", F, [5.4, 0.2], 0],
  ],
  pictures: [
    floor(
      "f-burn",
      "bb-burn",
      F,
      [68, 70],
      ["Board three", "It smoked at 3 a.m. Parity has chalked an outline round it."],
      2.2,
      1.7,
    ),
    wall("f-frozen", "bb-freeze", F, "north", 4),
    wall("f-trace", "bb-trace", F, "west", 6.6),
    wall("f-returns", "bb-returns", F, "east", 4, undefined, 1.4, 1.1, on("tue", "wed", "thu")),
  ],
};

export const LOOKS = {
  "going-gold": goingGold,
  "box-art-war": boxArtWar,
  "cursed-cartridge": cursedCartridge,
};

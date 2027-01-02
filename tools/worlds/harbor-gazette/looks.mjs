// How each week of The Harbor Gazette looks (docs/world-designs/story/harbor-gazette.md, "The look
// of each week"). The building as world.mjs has it is the first week's; see kit/looks.mjs.
import { floor, on, wall } from "../parts.mjs";

const M = "mail";

export const LOOK_ART = [
  ["hg-hundred", "banner", "A hundred years on Friday", "#3A3A3A", "#8A8A8A", "100 YEARS"],
  ["hg-countdown", "calendar", "Centennial run", "#3A3A3A", "#111111", "FRI"],
  ["hg-first", "portrait", "The Centennial front page", "#C9C4B4", "#3A3A3A", "100th EDITION"],
  ["hg-claims", "list", "Three claims, two sources each", "#2A2A2A", "#777777"],
  ["hg-pins", "plan", "Who says they saw what", "#555555", "#111111"],
  ["hg-prints", "prints", "Wet boots to the morgue", "#444444", "#444444"],
  ["hg-sold", "warning", "Under offer", "#222222", "#555555", "FOR SALE"],
  ["hg-boxes", "parcel", "Packed for the buyer", "#A59C88", "#333333"],
  ["hg-papers", "letters", "The small print, everywhere", "#D8D2C0", "#222222"],
];

export const LOOK_PRESETS = [
  { id: "extra", label: "Extra! bright newsprint", floorColor: "#B9B2A0", wallColor: "#F2EEDF" },
  { id: "lastpage", label: "Last edition: ink", floorColor: "#55555C", wallColor: "#8C8C94" },
];

const stopThePress = {
  pictures: [
    wall("m-count", "hg-countdown", M, "north", 1.6, undefined, 1.4, 1.1, on("mon", "tue", "wed")),
    wall("m-hundred", "hg-hundred", M, "north", 1.6, undefined, 1.8, 1.15, on("thu", "fri")),
  ],
  add: [["hundred-bunting", "bunting", M, [37, 2.6], 351, on("thu", "fri")]],
};

const extraExtra = {
  rooms: { mail: "extra", newsroom: "extra" },
  move: {
    "copy-desk": [M, [36.4, 9.4], 180],
    "mail-pigeonholes": [M, [34.5, 4.6], 270],
    "mail-sacks": [M, [39.4, 3.2], 90],
  },
  add: [
    ["claims-desk", "typing-desk", M, [38.6, 6.4], 90],
    ["claims-stacks", "stacks", M, [37.2, 2.8], 351],
  ],
  pictures: [
    floor(
      "m-pins",
      "hg-pins",
      M,
      [48, 55],
      ["The wall, on the floor", "Three claims, red string, and one coffee ring marked “deed?”."],
      2.4,
      1.8,
    ),
    wall("m-first", "hg-first", M, "east", 3.5, [
      "The Centennial Edition",
      "Framed last Friday. A Tidewire printout is taped across one corner.",
    ]),
    wall("m-claims", "hg-claims", M, "north", 1.6, undefined, 1.4, 1.1, on("tue", "wed", "thu")),
  ],
};

const finalEdition = {
  rooms: { mail: "lastpage", newsroom: "lastpage" },
  move: {
    "copy-desk": [M, [38.8, 7.4], 90],
    "mail-pigeonholes": [M, [34.5, 4.2], 270],
    "mail-sacks": [M, [35.4, 9.4], 0],
  },
  add: [
    ["sale-crates", "crates", M, [39.4, 3], 90],
    ["sale-crates-2", "crates", M, [39.4, 4.1], 90],
    ["sale-crates-3", "crates", M, [39.4, 10.2], 90],
    ["sale-safe", "safe", M, [36.4, 3.4], 351],
  ],
  pictures: [
    floor(
      "m-papers",
      "hg-papers",
      M,
      [45, 55],
      ["The small print", "Page forty of the sale. Somebody has underlined “the morgue”."],
      4.2,
      3.2,
    ),
    wall("m-sold", "hg-sold", M, "north", 1.6),
    wall("m-packed", "hg-boxes", M, "east", 3.5, undefined, 1.4, 1.1, on("wed", "thu", "fri")),
    floor("m-prints", "hg-prints", M, [40, 28], undefined, 1.6, 1.2, on("thu", "fri")),
  ],
};

export const LOOKS = {
  "stop-the-press": stopThePress,
  "extra-extra": extraExtra,
  "final-edition": finalEdition,
};

// How each week of The Little Museum looks (docs/world-designs/story/little-museum.md, "The look
// of each week"). The building as world.mjs has it is the first week's; see kit/looks.mjs.
import { floor, on, wall } from "../parts.mjs";

const F = "front-desk";

export const LOOK_ART = [
  ["lm-crates", "list", "Crates opened", "#5B7F4B", "#C96B4B"],
  ["lm-soon", "poster", "The new room", "#5B7F4B", "#E9B44C", "FRIDAY"],
  ["lm-name", "banner", "Name the dinosaur", "#C96B4B", "#E9B44C", "WHO?"],
  ["lm-speckle", "portrait", "Speckle, by a visitor", "#CFE3E4", "#5B7F4B", "SPECKLE"],
  ["lm-tracks", "prints", "Speckle's footprints", "#5B7F4B", "#5B7F4B"],
  ["lm-loans", "calendar", "Loans due", "#3F6E8C", "#C96B4B", "5 LOANS"],
  ["lm-routes", "plan", "Where each loan goes", "#3F6E8C", "#C96B4B"],
  ["lm-mixed", "warning", "Labels under review", "#8C4A6B", "#C96B4B", "CHECK"],
  ["lm-labels", "letters", "Every label, off", "#F2D9CE", "#8C4A6B"],
  ["lm-tour", "poster", "Friday's tour", "#8C4A6B", "#E9B44C", "2 PM"],
];

export const LOOK_PRESETS = [
  { id: "loans", label: "Loans week: harbour blue", floorColor: "#3F6E8C", wallColor: "#A9D0E0" },
  { id: "muddle", label: "Muddle: plum card", floorColor: "#6E3F62", wallColor: "#E0B6D2" },
];

const dinosaurRoom = {
  pictures: [
    wall("f-soon", "lm-soon", F, "north", 1.5, undefined, 1.4, 1.1, on("tue", "wed", "thu")),
    wall("f-who", "lm-name", F, "north", 1.5, undefined, 1.6, 1.15, on("fri")),
    wall("f-open", "lm-crates", F, "east", 2.9, undefined, 1.3, 1, on("wed", "thu")),
  ],
  add: [["dino-bunting", "bunting", F, [2.5, 0.95], 0, on("fri")]],
};

const borrowedCollection = {
  rooms: { "front-desk": "loans", cafe: "loans" },
  move: {
    "catalogue-desk": [F, [2.4, 0.9], 0],
    "front-drawer": [F, [0.45, 4.4], 270],
    "front-tree": [F, [4.4, 6.4], 0],
    "front-shelf": [F, [4.6, 3.4], 90],
  },
  add: [
    ["loan-case", "glass-case", F, [1.4, 5.2], 0],
    ["loan-crate", "crate", F, [3.6, 5.5], 0],
  ],
  pictures: [
    floor(
      "f-tracks",
      "lm-tracks",
      F,
      [50, 56],
      ["Speckle's footprints", "Painted for opening day. Children still walk them backwards."],
      2.2,
      1.7,
    ),
    wall("f-speckle", "lm-speckle", F, "east", 2, [
      "Speckle",
      "Drawn by a visitor aged six, who gave the dinosaur eyebrows.",
    ]),
    wall("f-loans", "lm-loans", F, "west", 2.5, undefined, 1.4, 1.1, on("mon", "tue", "wed")),
    wall("f-routes", "lm-routes", F, "south", 1.1, undefined, 1.5, 1.15, on("wed", "thu", "fri")),
  ],
};

const shuffledLabels = {
  rooms: { "front-desk": "muddle", cafe: "muddle" },
  move: {
    "catalogue-desk": [F, [3.4, 4.4], 90],
    "front-drawer": [F, [0.45, 2.8], 270],
    "front-shelf": [F, [4.6, 1.9], 90],
    "desk-tray": [F, [0.5, 4.6], 270],
    "front-tree": [F, [4.4, 0.6], 0],
  },
  add: [
    ["the-vase", "vase-plinth", F, [1.6, 5.8], 0],
    ["label-cabinet", "drawer-cabinet", F, [3.4, 6.5], 180],
  ],
  pictures: [
    floor(
      "f-labels",
      "lm-labels",
      F,
      [42, 44],
      ["Every label", "The whale is currently labelled “teaspoon, silver”."],
      2,
      1.5,
    ),
    wall("f-check", "lm-mixed", F, "north", 1.5),
    wall("f-tour", "lm-tour", F, "east", 5.4, undefined, 1.3, 1, on("wed", "thu", "fri")),
  ],
};

export const LOOKS = {
  "dinosaur-room": dinosaurRoom,
  "borrowed-collection": borrowedCollection,
  "shuffled-labels": shuffledLabels,
};

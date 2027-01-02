// How each week of Two Names on the Door looks (docs/world-designs/story/two-names.md, "The look
// of each week"). The building as world.mjs has it is the first week's; see kit/looks.mjs.
import { floor, wall } from "../parts.mjs";

const G = "gallery";
const on = (...days) => ({ days });

export const LOOK_PRESETS = [
  { id: "river", label: "River green: the entry", floorColor: "#4F8F8C", wallColor: "#A6DCD0" },
  { id: "crit", label: "Crit yellow", floorColor: "#A98A63", wallColor: "#F6E2A8" },
  { id: "overdue", label: "Overdue: plum grey", floorColor: "#665073", wallColor: "#C6B3DC" },
  { id: "tired", label: "Tired: unpainted", floorColor: "#8B857A", wallColor: "#D6D2C8" },
];

// Week one: the two halves find their way into one office, a little more each day.
const twoKitchens = {
  pictures: [
    wall("g-tools", "tool-lists", G, "north", 17, undefined, 1.5, 1.15, on("tue", "wed")),
    wall("g-chairs", "chair-count", G, "north", 25, undefined, 1.5, 1.15, on("wed", "thu")),
    wall("g-ballot", "name-ballot", "commons", "south", 8.4, undefined, 1.3, 1, on("thu")),
    wall("g-banner", "new-name", "commons", "south", 8.4, undefined, 1.5, 1.15, on("fri")),
  ],
  add: [["fri-bunting", "bunting", "commons", [5, 0.15], 0, on("fri")]],
};

// Week two: the reading room takes over. The drafting table faces the south wall, the model stands
// beside it, and both schemes are up in the Commons. The new name from week one is on the wall.
const firstProject = {
  rooms: { library: "river", commons: "crit" },
  move: {
    "drafting-table": ["library", [1.4, 6.8], 180],
    "lib-bookcase": ["library", [4.65, 0.9], 90],
    "lib-sofa": ["library", [0.55, 2.6], 270],
  },
  add: [
    ["lib-model", "model-table", "library", [4.2, 4], 90],
    ["lib-board", "whiteboard", "library", [4.85, 6], 90],
    ["yard-board", "whiteboard", "commons", [8.1, 6.9], 180],
    ["thu-bunting", "bunting", G, [26.5, 0.15], 0, on("fri")],
  ],
  pictures: [
    floor(
      "site-rug",
      "site-plan",
      "library",
      [52, 42],
      ["The slope", "Wynn has drawn the old path to the river on it, twice."],
      2,
      1.5,
    ),
    wall("lib-banner", "new-name", "library", "south", 3.6, [
      "The new name",
      "Left up since the unveiling. Nobody will be first to take it down.",
    ]),
    wall("g-due", "entry-due", G, "north", 25, undefined),
    wall(
      "c-roof",
      "scheme-roof",
      "commons",
      "south",
      8.4,
      undefined,
      1.5,
      1.15,
      on("tue", "wed", "thu"),
    ),
    wall("g-yard", "scheme-yard", G, "north", 17, undefined, 1.5, 1.15, on("tue", "wed", "thu")),
    wall("c-sent", "sent-parcel", "commons", "south", 8.4, undefined, 1.3, 1, on("fri")),
  ],
};

// Week three: a year on and late. The model sits in a case, boxes pile up, the long table is shoved
// to the wall with no chairs, and each side has taken chairs back to its own kitchen.
const oneYearOn = {
  rooms: { library: "overdue", commons: "tired", gallery: "tired" },
  move: {
    "drafting-table": ["library", [3.6, 2.2], 90],
    "lib-bookcase": ["library", [3, 7.2], 180],
    "lib-sofa": ["library", [0.55, 2.4], 270],
    "long-table": ["commons", [5.6, 0.7]],
    "commons-chair-1": ["larkin-kitchen", [3.4, 4.4], 270],
    "commons-chair-2": ["odunsi-kitchen", [3, 3.8], 270],
  },
  remove: ["lib-plant", "commons-chair-3", "commons-chair-4", "commons-chair-5"],
  add: [
    ["lib-case", "glass-case", "library", [0.65, 5]],
    ["lib-boxes", "crates", "library", [0.55, 6.9], 180],
    ["lib-boxes-2", "crates", "library", [1.5, 6.9], 180],
    ["commons-boxes", "crates", "commons", [6.9, 6.8], 180],
    ["fri-bunting", "bunting", "commons", [5, 0.15], 0, on("fri")],
  ],
  pictures: [
    floor(
      "lib-letters",
      "unopened",
      "library",
      [50, 45],
      ["The post", "Six from the council, none opened. The top one says “third reminder”."],
      1.6,
      1.2,
    ),
    wall("lib-late", "late-chart", "library", "south", 3.6, [
      "The programme",
      "Red is how far each part has slipped. Somebody stopped drawing in March.",
    ]),
    wall("g-kettles", "two-kettles", G, "north", 17),
    wall("g-late", "late-chart", G, "north", 25),
    wall(
      "c-napkin",
      "framed-napkin",
      "commons",
      "south",
      8.4,
      undefined,
      1.3,
      1,
      on("wed", "thu", "fri"),
    ),
    wall("g-supper", "soup-night", G, "south", 29, undefined, 1.5, 1.15, on("thu", "fri")),
  ],
};

export const LOOKS = {
  "two-kitchens": twoKitchens,
  "first-project": firstProject,
  "one-year-on": oneYearOn,
};

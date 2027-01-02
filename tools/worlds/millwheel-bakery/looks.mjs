// How each week of The Millwheel Bakery looks (docs/world-designs/story/millwheel-bakery.md, "The
// look of each week"). The building as world.mjs has it is the first week's; see kit/looks.mjs.
import { floor, on, wall } from "../parts.mjs";

const S = "shop";

export const LOOK_ART = [
  ["mb-fair", "poster", "The valley fair", "#C0503C", "#E9B44C", "WED"],
  ["mb-bunting", "banner", "Fair week", "#C0503C", "#E9B44C", "THE FAIR"],
  ["mb-rosette", "rosette", "Tallest cake in the valley", "#C0503C", "#5B7F8C", "1st"],
  ["mb-crumbs", "confetti", "Fair day, still on the boards", "#C0503C", "#5B7F8C"],
  ["mb-missing", "portrait", "Missing: one starter", "#F6D9A8", "#7A5638", "HAVE YOU SEEN"],
  ["mb-floury", "prints", "Floury prints", "#FFFDF4", "#FFFDF4"],
  ["mb-rota", "calendar", "Feed the starter", "#7A5638", "#C0503C", "FEED"],
  ["mb-banner", "banner", "Three weddings", "#C96B8A", "#E9B44C", "AT NOON"],
  ["mb-orders", "list", "Three cakes, one oven", "#C96B8A", "#5B7F4B"],
  ["mb-petals", "rug", "An aisle for the cakes", "#C96B8A", "#F8DCE2"],
];

export const LOOK_PRESETS = [
  {
    id: "sourdough",
    label: "Starter hunt: dusk blue",
    floorColor: "#5A6478",
    wallColor: "#C4D0E8",
  },
  { id: "blush", label: "Wedding blush", floorColor: "#A85C70", wallColor: "#FAD0DA" },
];

const fairWeek = {
  pictures: [
    wall("s-fair", "mb-fair", S, "east", 4, undefined, 1.4, 1.1, on("mon", "tue", "wed")),
    wall("s-prize", "mb-rosette", S, "east", 4, undefined, 1.4, 1.1, on("thu", "fri")),
    wall("s-flags", "mb-bunting", S, "west", 1.2, undefined, 1.6, 1.15, on("tue", "wed")),
  ],
  add: [["fair-bunting", "bunting", S, [11.6, 0.65], 0, on("tue", "wed")]],
};

const runawayStarter = {
  rooms: { shop: "sourdough" },
  move: {
    "order-board": [S, [13.6, 2.4], 90],
    counter: [S, [10.6, 3.2], 0],
    "shop-bench": [S, [1.8, 4.4], 180],
    "shop-planter": [S, [13.6, 5], 0],
  },
  add: [
    ["empty-crock", "crock-shelf", S, [11.4, 0.75], 0],
    ["night-sacks", "sacks", S, [3.2, 3], 0],
  ],
  pictures: [
    floor(
      "s-prints",
      "mb-floury",
      S,
      [68, 55],
      ["Prints", "Some have five toes. Some are webbed. All are floury."],
      2.4,
      1.8,
    ),
    wall("s-rosette", "mb-rosette", S, "north", 11.1, [
      "Last week's rosette",
      "Still smells faintly of buttercream.",
    ]),
    wall("s-missing", "mb-missing", S, "west", 1.2),
    wall("s-rota", "mb-rota", S, "east", 4, undefined, 1.3, 1, on("wed")),
  ],
};

const threeWeddings = {
  rooms: { shop: "blush" },
  move: {
    "order-board": [S, [12.9, 3.6], 0],
    counter: [S, [4.6, 4.4], 180],
    "shop-bench": [S, [14.6, 3.9], 90],
    "shop-planter": [S, [13.6, 5], 0],
  },
  add: [
    ["cake-one", "cake-stand", S, [12, 1.3], 0],
    ["cake-two", "cake-stand", S, [10.2, 1.3], 0],
    ["cake-three", "cake-stand", S, [8.4, 1.3], 0],
    ["wedding-bunting", "bunting", S, [12, 0.65], 0, on("tue", "wed")],
  ],
  pictures: [
    floor(
      "s-aisle",
      "mb-petals",
      S,
      [70, 55],
      ["The aisle", "Laid so three cakes can leave without meeting."],
      2.4,
      1.8,
    ),
    wall("s-banner", "mb-banner", S, "west", 1.2, undefined, 1.6, 1.15),
    wall("s-orders", "mb-orders", S, "east", 4),
  ],
};

export const LOOKS = {
  "fair-week": fairWeek,
  "runaway-starter": runawayStarter,
  "three-weddings": threeWeddings,
};

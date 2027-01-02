// How each week of Skyport Nine looks (docs/world-designs/story/skyport-nine.md, "The look of each
// week"). The building as world.mjs has it is the first week's; see kit/looks.mjs.
import { floor, on, wall } from "../parts.mjs";

const A = "arrivals";

export const LOOK_ART = [
  ["sp-crowd", "chart", "Passengers, by day", "#2BD9A6", "#FF7AB8"],
  ["sp-works", "poster", "Fireworks on the pier", "#9D6BFF", "#FFD23F", "FRI"],
  ["sp-litter", "confetti", "Festival on the floor", "#FF7AB8", "#2BD9A6"],
  ["sp-champs", "rosette", "Busiest week, no bumps", "#9D6BFF", "#2BD9A6", "9"],
  ["sp-lost", "warning", "Three bags, wrong flights", "#FF7AB8", "#C0392B", "LOST"],
  ["sp-routes", "plan", "Where each one went", "#2BD9A6", "#FF7AB8"],
  ["sp-tags", "letters", "Tags without bags", "#FFD23F", "#9D6BFF"],
  ["sp-visit", "banner", "A visit to a sister city", "#C0392B", "#FFD23F", "BON VOYAGE"],
  ["sp-carpet", "rug", "The red carpet", "#A8283A", "#D9455A"],
  ["sp-press", "list", "Reporters in the lounge", "#C0392B", "#2BD9A6"],
];

export const LOOK_PRESETS = [
  { id: "lostbags", label: "Lost bags: plum", floorColor: "#A24FC9", wallColor: "#F0A8E8" },
  { id: "state", label: "State visit: crimson", floorColor: "#C0354F", wallColor: "#FFD27A" },
];

const festivalRush = {
  pictures: [
    wall("a-crowd", "sp-crowd", A, "north", 18, undefined, 1.6, 1.2, on("tue", "wed", "thu")),
    wall("a-works", "sp-works", A, "north", 35.5, undefined, 1.6, 1.2, on("thu", "fri")),
    floor("a-litter", "sp-litter", A, [44, 55], undefined, 3, 2.2, on("fri")),
  ],
  add: [["fest-bunting", "bunting", A, [20, 0.95], 0, on("wed", "thu", "fri")]],
};

const lostLuggage = {
  rooms: { arrivals: "lostbags" },
  move: {
    pylon: [A, [8.6, 3.2], 0],
    "arrivals-pods": [A, [33, 0.55], 0],
    "arrivals-pods-b": [A, [37, 0.55], 0],
    "arrivals-tree": [A, [17, 1], 0],
    "arrivals-locker": [A, [25, 0.35], 0],
  },
  add: [
    ["lost-rack", "rack", A, [4.4, 0.5], 0],
    ["lost-locker", "locker", A, [7, 0.35], 0],
    ["lost-cart", "cart", A, [4, 2.4], 30],
    ["lost-cart-2", "cart", A, [12.5, 3.6], 340],
  ],
  pictures: [
    floor(
      "a-routes",
      "sp-routes",
      A,
      [12, 60],
      ["Where each one went", "The cello has been to three cities. It has never been happier."],
      8,
      3.8,
    ),
    wall("a-champs", "sp-champs", A, "north", 11, [
      "Last week",
      "The tower sent a rosette. It has already been lost once.",
    ]),
    wall("a-lost", "sp-lost", A, "north", 5),
    wall("a-tags", "sp-tags", A, "north", 45, undefined, 1.5, 1.15, on("wed", "thu", "fri")),
  ],
};

const mayorsFlight = {
  rooms: { arrivals: "state" },
  move: {
    pylon: [A, [6, 3.6], 0],
    "arrivals-locker": [A, [46, 0.35], 0],
    "arrivals-pods": [A, [33, 0.55], 0],
    "arrivals-pods-b": [A, [37, 0.55], 0],
    "arrivals-tree": [A, [17, 1], 0],
  },
  add: [
    ["state-tree", "sky-tree", A, [23, 1], 0],
    ["state-kiosk", "kiosk", A, [28, 0.6], 0],
  ],
  pictures: [
    floor("a-carpet", "sp-carpet", A, [18, 60], undefined, 8, 3.6),
    wall("a-visit", "sp-visit", A, "north", 18, undefined, 2.2, 1.4),
    wall("a-press", "sp-press", A, "north", 35.5, undefined, 1.4, 1.1, on("wed", "thu", "fri")),
  ],
};

export const LOOKS = {
  "festival-rush": festivalRush,
  "lost-luggage": lostLuggage,
  "mayors-flight": mayorsFlight,
};

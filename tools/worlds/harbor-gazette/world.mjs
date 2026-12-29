// The Harbor Gazette (docs/world-designs/story/harbor-gazette.md): a wedge-shaped newspaper
// building on three floors, the tip to the west. People are in people.mjs, the three weeks in
// s1.mjs to s3.mjs.
//
//   node tools/build-world.mjs harbor-gazette
import { blueprint } from "../millwheel-bakery/geometry.mjs";
import { IMAGES } from "./art.mjs";
import * as models from "./models.mjs";
import { CHARACTERS, PEOPLE, THOUGHTS } from "./people.mjs";
import { S1 } from "./s1.mjs";
import { S2 } from "./s2.mjs";
import { S3 } from "./s3.mjs";

const NAME = "The Harbor Gazette";
const DAY_IDS = ["mon", "tue", "wed", "thu", "fri"];
const round = (n) => Math.round(n * 100) / 100;

/** The rounded tip, eight short walls from the south corner round the west to the north corner. */
const TIP = Array.from({ length: 9 }, (_, i) => {
  const a = ((90 + i * 22.5) * Math.PI) / 180;
  return [round(4 + 4 * Math.cos(a)), round(11 + 4 * Math.sin(a))];
});
const box = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

const room = (level, id, label, type, poly, preset, extra = {}) => ({
  level,
  id,
  label,
  type,
  poly,
  preset,
  ...extra,
});
const door = (to, spot, extra = {}) => ({ door: { to, at: spot, ...extra } });
const STAIR = box(30, 8, 34, 14);

const rooms = [
  // Ground floor: the pressroom.
  room(1, "newsstand", "Newsstand", "lobby", [...TIP, [7, 7], [7, 15]], "stand", {
    ...door("pressroom", [7, 11]),
    doorColor: "#4f7f5a",
  }),
  room(
    1,
    "pressroom",
    "Pressroom",
    "open-work",
    [
      [7, 7],
      [9, 5],
      [30, 5],
      [30, 17],
      [9, 17],
      [7, 15],
    ],
    "press",
    door("stair", [30, 11], { kind: "double-door", width: 1.8 }),
  ),
  room(1, "stair", "Stair", "lobby", STAIR, "stair"),
  room(
    1,
    "mail",
    "Mail Desk",
    "office",
    [
      [34, 3],
      [40, 1.5],
      [40, 11],
      [34, 11],
    ],
    "mail",
    { ...door("stair", [34, 9.5]), doorColor: "#8a6a3a" },
  ),
  room(
    1,
    "booth",
    "Back Booth",
    "break",
    [
      [34, 11],
      [40, 11],
      [40, 20.5],
      [34, 19],
    ],
    "booth",
    { ...door("stair", [34, 12.5]), doorColor: "#6a2f3a" },
  ),
  // First floor: the newsroom.
  room(
    2,
    "newsroom",
    "Newsroom",
    "open-work",
    [...TIP, [9, 7], [19, 7], [30, 7], [30, 15], [19, 15], [9, 15]],
    "news",
    door("stair", [30, 11], { kind: "double-door", width: 1.8 }),
  ),
  room(
    2,
    "editor",
    "Editor's Office",
    "office",
    [
      [9, 3],
      [19, 1],
      [19, 7],
      [9, 7],
    ],
    "editor",
    { ...door("newsroom", [14, 7], { kind: "window-door" }), doorColor: "#2f4f5f" },
  ),
  room(2, "proof", "Proof Room", "office", box(19, 1, 30, 7), "proof", {
    ...door("newsroom", [24.5, 7]),
    doorColor: "#4a5a3a",
  }),
  room(
    2,
    "layout",
    "Layout",
    "open-work",
    [
      [9, 15],
      [19, 15],
      [19, 21],
      [9, 19],
    ],
    "layout",
    { ...door("newsroom", [14, 15]), doorColor: "#5a5a6a" },
  ),
  room(2, "dark", "Darkroom", "storage", box(19, 15, 30, 21), "dark", {
    ...door("newsroom", [24.5, 15]),
    doorColor: "#7a1f1f",
  }),
  room(2, "stair2", "Stair", "lobby", STAIR, "stair"),
  // Top floor: the morgue, tiny rooms along a crooked passage.
  room(
    3,
    "passage",
    "Passage",
    "corridor",
    [
      [8, 9.5],
      [17, 9.5],
      [17, 9],
      [23, 9],
      [23, 9.5],
      [30, 9.5],
      [30, 12.5],
      [24, 12.5],
      [24, 13],
      [18, 13],
      [18, 12.5],
      [8, 12.5],
    ],
    "passage",
    { kind: "corridor", ...door("stair3", [30, 11]) },
  ),
  room(
    3,
    "morgue",
    "Morgue",
    "storage",
    [
      [8, 3.6],
      [17, 3],
      [17, 9.5],
      [8, 9.5],
    ],
    "morgue",
    { ...door("passage", [12.5, 9.5]), doorColor: "#6b5a3a" },
  ),
  room(3, "cards", "Card Index", "storage", box(17, 3, 23, 9), "morgue", {
    ...door("passage", [20, 9]),
    doorColor: "#6b5a3a",
  }),
  room(3, "maps", "Map Cupboard", "storage", box(23, 3, 30, 9.5), "maps", {
    ...door("passage", [26.5, 9.5]),
    doorColor: "#3f5a6a",
  }),
  room(
    3,
    "publisher",
    "Publisher's Room",
    "office",
    [
      [8, 12.5],
      [18, 12.5],
      [18, 19],
      [8, 18.4],
    ],
    "publisher",
    { ...door("passage", [13, 12.5]), doorColor: "#1f2a3a" },
  ),
  room(3, "nook", "Typesetter's Nook", "storage", box(18, 13, 24, 19), "maps", {
    ...door("passage", [21, 13]),
    doorColor: "#4a3426",
  }),
  room(3, "roof", "Roof Door", "break", box(24, 12.5, 30, 19), "sky", {
    ...door("passage", [27, 12.5]),
    doorColor: "#4f7f8f",
  }),
  room(3, "stair3", "Stair", "lobby", STAIR, "stair"),
];
for (const r of rooms) r.rect = [0, 0, 0, 0];
// A stair room has one name on every floor in the doors' targets.
for (const r of rooms)
  if (r.level > 1 && r.door?.to === "stair") r.door.to = `stair${String(r.level)}`;

/** A point as the percent of a room's box, which a collectible is placed by. */
function percent(roomId, [x, y]) {
  const poly = rooms.find((r) => r.id === roomId).poly;
  const share = (v, list) =>
    Math.round(((v - Math.min(...list)) / (Math.max(...list) - Math.min(...list))) * 100);
  return [
    share(
      x,
      poly.map((p) => p[0]),
    ),
    share(
      y,
      poly.map((p) => p[1]),
    ),
  ];
}

const def = (id, label, kind, sizeM, extra = {}) => {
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

const furnishings = [
  def("copy-desk", "Copy desk", "workstation", [1.5, 0.8], { model: models.copyDesk }),
  def("press", "Printing press", "furniture", [3.0, 1.4], { model: models.press }),
  def("stall", "News stall", "furniture", [1.6, 0.75], { model: models.stall }),
  def("bales", "Paper bales", "pickup", [1.5, 0.55], { model: models.bales }),
  def("pigeonholes", "Pigeonholes", "pickup", [1.3, 0.45], { model: models.pigeonholes }),
  def("card-cabinet", "Card cabinet", "pickup", [1.3, 0.45], { model: models.cardCabinet }),
  def("map-rack", "Map rack", "pickup", [1.3, 0.45], { model: models.mapRack }),
  def("type-case", "Type case", "pickup", [1.3, 0.45], { model: models.typeCase }),
  def("stacks", "Shelves", "pickup", [1.5, 0.45], { model: models.stacks }),
  def("safe", "Safe", "pickup", [0.8, 0.65], { model: models.safe }),
  def("light-table", "Light table", "furniture", [1.6, 0.9], { model: models.lightTable }),
  def("dark-bench", "Darkroom bench", "furniture", [1.8, 0.7], { model: models.darkBench }),
  def("typing-desk", "Typewriter", "furniture", [1.4, 0.7], { model: models.typingDesk }),
  def("flight", "Stairs", "decor", [2.4, 1.0], { model: models.flight, solid: false }),
  def("coffee-cart", "Coffee cart", "pickup", [0.9, 0.55], { model: models.coffeeCart }),
  def("cabinet", "Cabinet", "pickup", [1.46, 0.62], { copy: "wall-cabinet" }),
  def("bookcase", "Bookcase", "pickup", [1.2, 0.38], { copy: "bookcase" }),
  def("crates", "Crates", "pickup", [0.85, 0.85], { copy: "toy-crates" }),
  def("desk", "Desk", "furniture", [1.5, 0.8], { copy: "desk" }),
  def("table", "Table", "furniture", [2.8, 1.1], { copy: "conference-table" }),
  def("chair", "Chair", "seat", [0.54, 0.54], { copy: "chair", solid: false }),
  def("sofa", "Booth seat", "furniture", [1.91, 0.86], { copy: "sofa" }),
  def("bench", "Bench", "furniture", [1.6, 0.55], { copy: "bench" }),
  def("plant", "Plant", "decor", [0.45, 0.45], { modelKey: "plant" }),
];

// [id, furnishing, room, [x, y] in plan meters, yaw, extra]
// Yaw 0 faces south, 90 west, 180 north, 270 east.
const placements = [
  ["stairs-1", "flight", "stair", [32, 8.7], 0],
  ["stairs-2", "flight", "stair2", [32, 8.7], 0],
  ["stairs-3", "flight", "stair3", [32, 8.7], 0],
  ["copy-desk", "copy-desk", "mail", [37, 3.2], 0, { canStart: true }],
  ["mail-pigeonholes", "pigeonholes", "mail", [39.5, 4], 90],
  ["mail-sacks", "crates", "mail", [39.4, 10.2], 90],

  ["booth-seat", "sofa", "booth", [39.4, 15.5], 90],
  ["booth-table", "desk", "booth", [36.6, 17.6], 0],
  ["booth-shelf", "bookcase", "booth", [34.4, 16], 270],

  ["stand-stall", "stall", "newsstand", [4.6, 8.0], 0],
  ["stand-rack", "bales", "newsstand", [4.8, 14.2], 180],

  ["press-one", "press", "pressroom", [13, 7], 0],
  ["press-two", "press", "pressroom", [23, 7], 0],
  ["press-three", "press", "pressroom", [13, 14.8], 180],
  ["bundle-rack", "bales", "pressroom", [18.5, 16.4], 180],
  ["ink-shelf", "stacks", "pressroom", [23, 16.6], 180],
  ["plate-rack", "map-rack", "pressroom", [27.5, 16.6], 180],

  ["news-typewriter", "typing-desk", "newsroom", [12, 9], 0],
  ["news-desk-2", "desk", "newsroom", [19, 12.8], 0],
  ["news-desk-3", "desk", "newsroom", [25, 9], 0],
  ["news-chair-1", "chair", "newsroom", [19, 13.8], 180],
  ["clip-shelf", "bookcase", "newsroom", [23, 14.6], 180],
  ["ad-file", "cabinet", "newsroom", [28.5, 14.5], 180],
  ["coffee-cart", "coffee-cart", "newsroom", [17.2, 14.4], 180],

  ["editor-desk", "desk", "editor", [16, 4.2], 0],
  ["editor-chair", "chair", "editor", [16, 3.3], 0],
  ["editor-cabinet", "cabinet", "editor", [18.55, 4.5], 90],

  ["proof-desk", "desk", "proof", [22, 2.4], 0],
  ["proof-shelf", "bookcase", "proof", [29.6, 4], 90],

  ["layout-table", "light-table", "layout", [15, 18], 0],
  ["layout-shelf", "bookcase", "layout", [9.4, 16.8], 270],

  ["dark-bench", "dark-bench", "dark", [24.5, 20.5], 180],
  ["dark-shelf", "bookcase", "dark", [29.6, 17.5], 90],

  ["morgue-stacks", "stacks", "morgue", [9, 5.5], 270],
  ["morgue-shelf", "stacks", "morgue", [15, 3.5], 0],
  ["card-cabinet", "card-cabinet", "cards", [20, 3.4], 0],
  ["map-rack", "map-rack", "maps", [26.5, 3.4], 0],
  ["publisher-safe", "safe", "publisher", [8.6, 16.5], 270],
  ["publisher-table", "table", "publisher", [13.5, 17], 0],
  ["type-shelf", "type-case", "nook", [21, 18.6], 180],
  ["roof-crate", "crates", "roof", [28.8, 18], 180],
  ["roof-bench", "bench", "roof", [25, 17], 270],
];

/** Places a fetch task takes things from, by the furnishing's id. */
const pickups = [
  "mail-pigeonholes",
  "mail-sacks",
  "booth-shelf",
  "stand-rack",
  "bundle-rack",
  "ink-shelf",
  "plate-rack",
  "clip-shelf",
  "ad-file",
  "coffee-cart",
  "editor-cabinet",
  "proof-shelf",
  "layout-shelf",
  "dark-shelf",
  "morgue-stacks",
  "morgue-shelf",
  "card-cabinet",
  "map-rack",
  "publisher-safe",
  "type-shelf",
  "roof-crate",
];

const item = (n, name, hint, flavor, roomId, spot) => [
  `type-${String(n)}`,
  name,
  hint,
  flavor,
  roomId,
  percent(roomId, spot),
];
const collectibles = {
  set: { id: "lead-type", name: "Eight lead type blocks" },
  items: [
    item(
      0,
      "The F",
      "Where the sacks arrive.",
      "Last used in 1958, for “Fire at the Fish Dock”.",
      "mail",
      [36, 7],
    ),
    item(
      1,
      "The O",
      "By the biggest noise.",
      "Last used in 1933, for “Ocean Liner Calls”.",
      "pressroom",
      [20, 10],
    ),
    item(
      2,
      "The U",
      "Where the regulars stand.",
      "Last used in 1971, for “Umbrellas Sold Out”.",
      "newsstand",
      [2.6, 11.8],
    ),
    item(
      3,
      "The N",
      "Where the red light burns.",
      "Last used in 1949, for “Night Ferry Returns”.",
      "dark",
      [21, 18],
    ),
    item(
      4,
      "The D",
      "On the light tables.",
      "Last used in 1962, for “Dog Elected Harbor Mascot”.",
      "layout",
      [12, 16.6],
    ),
    item(
      5,
      "The E",
      "Among the names.",
      "Last used in 1987, for “Every Boat Home”.",
      "cards",
      [18.4, 6],
    ),
    item(
      6,
      "The R",
      "Old plans keep it.",
      "Last used in 2001, for “Roof Repaired, Mostly”.",
      "maps",
      [28.6, 6],
    ),
    item(
      7,
      "The blank",
      "Where a typesetter sat.",
      "Never used. It was kept for a name that was not to be printed.",
      "nook",
      [19.2, 15],
    ),
  ],
};

// [id, image, room, wall side, meters along the wall, width, height, extra]
const wall = (id, image, roomId, side, offsetM, popup, widthM = 1.5, heightM = 1.15, more = {}) => [
  id,
  image,
  roomId,
  side,
  offsetM,
  widthM,
  heightM,
  { ...(popup ? { popup: { title: popup[0], text: popup[1] } } : {}), ...more },
];
const countdown = (n) =>
  wall(
    `countdown-${DAY_IDS[n]}`,
    `countdown-${String(4 - n)}`,
    "pressroom",
    "north",
    9.5,
    undefined,
    1.4,
    1.05,
    { days: [DAY_IDS[n]] },
  );

const pictures = [
  wall("first-front", "first-front", "newsroom", "north", 11, [
    "The first front page",
    "Look at the byline: “by Tobais Sell”. Somebody set his own name wrong, and nobody was allowed to fix it.",
  ]),
  wall("harbor-photo", "harbor-photo", "layout", "east", 2.2, [
    "Pier Street, 1926",
    "The Gazette's sign is already on the door. The first issue is dated 1927.",
  ]),
  wall(
    "ledger",
    "ledger",
    "newsstand",
    "east",
    1.2,
    [
      "A page framed by Lil's mother",
      "One line reads: “T.S., lunch, paid”. Lil's mother liked the handwriting.",
    ],
    1.3,
    1.0,
  ),
  wall("rain", "noir-window", "booth", "north", 3, undefined, 1.4, 1.05),
  wall("poster", "ad-poster", "newsroom", "south", 2.0, [
    "Vance's poster",
    "Underneath, in pencil: “Ask nicely. Then ask again.”",
  ]),
  wall("rules", "rules", "pressroom", "south", 3.0, [
    "Joe's rules",
    "Rule two has been underlined by every printer since.",
  ]),
  wall(
    "staff",
    "staff-1927",
    "editor",
    "east",
    2.0,
    ["Staff, 1927", "Five people and one very small man at the end, standing by the type case."],
    1.4,
    1.05,
  ),
  wall("wharves", "morgue-map", "maps", "west", 3.0, [
    "The old wharves",
    "Half of them are gone. The Gazette's corner is still there.",
  ]),
  ...[0, 1, 2, 3, 4].map(countdown),
];

export const world = {
  // About 2350 m2 (story-worlds.md, "Sizes").
  scale: 1.34,
  // Newsprint grey-green on the shared desks and chairs.
  tint: "#3f4a45",
  // The byline: end each day with a little more Reputation than the day asks.
  bonus: (s, d, n) => {
    const asked = d.goals.find((g) => g.kind === "reputation")?.min ?? [32, 34, 36, 40, 42][n];
    return [{ kind: "reputation", min: Math.max(asked + 4, n === 0 ? 36 : 0), ep: 1 }];
  },
  meta: {
    name: NAME,
    description:
      "A hundred-year-old city daily prepares its Centennial Edition, and the lead story turns out to be rumor. Trace the sources before it goes to print.",
    author: "Claude",
    source:
      "Designed and written by Claude for 9to5; the design is docs/world-designs/story/harbor-gazette.md.",
    created: "2026-12-27",
    modified: "2026-12-27T12:00:00.000Z",
    days: 5,
    style: "noir",
    startingPoint: {
      name: "copy desk",
      desktop: "The Blotter",
      mark: "✎",
      apps: {
        inbox: { name: "The Wire", icon: "📰" },
        help: { name: "Style Book", icon: "📕" },
        ai: { name: "The Tipster", icon: "🕵️" },
        map: { name: "Floor Plan", icon: "🗺️" },
        tasks: { name: "Assignments", icon: "📌" },
        calendar: { name: "Deadlines", icon: "⏰" },
        directory: { name: "Contacts", icon: "📇" },
        me: { name: "Press Card", icon: "🎫" },
        leaveWork: { name: "Put to Bed", icon: "🌙" },
      },
    },
  },
  building: {
    id: "fb-gazette",
    notes: "A made-up wedge-shaped newspaper building, 40 m long, on three floors.",
  },
  floor: { rooms },
  blueprint: undefined,
  startRoom: "mail",
  presets: [
    {
      id: "press",
      label: "Pressroom: oiled concrete",
      floorColor: "#55565a",
      wallColor: "#b9b6ae",
    },
    { id: "stand", label: "Newsstand: wet boards", floorColor: "#6a5a46", wallColor: "#c9c4b4" },
    { id: "stair", label: "Stair: stone", floorColor: "#6f6e6a", wallColor: "#a9a7a0" },
    { id: "mail", label: "Mail desk: oak", floorColor: "#7a5a3a", wallColor: "#d8d0ba" },
    { id: "booth", label: "Booth: oxblood", floorColor: "#4a2a2a", wallColor: "#b9a48c" },
    { id: "news", label: "Newsroom: lino", floorColor: "#4f5a54", wallColor: "#cfccc2" },
    { id: "editor", label: "Editor: smoke", floorColor: "#5a4632", wallColor: "#b8b8b4" },
    { id: "proof", label: "Proof room: green shade", floorColor: "#5f5a46", wallColor: "#c4cbb8" },
    { id: "layout", label: "Layout: white light", floorColor: "#6a6a72", wallColor: "#e4e2da" },
    { id: "dark", label: "Darkroom: red", floorColor: "#1f1a1c", wallColor: "#6a2a2a" },
    { id: "passage", label: "Passage: bare boards", floorColor: "#6b5038", wallColor: "#aaa294" },
    { id: "morgue", label: "Morgue: foxed paper", floorColor: "#5a4a36", wallColor: "#d2c4a4" },
    { id: "maps", label: "Maps: slate blue", floorColor: "#4a4640", wallColor: "#a8b4bc" },
    { id: "publisher", label: "Publisher: walnut", floorColor: "#3a2a1e", wallColor: "#8a8f9a" },
    { id: "sky", label: "Roof door: harbor light", floorColor: "#5f6a6c", wallColor: "#b4ccd4" },
  ],
  furnishings,
  placements,
  pickups,
  personalities: [
    { id: "captain", label: "Captain", capitals: ["power", "rules"] },
    { id: "expert", label: "Expert", capital: "skill" },
    { id: "driver", label: "Driver", capital: "power" },
    { id: "auditor", label: "Auditor", capitals: ["skill", "rules"] },
    { id: "keeper", label: "Keeper", capital: "rules" },
    { id: "host", label: "Host", capital: "vibe" },
    { id: "strategist", label: "Strategist", capitals: ["skill", "power"] },
    { id: "mentor", label: "Mentor", capitals: ["skill", "vibe"] },
  ],
  people: PEOPLE,
  characters: CHARACTERS,
  thoughts: THOUGHTS,
  minigameText: [
    ["spot-the-typo", "Stop press", "One wrong letter and it is in every house by seven."],
    ["meeting-memory", "Whose face", "Match the old faces to their twins."],
    ["sudoku-4x4", "Set the type", "Every row, column and block once."],
    ["inbox-sort", "Sort the copy", "What runs today, and what waits."],
    ["calendar-tetris", "Fit the page", "Every column has a place, and none overlap."],
    ["copier-jam", "Clear the folder", "It has eaten page three."],
    ["spreadsheet-sum", "Check the books", "Find the two figures that make the total."],
    ["stapler-timing", "Pull the lever", "Once, clean, on the mark."],
    ["coffee-run", "The lunch run", "Every desk, the right cup."],
  ],
  objectTasks: [
    {
      placement: "news-typewriter",
      name: "The typewriter",
      game: "spot-the-typo",
      lines: [
        "My E sticks. I have decided it is a style.",
        "Type something true. I dare you.",
        "A hundred years of carriage returns.",
      ],
    },
    {
      placement: "type-shelf",
      name: "The type case",
      game: "sudoku-4x4",
      lines: [
        "Mind your p's and q's. Literally.",
        "Somebody cut a blank and kept it.",
        "Every letter in its box, or none.",
      ],
    },
    {
      placement: "dark-bench",
      name: "The contact sheets",
      game: "meeting-memory",
      lines: [
        "Thirty-six frames, one good face.",
        "Do not open the door.",
        "That is Osei, age nine. Do not tell.",
      ],
    },
  ],
  collectibles,
  images: IMAGES,
  pictures,
  music: {
    clip: "late-edition",
    title: "Late Edition",
    mood: "Muted trumpet, upright bass, brushed snare and rainy piano, slow film-noir jazz in a minor key that turns warm.",
  },
  scenarios: [S1, S2, S3],
};

world.blueprint = blueprint({
  name: NAME,
  building: world.building,
  floors: [
    { label: "The Pressroom", description: "Presses, newsstand and booth" },
    { label: "The Newsroom", description: "Desks round a glass office" },
    { label: "The Morgue", description: "Tiny rooms up top" },
  ],
  rooms,
  stair: [32, 11],
  start: [37, 6],
  exit: { room: "mail", at: [40, 6.5], sign: [39.3, 6.5] },
});
world.blueprint.connectors[0].name = "Stairs";

// A week's games follow its days, and a quiz asks as hard as its week.
for (const s of world.scenarios)
  s.days.forEach((d, n) => {
    for (const t of [...d.main, ...d.optional]) {
      if (t.kind === "game") t.difficulty ??= s.dayDifficulty?.[n];
      if (t.kind === "quiz") for (const q of t.q) q[3] ??= s.gameDifficulty;
    }
    for (const q of d.meeting?.quiz ?? []) q[3] ??= s.gameDifficulty;
  });

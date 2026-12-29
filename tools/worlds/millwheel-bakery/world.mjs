// The Millwheel Bakery (docs/world-designs/story/millwheel-bakery.md): a round mill and an oven
// shed on three floors. People are in people.mjs, the three weeks in s1.mjs to s3.mjs.
//
//   node tools/build-world.mjs millwheel-bakery
import { IMAGES } from "./art.mjs";
import { arc, blueprint, C, polar } from "./geometry.mjs";
import * as models from "./models.mjs";
import { CHARACTERS, PEOPLE, THOUGHTS } from "./people.mjs";
import { S1 } from "./s1.mjs";
import { S2 } from "./s2.mjs";
import { S3 } from "./s3.mjs";

const NAME = "The Millwheel Bakery";
const at = (r, deg) => polar(r, deg);
const mid = (a, b) => [
  Math.round(((a[0] + b[0]) / 2) * 100) / 100,
  Math.round(((a[1] + b[1]) / 2) * 100) / 100,
];

/** A rectangle's corners. */
const box = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
/** Where the straight hall cuts the round wall: two of its corners. */
const HALL_N = at(7, 285)[1];
const HALL_S = at(7, 255)[1];
const WEST_N = at(7, 285)[0];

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

/** The pentagon landing of the slices, and the door in the middle of each of its sides. */
const CUTS = [0, 100, 170, 220, 290, 360];
const HUB = CUTS.slice(0, 5).map((deg) => at(3, deg));
const hubDoor = (i) => mid(HUB[i], HUB[(i + 1) % 5]);
const slice = (i, id, label, type, pieces, preset, extra = {}) =>
  room(
    2,
    id,
    label,
    type,
    [...arc(7, CUTS[i], CUTS[i + 1], pieces), HUB[(i + 1) % 5], HUB[i]],
    preset,
    { ...door("landing", hubDoor(i)), ...extra },
  );

/** The loft: eight sides, with a bay to the north where the fair cake stands. */
const EIGHT = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((deg) => at(6, deg));

const rooms = [
  // Ground floor: the round base and the oven shed.
  room(
    1,
    "shop",
    "Shop",
    "lobby",
    [
      ...arc(7, 285, 360, 5),
      [14.5, 0.5],
      [14.5, HALL_N],
      [9, HALL_N],
      [9, 2.7],
      [5.69, 2.7],
      [5.69, HALL_N],
    ],
    "shop",
    { kind: "room", ...door("hall", [10.8, HALL_N]), doorColor: "#8E3F5C" },
  ),
  room(1, "stair", "Spiral Stair", "stair", box(5.69, 2.7, 9, HALL_N), "stone", {
    ...door("hall", [8.2, HALL_N]),
  }),
  room(
    1,
    "hall",
    "Hall",
    "corridor",
    [
      [WEST_N, HALL_N],
      [5.69, HALL_N],
      [9, HALL_N],
      [14.5, HALL_N],
      [14.5, HALL_S],
      [9.5, HALL_S],
      ...arc(7, 255, 285, 2),
    ].slice(0, -1),
    "hall",
    { kind: "corridor" },
  ),
  room(
    1,
    "pantry",
    "Pantry",
    "storage",
    [[9.5, HALL_S], [9.5, 14.5], ...arc(7, 180, 255, 5)],
    "pantry",
    { ...door("hall", [5.5, HALL_S]), doorColor: "#B98252" },
  ),
  room(1, "cellar", "Cool Cellar", "storage", box(9.5, HALL_S, 14.5, 14.5), "stone", {
    ...door("hall", [12, HALL_S]),
    doorColor: "#4C7FB0",
  }),
  room(1, "shed", "Oven Shed", "kitchen", box(14.5, 0.5, 22.5, HALL_S), "brick", {
    ...door("hall", [14.5, 7.5]),
    doorColor: "#B4533A",
  }),
  room(1, "yard", "Yard", "break", box(14.5, HALL_S, 22.5, 14.5), "yard", {
    ...door("shed", [18.5, HALL_S], { kind: "double-door", width: 1.8 }),
  }),
  // First floor: a round floor cut like a cake.
  room(2, "landing", "Landing", "corridor", HUB, "hall", { kind: "corridor" }),
  slice(0, "mixing", "Mixing Room", "kitchen", 7, "cream", { doorColor: "#6E9A57" }),
  slice(1, "icing", "Icing Room", "kitchen", 5, "rose", { doorColor: "#C96A8B" }),
  slice(2, "proving", "Proving Cupboard", "storage", 4, "warm", { doorColor: "#D8913F" }),
  slice(3, "office", "Office", "office", 5, "sage", { doorColor: "#4C7FB0" }),
  slice(4, "tasting", "Tasting Nook", "break", 5, "butter", { doorColor: "#8E3F5C" }),
  // Top floor: the loft and the gallery under the sails.
  room(
    3,
    "loft",
    "Sail Loft",
    "open-work",
    [at(7.5, 337.5), at(7.5, 0), at(7.5, 22.5), ...EIGHT],
    "loft",
  ),
  room(
    3,
    "gallery",
    "Gallery",
    "break",
    [...arc(7.5, 22.5, 337.5, 21), ...[...EIGHT].reverse()],
    "sky",
    { ...door("loft", mid(at(6, 157.5), at(6, 202.5)), { kind: "window-door" }) },
  ),
];
// Furniture is placed in plan meters, so every room's corner is the plan's own.
for (const r of rooms) r.rect = [0, 0, 0, 0];

/** A point as the percent of a room's box, which a collectible is placed by. */
function percent(roomId, [x, y]) {
  const poly = rooms.find((r) => r.id === roomId).poly;
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const share = (v, list) =>
    Math.round(((v - Math.min(...list)) / (Math.max(...list) - Math.min(...list))) * 100);
  return [share(x, xs), share(y, ys)];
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
  def("order-board", "Order board", "workstation", [1.3, 0.65], { model: models.orderBoard }),
  def("spiral", "Spiral stair", "decor", [1.6, 1.6], { model: models.spiralStair }),
  def("oven", "Brick oven", "furniture", [2.0, 1.4], { model: models.oven }),
  def("peel", "Big Berta, the oven peel", "furniture", [0.6, 0.4], { model: models.peel }),
  def("chalkboard", "Chalkboard", "furniture", [1.2, 0.3], { model: models.chalkboard }),
  def("order-spike", "Order spike", "furniture", [1.1, 0.7], { model: models.orderSpike }),
  def("scales", "Old scales", "furniture", [1.3, 0.7], { model: models.scales }),
  def("millstone", "Millstones", "furniture", [1.6, 1.6], { model: models.millstone }),
  def("sacks", "Flour sacks", "pickup", [1.5, 0.6], { model: models.sacks }),
  def("cart", "Delivery cart", "pickup", [1.6, 0.9], { model: models.cart }),
  def("goose", "The goose", "decor", [0.4, 0.7], { model: models.goose, solid: false }),
  def("crock-shelf", "Crock shelf", "pickup", [1.5, 0.4], { model: models.crockShelf }),
  def("goods-shelf", "Shelf", "pickup", [1.5, 0.4], { model: models.goodsShelf }),
  def("proof-rack", "Proving rack", "pickup", [1.5, 0.4], { model: models.proofRack }),
  def("mixing-table", "Mixing table", "furniture", [2.2, 1.0], { model: models.mixingTable }),
  def("cake-stand", "Cake stand", "pickup", [1.0, 1.0], { model: models.cakeStand }),
  def("counter", "Shop counter", "furniture", [2.3, 0.8], { model: models.shopCounter }),
  def("bookcase", "Recipe shelf", "pickup", [1.2, 0.38], { copy: "bookcase" }),
  def("cabinet", "Cupboard", "pickup", [1.46, 0.62], { copy: "wall-cabinet" }),
  def("crates", "Crates", "pickup", [0.85, 0.85], { copy: "toy-crates" }),
  def("desk", "Table", "furniture", [1.5, 0.8], { copy: "desk" }),
  def("workbench", "Workbench", "furniture", [2.2, 0.9], { copy: "workbench" }),
  def("chair", "Chair", "seat", [0.54, 0.54], { copy: "chair", solid: false }),
  def("bench", "Bench", "furniture", [1.6, 0.55], { copy: "bench" }),
  def("planter", "Planter", "decor", [1.2, 0.45], { copy: "planter" }),
  def("plant", "Plant", "decor", [0.45, 0.45], { modelKey: "plant" }),
];

// [id, furnishing, room, [x, y] in plan meters, yaw, extra]
// Yaw 0 faces south, 90 west, 180 north, 270 east.
const placements = [
  ["order-board", "order-board", "shop", [12.9, 1.2], 0, { canStart: true }],
  ["counter", "counter", "shop", [3.1, 4.5], 180],
  ["shop-bench", "bench", "shop", [14.05, 4.4], 90],
  ["shop-planter", "planter", "shop", [7.3, 1.0], 0],

  ["flour-sacks", "sacks", "pantry", [5.1, 13.15], 180],
  ["pantry-shelf", "goods-shelf", "pantry", [7.9, 14.1], 180],
  ["cellar-crocks", "crock-shelf", "cellar", [12, 14.1], 180],
  ["cellar-shelf", "crock-shelf", "cellar", [14.1, 11.6], 90],

  ["oven-one", "oven", "shed", [17.4, 1.45], 0],
  ["oven-two", "oven", "shed", [20.4, 1.45], 0],
  ["big-berta", "peel", "shed", [22.1, 4.6], 90],
  ["shed-shelf", "goods-shelf", "shed", [15.35, 0.85], 0],
  ["shed-bench", "workbench", "shed", [21.2, 8.6], 180],

  ["round-board", "chalkboard", "yard", [16.1, 9.75], 0],
  ["yard-cart", "cart", "yard", [20.9, 13.7], 180],
  ["yard-crates", "crates", "yard", [15.3, 13.8], 270],
  ["goose", "goose", "yard", [18.6, 12.4], 300],
  ["yard-planter", "planter", "yard", [22.1, 10.9], 90],

  ["spiral-one", "spiral", "landing", C, 0],

  ["mixing-table", "mixing-table", "mixing", [11.2, 4.5], 0],
  ["recipe-shelf", "bookcase", "mixing", at(6.3, 80), 90],
  ["mixing-plant", "plant", "mixing", at(6.3, 12), 0],

  ["icing-stand", "cake-stand", "icing", [11.1, 11.1], 0],
  ["icing-shelf", "goods-shelf", "icing", at(6.2, 152), 180],

  ["proof-rack", "proof-rack", "proving", at(6.2, 195), 180],

  ["order-spike", "order-spike", "office", at(5.1, 266), 270],
  ["office-shelf", "goods-shelf", "office", at(5.9, 236), 270],

  ["tasting-table", "desk", "tasting", at(4.9, 325), 0],
  ["tasting-chair-1", "chair", "tasting", at(5.8, 325), 0],
  ["tasting-chair-2", "chair", "tasting", at(4.0, 325), 180],
  ["tasting-cabinet", "cabinet", "tasting", at(6.1, 303), 270],

  ["spiral-top", "spiral", "loft", C, 0],
  ["millstones", "millstone", "loft", at(3.9, 270), 0],
  ["old-scales", "scales", "loft", at(4.1, 90), 90],
  ["fair-stand", "cake-stand", "loft", [7.5, 1.6], 0],
  ["loft-shelf", "goods-shelf", "loft", [10.1, 11.1], 180],

  ["gallery-bench", "bench", "gallery", [14.25, 7.5], 90],
  ["gallery-planter", "planter", "gallery", [0.75, 7.5], 270],
];

/** Places a fetch task takes things from, by the furnishing's id. */
const pickups = [
  "flour-sacks",
  "pantry-shelf",
  "cellar-crocks",
  "cellar-shelf",
  "shed-shelf",
  "yard-cart",
  "yard-crates",
  "recipe-shelf",
  "icing-stand",
  "icing-shelf",
  "proof-rack",
  "office-shelf",
  "tasting-cabinet",
  "fair-stand",
  "loft-shelf",
];

const item = (id, name, hint, flavor, roomId, spot) => [
  id,
  name,
  hint,
  flavor,
  roomId,
  percent(roomId, spot),
];
const collectibles = {
  set: { id: "margin-notes", name: "The margin notes" },
  items: [
    item(
      "idas-pinch",
      "Gran Oona's Pinch",
      "Near the counter, where it was needed.",
      "“A pinch is what my fingers hold. Yours are smaller. Take two.”",
      "shop",
      [2.0, 4.4],
    ),
    item(
      "winter-loaf",
      "The Winter Loaf",
      "Among the flour sacks.",
      "“In a hard frost, sleep with the dough. It sulks if it is left.”",
      "pantry",
      [3.4, 11.4],
    ),
    item(
      "secret-zest",
      "The Secret Zest",
      "Somewhere cool and dim.",
      "“It is orange. It was always orange. Tell your cousin it is lemon.”",
      "cellar",
      [10.4, 11],
    ),
    item(
      "burnt-one",
      "The Burnt One",
      "Where the heat is.",
      "“Burnt, 1951. Kept the recipe. Changed the baker.”",
      "shed",
      [19.3, 4.2],
    ),
    item(
      "left-whisk",
      "The Left-handed Whisk",
      "Beside the bowls.",
      "“Whisk the other way round on Sundays, so the arm is not offended.”",
      "mixing",
      at(4, 70),
    ),
    item(
      "goose-clause",
      "The Goose Clause",
      "With the orders and the paper.",
      "“No goose shall be paid in cake. This was tried. There are now more geese.”",
      "office",
      at(4.2, 245),
    ),
    item(
      "plum-1902",
      "The 1902 Plum",
      "Where things get tasted.",
      "“Plum, 1902: the best we ever made. Forgot to write it down.”",
      "tasting",
      at(4.3, 345),
    ),
    item(
      "last-page",
      "The Last Page",
      "Up under the sails.",
      "“Whoever reads this far: the recipe is yours. Write in the margin.”",
      "loft",
      at(4.6, 135),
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
const countdown = (day, n) =>
  wall(`countdown-${day}`, `countdown-${String(n)}`, "hall", "south", 7.2, undefined, 1.4, 0.93, {
    days: [day],
  });

const pictures = [
  wall("heights", "height-chart", "shop", "east", 2.0, [
    "Fair cakes, by height",
    "The record was set in 1978. The pencil line beside it reads: exactly one door.",
  ]),
  wall("poster", "mill-poster", "hall", "north", 2.6, [
    "The valley fair",
    "Wednesday, on the green below the hill. Cakes arrive whole or not at all.",
  ]),
  countdown("mon", 0),
  countdown("tue", 1),
  countdown("wed", 2),
  wall("cat", "cat-plan", "pantry", "east", 2.6, [
    "Where Crumpet slept",
    "A floor plan drawn in spilt flour. The deepest dent is wherever it was warmest.",
  ]),
  wall("oven-rules", "oven-rules", "shed", "west", 3.3, [
    "The oven rules",
    "Barnaby's rules. Rule one is the log. Rule two is also the log.",
  ]),
  wall("goose-frame", "goose-portrait", "yard", "south", 1.6, [
    "The Admiral",
    "Painted from memory, at a safe distance.",
  ]),
  wall("four", "four-generations", "mixing", "west", 2.0, [
    "Four generations",
    "Great-grandmother to Mabel, all holding the same crock. It has a chip on the left.",
  ]),
];

export const world = {
  // About 1900 m2 (story-worlds.md, "Sizes").
  scale: 1.762,
  tint: "#d99a4e",
  chain: "recipe",
  odds: [
    [8, 30, -3],
    [5, 55, -2],
    [3, 90, -1],
  ],
  // The bonus is the day's special order: one named job on top of the day's own.
  bonus: (s, d) => [{ kind: "task", taskId: d.optional[0].id, ep: 1 }],

  meta: {
    name: NAME,
    description:
      "Three days before the valley fair, the bakery in the old windmill has more orders than oven. Learn the recipe book and get the cakes down the hill.",
    author: "Claude",
    source:
      "Designed and written by Claude for 9to5; the design is docs/world-designs/story/millwheel-bakery.md.",
    created: "2026-12-27",
    modified: "2026-12-27T09:00:00.000Z",
    days: 3,
    style: "storybook",
    startingPoint: {
      name: "order board",
      desktop: "The Slate",
      mark: "✎",
      apps: {
        inbox: { name: "Order Slips", icon: "🧾" },
        help: { name: "Kitchen Notes", icon: "📒" },
        ai: { name: "Ask Nutmeg", icon: "🌰" },
        map: { name: "Mill Plan", icon: "🗺️" },
        tasks: { name: "To Bake", icon: "🥖" },
        calendar: { name: "Bake Days", icon: "📅" },
        directory: { name: "Regulars", icon: "👥" },
        me: { name: "My Apron", icon: "🧑‍🍳" },
        leaveWork: { name: "Hang Apron", icon: "🪝" },
      },
    },
  },
  building: {
    id: "fb-millwheel",
    notes:
      "A made-up windmill bakery: a round base about 25 m across joined to an oven shed, a round floor of slices and an eight-sided loft.",
  },
  floor: { rooms },
  blueprint: blueprint({
    name: NAME,
    building: {
      id: "fb-millwheel",
      notes: "A made-up windmill bakery on three floors.",
    },
    floors: [
      { label: "Shed and Mill Base", description: "Shop, ovens and yard" },
      { label: "The Slices", description: "Five rooms round a landing" },
      { label: "The Loft", description: "Millstones and sails" },
    ],
    rooms,
    stair: [
      [7.35, 4.2],
      [7.5, 6],
      [7.5, 6],
    ],
    start: [11.8, 3.2],
    exit: { room: "shop", at: [10.2, 0.5], sign: [10.2, 1.0] },
  }),
  startRoom: "shop",
  presets: [
    { id: "shop", label: "Shop: honey boards", floorColor: "#B9844F", wallColor: "#FBEBC8" },
    { id: "hall", label: "Hall: floury boards", floorColor: "#C9A97A", wallColor: "#F6F0DF" },
    { id: "stone", label: "Cellar: cool stone", floorColor: "#8C8A86", wallColor: "#D9E2E0" },
    { id: "pantry", label: "Pantry: sackcloth", floorColor: "#A98A63", wallColor: "#EBDDBA" },
    { id: "brick", label: "Oven shed: brick", floorColor: "#A4553C", wallColor: "#F2D6B8" },
    { id: "yard", label: "Yard: cobbles", floorColor: "#97A27C", wallColor: "#D7E6C4" },
    { id: "cream", label: "Mixing: cream", floorColor: "#B9966A", wallColor: "#FFF4DA" },
    { id: "rose", label: "Icing: rose", floorColor: "#B98A7A", wallColor: "#F8DCE2" },
    { id: "warm", label: "Proving: toast", floorColor: "#9C6B45", wallColor: "#F6D9A8" },
    { id: "sage", label: "Office: sage", floorColor: "#8F7A58", wallColor: "#DCE8D2" },
    { id: "butter", label: "Tasting: butter", floorColor: "#B07D4F", wallColor: "#FCE9A8" },
    { id: "loft", label: "Loft: bare oak", floorColor: "#8F6440", wallColor: "#E9D6B4" },
    { id: "sky", label: "Gallery: open sky", floorColor: "#A8855C", wallColor: "#CDE6F2" },
  ],
  furnishings,
  placements,
  pickups,
  personalities: [
    { id: "mentor", label: "Mentor", capitals: ["skill", "vibe"] },
    { id: "expert", label: "Expert", capital: "skill" },
    { id: "driver", label: "Driver", capital: "power" },
    { id: "host", label: "Host", capital: "vibe" },
    { id: "keeper", label: "Keeper", capital: "rules" },
    { id: "champion", label: "Champion", capitals: ["vibe", "power"] },
    { id: "regular", label: "Regular", capitals: [] },
  ],
  people: PEOPLE,
  characters: CHARACTERS,
  thoughts: THOUGHTS,
  minigameText: [
    ["stapler-timing", "Pull it now", "One clean pull. Too soon is dough, too late is coal."],
    ["coffee-run", "The bun round", "Every door, every bun, the right way round."],
    ["meeting-memory", "Whose order", "Match each cake to whoever asked for it."],
    ["spreadsheet-sum", "Weigh it out", "Find the two weights that make the total."],
    ["inbox-sort", "Spike the slips", "What bakes today, and what can wait."],
    ["cable-connect", "Set the sails", "Every rope to its own cleat, none crossed."],
    ["spot-the-typo", "Proof the label", "One wrong letter and it is salt for sugar."],
    ["calendar-tetris", "Fit the ovens", "Every bake gets an hour, and no two share it."],
  ],
  objectTasks: [
    {
      placement: "big-berta",
      name: "Big Berta",
      game: "stapler-timing",
      lines: [
        "I have pulled four thousand loaves. I remember the one I dropped.",
        "Hold me by the end. No, the other end.",
        "Too long for this room. So is the baker's patience.",
      ],
    },
    {
      placement: "round-board",
      name: "The morning round",
      game: "coffee-run",
      lines: [
        "Seven buns for the vicar. Do not ask.",
        "The goose has rubbed out number nine again.",
        "Chalk is cheap. Forgetting Mrs. Plum is not.",
      ],
    },
    {
      placement: "order-spike",
      name: "The order spike",
      game: "inbox-sort",
      lines: [
        "I hold every promise this bakery ever made.",
        "Somebody ordered a cake for yesterday.",
        "Careful. I am sharper than the slips.",
      ],
    },
    {
      placement: "old-scales",
      name: "The old scales",
      game: "spreadsheet-sum",
      lines: [
        "I have never been wrong. I have been leaned on.",
        "That is a thumb, not flour.",
        "An ounce is an ounce, whatever your aunt says.",
      ],
    },
  ],
  collectibles,
  images: IMAGES,
  pictures,
  music: {
    clip: "six-turns-of-the-sail",
    title: "Six Turns of the Sail",
    mood: "Accordion and recorder over plucked guitar, hand drum and a creaking mill in three-four time, cozy and bustling.",
  },
  scenarios: [S1, S2, S3],
};

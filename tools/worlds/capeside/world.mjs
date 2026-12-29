// Capeside Support (docs/world-designs/story/capeside.md): a tower of five floors, its furniture,
// pictures and things to find. People are in people.mjs, the three weeks in s1.mjs to s3.mjs.
//
//   node tools/build-world.mjs capeside
import { IMAGES } from "./art.mjs";
import { blueprint, box, polar, round } from "./geometry.mjs";
import { withBriefings } from "./meetings.mjs";
import * as models from "./models.mjs";
import { CHARACTERS, PEOPLE, THOUGHTS } from "./people.mjs";
import { S1 } from "./s1.mjs";
import { S2 } from "./s2.mjs";
import { S3 } from "./s3.mjs";

const NAME = "Capeside Support";

const mid = (a, b) => [
  Math.round(((a[0] + b[0]) / 2) * 100) / 100,
  Math.round(((a[1] + b[1]) / 2) * 100) / 100,
];

/**
 * The rectangular floors are written for 16 by 12 m and grown by GROW, so the rooms have space to
 * move in. They sit SOUTH meters down, so that the round floor's lift stacks over theirs.
 */
const GROW = 1.25;
const SOUTH = 4;
const down = ([x, y]) => [round(x * GROW), round(y * GROW + SOUTH)];
/** A place `v` m into a room of `size` m before growing: a thing near a wall stays as near to it. */
const grown = (v, size) => round(v < 1 ? v : v > size - 1 ? size * GROW - (size - v) : v * GROW);

/** A rectangular room; a door is `[to, [x, y], width, kind]`. */
const room = (level, id, label, type, [x, y, w, h], preset, door, extra = {}) => {
  const rect = [...down([x, y]), round(w * GROW), round(h * GROW)];
  return {
    level,
    id,
    label,
    type,
    rect,
    /** Width and depth before growing, which placements are written in. */
    size: [w, h],
    poly: box(...rect),
    preset,
    ...(door ? { door: { to: door[0], at: down(door[1]), width: door[2], kind: door[3] } } : {}),
    ...extra,
  };
};

/** The stair and the lift of a rectangular floor, both opening west onto its hub. */
const shaft = (level, hub, preset) => [
  room(level, `lift${level}`, "Lift", "elevator", [11, 0, 5, 2], preset, [
    hub,
    [11, 1],
    1.1,
    "elevator-door",
  ]),
  room(level, `stair${level}`, "Stairs", "stair", [11, 2, 5, 2], preset, [hub, [11, 3], 0.9]),
];

// The round floor: a lounge inside a ring of rooms. Angles run clockwise from north.
const INNER = 4.75;
const OUTER = 8;
/** The lift is in the ring at this angle, mid-way between its walls. */
const LIFT_DEG = 54;
const LIFT_R = 6.3;
/** The lift shaft of the rectangular floors, which the round floor is centered around. */
const LIFT_AT = down([13.5, 1]);
const toCenter = polar([0, 0], LIFT_R, LIFT_DEG);
const C = [round(LIFT_AT[0] - toCenter[0]), round(LIFT_AT[1] - toCenter[1])];

/** A slice of the ring. `inner` are its corners on the lounge, with the door's chord among them. */
const slice = (id, label, type, inner, chord, preset, extra = {}, width = 1.1, kind) => {
  const [from, to] = [inner[0], inner.at(-1)];
  const n = Math.ceil((to - from) / 18);
  const outer = Array.from({ length: n + 1 }, (_, i) =>
    polar(C, OUTER, from + ((to - from) * i) / n),
  );
  return {
    level: 4,
    id,
    label,
    type,
    rect: [...C, 0, 0],
    poly: [...outer, ...inner.map((d) => polar(C, INNER, d)).reverse()],
    preset,
    door: {
      to: "lounge",
      at: mid(polar(C, INNER, chord[0]), polar(C, INNER, chord[1])),
      width,
      kind,
    },
    ...extra,
  };
};

const RING = [
  // The stairs face due east, so their flight fits squarely between the two walls.
  [79, 82, 98, 101],
  [38, 44, 64, 79],
  [101, 112, 122, 148, 164, 180],
  [180, 194, 207, 233, 246, 260],
  [260, 275, 290, 312, 338, 355, 372, 398],
];

const lounge = {
  level: 4,
  id: "lounge",
  label: "Hero Lounge",
  type: "break",
  rect: [...C, 0, 0],
  poly: [1, 0, 2, 3, 4].flatMap((i) => RING[i].slice(0, -1)).map((d) => polar(C, INNER, d)),
  preset: "lounge",
  entrance: "lift4",
};

const rooms = [
  // 1. Vehicle bay: one open garage with two small rooms.
  room(1, "bay", "Vehicle Bay", "open-work", [0, 0, 11, 12], "bay", undefined, {
    entrance: "stair1",
  }),
  ...shaft(1, "bay", "bay"),
  room(1, "tools", "Tool Store", "storage", [11, 4, 5, 4], "bay", ["bay", [11, 6], 1.1], {
    doorColor: "#2456C5",
  }),
  room(1, "fuel", "Fuel Cupboard", "storage", [11, 8, 5, 4], "bay", ["bay", [11, 10], 1], {
    doorColor: "#D7372F",
  }),

  // 2. Call desk: the front desk and a row of booths.
  room(2, "desk", "Call Desk", "lobby", [0, 0, 11, 8], "desk", undefined, { entrance: "stair2" }),
  ...shaft(2, "desk", "desk"),
  room(2, "booth1", "Booth One", "office", [0, 8, 4, 4], "booth", ["desk", [2, 8], 1], {
    doorColor: "#7B52AB",
  }),
  room(2, "booth2", "Booth Two", "office", [4, 8, 4, 4], "booth", ["desk", [6, 8], 1], {
    doorColor: "#4B5563",
  }),
  room(2, "booth3", "Booth Three", "office", [8, 8, 4, 4], "booth", ["desk", [9.5, 8], 1], {
    doorColor: "#2E9E5B",
  }),
  room(2, "post", "Post Nook", "mail", [11, 4, 5, 4], "booth", ["desk", [11, 6], 1.1], {
    doorColor: "#E8862E",
  }),

  // 3. Lab maze: rooms that open into one another.
  ...shaft(3, "lab", "lab"),
  room(3, "lab", "Lab", "open-work", [6, 0, 5, 7], "lab", undefined, { entrance: "stair3" }),
  room(3, "testcell", "Test Cell", "open-work", [0, 0, 6, 5], "scorch", ["lab", [6, 2.5], 1.4], {
    doorColor: "#D7372F",
  }),
  room(3, "parts", "Parts Maze", "storage", [0, 5, 6, 7], "scorch", ["testcell", [3, 5], 1.2]),
  room(3, "vault", "Vault", "storage", [6, 7, 5, 5], "vault", ["lab", [8.5, 7], 1.1], {
    doorColor: "#F5C518",
  }),
  room(3, "cooling", "Cooling Room", "storage", [11, 4, 5, 8], "cool", ["vault", [11, 9.5], 1.1], {
    doorColor: "#22A6C9",
  }),

  // 4. Hero lounge: round, with a ring of rooms inside its wall.
  lounge,
  slice("stair4", "Stairs", "stair", RING[0], [82, 98], "lounge", {}, 0.9),
  slice("lift4", "Lift", "elevator", RING[1], [44, 64], "lounge", {}, 1.1, "elevator-door"),
  slice("costume", "Costume Room", "storage", RING[2], [122, 148], "costume", {
    doorColor: "#D7372F",
  }),
  slice("kitchen", "Kitchenette", "kitchen", RING[3], [207, 233], "kitchen", {
    doorColor: "#2E9E5B",
  }),
  slice("memorial", "Memorial Hall", "lobby", RING[4], [312, 338], "memorial", {
    doorColor: "#6B5B95",
  }),

  // 5. Rooftop: an open deck with two huts.
  room(5, "deck", "Deck", "open-work", [0, 0, 11, 12], "roof", undefined, { entrance: "stair5" }),
  ...shaft(5, "deck", "roof"),
  room(5, "radio", "Radio Hut", "office", [11, 4, 5, 4], "hut", ["deck", [11, 6], 1.1], {
    doorColor: "#2456C5",
  }),
  room(5, "loft", "Pigeon Loft", "storage", [11, 8, 5, 4], "hut", ["deck", [11, 10], 1.1], {
    doorColor: "#B98252",
  }),
];

const floors = [
  { label: "Vehicle Bay", description: "The van, the bike and odd smells" },
  { label: "Call Desk", description: "Your hotline and the booths" },
  { label: "Lab Maze", description: "Dr. Fizz's bench and the vault" },
  { label: "Hero Lounge", description: "Sofas, trophies and capes" },
  { label: "Rooftop", description: "The signal lamp and the pigeons" },
];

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
  def("hotline", "Hero hotline", "workstation", [1.4, 0.8], { model: models.hotline }),
  def("van", "Hero van", "furniture", [3.6, 1.95], { model: models.van }),
  def("jet-bike", "Jet bike", "furniture", [1.8, 0.8], { model: models.jetBike }),
  def("signal-lamp", "Signal lamp", "furniture", [0.9, 0.9], { model: models.signalLamp }),
  def("shrink-ray", "Shrink ray", "furniture", [0.9, 1.3], { model: models.shrinkRay }),
  def("fuse-panel", "Fuse panel", "furniture", [0.8, 0.25], { model: models.fusePanel }),
  def("mail-bin", "Fan mail bin", "furniture", [0.9, 0.6], { model: models.mailBin }),
  def("vault-safe", "Vault lock", "furniture", [1.0, 0.65], { model: models.vaultSafe }),
  def("soup-pot", "Soup pot", "furniture", [0.9, 0.6], { model: models.soupPot }),
  def("costume-rack", "Costume rack", "pickup", [1.6, 0.4], { model: models.costumeRack }),
  def("pigeon-cage", "Pigeon cage", "pickup", [1.3, 0.7], { model: models.pigeonCage }),
  def("trophy-wall", "Trophy wall", "furniture", [1.6, 0.4], { model: models.trophyWall }),
  def("shelf", "Shelf", "pickup", [1.5, 0.45], { copy: "parcel-shelf" }),
  def("cupboard", "Shelves", "pickup", [1.2, 0.38], { copy: "bookcase" }),
  def("cabinet", "Cabinet", "pickup", [1.46, 0.62], { copy: "wall-cabinet" }),
  def("case", "Display case", "pickup", [1.2, 0.6], { copy: "glass-case" }),
  def("desk", "Desk", "furniture", [1.5, 0.8], { copy: "desk" }),
  def("front-desk", "Front desk", "furniture", [2.4, 0.8], { copy: "reception-desk" }),
  def("chair", "Chair", "seat", [0.54, 0.54], { copy: "chair", solid: false }),
  def("table", "Table", "furniture", [2.8, 1.1], { copy: "conference-table" }),
  def("sofa", "Sofa", "furniture", [1.91, 0.86], { copy: "sofa" }),
  def("bench", "Bench", "furniture", [1.6, 0.55], { copy: "bench" }),
  def("workbench", "Workbench", "furniture", [2.2, 0.9], { copy: "workbench" }),
  def("copier", "Printer", "furniture", [1.58, 0.7], { copy: "copier" }),
  def("fridge", "Fridge", "furniture", [0.67, 0.74], { copy: "refrigerator" }),
  def("fountain", "Water fountain", "furniture", [0.58, 0.54], { copy: "water-fountain" }),
  def("crates", "Crates", "furniture", [1.1, 0.8], { copy: "toy-crates" }),
  def("planter", "Planter", "decor", [1.2, 0.45], { copy: "planter" }),
  def("plant", "Plant", "decor", [0.45, 0.45], { modelKey: "plant" }),
];

// [id, furnishing, room, [x, y], yaw, extra]: from the room's top left corner, or from the tower's
// middle on the round floor. Yaw 0 faces south, 90 west, 180 north, 270 east.
const placements = [
  ["van", "van", "bay", [4, 3], 0],
  ["jet-bike", "jet-bike", "bay", [2.2, 10.6], 180],
  ["bay-rack", "shelf", "bay", [7.5, 11.5], 180],
  ["bay-bench", "bench", "bay", [0.4, 6], 270],
  ["bay-crates", "crates", "bay", [9.6, 0.6], 0],

  ["tool-shelf", "shelf", "tools", [2.2, 0.35], 0],
  ["fuse-panel", "fuse-panel", "tools", [4.8, 2.4], 90],
  ["tool-bench", "workbench", "tools", [2, 3.45], 180],
  ["fuel-shelf", "shelf", "fuel", [2.4, 3.6], 180],
  ["fuel-crates", "crates", "fuel", [4.3, 0.6], 0],

  ["hotline", "hotline", "desk", [5.5, 1], 0, { canStart: true }],
  ["start-chair", "chair", "desk", [5.5, 0.35], 0],
  ["front-desk", "front-desk", "desk", [3, 4.4], 0],
  ["desk-cabinet", "cabinet", "desk", [0.45, 2.5], 270],
  ["desk-fountain", "fountain", "desk", [0.4, 6.8], 270],
  ["desk-copier", "copier", "desk", [8.8, 0.45], 0],
  ["desk-desk", "desk", "desk", [8.4, 3], 0],
  ["desk-planter", "planter", "desk", [1.2, 0.35], 0],
  ["booth1-desk", "desk", "booth1", [1.6, 3], 180],
  ["booth1-chair", "chair", "booth1", [1.6, 2.2], 0],
  ["booth2-files", "cabinet", "booth2", [2.2, 3.6], 180],
  ["booth2-plant", "plant", "booth2", [0.4, 3.6], 0],
  ["booth3-desk", "desk", "booth3", [2.4, 3], 180],
  ["booth3-chair", "chair", "booth3", [2.4, 2.2], 0],
  ["post-shelf", "shelf", "post", [2.4, 0.35], 0],
  ["mail-bin", "mail-bin", "post", [3.8, 3.3], 180],

  ["lab-bench", "workbench", "lab", [1.3, 0.55], 0],
  ["lab-shelf", "cupboard", "lab", [1, 6.7], 180],
  ["test-table", "desk", "testcell", [2, 1.4], 0],
  ["test-crates", "crates", "testcell", [0.7, 4.3], 180],
  ["parts-shelf", "shelf", "parts", [1.1, 6.6], 180],
  ["parts-row-a", "cupboard", "parts", [1.8, 2.2], 0],
  ["parts-row-b", "cupboard", "parts", [4.2, 3.9], 0],
  ["vault-safe", "vault-safe", "vault", [1.6, 4.55], 180],
  ["vault-case", "case", "vault", [0.62, 3.2], 270],
  ["cool-shelf", "shelf", "cooling", [2.4, 7.6], 180],
  ["shrink-ray", "shrink-ray", "cooling", [3.5, 2], 90],

  ["sofa-a", "sofa", "lounge", [-1.6, -1.2], 315],
  ["sofa-b", "sofa", "lounge", [0.4, 2.3], 180],
  ["trophies", "trophy-wall", "lounge", [0.5, -2.9], 0],
  ["costume-rack", "costume-rack", "costume", [3.45, 3.45], 135],
  ["kitchen-shelf", "cupboard", "kitchen", [-3.2, 3.8], 220],
  ["soup-pot", "soup-pot", "kitchen", [-1.3, 4.8], 195],
  ["kitchen-fridge", "fridge", "kitchen", [-4.6, 1.9], 248],
  ["memorial-case", "case", "memorial", [-2.8, -4], 325],
  ["memorial-bench", "bench", "memorial", [-4.7, -0.6], 280],

  ["signal-lamp", "signal-lamp", "deck", [4, 1.6], 0],
  ["deck-bench", "bench", "deck", [0.4, 6], 270],
  ["deck-planter-a", "planter", "deck", [8, 11.5], 180],
  ["deck-planter-b", "planter", "deck", [1.5, 11.5], 180],
  ["radio-shelf", "shelf", "radio", [2.4, 0.35], 0],
  ["radio-desk", "desk", "radio", [3.6, 3.2], 180],
  ["loft-shelf", "pigeon-cage", "loft", [2.4, 3.5], 180],
];

/** Where a spot in a room, written before growing, is on the grown plan. */
const grownSpot = (roomId, [x, y]) => {
  const at = rooms.find((r) => r.id === roomId);
  if (at.size) return [grown(x, at.size[0]), grown(y, at.size[1])];
  // Round floor: what stood by a wall stays by it, the rest of the lounge spreads out.
  const r = Math.hypot(x, y);
  const to = r > 3.5 ? r + OUTER - 6 : r > 2.5 ? r + INNER - 3.5 : (r * INNER) / 3.5;
  return [round((x * to) / r), round((y * to) / r)];
};

const placed = ([id, furnishing, roomId, at, ...rest]) => [
  id,
  furnishing,
  roomId,
  grownSpot(roomId, at),
  ...rest,
];

/** Places a fetch task takes things from, by the furnishing's id. */
const pickups = [
  "bay-rack",
  "tool-shelf",
  "fuel-shelf",
  "desk-cabinet",
  "booth2-files",
  "post-shelf",
  "lab-shelf",
  "parts-shelf",
  "cool-shelf",
  "costume-rack",
  "kitchen-shelf",
  "memorial-case",
  "radio-shelf",
  "loft-shelf",
];

/** A spot in a ring room as a share of its bounding box, which is how a collectible is placed. */
const pct = (id, [r, deg]) => {
  const poly = rooms.find((x) => x.id === id).poly;
  const [x, y] = polar(C, r + OUTER - 6, deg);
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
};

const figure = (id, name, hint, flavor, at, atPct) => [id, name, hint, flavor, at, atPct];

const collectibles = {
  set: { id: "action-figures", name: "The action figures" },
  items: [
    figure(
      "fig-meridian",
      "Meridian, Wrong Cape",
      "Among the capes.",
      "A pink cape. It was recalled within the hour.",
      "costume",
      pct("costume", [5.2, 162]),
    ),
    figure(
      "fig-gust",
      "Gust Mid-Blur",
      "Where the spares live.",
      "Mostly a streak. The box says collectors love the streak.",
      "tools",
      [20, 75],
    ),
    figure(
      "fig-stone",
      "Baby Stone",
      "Somewhere for private complaints.",
      "Already checking badges.",
      "booth1",
      [82, 80],
    ),
    figure(
      "fig-mothwing",
      "Mothwing 1971",
      "Among old posters.",
      "Wings and all, from the year of the tram.",
      "memorial",
      pct("memorial", [5.2, 290]),
    ),
    figure(
      "fig-pip",
      "Tuck, No Mask",
      "Follow your nose, downstairs.",
      "A star birthmark, painted with great care.",
      "fuel",
      [20, 30],
    ),
    figure(
      "fig-fizz",
      "The Recalled Dr. Fizz",
      "Where the scorch marks are.",
      "The original had a working spark. Briefly.",
      "testcell",
      [85, 82],
    ),
    figure(
      "fig-villain",
      "The Villain Nobody Remembers",
      "Lost among the shelves.",
      "Tall hat, big plans, no name on the base.",
      "parts",
      [82, 80],
    ),
    figure(
      "fig-marigold",
      "Marigold at Her Desk",
      "Where the letters pile up.",
      "Comes with three tiny birthday cakes.",
      "post",
      [20, 80],
    ),
  ],
};

// [id, image, room, wall side, meters along the wall, width, height, extra]
const wall = (id, image, room, side, offsetM, popup, widthM = 1.5, heightM = 1.15) => [
  id,
  image,
  room,
  side,
  round(offsetM * GROW),
  widthM,
  heightM,
  popup ? { popup: { title: popup[0], text: popup[1] } } : {},
];

const pictures = [
  wall("desk-logo", "logo", "desk", "north", 3, undefined, 1.3, 1.3),
  wall("damage", "damage-map", "desk", "south", 4, [
    "The damage map",
    "A red dot for every broken thing. Nan says the lounge has more dots than wall.",
  ]),
  wall("parade", "parade-poster", "bay", "east", 8, [
    "Friday, rain or shine",
    "Somebody has added a small cloud and a question mark.",
  ]),
  wall("badges", "badge-rules", "bay", "east", 4.5, [
    "Badge rules",
    "Worn visibly. Not under the cape. Stone has underlined visibly twice.",
  ]),
  wall(
    "costume-sketch",
    "costume-sketch",
    "booth3",
    "west",
    2,
    [
      "A costume sketch",
      "Sidekick, version 3. A small star-shaped birthmark is marked on the cheek, with a note: cover with mask.",
    ],
    1.2,
    0.95,
  ),
  wall("staff-photo", "staff-photo", "lab", "west", 5, [
    "The team photo",
    "The caption says seven. Count again: somebody small and dark is standing at the back.",
  ]),
  wall("tram", "old-poster", "vault", "west", 1.4, [
    "Mothwing saves the tram",
    "The tram, the crowd and a very brave hat.",
  ]),
  wall("pow", "pow", "parts", "east", 4, undefined, 1.1, 1.1),
  wall("pow-roof", "pow", "deck", "east", 8, undefined, 1.1, 1.1),
];

export const world = {
  // About 1800 m2 (story-worlds.md, "Sizes").
  scale: 1.145,
  tint: "#7f93ad",
  // The parade is on Friday: the bonus that day is leaving every hero a little happier than asked.
  bonus: (s, d, n) =>
    n === 4
      ? [
          {
            kind: "reputation",
            min: d.goals.find((g) => g.kind === "reputation")?.min + 3 || 50,
            ep: 1,
          },
        ]
      : [],
  meta: {
    name: NAME,
    description:
      "You run the help desk at a superhero headquarters. Capes snag in the printer, the shrink ray is stuck on small and the heroes are very sensitive about it.",
    author: "Claude",
    source:
      "Designed and written by Claude for 9to5; the design is docs/world-designs/story/capeside.md.",
    created: "2026-12-27",
    modified: "2026-12-27T12:00:00.000Z",
    days: 5,
    style: "comic",
    startingPoint: {
      name: "hero hotline",
      desktop: "The Switchboard",
      mark: "☎",
      apps: {
        inbox: { name: "Distress Calls", icon: "🚨" },
        help: { name: "Hero Manual", icon: "📕" },
        ai: { name: "Sidekick", icon: "🦸" },
        map: { name: "Base Map", icon: "🗺️" },
        tasks: { name: "Missions", icon: "🎯" },
        calendar: { name: "Patrols", icon: "🗓️" },
        directory: { name: "Hero Files", icon: "📇" },
        me: { name: "Alter Ego", icon: "🎭" },
        leaveWork: { name: "Hang Cape", icon: "🧥" },
      },
    },
  },
  building: {
    id: "fb-capeside",
    notes: "A made-up tower of five floors, about 23 m by 21 m, on one stair and one lift.",
  },
  floor: { rooms },
  blueprint: blueprint({
    name: NAME,
    building: {
      id: "fb-capeside",
      notes: "A made-up tower of five floors, about 23 m by 21 m, on one stair and one lift.",
    },
    floors,
    rooms,
    // The round floor's stairs sit in the ring, a step from where they are elsewhere.
    stairs: [1, 2, 3, 4, 5].map((level) => (level === 4 ? polar(C, 5.4, 90) : down([12.6, 3]))),
    lift: Array.from({ length: 5 }, () => LIFT_AT),
    start: down([5.5, 4]),
    exit: { room: "bay", at: down([0, 8]), sign: [0.8, down([0, 8])[1]] },
  }),
  startRoom: "desk",
  presets: [
    { id: "bay", label: "Vehicle bay: concrete", floorColor: "#8A8F98", wallColor: "#F5C518" },
    { id: "desk", label: "Call desk: sky blue", floorColor: "#C9A06B", wallColor: "#BFE3F5" },
    { id: "booth", label: "Booths: cream", floorColor: "#B98252", wallColor: "#FFF1C9" },
    { id: "lab", label: "Lab: mint", floorColor: "#9FB8B0", wallColor: "#D9F5E5" },
    { id: "scorch", label: "Test side: smoke", floorColor: "#6B6F76", wallColor: "#E4DCD2" },
    { id: "vault", label: "Vault: steel", floorColor: "#4B5563", wallColor: "#C9CDD3" },
    { id: "cool", label: "Cooling room: ice", floorColor: "#8FB4C9", wallColor: "#E3F4FF" },
    { id: "lounge", label: "Lounge: red carpet", floorColor: "#A8342E", wallColor: "#FBE3C0" },
    { id: "costume", label: "Costume room: violet", floorColor: "#7B52AB", wallColor: "#EBDDFB" },
    { id: "kitchen", label: "Kitchenette: lime", floorColor: "#8DBF5A", wallColor: "#F3FBD9" },
    { id: "memorial", label: "Memorial hall: sepia", floorColor: "#7A5A3A", wallColor: "#E8D7B5" },
    { id: "roof", label: "Rooftop: tar and sky", floorColor: "#3A3F4A", wallColor: "#8FC7F0" },
    { id: "hut", label: "Huts: planks", floorColor: "#9C7048", wallColor: "#F2C9A0" },
  ],
  furnishings,
  placements: placements.map(placed),
  pickups,
  personalities: [
    { id: "captain", label: "Captain", capitals: ["power", "rules"] },
    { id: "expert", label: "Expert", capital: "skill" },
    { id: "champion", label: "Champion", capitals: ["vibe", "power"] },
    { id: "auditor", label: "Auditor", capitals: ["skill", "rules"] },
    { id: "driver", label: "Driver", capital: "power" },
    { id: "host", label: "Host", capital: "vibe" },
    { id: "keeper", label: "Keeper", capital: "rules" },
    { id: "diplomat", label: "Diplomat", capitals: ["vibe", "rules"] },
  ],
  people: PEOPLE.map((p) => ({ ...p, at: grownSpot(p.room, p.at) })),
  characters: CHARACTERS,
  thoughts: THOUGHTS,
  minigameText: [
    ["cable-connect", "Rewire the ray", "Every colour to its twin, no crossings."],
    ["copier-jam", "Cape in the works", "Heroes and paper feeders never mix."],
    ["sudoku-4x4", "Vault code", "Every row, column and block once."],
    ["stapler-timing", "Percussive repair", "Hit it once, at exactly the right moment."],
    ["inbox-sort", "Triage the calls", "What is on fire, and what only smells of it."],
    ["spreadsheet-sum", "Damage total", "Find the two numbers that make the total."],
    ["spot-the-typo", "Proofread", "One wrong letter can unmask a hero."],
    ["meeting-memory", "Who is who", "Masks and faces, in pairs."],
    ["calendar-tetris", "Patrol rota", "Everyone on, nobody twice."],
    ["coffee-run", "The order", "Every cup right, or there will be speeches."],
  ],
  objectTasks: [
    {
      placement: "fuse-panel",
      name: "The fuse panel",
      game: "cable-connect",
      lines: [
        "I have twelve fuses and one opinion.",
        "Somebody plugged a freeze ray into me. Again.",
        "Connect me. Gently. I am ticklish.",
      ],
    },
    {
      placement: "mail-bin",
      name: "The fan mail bin",
      game: "inbox-sort",
      lines: [
        "Three hundred letters. Two hundred are for Meridian, from Meridian.",
        "I smell glitter. There is always glitter.",
        "Sort me before I overflow.",
      ],
    },
    {
      placement: "vault-safe",
      name: "The vault lock",
      game: "sudoku-4x4",
      lines: [
        "State your business. Or your numbers.",
        "I was built to keep out villains and Tuck.",
        "The code changes when I feel like it.",
      ],
    },
    {
      placement: "soup-pot",
      name: "The soup of the day",
      game: "coffee-run",
      lines: [
        "Today: soup. Yesterday: also soup, but braver.",
        "Stone takes his without surprises.",
        "Ladle carefully. I am mostly hot.",
      ],
    },
  ],
  collectibles,
  images: IMAGES,
  pictures,
  music: {
    clip: "heroic-mostly",
    title: "Heroic, Mostly",
    mood: "Comic book swagger at desk size: muted brass, surf guitar, finger snaps and a bouncy bass, heroic but small and cheeky.",
  },
  scenarios: [S1, S2, S3].map(withBriefings),
};

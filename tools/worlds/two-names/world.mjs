// Two Names on the Door (docs/world-designs/story/two-names.md): the building, its furniture,
// pictures and things to find. People are in people.mjs, the three weeks in s1.mjs to s3.mjs.
//
//   node tools/build-world.mjs two-names
import { IMAGES } from "./art.mjs";
import * as models from "./models.mjs";
import { CHARACTERS, PEOPLE, THOUGHTS } from "./people.mjs";
import { S1 } from "./s1.mjs";
import { S2 } from "./s2.mjs";
import { S3 } from "./s3.mjs";

const G = "gallery";
/** A room off the gallery: the west side of the building is Larkin's, the east side Odunsi's. */
const top = (id, label, type, x, w, preset, extra = {}) => ({
  id,
  label,
  type,
  rect: [x, 0, w, 7.5],
  door: { to: G, ...extra.door },
  preset,
  doorColor: extra.doorColor,
});
const bottom = (id, label, type, x, w, preset, extra = {}) => ({
  ...top(id, label, type, x, w, preset, extra),
  rect: [x, 10.5, w, 7.5],
});

const LARKIN = "#4C6FA8";
const ODUNSI = "#A4532F";
const SHARED = "#6F7F5A";

const floor = {
  label: "The Studio Floor",
  description: "Larkin west, Odunsi east",
  size: [48, 18],
  start: [26.5, 14],
  rooms: [
    {
      id: G,
      label: "Gallery",
      type: "corridor",
      kind: "corridor",
      rect: [0, 7.5, 48, 3],
      preset: "gallery",
    },
    top("larkin-office", "Larkin's Office", "office", 0, 8, "larkin", { doorColor: LARKIN }),
    top("larkin-studio", "Larkin Studio", "open-work", 8, 11, "larkin", { doorColor: LARKIN }),
    top("commons", "Commons", "break", 19, 10, "commons", {
      doorColor: SHARED,
      door: { kind: "double-door", width: 1.8 },
    }),
    top("odunsi-studio", "Odunsi Studio", "open-work", 29, 11, "odunsi", { doorColor: ODUNSI }),
    top("odunsi-office", "Odunsi's Office", "office", 40, 8, "odunsi", { doorColor: ODUNSI }),
    bottom("larkin-kitchen", "Larkin Kitchen", "kitchen", 0, 9, "larkin-warm", {
      doorColor: LARKIN,
    }),
    bottom("larkin-meeting", "Beanbag Room", "conference", 9, 10, "larkin", { doorColor: LARKIN }),
    bottom("model-shop", "Model Shop", "storage", 19, 5, "commons", {
      doorColor: SHARED,
      door: { kind: "window-door" },
    }),
    bottom("library", "Library", "office", 24, 5, "library", { doorColor: SHARED }),
    bottom("odunsi-meeting", "Agenda Room", "conference", 29, 10, "odunsi", { doorColor: ODUNSI }),
    bottom("odunsi-kitchen", "Odunsi Kitchen", "kitchen", 39, 9, "odunsi-cool", {
      doorColor: ODUNSI,
    }),
  ],
  exits: [{ id: "exit", room: G, at: [0, 9] }],
  pois: [{ kind: "exit", at: [0.8, 9], room: G }],
};

// Larkin's half was fitted out by eye and nothing in it is square; Odunsi's is all right angles.
const ANGLED = {
  "larkin-office": [
    [2, 0],
    [7, 0],
    [9, 7.5],
    [0, 7.5],
    [0, 2],
  ],
  "larkin-studio": [
    [7, 0],
    [20, 0],
    [18, 7.5],
    [9, 7.5],
  ],
  commons: [
    [20, 0],
    [29, 0],
    [29, 7.5],
    [18, 7.5],
  ],
  "larkin-kitchen": [
    [0, 10.5],
    [10, 10.5],
    [8, 18],
    [2, 18],
    [0, 16],
  ],
  "larkin-meeting": [
    [10, 10.5],
    [18, 10.5],
    [20, 18],
    [8, 18],
  ],
  "model-shop": [
    [18, 10.5],
    [24, 10.5],
    [24, 18],
    [20, 18],
  ],
};
for (const r of floor.rooms) if (ANGLED[r.id]) r.poly = ANGLED[r.id];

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
  def("drafting-table", "Drafting table", "workstation", [1.6, 0.95], {
    model: models.draftingTable,
  }),
  def("plan-chest", "Plan chest", "furniture", [1.3, 0.82], { model: models.planChest }),
  def("whiteboard", "Whiteboard", "decor", [1.9, 0.12], { model: models.whiteboard }),
  def("beanbag", "Beanbag", "decor", [0.84, 0.84], { model: models.beanbag }),
  def("long-table", "Long table", "furniture", [4.2, 1.1], { model: models.longTable }),
  def("jar-shelf", "Jar shelf", "pickup", [1.5, 0.38], { model: models.jarShelf }),
  def("binder-shelf", "Binder shelf", "pickup", [1.5, 0.38], { model: models.binderShelf }),
  def("model-table", "Model table", "pickup", [1.6, 1], { model: models.modelTable }),
  def("bookcase", "Bookcase", "pickup", [1.2, 0.38], { copy: "bookcase" }),
  def("wall-cabinet", "Cabinet", "pickup", [1.46, 0.62], { copy: "wall-cabinet" }),
  def("desk", "Desk", "furniture", [1.5, 0.8], { copy: "desk" }),
  def("drawing-table", "Drawing table", "furniture", [1.6, 0.885], { copy: "drawing-table" }),
  def("meeting-table", "Meeting table", "furniture", [2.8, 1.1], { copy: "conference-table" }),
  def("chair", "Chair", "seat", [0.54, 0.54], { copy: "chair", solid: false }),
  def("copier", "Shared printer", "furniture", [1.58, 0.7], { copy: "copier" }),
  def("sofa", "Sofa", "furniture", [1.91, 0.86], { copy: "sofa" }),
  def("bench", "Bench", "furniture", [1.6, 0.55], { copy: "bench" }),
  def("planter", "Planter", "decor", [1.2, 0.45], { copy: "planter" }),
  def("fridge", "Fridge", "furniture", [0.67, 0.74], { copy: "refrigerator" }),
  def("fountain", "Water fountain", "furniture", [0.58, 0.54], { copy: "water-fountain" }),
  def("workbench", "Workbench", "furniture", [2.2, 0.9], { copy: "workbench" }),
  def("sticky-wall", "Sticky note wall", "furniture", [0.9, 0.45], {
    modelKey: "game-meeting-memory",
  }),
  def("plant", "Plant", "decor", [0.45, 0.45], { modelKey: "plant" }),
];

// [id, furnishing, room, [x, y] from the room's top left corner, yaw, extra]
// Yaw 0 faces south, 90 west, 180 north, 270 east.
const placements = [
  ["drafting-table", "drafting-table", "library", [1.4, 4.2], 270, { canStart: true }],
  ["lib-bookcase", "bookcase", "library", [1.0, 7.2], 180],
  ["lib-sofa", "sofa", "library", [4.5, 3], 90],
  ["lib-plant", "plant", "library", [4.5, 7], 0],

  ["lo-desk", "desk", "larkin-office", [2, 1.6], 0],
  ["lo-chair", "chair", "larkin-office", [2, 0.8], 0],
  ["lo-board", "whiteboard", "larkin-office", [5.8, 0.3], 0],
  ["lo-beanbag", "beanbag", "larkin-office", [6.8, 5.8], 0],
  ["lo-cabinet", "wall-cabinet", "larkin-office", [0.45, 4], 270],
  ["lo-plant", "plant", "larkin-office", [0.5, 6.9], 0],

  ["ls-board-west", "whiteboard", "larkin-studio", [2.6, 0.3], 0],
  ["ls-board-east", "whiteboard", "larkin-studio", [8.4, 0.3], 0],
  ["ls-table-west", "drawing-table", "larkin-studio", [2.8, 3.2], 0],
  ["ls-table-east", "drawing-table", "larkin-studio", [8.6, 3.2], 0],
  ["sticky-wall", "sticky-wall", "larkin-studio", [0.75, 4.8], 270],
  ["ls-shelf", "binder-shelf", "larkin-studio", [10.05, 5], 90],
  ["ls-plant", "plant", "larkin-studio", [10.5, 0.6], 0],

  ["long-table", "long-table", "commons", [5, 2.6], 0],
  ["commons-chair-1", "chair", "commons", [3.6, 1.5], 0],
  ["commons-chair-2", "chair", "commons", [5, 1.5], 0],
  ["commons-chair-3", "chair", "commons", [6.4, 1.5], 0],
  ["commons-chair-4", "chair", "commons", [3.6, 3.7], 180],
  ["commons-chair-5", "chair", "commons", [6.4, 3.7], 180],
  ["shared-printer", "copier", "commons", [1.05, 2.6], 270],
  ["sideboard", "wall-cabinet", "commons", [9.6, 3], 90],
  ["commons-fountain", "fountain", "commons", [9.65, 5.6], 90],
  ["commons-planter", "planter", "commons", [1.75, 0.35], 0],

  ["os-binders", "binder-shelf", "odunsi-studio", [2.6, 0.3], 0],
  ["os-binders-2", "binder-shelf", "odunsi-studio", [4.3, 0.3], 0],
  ["os-table-west", "drawing-table", "odunsi-studio", [2.8, 3.2], 0],
  ["os-table-east", "drawing-table", "odunsi-studio", [7.4, 3.2], 0],
  ["plan-chest", "plan-chest", "odunsi-studio", [10.5, 2.4], 90],
  ["os-plant", "plant", "odunsi-studio", [10.5, 6.9], 0],

  ["oo-desk", "desk", "odunsi-office", [6, 1.6], 0],
  ["oo-chair", "chair", "odunsi-office", [6, 0.8], 0],
  ["oo-shelf", "binder-shelf", "odunsi-office", [7.7, 4.4], 90],
  ["oo-planter", "planter", "odunsi-office", [2, 0.35], 0],
  ["oo-bench", "bench", "odunsi-office", [0.4, 3.6], 270],

  ["lk-shelf", "jar-shelf", "larkin-kitchen", [2.95, 7.2], 180],
  ["lk-fridge", "fridge", "larkin-kitchen", [0.45, 5], 180],
  ["lk-table", "meeting-table", "larkin-kitchen", [5.6, 4.4], 0],
  ["lk-chair-1", "chair", "larkin-kitchen", [4.8, 3.4], 0],
  ["lk-chair-2", "chair", "larkin-kitchen", [6.4, 3.4], 0],
  ["lk-chair-3", "chair", "larkin-kitchen", [4.8, 5.4], 180],
  ["lk-chair-4", "chair", "larkin-kitchen", [6.4, 5.4], 180],
  ["lk-plant", "plant", "larkin-kitchen", [7.55, 7], 0],

  ["lm-beanbag-1", "beanbag", "larkin-meeting", [2, 3], 0],
  ["lm-beanbag-2", "beanbag", "larkin-meeting", [3.4, 5], 0],
  ["lm-beanbag-3", "beanbag", "larkin-meeting", [6.6, 5], 0],
  ["lm-beanbag-4", "beanbag", "larkin-meeting", [8, 3], 0],
  ["lm-board", "whiteboard", "larkin-meeting", [5, 7.2], 180],
  ["lm-shelf", "bookcase", "larkin-meeting", [9.7, 5.4], 90],

  ["ms-bench", "workbench", "model-shop", [2.2, 7], 180],
  ["ms-table", "model-table", "model-shop", [1.1, 3.4], 270],
  ["ms-cabinet", "wall-cabinet", "model-shop", [4.6, 3], 90],

  ["om-table", "meeting-table", "odunsi-meeting", [5, 4.2], 0],
  ["om-chair-1", "chair", "odunsi-meeting", [4, 3.2], 0],
  ["om-chair-2", "chair", "odunsi-meeting", [6, 3.2], 0],
  ["om-chair-3", "chair", "odunsi-meeting", [4, 5.2], 180],
  ["om-chair-4", "chair", "odunsi-meeting", [6, 5.2], 180],
  ["om-shelf", "binder-shelf", "odunsi-meeting", [9.7, 4.4], 90],
  ["om-board", "whiteboard", "odunsi-meeting", [3, 7.2], 180],

  ["ok-shelf", "jar-shelf", "odunsi-kitchen", [3.4, 7.2], 180],
  ["ok-shelf-2", "jar-shelf", "odunsi-kitchen", [5.2, 7.2], 180],
  ["ok-fridge", "fridge", "odunsi-kitchen", [8.5, 6.9], 180],
  ["ok-table", "desk", "odunsi-kitchen", [4.4, 3.8], 0],
  ["ok-chair-1", "chair", "odunsi-kitchen", [4.4, 2.9], 0],
  ["ok-chair-2", "chair", "odunsi-kitchen", [4.4, 4.7], 180],

  ["gallery-bench", "bench", G, [17, 0.35], 0],
  ["gallery-planter-1", "planter", G, [6.4, 2.65], 180],
  ["gallery-planter-2", "planter", G, [31.8, 2.65], 180],
  ["gallery-cards", "bookcase", G, [23, 2.75], 180],
];

/** Places a fetch task takes things from, by the furnishing's id. */
const pickups = [
  "gallery-cards",
  "lk-shelf",
  "ok-shelf",
  "ok-shelf-2",
  "ls-shelf",
  "lib-bookcase",
  "lo-cabinet",
  "oo-shelf",
  "lm-shelf",
  "om-shelf",
  "ms-table",
  "ms-cabinet",
  "sideboard",
  "os-binders",
];

const collectibles = {
  set: { id: "first-sketches", name: "The first sketches" },
  items: [
    [
      "bus-shelter",
      "The Bus Shelter",
      "Larkin keeps it near the big desk.",
      "Larkin's first: a roof, a bench, and nobody rained on.",
      "larkin-office",
      [60, 80],
    ],
    [
      "bakery-counter",
      "The Bakery Counter",
      "Where Larkin's side cooks.",
      "Low enough for a child to choose a bun.",
      "larkin-kitchen",
      [85, 30],
    ],
    [
      "bat-house",
      "The Bat House",
      "Among the glue and the card.",
      "Odunsi's smallest project. Every bat moved in.",
      "model-shop",
      [50, 55],
    ],
    [
      "school-steps",
      "The School Steps",
      "Under a beanbag's eye.",
      "Shallow steps, so that small legs could run them.",
      "larkin-meeting",
      [20, 80],
    ],
    [
      "chapel-roof",
      "The Chapel Roof",
      "Wynn keeps it where Wynn sits.",
      "Three winters of slate, drawn on a train ticket.",
      "library",
      [55, 30],
    ],
    [
      "leaking-pool",
      "The Pool That Leaked",
      "Somewhere with a long agenda.",
      "The only file Odunsi labeled twice.",
      "odunsi-meeting",
      [15, 80],
    ],
    [
      "shared-bench",
      "The Shared Bench",
      "Where everybody sits down.",
      "Two students, one bench, no argument about length.",
      "commons",
      [25, 80],
    ],
    [
      "first-handshake",
      "The First Handshake",
      "Behind the neatest desk.",
      "Dated, signed by both, and slightly stained with tea.",
      "odunsi-office",
      [20, 75],
    ],
  ],
};

// [id, image, room, wall side, meters along the wall, width, height, extra]
const wall = (id, image, room, side, offsetM, popup, widthM = 1.5, heightM = 1.15) => [
  id,
  image,
  room,
  side,
  offsetM,
  widthM,
  heightM,
  popup ? { popup: { title: popup[0], text: popup[1] } } : {},
];

const pictures = [
  wall("g-logo", "logo", G, "north", 1.2, undefined, 1.3, 1.3),
  wall("g-wall", "larkin-wall", G, "north", 10, [
    "The wall of ideas",
    "Larkin's side pins it up first and names it later.",
  ]),
  wall("g-process", "odunsi-process", G, "north", 32, [
    "Process, revision 14",
    "Every box has a signature. Box nine has two.",
  ]),
  wall("g-rota", "lunch-rota", G, "south", 2, [
    "The lunch rota",
    "Somebody has written “everyone” across Friday.",
  ]),
  wall("g-jars", "jar-guide", G, "south", 40, [
    "Labeling, a guide",
    "Name, date, owner. The guide is itself labeled.",
  ]),
  wall("g-town", "town-model", G, "south", 11.5, [
    "Quillmere",
    "The library competition site, beside the river.",
  ]),
  wall(
    "drawer",
    "nameplates",
    "commons",
    "east",
    1.2,
    [
      "The nameplate drawer",
      "Two brass plates with the letters unscrewed and moved about. Somebody has been trying out a word that belongs to neither.",
    ],
    1.3,
    1,
  ),
  wall("students", "students", "library", "west", 1.5, [
    "Year two",
    "Larkin and Odunsi at one desk. Odunsi's half is squared off with tape. Larkin's napkins cross it, and nobody looks cross.",
  ]),
  wall("chart", "merger-chart", "commons", "south", 1.6, [
    "Ambrose's chart",
    "Merger one: forty-one days to share a kettle. Merger two: twelve, after they ate together first.",
  ]),
];

export const world = {
  // About 1600 m2 (story-worlds.md, "Sizes").
  scale: 1.364,
  tint: "#d9c49a",
  // Both sides keep score: the bonus is winning over each of the week's two social scales.
  bonus: (s, d, n) => {
    const social = s.days
      .flatMap((x) => x.goals)
      .filter((g) => g.kind === "social" || g.kind === "social-low");
    const ways = [...new Map(social.map((g) => [g.axis, g.kind]))];
    // Not on Monday: some players' characters start ahead on one scale.
    if (n === 0) return [];
    return ways.map(([axis, kind]) => {
      const at = s.start.social?.[axis] ?? 0;
      return kind === "social"
        ? { kind, axis, min: at + 4 * (n + 1), ep: 1 }
        : { kind, axis, max: at - 4 * (n + 1), ep: 1 };
    });
  },

  meta: {
    name: "Two Names on the Door",
    description:
      "Two small architecture studios merge onto one floor, one of whiteboards and one of binders. You are the only person both sides will talk to.",
    author: "Claude",
    source:
      "Designed and written by Claude for 9to5; the design is docs/world-designs/story/two-names.md.",
    created: "2026-12-27",
    modified: "2026-12-27T08:00:00.000Z",
    days: 5,
    style: "sketch",
    startingPoint: {
      name: "drafting table",
      desktop: "The Board",
      mark: "✎",
      apps: {
        inbox: { name: "Transmittals", icon: "📨" },
        help: { name: "Field Notes", icon: "📓" },
        ai: { name: "Third Partner", icon: "🧭" },
        map: { name: "Plans", icon: "📐" },
        tasks: { name: "Punch List", icon: "☑️" },
        calendar: { name: "Schedule", icon: "🗓️" },
        directory: { name: "Both Teams", icon: "👥" },
        me: { name: "Portfolio", icon: "🗂️" },
        leaveWork: { name: "Pencils Down", icon: "✏️" },
      },
    },
  },
  building: {
    id: "fb-two-names",
    notes:
      "A made-up pair of studios on one floor, about 65 m by 25 m: a gallery with rooms on both sides.",
  },
  floor,
  startRoom: "library",
  presets: [
    { id: "gallery", label: "Gallery: pale boards", floorColor: "#C9B48A", wallColor: "#F6F1E4" },
    { id: "larkin", label: "Larkin: blue wash", floorColor: "#B9A27E", wallColor: "#DCE6F2" },
    {
      id: "larkin-warm",
      label: "Larkin kitchen: butter",
      floorColor: "#C7A36B",
      wallColor: "#F6E7C1",
    },
    { id: "odunsi", label: "Odunsi: rust and grey", floorColor: "#8E8A84", wallColor: "#F0DCD1" },
    {
      id: "odunsi-cool",
      label: "Odunsi kitchen: stone",
      floorColor: "#8E8A84",
      wallColor: "#E3E3DE",
    },
    { id: "commons", label: "Commons: sage", floorColor: "#A98A63", wallColor: "#DFE8D2" },
    { id: "library", label: "Library: warm paper", floorColor: "#8F6A48", wallColor: "#EFE3C6" },
  ],
  furnishings,
  placements,
  pickups,
  personalities: [
    { id: "champion", label: "Champion", capitals: ["vibe", "power"] },
    { id: "host", label: "Host", capital: "vibe" },
    { id: "driver", label: "Driver", capital: "power" },
    { id: "keeper", label: "Keeper", capital: "rules" },
    { id: "auditor", label: "Auditor", capitals: ["skill", "rules"] },
    { id: "expert", label: "Expert", capital: "skill" },
    { id: "diplomat", label: "Diplomat", capitals: ["vibe", "rules"] },
    { id: "mentor", label: "Mentor", capitals: ["skill", "vibe"] },
  ],
  people: PEOPLE,
  characters: CHARACTERS,
  thoughts: THOUGHTS,
  minigameText: [
    ["calendar-tetris", "Book the room", "Both diaries, one room, no overlaps."],
    ["copier-jam", "Free the printer", "It takes both studios' paper. Badly."],
    ["meeting-memory", "Whose note", "Match the notes on the wall to their twins."],
    ["inbox-sort", "Sort the paper", "What needs a partner today, and what can wait."],
    ["spot-the-typo", "Proof the sheet", "One wrong letter on a door lasts for years."],
    ["spreadsheet-sum", "Check the figures", "Find the two numbers that make the total."],
    ["stapler-timing", "One clean press", "Hang it, pin it, glue it: once."],
    ["coffee-run", "The order", "Both kitchens, every cup right."],
    ["sudoku-4x4", "Sketch the grid", "Every row, column and block once."],
  ],
  objectTasks: [
    {
      placement: "plan-chest",
      name: "The plan chest",
      game: "calendar-tetris",
      lines: [
        "Five drawers, two filing systems, one of me.",
        "Larkin puts napkins in drawer three. I allow it.",
        "Book a time or close the drawer.",
      ],
    },
    {
      placement: "shared-printer",
      name: "The shared printer",
      game: "copier-jam",
      lines: [
        "I was promised one paper size.",
        "Both studios pressed print. I chose neither.",
        "Open flap B. You will find the merger in there.",
      ],
    },
    {
      placement: "sticky-wall",
      name: "The sticky note wall",
      game: "meeting-memory",
      lines: [
        "Whose note is that? I have forgotten too.",
        "I hold four hundred ideas and one shopping list.",
        "Stick with me.",
      ],
    },
  ],
  collectibles,
  images: IMAGES,
  pictures,
  music: {
    clip: "strictly-speaking",
    title: "Strictly Speaking",
    mood: "A loose vibraphone line and a precise clavinet line that slowly agree, brushed drums and upright bass, relaxed and wry.",
  },
  scenarios: [S1, S2, S3],
};

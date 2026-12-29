// The Little Museum (docs/world-designs/story/little-museum.md): the building, its furniture,
// pictures and things to find. People are in people.mjs, the three weeks in s1.mjs to s3.mjs.
//
//   node tools/build-world.mjs little-museum
import { IMAGES } from "./art.mjs";
import { LABEL_MEETINGS, LOAN_MEETINGS } from "./meetings.mjs";
import * as models from "./models.mjs";
import { CHARACTERS, PEOPLE, THOUGHTS } from "./people.mjs";
import { S1 } from "./s1.mjs";
import { S2 } from "./s2.mjs";
import { S3 } from "./s3.mjs";

/** Gives a week its sit-downs on Monday, Tuesday, Wednesday and Friday. */
const withMeetings = (scenario, meetings) => ({
  ...scenario,
  days: scenario.days.map((d, n) => (d.meeting ? d : { ...d, meeting: meetings[n > 3 ? 3 : n] })),
});

const gallery = (id, label, type, rect, to, preset, doorColor) => ({
  id,
  label,
  type,
  rect,
  preset,
  doorColor,
  ...(to ? { door: { to, kind: "double-door", width: 1.8 } } : {}),
});

const floor = {
  label: "The Museum Floor",
  description: "Galleries that open into each other",
  size: [34, 14],
  start: [2.5, 12],
  rooms: [
    gallery("front-desk", "Front Desk", "lobby", [0, 7, 5, 7], undefined, "paper", undefined),
    gallery("cafe", "Cafe", "break", [0, 0, 5, 7], "front-desk", "cafe", "#A8453B"),
    gallery(
      "dinosaur-hall",
      "Dinosaur Hall",
      "open-work",
      [5, 7, 10, 7],
      "front-desk",
      "bone",
      "#2F6B55",
    ),
    gallery(
      "clock-room",
      "Clock Room",
      "open-work",
      [5, 0, 7, 7],
      "dinosaur-hall",
      "clock",
      "#5C3D28",
    ),
    gallery(
      "sea-gallery",
      "Sea Gallery",
      "open-work",
      [12, 0, 8, 7],
      "clock-room",
      "sea",
      "#3F8E8A",
    ),
    gallery(
      "great-hall",
      "Great Hall",
      "open-work",
      [15, 7, 11, 7],
      "dinosaur-hall",
      "hall",
      "#C9A24B",
    ),
    gallery("workshop", "Workshop", "storage", [20, 0, 7, 7], "great-hall", "workshop", "#8C6A4A"),
    gallery("office", "Office", "office", [27, 0, 7, 7], "workshop", "office", "#5B5F73"),
    gallery(
      "loading-dock",
      "Loading Dock",
      "storage",
      [26, 7, 8, 7],
      "great-hall",
      "dock",
      "#6B7B4F",
    ),
  ],
  exits: [{ id: "exit", room: "front-desk", at: [0, 10.5] }],
  pois: [{ kind: "exit", at: [0.8, 10.5], room: "front-desk" }],
};

// The museum was a row of merchants' houses knocked together: the walls between them lean.
const ANGLED = {
  "front-desk": [
    [0, 7],
    [5, 7],
    [5, 14],
    [1.2, 14],
    [0, 12.8],
  ],
  cafe: [
    [2, 0],
    [5, 0],
    [5, 7],
    [0, 7],
    [0, 2],
  ],
  "clock-room": [
    [5, 0],
    [13, 0],
    [11, 7],
    [5, 7],
  ],
  "sea-gallery": [
    [13, 0],
    [19, 0],
    [21, 7],
    [11, 7],
  ],
  workshop: [
    [19, 0],
    [27, 0],
    [27, 7],
    [21, 7],
  ],
  office: [
    [27, 0],
    [32, 0],
    [34, 2],
    [34, 7],
    [27, 7],
  ],
  "dinosaur-hall": [
    [5, 7],
    [14, 7],
    [16, 14],
    [5, 14],
  ],
  "great-hall": [
    [14, 7],
    [27, 7],
    [25, 14],
    [16, 14],
  ],
  "loading-dock": [
    [27, 7],
    [34, 7],
    [34, 12],
    [32, 14],
    [25, 14],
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
  def("catalogue-desk", "Catalogue desk", "workstation", [1.5, 0.78], {
    model: models.catalogueDesk,
  }),
  def("skeleton", "Skeleton", "decor", [3.6, 1.5], { model: models.skeleton }),
  def("whale-jaw", "Whale jaw", "decor", [2.8, 0.8], { model: models.whaleJaw }),
  def("gurnard-case", "Gurnard case", "decor", [1.1, 0.5], { model: models.gurnardCase }),
  def("crate", "Crate", "pickup", [1.0, 0.8], { model: models.crate }),
  def("tall-clock", "Tall clock", "decor", [0.55, 0.38], { model: models.tallClock }),
  def("drawer-cabinet", "Cabinet of small drawers", "furniture", [1.2, 0.5], {
    model: models.drawerCabinet,
  }),
  def("label-press", "Label press", "furniture", [1.0, 0.6], { model: models.labelPress }),
  def("crate-puzzle", "Crate puzzle", "furniture", [1.3, 0.7], { model: models.cratePuzzle }),
  def("lighting-board", "Lighting board", "furniture", [1.3, 0.3], { model: models.lightingBoard }),
  def("vase-plinth", "Founder's vase", "decor", [0.6, 0.6], { model: models.vasePlinth }),
  def("cafe-counter", "Cafe counter", "pickup", [1.9, 0.7], { model: models.cafeCounter }),
  def("paper-tree", "Potted tree", "decor", [0.6, 0.6], { model: models.paperTree }),
  def("bookcase", "Bookcase", "pickup", [1.2, 0.38], { copy: "bookcase" }),
  def("wall-cabinet", "Cabinet", "pickup", [1.46, 0.62], { copy: "wall-cabinet" }),
  def("parcel-shelf", "Shelf", "pickup", [1.6, 0.5], { copy: "parcel-shelf" }),
  def("glass-case", "Glass case", "pickup", [1.04, 1.04], { copy: "glass-case" }),
  def("desk", "Desk", "furniture", [1.5, 0.8], { copy: "desk" }),
  def("chair", "Chair", "seat", [0.54, 0.54], { copy: "chair", solid: false }),
  def("bench", "Bench", "furniture", [1.6, 0.55], { copy: "bench" }),
  def("planter", "Planter", "decor", [1.2, 0.45], { copy: "planter" }),
  def("workbench", "Workbench", "furniture", [2.2, 0.9], { copy: "workbench" }),
];

// [id, furnishing, room, [x, y] from the room's top left corner, yaw, extra]
// Yaw 0 faces south, 90 west, 180 north, 270 east.
const placements = [
  ["catalogue-desk", "catalogue-desk", "front-desk", [2, 6.3], 180, { canStart: true }],
  ["front-drawer", "wall-cabinet", "front-desk", [0.45, 5.2], 270],
  ["front-shelf", "bookcase", "front-desk", [4.6, 5.9], 90],
  ["desk-tray", "parcel-shelf", "front-desk", [4.6, 1.3], 90],
  ["front-tree", "paper-tree", "front-desk", [0.5, 0.6], 0],

  ["cafe-counter", "cafe-counter", "cafe", [3.2, 0.5], 0],
  ["cafe-table", "desk", "cafe", [1.3, 4.2], 0],
  ["cafe-chair-1", "chair", "cafe", [1.3, 3.3], 0],
  ["cafe-chair-2", "chair", "cafe", [1.3, 5.1], 180],
  ["cafe-planter", "planter", "cafe", [4.6, 2.2], 90],
  ["cafe-tree", "paper-tree", "cafe", [0.5, 6.4], 0],

  ["skeleton", "skeleton", "dinosaur-hall", [5.6, 5.1], 0],
  ["dino-case", "glass-case", "dinosaur-hall", [8.35, 0.7], 0],
  ["dino-bench", "bench", "dinosaur-hall", [1.4, 6.5], 180],
  ["dino-tree", "paper-tree", "dinosaur-hall", [9.4, 6.4], 0],

  ["clock-1", "tall-clock", "clock-room", [0.35, 1.0], 270],
  ["clock-2", "tall-clock", "clock-room", [0.35, 2.2], 270],
  ["clock-3", "tall-clock", "clock-room", [5.8, 5.8], 90],
  ["drawer-cabinet", "drawer-cabinet", "clock-room", [3.2, 0.35], 0],
  ["clock-shelf", "bookcase", "clock-room", [5.7, 0.3], 0],
  ["clock-bench", "bench", "clock-room", [1.6, 5.6], 0],

  ["whale-jaw", "whale-jaw", "sea-gallery", [4, 0.55], 0],
  ["gurnard", "gurnard-case", "sea-gallery", [7.2, 3.5], 90],
  ["sea-case", "glass-case", "sea-gallery", [4, 6.2], 180],
  ["sea-tree", "paper-tree", "sea-gallery", [0.5, 6.4], 0],

  ["lighting-board", "lighting-board", "great-hall", [2.1, 6.7], 180],
  ["hall-cabinet", "wall-cabinet", "great-hall", [9.75, 5.8], 90],
  ["founders-vase", "vase-plinth", "great-hall", [3.6, 1.0], 0],
  ["silver-case", "glass-case", "great-hall", [7.8, 6.3], 180],
  ["hall-chair-1", "chair", "great-hall", [4.4, 5.0], 180],
  ["hall-chair-2", "chair", "great-hall", [5.6, 5.0], 180],
  ["hall-chair-3", "chair", "great-hall", [6.8, 5.0], 180],
  ["hall-tree", "paper-tree", "great-hall", [10.4, 0.6], 0],

  ["workbench", "workbench", "workshop", [1.5, 0.55], 0],
  ["workshop-shelf", "bookcase", "workshop", [5.2, 0.3], 0],
  ["workshop-cabinet", "wall-cabinet", "workshop", [1.05, 4.6], 270],
  ["workshop-desk", "desk", "workshop", [5.6, 5.9], 180],

  ["office-desk", "desk", "office", [3.6, 1.6], 0],
  ["office-chair", "chair", "office", [3.6, 0.8], 0],
  ["office-shelf", "bookcase", "office", [6.7, 3.2], 90],
  ["office-cabinet", "wall-cabinet", "office", [6.6, 5.1], 90],
  ["label-press", "label-press", "office", [1.6, 6.5], 180],
  ["office-tree", "paper-tree", "office", [0.5, 0.6], 0],

  ["crate-a", "crate", "loading-dock", [1.6, 0.6], 0],
  ["crate-b", "crate", "loading-dock", [3.3, 0.6], 0],
  ["crate-c", "crate", "loading-dock", [5.0, 0.6], 0],
  ["crate-d", "crate", "loading-dock", [6.8, 0.6], 0],
  ["dock-shelf", "parcel-shelf", "loading-dock", [3, 6.6], 180],
  ["crate-puzzle", "crate-puzzle", "loading-dock", [5.5, 6.4], 180],
];

/** Places a fetch task takes things from, by the placement's id. */
const pickups = [
  "front-drawer",
  "front-shelf",
  "desk-tray",
  "cafe-counter",
  "dino-case",
  "clock-shelf",
  "sea-case",
  "hall-cabinet",
  "workshop-shelf",
  "workshop-cabinet",
  "office-shelf",
  "office-cabinet",
  "crate-a",
  "crate-b",
  "crate-c",
  "crate-d",
  "dock-shelf",
];

const collectibles = {
  set: { id: "ticket-stubs", name: "The ticket stubs" },
  items: [
    [
      "moon-rock",
      "1911 Moon Rock",
      "Near the front desk's first drawer.",
      "The first ticket ever torn: a rock from the moon, or from the yard.",
      "front-desk",
      [20, 30],
    ],
    [
      "spoon",
      "The Two-Headed Spoon",
      "Where the cake is.",
      "Catalogue number 15. Nobody has explained it.",
      "cafe",
      [80, 70],
    ],
    [
      "flood",
      "The Year of the Flood",
      "Where the crates arrive.",
      "The museum opened anyway. Visitors wore boots.",
      "loading-dock",
      [20, 75],
    ],
    [
      "first-whale",
      "The First Whale",
      "Under a large pair of bones.",
      "A crowd of four hundred and one very small dog.",
      "sea-gallery",
      [20, 25],
    ],
    [
      "clock-week",
      "The Clock Week",
      "Somewhere that ticks.",
      "Every clock struck at once. Once.",
      "clock-room",
      [70, 75],
    ],
    [
      "mummy",
      "The Cancelled Mummy",
      "In the director's room.",
      "It never arrived. The tickets were already printed.",
      "office",
      [80, 40],
    ],
    [
      "choir",
      "The School Choir Night",
      "Where the hall is biggest.",
      "Forty children sang the whale a lullaby.",
      "great-hall",
      [85, 30],
    ],
    [
      "very-first",
      "The Very First One",
      "Where the old glue pot is.",
      "A ticket with no number, only a star.",
      "workshop",
      [50, 75],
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
  wall("p-logo", "logo", "front-desk", "west", 5.6, undefined, 1.3, 1.3),
  wall(
    "p-poster",
    "poster",
    "front-desk",
    "south",
    3,
    ["Friday's poster", "New exhibition. The ink is barely dry."],
    1.2,
    0.95,
  ),
  wall("p-crayon", "crayon", "dinosaur-hall", "south", 1.5, [
    "By Ola, age 7",
    "A lovely drawing of the skeleton. Count the bones carefully: there is one too many.",
  ]),
  wall("p-old", "old-photo", "great-hall", "north", 2, [
    "The great hall, 1911",
    "A vase stands on a plinth. Under its foot, if you lean close, two scratched letters: N and A.",
  ]),
  wall("p-tree", "family-tree", "office", "north", 1.2, [
    "The Amsels",
    "Keepers and cataloguers back to 1872. Nobody in the family has ever thrown out a receipt.",
  ]),
  wall("p-whales", "whale-chart", "sea-gallery", "south", 6.4, [
    "Whales, to scale",
    "You are the small red one.",
  ]),
  wall("p-map", "map-town", "clock-room", "north", 1.5, [
    "The town",
    "The Larch Quarry is at the end of the quarry road.",
  ]),
];

export const world = {
  // About 1700 m2 (story-worlds.md, "Sizes").
  scale: 1.904,
  tint: "#6b3a2a",
  chain: "epics",
  // Curators are careful: little to win and little to lose.
  odds: [
    [5, 50, -5],
    [3, 80, -2],
    [3, 90, -1],
  ],
  // The bonus is the ticket stubs: more of them found by each evening.
  bonus: (s, d, n) => [{ kind: "collectibles", min: [1, 2, 4, 5, 7][n], ep: 1 }],

  meta: {
    name: "The Little Museum",
    description:
      "A town museum opens a new exhibition on Friday. Unpack crates, carry strange objects through quiet galleries and learn their stories.",
    author: "Claude",
    source:
      "Designed and written by Claude for 9to5; the design is docs/world-designs/story/little-museum.md.",
    created: "2026-12-27",
    modified: "2026-12-27T09:00:00.000Z",
    days: 5,
    style: "papercraft",
    startingPoint: {
      name: "catalogue desk",
      desktop: "The Drawers",
      mark: "🗃",
      apps: {
        inbox: { name: "Post Tray", icon: "📮" },
        help: { name: "Visitor Guide", icon: "📖" },
        ai: { name: "The Docent", icon: "🦉" },
        map: { name: "Floor Plan", icon: "🗺️" },
        tasks: { name: "Work Cards", icon: "📇" },
        calendar: { name: "Exhibit Dates", icon: "🗓️" },
        directory: { name: "Staff Cards", icon: "👥" },
        me: { name: "My Badge", icon: "🎫" },
        leaveWork: { name: "Lights Out", icon: "💡" },
      },
    },
  },
  building: {
    id: "fb-little-museum",
    notes:
      "A made-up town museum on one floor, about 65 m by 27 m: galleries that open into each other.",
  },
  floor,
  startRoom: "front-desk",
  presets: [
    { id: "paper", label: "Front desk: cream", floorColor: "#C9B48A", wallColor: "#F6EDD8" },
    { id: "cafe", label: "Cafe: rose paper", floorColor: "#B98252", wallColor: "#F2D9CE" },
    { id: "bone", label: "Dinosaur hall: moss", floorColor: "#8F7A55", wallColor: "#D9E2C8" },
    { id: "clock", label: "Clock room: walnut", floorColor: "#7A5638", wallColor: "#EBDDBE" },
    { id: "sea", label: "Sea gallery: blue card", floorColor: "#6E8C93", wallColor: "#CFE3E4" },
    { id: "hall", label: "Great hall: gold card", floorColor: "#A07C4C", wallColor: "#F3E3B8" },
    { id: "workshop", label: "Workshop: kraft", floorColor: "#9C8A6C", wallColor: "#E4D3B2" },
    { id: "office", label: "Office: grey blue", floorColor: "#8F6A48", wallColor: "#DCDFE8" },
    { id: "dock", label: "Loading dock: pine", floorColor: "#A39B8B", wallColor: "#E3E0D2" },
  ],
  furnishings,
  placements,
  pickups,
  personalities: [
    { id: "keeper", label: "Keeper", capital: "rules" },
    { id: "expert", label: "Expert", capital: "skill" },
    { id: "champion", label: "Champion", capitals: ["vibe", "power"] },
    { id: "host", label: "Host", capital: "vibe" },
    { id: "auditor", label: "Auditor", capitals: ["skill", "rules"] },
    { id: "driver", label: "Driver", capital: "power" },
    { id: "regular", label: "Regular", color: "#7A8B8C" },
  ],
  people: PEOPLE,
  characters: CHARACTERS,
  thoughts: THOUGHTS,
  minigameText: [
    ["calendar-tetris", "Hang the wall", "Fit every frame on the wall, none overlapping."],
    ["spot-the-typo", "Read the label", "One wrong letter and visitors write in."],
    ["meeting-memory", "Which drawer", "Small things live in pairs of drawers."],
    ["cable-connect", "Light the case", "Lamps to sockets, no crossed wires."],
    ["inbox-sort", "Sort the post", "What needs a signature today, and what can wait."],
    ["spreadsheet-sum", "Count the tickets", "Find the two numbers that make the total."],
    ["stapler-timing", "One clean press", "Glue, pin or seat it: once."],
    ["coffee-run", "The order", "Cups for drivers and donors, all correct."],
    ["sudoku-4x4", "Fit the pieces", "Every row, column and block once."],
  ],
  objectTasks: [
    {
      placement: "label-press",
      name: "The label press",
      game: "spot-the-typo",
      lines: [
        "I have printed “dinosore” exactly once.",
        "Pull the lever. Then read it, please.",
        "My ink remembers every typo.",
      ],
    },
    {
      placement: "crate-puzzle",
      name: "The crate puzzle",
      game: "calendar-tetris",
      lines: [
        "Six frames, one wall, no overlaps.",
        "I am the wall before the wall.",
        "Turn a frame before you give up.",
      ],
    },
    {
      placement: "drawer-cabinet",
      name: "The cabinet of small drawers",
      game: "meeting-memory",
      lines: [
        "Forty drawers. Each holds one small thing.",
        "Which drawer was the thimble?",
        "Open carefully. The moth is asleep.",
      ],
    },
    {
      placement: "lighting-board",
      name: "The lighting board",
      game: "cable-connect",
      lines: [
        "Red to red, and no crossing.",
        "Somebody plugged the whale into the clock.",
        "Lights out is not a job title.",
      ],
    },
  ],
  collectibles,
  images: IMAGES,
  pictures,
  music: {
    clip: "four-little-questions",
    title: "Four Little Questions",
    mood: "Pizzicato strings, harpsichord and bassoon with a soft glockenspiel, light and curious, like a paper theater.",
  },
  scenarios: [S1, withMeetings(S2, LOAN_MEETINGS), withMeetings(S3, LABEL_MEETINGS)],
};

// Bitmap Basement (docs/world-designs/story/bitmap-basement.md): the two floors, their furniture,
// pictures and things to find. People are in people.mjs, the three weeks in s1.mjs to s3.mjs.
//
//   node tools/build-world.mjs bitmap-basement
import { IMAGES } from "./art.mjs";
import { blueprint } from "./blueprint.mjs";
import * as models from "./models.mjs";
import { CHARACTERS, PEOPLE, THOUGHTS } from "./people.mjs";
import { S1 } from "./s1.mjs";
import { S2 } from "./s2.mjs";
import { S3 } from "./s3.mjs";

const room = (id, label, type, rect, extra = {}) => ({ id, label, type, rect, ...extra });
const corridor = (id, label, rect, preset, extra = {}) =>
  room(id, label, "corridor", rect, { kind: "corridor", preset, ...extra });

const TEAL = "#2F8F6B";
const BLUE = "#3E6FD8";
const PURPLE = "#7A4FB0";
const RED = "#D9534F";
const AMBER = "#E07B39";

/** Upstairs: three rows of rooms between two straight corridors, like a game map. */
const ground = {
  label: "Ground Floor",
  description: "The grid",
  size: [44, 32],
  start: [2, 4],
  rooms: [
    room("front", "Front Desk", "lobby", [0, 0, 11, 9], {
      door: { to: "north" },
      preset: "front",
      doorColor: RED,
    }),
    room("founder", "Founder's Office", "office", [11, 0, 11, 9], {
      door: { to: "north" },
      preset: "founder",
      doorColor: AMBER,
    }),
    room("art", "Art Corner", "open-work", [22, 0, 11, 9], {
      door: { to: "north" },
      preset: "art",
      doorColor: TEAL,
    }),
    room("booth", "Sound Booth", "office", [33, 0, 11, 9], {
      door: { to: "north" },
      preset: "booth",
      doorColor: PURPLE,
    }),
    corridor("north", "North Corridor", [0, 9, 44, 3], "grid-hall"),
    room("pit", "Code Pit", "open-work", [0, 12, 22, 8], {
      door: { to: "north", kind: "double-door", width: 1.8 },
      preset: "pit",
      doorColor: BLUE,
    }),
    room("phone", "Phone Room", "office", [22, 12, 11, 8], {
      door: { to: "north" },
      preset: "phone",
      doorColor: AMBER,
    }),
    room("kitchen", "Kitchen", "kitchen", [33, 12, 11, 8], {
      door: { to: "north" },
      preset: "kitchen",
      doorColor: RED,
    }),
    corridor("south", "South Corridor", [0, 20, 44, 3], "grid-hall", {
      door: { to: "pit", at: 11, kind: "double-door", width: 1.8 },
    }),
    room("meeting", "Meeting Room", "conference", [0, 23, 15, 9], {
      door: { to: "south" },
      preset: "meeting",
      doorColor: TEAL,
    }),
    room("manual", "Manual Room", "storage", [15, 23, 23, 9], {
      door: { to: "south" },
      preset: "manual",
      doorColor: PURPLE,
    }),
    room("stair", "Stair", "stair", [38, 23, 6, 9], {
      door: { to: "south", at: 1.5 },
      preset: "grid-hall",
      doorColor: BLUE,
    }),
  ],
  exits: [{ id: "exit", room: "north", at: [0, 10.5] }],
  pois: [{ kind: "exit", at: [0.8, 10.5], room: "north" }],
};

/** The basement: narrow tunnels that double back, an arcade and a few hidden rooms. */
const basement = {
  label: "Basement",
  description: "The tunnels",
  size: [44, 32],
  rooms: [
    room("cellar-stair", "Cellar Stair", "stair", [38, 23, 6, 9], {
      door: { to: "south-tunnel", at: 1.2 },
      preset: "tunnel",
      doorColor: BLUE,
    }),
    corridor("east", "East Tunnel", [35, 3, 3, 20], "tunnel"),
    corridor("north-tunnel", "North Tunnel", [6, 3, 29, 3], "tunnel"),
    corridor("west-tunnel", "West Tunnel", [6, 6, 3, 20], "tunnel"),
    corridor("south-tunnel", "South Tunnel", [9, 23, 29, 3], "tunnel"),
    room("arcade", "Test Arcade", "open-work", [12, 9, 20, 11], {
      door: { to: "spur", kind: "double-door", width: 1.8 },
      preset: "arcade",
      doorColor: RED,
    }),
    room("spur", "Spur", "lobby", [20, 6, 3, 3], { preset: "tunnel" }),
    room("backup", "Backup Room", "storage", [0, 9, 6, 8], {
      door: { to: "west-tunnel" },
      preset: "backup",
      doorColor: TEAL,
    }),
    room("server", "Server Closet", "it", [38, 9, 3, 8], {
      door: { to: "east" },
      preset: "server",
      doorColor: BLUE,
    }),
    room("nap", "Nap Room", "break", [9, 26, 10, 6], {
      door: { to: "south-tunnel" },
      preset: "nap",
      doorColor: PURPLE,
    }),
    room("vault", "Prototype Vault", "storage", [19, 26, 10, 6], {
      door: { to: "south-tunnel" },
      preset: "vault",
      doorColor: AMBER,
    }),
  ],
  openings: [
    ["north-tunnel", "east", 2.6],
    ["north-tunnel", "west-tunnel", 2.6],
    ["west-tunnel", "south-tunnel", 2.6],
    ["spur", "north-tunnel", 2.6],
    ["east", "south-tunnel", 2.6],
  ],
};

// Upstairs stays a square grid, like a level map. Below, the tunnels cut their corners and the
// arcade is eight-sided.
const ANGLED = {
  "north-tunnel": [
    [6, 6],
    [6, 5],
    [8, 3],
    [35, 3],
    [35, 6],
    [9, 6],
  ],
  east: [
    [35, 3],
    [36, 3],
    [38, 5],
    [38, 23],
    [35, 23],
  ],
  "west-tunnel": [
    [6, 6],
    [9, 6],
    [9, 26],
    [8, 26],
    [6, 24],
  ],
  arcade: [
    [15, 9],
    [29, 9],
    [32, 12],
    [32, 17],
    [29, 20],
    [15, 20],
    [12, 17],
    [12, 12],
  ],
  backup: [
    [2, 9],
    [6, 9],
    [6, 17],
    [2, 17],
    [0, 15],
    [0, 11],
  ],
  nap: [
    [9, 26],
    [19, 26],
    [19, 32],
    [11, 32],
    [9, 30],
  ],
  vault: [
    [19, 26],
    [29, 26],
    [29, 30],
    [27, 32],
    [21, 32],
    [19, 30],
  ],
};
for (const r of basement.rooms) if (ANGLED[r.id]) r.poly = ANGLED[r.id];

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
  def("terminal", "Terminal", "workstation", [1.4, 0.8], { model: models.terminal }),
  def("crt-desk", "Programming desk", "furniture", [1.5, 0.8], { model: models.crtDesk }),
  def("light-table", "Light table", "furniture", [1.6, 0.9], { model: models.lightTable }),
  def("foam", "Foam wall", "decor", [1.6, 0.16], { model: models.foamPanel }),
  def("synth", "Synthesizer", "furniture", [1.3, 0.5], { model: models.synth }),
  def("whiteboard", "Whiteboard", "decor", [1.9, 0.12], { model: models.whiteboard }),
  def("phone-table", "Telephone", "furniture", [0.9, 0.6], { model: models.phoneTable }),
  def("fax", "Fax machine", "furniture", [0.7, 0.55], { model: models.fax }),
  def("pizza-stack", "Pizza boxes", "pickup", [1, 0.7], { model: models.pizzaStack }),
  def("tape-shelf", "Tape shelf", "pickup", [1.5, 0.38], { model: models.tapeShelf }),
  def("box-shelf", "Box shelf", "pickup", [1.5, 0.38], { model: models.boxShelf }),
  def("arcade-blue", "Arcade cabinet", "furniture", [0.75, 0.75], { model: models.arcadeCabinet }),
  def("arcade-red", "Arcade cabinet", "furniture", [0.75, 0.75], { model: models.arcadeRed }),
  def("arcade-purple", "Arcade cabinet", "furniture", [0.75, 0.75], { model: models.arcadePurple }),
  def("dot-printer", "Dot matrix printer", "furniture", [0.9, 0.6], { model: models.dotPrinter }),
  def("patch-panel", "Patch panel", "furniture", [1.1, 0.3], { model: models.patchPanel }),
  def("server-rack", "Server", "furniture", [0.8, 0.7], { model: models.serverRack }),
  def("mattress", "Mattress", "furniture", [1, 2], { model: models.mattress }),
  def("vault-safe", "Cartridge safe", "pickup", [1.4, 0.6], { model: models.cartridgeSafe }),
  def("cable-reel", "Cable reel", "pickup", [0.64, 0.64], { model: models.cableReel }),
  def("desk", "Desk", "furniture", [1.5, 0.8], { copy: "desk" }),
  def("meeting-table", "Meeting table", "furniture", [2.8, 1.1], { copy: "conference-table" }),
  def("chair", "Chair", "seat", [0.54, 0.54], { copy: "chair", solid: false }),
  def("sofa", "Sofa", "furniture", [1.91, 0.86], { copy: "sofa" }),
  def("bookcase", "Bookcase", "pickup", [1.2, 0.38], { copy: "bookcase" }),
  def("wall-cabinet", "Cabinet", "pickup", [1.46, 0.62], { copy: "wall-cabinet" }),
  def("fridge", "Fridge", "furniture", [0.67, 0.74], { copy: "refrigerator" }),
  def("fountain", "Water fountain", "furniture", [0.58, 0.54], { copy: "water-fountain" }),
  def("workbench", "Workbench", "furniture", [2.2, 0.9], { copy: "workbench" }),
  def("bench", "Bench", "furniture", [1.6, 0.55], { copy: "bench" }),
  def("planter", "Planter", "decor", [1.2, 0.45], { copy: "planter" }),
  def("plant", "Plant", "decor", [0.45, 0.45], { modelKey: "plant" }),
];

// [id, furnishing, room, [x, y] from the room's top left corner, yaw, extra]
// Yaw 0 faces south, 90 west, 180 north, 270 east.
const placements = [
  ["terminal", "terminal", "front", [2, 1.4], 0, { canStart: true }],
  ["front-desk", "desk", "front", [6.5, 1.8], 0],
  ["front-chair", "chair", "front", [6.5, 1], 0],
  ["front-cabinet", "wall-cabinet", "front", [9.8, 0.4], 0],
  ["dot-printer", "dot-printer", "front", [0.4, 6], 270],
  ["front-sofa", "sofa", "front", [10.4, 5], 90],
  ["front-plant", "plant", "front", [0.5, 8.4], 0],

  ["founder-desk", "desk", "founder", [6, 2], 0],
  ["founder-chair", "chair", "founder", [6, 1.2], 0],
  ["founder-board", "whiteboard", "founder", [2.4, 0.3], 0],
  ["founder-case", "bookcase", "founder", [9.4, 0.35], 0],
  ["founder-sofa", "sofa", "founder", [0.6, 5.5], 270],
  ["founder-plant", "plant", "founder", [10.5, 8.4], 0],

  ["light-1", "light-table", "art", [2.6, 2.4], 0],
  ["light-2", "light-table", "art", [8.4, 2.4], 0],
  ["art-shelf", "box-shelf", "art", [10.7, 6], 90],
  ["art-plant", "plant", "art", [0.5, 0.6], 0],

  ["synth", "synth", "booth", [3, 2], 0],
  ["foam-1", "foam", "booth", [2.2, 0.2], 0],
  ["foam-2", "foam", "booth", [5, 0.2], 0],
  ["foam-3", "foam", "booth", [7.8, 0.2], 0],
  ["booth-shelf", "tape-shelf", "booth", [10.7, 5], 90],
  ["booth-desk", "desk", "booth", [8, 3.4], 0],

  ["pit-desk-1", "crt-desk", "pit", [3, 2], 0],
  ["pit-desk-2", "crt-desk", "pit", [8, 2], 0],
  ["pit-desk-3", "crt-desk", "pit", [14, 2], 0],
  ["pit-desk-4", "crt-desk", "pit", [3, 5.4], 0],
  ["pit-desk-5", "crt-desk", "pit", [8, 5.4], 0],
  ["pit-desk-6", "crt-desk", "pit", [14, 5.4], 0],
  ["pit-board", "whiteboard", "pit", [19, 0.3], 0],
  ["pit-plant", "plant", "pit", [21.4, 7.4], 0],

  ["phone-table", "phone-table", "phone", [2.4, 3.4], 0],
  ["fax", "fax", "phone", [10.5, 4], 90],
  ["phone-case", "bookcase", "phone", [6, 7.7], 180],
  ["phone-plant", "plant", "phone", [0.5, 7.4], 0],

  ["kitchen-fridge", "fridge", "kitchen", [10.4, 1], 90],
  ["kitchen-table", "meeting-table", "kitchen", [5, 4.4], 0],
  ["kitchen-chair-1", "chair", "kitchen", [4.2, 3.4], 0],
  ["kitchen-chair-2", "chair", "kitchen", [5.8, 3.4], 0],
  ["kitchen-chair-3", "chair", "kitchen", [4.2, 5.4], 180],
  ["kitchen-chair-4", "chair", "kitchen", [5.8, 5.4], 180],
  ["kitchen-pizza", "pizza-stack", "kitchen", [8.6, 7.4], 180],
  ["kitchen-fountain", "fountain", "kitchen", [0.4, 5], 270],

  ["meet-table", "meeting-table", "meeting", [7.5, 4.6], 0],
  ["meet-chair-1", "chair", "meeting", [6.6, 3.6], 0],
  ["meet-chair-2", "chair", "meeting", [8.4, 3.6], 0],
  ["meet-chair-3", "chair", "meeting", [6.6, 5.6], 180],
  ["meet-chair-4", "chair", "meeting", [8.4, 5.6], 180],
  ["meet-board", "whiteboard", "meeting", [7.5, 8.7], 180],
  ["meet-plant", "plant", "meeting", [0.5, 8.4], 0],

  ["manual-shelf", "box-shelf", "manual", [3, 8.7], 180],
  ["manual-shelf-2", "box-shelf", "manual", [5, 8.7], 180],
  ["manual-bench", "workbench", "manual", [10, 8.4], 180],

  ["north-planter", "planter", "north", [16.5, 2.65], 180],
  ["south-bench", "bench", "south", [30, 2.6], 180],

  ["arcade-old", "arcade-blue", "arcade", [3.2, 1], 0],
  ["arcade-2", "arcade-red", "arcade", [4, 1], 0],
  ["arcade-3", "arcade-purple", "arcade", [15, 1], 0],
  ["arcade-4", "arcade-blue", "arcade", [17, 1], 0],
  ["arcade-5", "arcade-red", "arcade", [3.2, 10], 180],
  ["arcade-6", "arcade-purple", "arcade", [4, 10], 180],
  ["arcade-7", "arcade-blue", "arcade", [15, 10], 180],
  ["arcade-8", "arcade-red", "arcade", [17, 10], 180],
  ["arcade-desk", "desk", "arcade", [10, 4], 0],

  ["backup-shelf", "tape-shelf", "backup", [3.4, 0.4], 0],
  ["tape-rack", "tape-shelf", "backup", [3.4, 7.6], 180],

  ["patch-panel", "patch-panel", "server", [1.5, 0.3], 0],
  ["server-rack", "server-rack", "server", [2.5, 5.4], 90],
  ["server-reel", "cable-reel", "server", [1, 7.3], 180],

  ["mattress", "mattress", "nap", [8.6, 3.6], 0],
  ["nap-shelf", "box-shelf", "nap", [2.8, 5.7], 180],

  ["vault-safe", "vault-safe", "vault", [5, 5.6], 180],
  ["vault-case", "bookcase", "vault", [2.7, 5.7], 180],
];

/** Places a fetch task takes things from, by the furnishing's id. */
const pickups = [
  "front-cabinet",
  "art-shelf",
  "booth-shelf",
  "kitchen-pizza",
  "manual-shelf",
  "backup-shelf",
  "server-reel",
  "nap-shelf",
  "vault-safe",
];

const collectibles = {
  set: { id: "lost-sprites", name: "The lost sprites" },
  items: [
    [
      "first-hero",
      "The first hero",
      "Somebody at the front keeps it.",
      "Eight pixels tall and very brave.",
      "front",
      [85, 80],
    ],
    [
      "square-dragon",
      "The square dragon",
      "The founder has a printout.",
      "Drawn before anyone could draw round.",
      "founder",
      [20, 80],
    ],
    [
      "toothed-key",
      "The key with teeth",
      "Near the cartridges nobody touches.",
      "It opens one door and bites the rest.",
      "vault",
      [80, 40],
    ],
    [
      "bush-cloud",
      "The cloud that was a bush",
      "Where the colors live.",
      "Same sixteen pixels, painted white.",
      "art",
      [50, 75],
    ],
    [
      "unused-boss",
      "The unused boss",
      "Somewhere quiet and dim.",
      "Cut for being too friendly.",
      "nap",
      [40, 30],
    ],
    [
      "two-frame-cat",
      "The two-frame cat",
      "Among the empty boxes.",
      "Sits, sits, sits.",
      "manual",
      [75, 25],
    ],
    [
      "debug-skull",
      "The debug skull",
      "Follow the humming.",
      "Shows only when something is very wrong.",
      "server",
      [30, 40],
    ],
    [
      "ending-star",
      "The ending star",
      "Where the games are tested.",
      "Nobody has seen it in play. Until now.",
      "arcade",
      [50, 85],
    ],
  ],
};

// [id, image, room, wall side, meters along the wall, width, height, extra]
const wall = (id, image, room_, side, offsetM, popup, widthM = 1.5, heightM = 1.15) => [
  id,
  image,
  room_,
  side,
  offsetM,
  widthM,
  heightM,
  popup ? { popup: { title: popup[0], text: popup[1] } } : {},
];

const pictures = [
  wall("p-logo", "logo", "north", "north", 2.2, undefined, 1.3, 1.3),
  wall("p-map", "level-map", "north", "north", 11, [
    "World map",
    "Pinned upside down. Eight rooms in a row, and after the eighth, a corridor nobody admits to.",
  ]),
  wall("p-pizza", "pizza", "north", "north", 35.5, ["Pizza rota", "Thursday says you decide."]),
  wall("p-scores", "high-scores", "south", "north", 4, [
    "High scores",
    "Somebody called TPE has 99990. Everyone says it is not them.",
  ]),
  wall(
    "p-hero",
    "poster-hero",
    "south",
    "north",
    36,
    ["Box art, draft one", "The hero is bigger than the dragon here."],
    1.1,
    1.45,
  ),
  wall("p-memory", "memory-chart", "pit", "east", 3, [
    "The memory chart",
    "One block is marked DO NOT. Beside it is the count the boss music uses.",
  ]),
  wall(
    "p-rules",
    "rules",
    "phone",
    "north",
    2.5,
    ["Form 7-B", "Two copies, blue ink, by five on Thursday."],
    1.1,
    1.45,
  ),
  wall("p-sixteen", "sixteen", "art", "west", 5, ["The sixteen", "There is no seventeenth."]),
  wall("p-cables", "cables", "west-tunnel", "west", 15, ["Cable sign", "The grey one is the one."]),
  wall("p-cables-2", "cables", "north-tunnel", "north", 26, [
    "Cable sign",
    "Somebody has pulled the grey one.",
  ]),
];

const building = {
  id: "fb-bitmap-basement",
  notes:
    "A made-up game studio of 1987 on two floors, 44 m by 32 m: a grid of rooms above, tunnels and an arcade below.",
};

const connectors = [
  {
    kind: "stairs",
    name: "Stairs",
    stops: [
      { floor: 0, room: "cellar-stair", at: [39.5, 24.2] },
      { floor: 1, room: "stair", at: [39.5, 24.2] },
    ],
  },
];

export const world = {
  // Stairs and tunnels are slow here, so a favor's item stays on the person's own floor.
  favorFloorMeters: 40,
  tint: "#c8bfa0",
  // Gold day: the bonus is one high score at the machines lying around.
  bonus: (s, d, n) => (n === 3 ? [{ kind: "games", min: 1, ep: 1 }] : []),

  meta: {
    name: "Bitmap Basement",
    description:
      "It is 1987. A tiny game studio must send its cartridge to the factory on Thursday, and the last level does not end.",
    author: "Claude",
    source:
      "Designed and written by Claude for 9to5; the design is docs/world-designs/story/bitmap-basement.md.",
    created: "2026-12-27",
    modified: "2026-12-27T11:00:00.000Z",
    days: 4,
    style: "pixel",
    startingPoint: {
      name: "terminal",
      desktop: "Main Menu",
      mark: "▶",
      apps: {
        inbox: { name: "Memos", icon: "💾" },
        help: { name: "README", icon: "📄" },
        ai: { name: "Oracle", icon: "🔮" },
        map: { name: "Level Map", icon: "🗺️" },
        tasks: { name: "Bug List", icon: "🐛" },
        calendar: { name: "Ship Dates", icon: "📅" },
        directory: { name: "Credits", icon: "⭐" },
        me: { name: "Player One", icon: "🕹️" },
        leaveWork: { name: "Power Off", icon: "⏻" },
      },
    },
  },
  building,
  blueprint: blueprint({
    meta: { name: "Bitmap Basement" },
    building,
    floors: [basement, ground],
    connectors,
  }),
  floor: {
    rooms: [basement, ground].flatMap((f, i) => f.rooms.map((r) => ({ ...r, level: i + 1 }))),
  },
  startRoom: "front",
  presets: [
    { id: "front", label: "Front desk: red", floorColor: "#5A3A3A", wallColor: "#F0D8C8" },
    { id: "founder", label: "Founder: amber", floorColor: "#6B4A2A", wallColor: "#F6DFA8" },
    { id: "art", label: "Art: mint", floorColor: "#3A5A4A", wallColor: "#D4F0DC" },
    { id: "booth", label: "Booth: violet", floorColor: "#2E2446", wallColor: "#8E78C0" },
    {
      id: "grid-hall",
      label: "Corridor: chequer grey",
      floorColor: "#555B6E",
      wallColor: "#D8D8E4",
    },
    { id: "pit", label: "Code pit: blue", floorColor: "#2A3658", wallColor: "#B8C8F0" },
    { id: "phone", label: "Phone room: ochre", floorColor: "#6A5A30", wallColor: "#EFE3B0" },
    { id: "kitchen", label: "Kitchen: tomato", floorColor: "#8A8A8A", wallColor: "#F6C9B8" },
    { id: "meeting", label: "Meeting: teal", floorColor: "#24504A", wallColor: "#CDE8E2" },
    { id: "manual", label: "Manuals: lilac", floorColor: "#4A3A66", wallColor: "#E0D4F4" },
    { id: "tunnel", label: "Tunnel: concrete", floorColor: "#3A3A44", wallColor: "#6E7080" },
    { id: "arcade", label: "Arcade: night", floorColor: "#1E1A36", wallColor: "#4A3A8A" },
    { id: "backup", label: "Backups: green", floorColor: "#2A3A2A", wallColor: "#8AB090" },
    { id: "server", label: "Server: cold", floorColor: "#20303A", wallColor: "#7AA0B8" },
    { id: "nap", label: "Nap: dusk", floorColor: "#2E2A4A", wallColor: "#A898D0" },
    { id: "vault", label: "Vault: rust", floorColor: "#3A2A20", wallColor: "#B88A60" },
  ],
  furnishings,
  placements,
  pickups,
  personalities: [
    { id: "expert", label: "Expert", capital: "skill" },
    { id: "host", label: "Host", capital: "vibe" },
    { id: "driver", label: "Driver", capital: "power" },
    { id: "keeper", label: "Keeper", capital: "rules" },
    { id: "strategist", label: "Strategist", capitals: ["skill", "power"] },
    { id: "auditor", label: "Auditor", capitals: ["skill", "rules"] },
    { id: "champion", label: "Champion", capitals: ["vibe", "power"] },
    { id: "regular", label: "Regular", capitals: [] },
  ],
  people: PEOPLE,
  characters: CHARACTERS,
  thoughts: THOUGHTS,
  minigameText: [
    ["calendar-tetris", "Pack the memory", "Every block has to fit somewhere."],
    ["copier-jam", "Free the printer", "Tractor feed. Pull gently."],
    ["meeting-memory", "Match the sprites", "Find each sprite's twin."],
    ["inbox-sort", "Triage", "Crash, typo or feature?"],
    ["spot-the-typo", "Find the bug", "One wrong letter ships ten thousand times."],
    ["spreadsheet-sum", "Count the bytes", "Find the numbers that make the total."],
    ["stapler-timing", "Frame perfect", "Press on the frame."],
    ["coffee-run", "The order", "Eight people, eight opinions."],
    ["sudoku-4x4", "Memory map", "Every row, column and block once."],
    ["cable-connect", "Patch the bus", "Every plug has one socket."],
  ],
  objectTasks: [
    {
      placement: "arcade-old",
      name: "The old cabinet",
      game: "sudoku-4x4",
      lines: [
        "Insert coin. Or insert anything, I am lonely.",
        "I was state of the art for a whole spring.",
        "Press start. My start still works.",
      ],
    },
    {
      placement: "dot-printer",
      name: "The dot matrix",
      game: "copier-jam",
      lines: [
        "SCREEE. That is me being pleased.",
        "I have printed this listing before. It did not help then.",
        "Feed me straight or feed me nothing.",
      ],
    },
    {
      placement: "tape-rack",
      name: "The tape shelf",
      game: "meeting-memory",
      lines: [
        "Side A or side B? I never say.",
        "One of these tapes is a birthday song.",
        "Rewind before you go.",
      ],
    },
    {
      placement: "patch-panel",
      name: "The patch panel",
      game: "cable-connect",
      lines: [
        "Red goes to red. Usually.",
        "The grey one is holding up everything.",
        "Unplug me and see what happens. Do not.",
      ],
    },
  ],
  collectibles,
  images: IMAGES,
  pictures,
  music: {
    clip: "one-more-coin",
    title: "One More Coin",
    mood: "Friendly 8-bit chiptune, square-wave lead and triangle bass, a hopeful adventure tune that stays soft enough to think over.",
  },
  scenarios: [S1, S2, S3],
};

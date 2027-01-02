// Writes the minigame Challenge world, replacing content/challenge/minigames-1/.
//
//   node tools/worlds/minigames-1/build.mjs
//
// The building is one "+" per floor: a crossroads, three arms of three rooms (one path each) and a
// stairwell as the fourth arm. A path is one minigame. To add a minigame, add a line to PATHS: a
// floor is added when the ones listed are full.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { between, wallsOf } from "../geometry.mjs";
import { FIRST_NAMES, LAST_NAMES, LOOKS, SAYINGS } from "./people.mjs";
import { ICONS, keepsake, sign } from "./art.mjs";

const ID = "minigames-1";
const OUT = `content/challenge/${ID}`;
const MUSIC = "game-the-door-ajar";

/**
 * The paths, three to a floor. `games` names the game of each of the nine players, the master last;
 * one name is a path of one game. `rooms` are the three room labels, `prize` the trophy room's
 * behind them, `tone` the floor colors.
 */
const PATHS = [
  {
    id: "grid",
    label: "Sudoku 4×4",
    games: ["sudoku-4x4"],
    rooms: ["The Small Grid", "The Number Room", "The Grid Master"],
    prize: "The Answer Key",
    tone: ["#3D5A80", "#D6E4F5"],
    keepsake: ["Silver pencil", "Sharpened down to a stub."],
  },
  {
    id: "inbox",
    label: "Inbox Sort",
    games: ["inbox-sort"],
    rooms: ["The Mail Room", "The Sorting Floor", "The Postmaster's Desk"],
    prize: "The Golden Mailbag",
    tone: ["#8A5A44", "#F2E2D5"],
    keepsake: ["Golden stamp", "Marked urgent. It was not."],
  },
  {
    id: "stapler",
    label: "Stapler Timing",
    games: ["stapler-timing"],
    rooms: ["The Supply Closet", "The Binding Bench", "The Staple Forge"],
    prize: "The Golden Staple",
    tone: ["#8C3B3B", "#F5D8D8"],
    keepsake: ["Red stapler", "Someone has been looking for this."],
  },
  {
    id: "cables",
    label: "Cable Connect",
    games: ["cable-connect"],
    rooms: ["The Patch Room", "The Cable Run", "The Server Vault"],
    prize: "The Green Light",
    tone: ["#2F6B5E", "#D5EFE8"],
    keepsake: ["Knot of honor", "Nobody will ever untie it."],
  },
  {
    id: "sums",
    label: "Spreadsheet Sum",
    games: ["spreadsheet-sum"],
    rooms: ["The Ledger Room", "The Audit Floor", "The Totals Office"],
    prize: "The Balanced Books",
    tone: ["#4F7A3A", "#E2F0D8"],
    keepsake: ["Brass abacus", "It still balances."],
  },
  {
    id: "copier",
    label: "Copier Jam",
    games: ["copier-jam"],
    rooms: ["The Copy Corner", "The Toner Store", "The Great Copier"],
    prize: "The Clean Copy",
    tone: ["#555B66", "#E4E7EC"],
    keepsake: ["Unjammed sheet", "The one that came out whole."],
  },
  {
    id: "coffee",
    label: "Coffee Run",
    games: ["coffee-run"],
    rooms: ["The Break Room", "The Long Hallway", "The Espresso Bar"],
    prize: "The Last Drop",
    tone: ["#6F4A32", "#EFE0D2"],
    keepsake: ["Unspilled cup", "Still warm, somehow."],
  },
  {
    id: "typos",
    label: "Spot the Typo",
    games: ["spot-the-typo"],
    rooms: ["The Draft Room", "The Proof Desk", "The Editor's Den"],
    prize: "The Final Proof",
    tone: ["#6A4C8C", "#E8DDF4"],
    keepsake: ["Red pen", "Out of ink from honest work."],
  },
  {
    id: "faces",
    label: "Meeting Memory",
    games: ["meeting-memory"],
    rooms: ["The Name Tags", "The Mixer", "The Boardroom"],
    prize: "The Reunion",
    tone: ["#2F5F8F", "#D8E8F7"],
    keepsake: ["Blank name tag", "You will not need it now."],
  },
  {
    id: "giant",
    label: "Sudoku 6×6",
    games: ["sudoku-6x6"],
    rooms: ["The Wide Grid", "The Deep Numbers", "The Grand Grid"],
    prize: "The Final Square",
    tone: ["#27496D", "#CFDFF0"],
    keepsake: ["Golden pencil", "Never needed its eraser."],
  },
  {
    id: "blocks",
    label: "Calendar Tetris",
    games: ["calendar-tetris"],
    rooms: ["The Planner Room", "The Booking Desk", "The Full Week"],
    prize: "The Day Off",
    tone: ["#9A6B1F", "#F6E9CC"],
    keepsake: ["Empty Friday", "A calendar page with nothing on it."],
  },
  {
    id: "gauntlet",
    label: "The Gauntlet",
    games: [
      "stapler-timing",
      "inbox-sort",
      "cable-connect",
      "spot-the-typo",
      "coffee-run",
      "spreadsheet-sum",
      "meeting-memory",
      "copier-jam",
      "calendar-tetris",
    ],
    rooms: ["The Warm-Up", "The Pressure Room", "The Last Stand"],
    prize: "The Winners' Circle",
    tone: ["#3A3150", "#DED8EC"],
    keepsake: ["Champion's mug", "World's okayest at everything."],
  },
];

const GAME_NAMES = {
  "sudoku-4x4": "Sudoku 4×4",
  "sudoku-6x6": "Sudoku 6×6",
  "inbox-sort": "Inbox Sort",
  "cable-connect": "Cable Connect",
  "stapler-timing": "Stapler Timing",
  "spreadsheet-sum": "Spreadsheet Sum",
  "meeting-memory": "Meeting Memory",
  "copier-jam": "Copier Jam",
  "coffee-run": "Coffee Run",
  "spot-the-typo": "Spot the Typo",
  "calendar-tetris": "Calendar Tetris",
};
const propOf = (game) => (game.startsWith("sudoku") ? "game-sudoku" : `game-${game}`);

/** Footprints of the game props, in meters. */
const PROP_SIZES = {
  "game-sudoku": [1.3, 0.5],
  "game-inbox-sort": [1.1, 0.6],
  "game-stapler-timing": [0.7, 0.7],
  "game-cable-connect": [0.7, 0.6],
  "game-spreadsheet-sum": [1.2, 0.7],
  "game-meeting-memory": [0.9, 0.45],
  "game-copier-jam": [0.9, 0.7],
  "game-coffee-run": [0.8, 0.6],
  "game-spot-the-typo": [1.2, 0.7],
  "game-calendar-tetris": [0.9, 0.45],
};

const ARMS = ["north", "east", "west"];
const floors = Math.ceil(PATHS.length / ARMS.length);
const floorNo = Array.from({ length: floors }, (_, i) => i + 1);
const round = (n) => Math.round(n * 100) / 100;

/**
 * Plan coordinates of a point of an arm: `l` meters across it (-4 to 4, from the middle) and `d`
 * meters out from the crossroads.
 */
const point = (arm, l, d) =>
  ({
    north: [round(25 + l), round(21 - d)],
    east: [round(29 + d), round(25 + l)],
    west: [round(21 - d), round(25 - l)],
  })[arm];

/** Which way a thing by each side wall faces (l < 0 and l > 0), and by the far wall. */
const YAW = {
  north: { left: 270, right: 90, far: 0 },
  east: { left: 0, right: 180, far: 90 },
  west: { left: 180, right: 0, far: 270 },
};
/** The wall of an arm's rooms that carries its picture: the side wall on the left. */
const SIDE_WALL = { north: "west", east: "north", west: "south" };

const square = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
const armRoom = (arm, k) => {
  const corners = [point(arm, -4, 7 * k), point(arm, 4, 7 * k + 7)];
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return square(x, y, Math.max(...xs) - x, Math.max(...ys) - y);
};

const placed = PATHS.map((p, i) => ({
  ...p,
  floor: Math.floor(i / ARMS.length) + 1,
  arm: ARMS[i % ARMS.length],
}));
const roomId = (p, k) => `f${p.floor}-${p.id}-${k + 1}`;
/** The trophy room behind a path's third room, and how deep it is. */
const prizeId = (p) => `f${p.floor}-${p.id}-prize`;
const PRIZE_DEPTH = 5;
const prizeRoom = (arm) => {
  const corners = [point(arm, -4, 21), point(arm, 4, 21 + PRIZE_DEPTH)];
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return square(x, y, Math.max(...xs) - x, Math.max(...ys) - y);
};

// ---------------------------------------------------------------- blueprint and access
const doorsLocked = [];
const doorsOpen = [];
const planFloors = floorNo.map((n) => {
  const f = `f${n}`;
  const here = placed.filter((p) => p.floor === n);
  const rooms = [
    { id: `${f}-crossroads`, label: "The Crossroads", poly: square(21, 21, 8, 8) },
    { id: `${f}-stairwell`, label: "The Stairwell", type: "stair", poly: square(22, 29, 6, 9) },
    ...here.flatMap((p) => [
      ...p.rooms.map((label, k) => ({ id: roomId(p, k), label, poly: armRoom(p.arm, k) })),
      { id: prizeId(p), label: p.prize, poly: prizeRoom(p.arm) },
    ]),
  ];
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const door = (id, a, b, locked, kind = "door", width = 1.2) => {
    if (kind === "door") (locked ? doorsLocked : doorsOpen).push(id);
    return {
      id,
      kind,
      at: between(byId.get(a), byId.get(b)),
      width,
      connects: [a, b],
    };
  };
  return {
    id: `${f}-hall`,
    label: `Floor ${n}`,
    level: n,
    elevationM: round((n - 1) * 3.6),
    wallHeightM: 3,
    walls: wallsOf(rooms, (s) => `${f}-${s}`),
    spaces: rooms.map((r) => ({
      id: r.id,
      kind: "room",
      label: r.label,
      type: r.type ?? "office",
      polygon: r.poly,
    })),
    connections: [
      door(`${f}-opening-stairs`, `${f}-crossroads`, `${f}-stairwell`, false, "opening", 2.4),
      ...here.flatMap((p) => [
        door(`${f}-door-${p.id}-1`, `${f}-crossroads`, roomId(p, 0), false),
        door(`${f}-door-${p.id}-2`, roomId(p, 0), roomId(p, 1), true),
        door(`${f}-door-${p.id}-3`, roomId(p, 1), roomId(p, 2), true),
        door(`${f}-door-${p.id}-prize`, roomId(p, 2), prizeId(p), true),
      ]),
    ],
    obstacles: [],
    voids: [],
    pois: [],
  };
});
const BUILDING = `fb-${ID}`;
const blueprint = {
  format: "9to5-blueprint",
  version: 3,
  simplename: "Blueprint",
  building: {
    id: BUILDING,
    name: "Game Tower",
    units: "m",
    scale: {
      method: "dimension",
      estimated: false,
      notes:
        'Synthetic "+" on each floor: a crossroads, three arms of three rooms and a stairwell.',
    },
    wallHeightM: 3,
    floorToFloorM: 3.6,
  },
  floors: planFloors,
  connectors: [
    {
      id: "f1-connector-stairs",
      kind: "stairs",
      name: "Stairs",
      stops: floorNo.map((n) => ({ floor: `f${n}-hall`, at: [25, 30] })),
    },
  ],
  starts: [{ floor: "f1-hall", at: [25, 25], name: "The Crossroads" }],
  uncertain: [],
};

// ---------------------------------------------------------------- people, tasks and places
/** Where the nine players of a path stand, as [across, out]: three to a room, the master last. */
const SPOTS = [
  [-2.2, 3.2],
  [2.2, 3.2],
  [0, 5.2],
  [-2.2, 10.2],
  [2.2, 10.2],
  [0, 11.8],
  [-2.2, 16.4],
  [2.2, 16.4],
  [0, 18.3],
];
const LEVELS = ["easy", "easy", "easy", "medium", "medium", "medium", "hard", "hard", "extreme"];

const people = [];
const npcs = [];
const tasks = [];
const epics = [];
const lines = [];
const furnishings = [];
const pictures = [];
const images = [];
const keepsakes = [];
const finishPresets = [
  { id: "hall-gray", label: "Hall gray", floorColor: "#8C8C8C", wallColor: "#F4F4F4" },
];
const roomFinishes = [];

/** A color `k` steps darker, for the rooms further out. */
const darker = (hex, k) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - 0.14 * k))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

const prop = (id, furnishingId, p, spaceId, at, yawDeg) => ({
  id,
  furnishingId,
  floorId: `f${p.floor}-hall`,
  spaceId,
  yawDeg,
  at,
});

for (const n of floorNo)
  for (const [i, [x, y]] of [
    [21.6, 21.6],
    [28.4, 21.6],
    [28.4, 28.4],
    [21.6, 28.4],
  ].entries())
    furnishings.push({
      id: `f${n}-crossroads-plant-${i + 1}`,
      furnishingId: "plant",
      floorId: `f${n}-hall`,
      spaceId: `f${n}-crossroads`,
      yawDeg: 0,
      at: [x, y],
    });

placed.forEach((p, pathIndex) => {
  const floorId = `f${p.floor}-hall`;
  const games = SPOTS.map((_, k) => p.games[k % p.games.length]);
  SPOTS.forEach((spot, k) => {
    const n = pathIndex * SPOTS.length + k;
    const first = FIRST_NAMES[n];
    if (!first) throw new Error("Not enough first names for this many paths.");
    const personId = first.toLowerCase();
    const master = k === SPOTS.length - 1;
    const room = Math.floor(k / 3);
    const taskId = master ? `${p.id}-boss` : `${p.id}-${k + 1}`;
    const name = `${first} ${LAST_NAMES[n % LAST_NAMES.length]}`;
    const title = master ? `${p.label} master` : `${p.label} player`;
    people.push({
      id: personId,
      name,
      title: title.replace(/^The /, ""),
      personalityId: "regular",
      person: LOOKS(n, master, p.tone[0]),
    });
    npcs.push({
      id: `${personId}-npc`,
      personId,
      floorId,
      spaceId: roomId(p, room),
      at: point(p.arm, spot[0], spot[1]),
      ambientPoolId: `${personId}-ambient`,
      days: [
        { day: "mon", offer: { type: "task", taskId, deadline: { day: "mon", at: "17:00" } } },
      ],
    });
    lines.push({
      id: `${personId}-ambient`,
      personId,
      use: "ambient",
      lines: [{ id: "line-1", text: SAYINGS[n % SAYINGS.length] }],
    });
    const game = games[k];
    const mixed = p.games.length > 1;
    const label = GAME_NAMES[game];
    tasks.push({
      id: taskId,
      title: master
        ? mixed
          ? "The Last Game"
          : `${label} Master`
        : mixed
          ? label
          : `${label} #${k + 1}`,
      description: `One game of ${label}.`,
      difficulty: LEVELS[k],
      activity: {
        type: "minigame",
        gameType: game,
        selection: { mode: "draw", count: 1, difficulty: LEVELS[k] },
      },
      reward: { ep: 1, ppMin: 0, ppMax: 0 },
      epicId: `${p.id}-room-${room + 1}`,
      ...(master ? { requires: SPOTS.slice(0, -1).map((_, j) => `${p.id}-${j + 1}`) } : {}),
    });
  });
  // A room's door opens once its players are done, right or wrong.
  for (const room of [1, 2])
    epics.push({
      id: `${p.id}-room-${room}`,
      name: p.rooms[room - 1],
      description: `Play all three games in ${p.rooms[room - 1]}.`,
      reward: { ep: 0, pp: 0, unlock: [`f${p.floor}-door-${p.id}-${room + 1}`] },
    });
  // The last room's three, the master included, open the trophy room.
  epics.push({
    id: `${p.id}-room-3`,
    name: p.rooms[2],
    description: `Play all three games in ${p.rooms[2]}.`,
    reward: { ep: 0, pp: 0, unlock: [`f${p.floor}-door-${p.id}-prize`] },
  });

  // The path's own look.
  p.rooms.forEach((label, k) => {
    const id = `${p.id}-${k + 1}`;
    finishPresets.push({
      id,
      label,
      floorColor: darker(p.tone[0], k),
      wallColor: p.tone[1],
    });
    roomFinishes.push({ floorId, spaceId: roomId(p, k), presetId: id });
  });
  const icon = p.games.length > 1 ? ICONS.gauntlet : ICONS[p.games[0]];
  images.push(
    { id: `sign-${p.id}`, label: p.label, svg: sign(p.label, p.tone) },
    { id: `art-${p.id}`, label: `${p.label} art`, svg: icon(p.tone) },
  );
  const picture = (id, imageId, spaceId, side, offsetM, bottomM, widthM, heightM) =>
    pictures.push({
      id,
      imageId,
      floorId,
      spaceId,
      on: "wall",
      side,
      offsetM,
      bottomM,
      widthM,
      heightM,
    });
  const crossroads = `f${p.floor}-crossroads`;
  picture(`${p.id}-door-sign`, `sign-${p.id}`, crossroads, p.arm, 1.7, 1.5, 2.4, 0.75);
  picture(`${p.id}-door-art`, `art-${p.id}`, crossroads, p.arm, 6.3, 1, 1.75, 1.4);
  picture(`${p.id}-room-art`, `art-${p.id}`, roomId(p, 0), SIDE_WALL[p.arm], 3.5, 1, 1.75, 1.4);
  picture(`${p.id}-end-sign`, `sign-${p.id}`, prizeId(p), p.arm, 4, 1.7, 2.4, 0.75);
  finishPresets.push({
    id: `${p.id}-prize`,
    label: p.prize,
    floorColor: "#B8912F",
    wallColor: p.tone[1],
  });
  roomFinishes.push({ floorId, spaceId: prizeId(p), presetId: `${p.id}-prize` });

  // Props: the game by the side walls of each room, the trophy at the end.
  const yaw = YAW[p.arm];
  const spots = [
    [0, -3.4, 1.6],
    [0, 3.4, 1.6],
    [0, -3.4, 5.6],
    [1, -3.4, 8.6],
    [1, 3.4, 8.6],
    [2, -3.4, 17.6],
    [2, 3.4, 17.6],
  ];
  spots.forEach(([room, l, d], i) => {
    const kind = propOf(p.games[i % p.games.length]);
    furnishings.push(
      prop(
        `${p.id}-prop-${i + 1}`,
        kind,
        p,
        roomId(p, room),
        point(p.arm, l, d),
        l < 0 ? yaw.left : yaw.right,
      ),
    );
  });
  [
    [0, 3.4, 5.8],
    [1, -3.4, 13],
    [1, 3.4, 13],
  ].forEach(([room, l, d], i) => {
    furnishings.push(
      prop(`${p.id}-plant-${i + 1}`, "plant", p, roomId(p, room), point(p.arm, l, d), 0),
    );
  });
  furnishings.push(prop(`${p.id}-trophy`, "trophy", p, prizeId(p), point(p.arm, 0, 25), yaw.far));
  [-2.6, 2.6].forEach((l, i) => {
    furnishings.push(
      prop(`${p.id}-prize-plant-${i + 1}`, "plant", p, prizeId(p), point(p.arm, l, 25), 0),
    );
  });

  const [name, flavor] = p.keepsake;
  images.push({ id: `keepsake-${p.id}`, label: name, svg: keepsake(pathIndex, p.tone) });
  keepsakes.push({
    id: `keepsake-${p.id}`,
    name,
    hint: `At the end of the ${p.label} path, floor ${p.floor}.`,
    flavor,
    imageId: `keepsake-${p.id}`,
    floorId,
    spaceId: prizeId(p),
    at: point(p.arm, 0, 23.3),
  });
});

// ---------------------------------------------------------------- files
const header = (format, simplename, id, version = 1) => ({
  format,
  version,
  simplename,
  ...(id ? { id: `${ID}-${id}` } : {}),
});
const layout = (format, simplename, id, version = 1) => ({
  ...header(format, simplename, id, version),
  buildingId: BUILDING,
});

const scenario = (id, title, difficulty, minReputation, extra, goal) => ({
  id,
  title,
  difficulty,
  ...extra,
  startRoom: { floorId: "f1-hall", spaceId: "f1-crossroads" },
  minReputation,
  challenge: {
    missCost: 10,
    seconds: 30,
    ppPerRight: 10,
    paths: placed.map((p) => ({
      finalTask: `${p.id}-boss`,
      trophy: `${p.id}-trophy`,
      collectible: `keepsake-${p.id}`,
    })),
  },
  intro: {
    background: `${placed.length} paths of office minigames on ${floors} floors, three to a floor. Take the stairs for more. Each ends in a master and a trophy room.`,
    role: "You are {player}, the challenger.",
    goal,
  },
  config: {
    setup: "cfg/setup.json",
    furnishingLayout: "cfg/furnishings.json",
    playerSchedule: "cfg/player-schedule-setup.json",
    rules: "cfg/gameplay-rules.json",
    finishes: "cfg/building-finishes.json",
    access: "cfg/access.json",
    pictures: "cfg/pictures.json",
    sounds: "cfg/sounds.json",
    collectibles: "cfg/collectibles.json",
  },
});

const uses = [...new Set(furnishings.map((f) => f.furnishingId))];
const definitions = uses.map((id) => {
  if (id === "plant")
    return {
      id,
      label: "Potted plant",
      kind: "decor",
      sizeM: [0.45, 0.45],
      solid: true,
      color: "#4F7F4A",
      modelKey: "plant",
    };
  if (id === "trophy")
    return {
      id,
      label: "Trophy",
      kind: "pickup",
      sizeM: [0.66, 0.62],
      solid: true,
      color: "#F2B632",
      modelKey: "game-trophy",
      interactionOffsetM: [0, 0.9],
    };
  return {
    id,
    label: GAME_NAMES[id.slice("game-".length)] ?? "Sudoku board",
    kind: "furniture",
    sizeM: PROP_SIZES[id],
    solid: true,
    modelKey: id,
    interactionOffsetM: [0, 0.85],
  };
});

/** Plans start at 0,0, so the drawing above moves over to make room for the trophy rooms. */
const shift = (v) => {
  if (!v || typeof v !== "object") return v;
  const move = (p) => [round(p[0] + PRIZE_DEPTH), round(p[1] + PRIZE_DEPTH)];
  for (const [k, x] of Object.entries(v)) {
    if (k === "at" && Array.isArray(x) && typeof x[0] === "number") v[k] = move(x);
    else if ((k === "points" || k === "polygon") && Array.isArray(x)) v[k] = x.map(move);
    else shift(x);
  }
  return v;
};
for (const v of [blueprint, npcs, furnishings, pictures, keepsakes]) shift(v);

const files = {
  [`${ID}.world`]: {
    format: "9to5-world",
    version: 3,
    simplename: "Package",
    name: "Minigames 1",
    description: "A tower of office minigames, three paths to a floor. Every miss counts.",
    author: "9to5 project",
    source: "Written for 9to5 by tools/worlds/minigames-1/build.mjs.",
    created: "2026-12-28",
    modified: "2026-12-28T13:00:00.000Z",
    days: 1,
    blueprint: "bp/blueprint.json",
    library: {
      furnishingBank: "lib/furnishing-bank.json",
      decorationBank: "lib/decoration-bank.json",
      imageBank: "lib/image-bank.json",
      peopleBank: "lib/people-bank.json",
      dialogueBank: "lib/dialogue-bank.json",
      triviaBank: "lib/trivia-bank.json",
      taskBank: "lib/task-bank.json",
      scheduleBank: "lib/schedule-bank.json",
      questionBank: "lib/question-bank.json",
    },
    scenarios: "cfg/scenarios.json",
    characters: "cfg/characters.json",
  },
  "bp/blueprint.json": blueprint,
  "cfg/scenarios.json": {
    ...header("9to5-scenarios", "Scenarios", "scenarios", 3),
    scenarios: [
      scenario(
        "three-lives",
        "Three Lives",
        "medium",
        30,
        {},
        "Leave with a trophy to keep your PP. A solved game pays up to 10 PP, more when quick. The third miss ends the run.",
      ),
      scenario(
        "sudden-death",
        "Sudden Death",
        "hard",
        50,
        { requires: "three-lives" },
        "Leave with a trophy to keep your PP. A solved game pays up to 10 PP, more when quick. One miss ends the run.",
      ),
    ],
  },
  "cfg/characters.json": {
    ...header("9to5-characters", "Characters", undefined, 2),
    characters: [
      {
        id: "robin",
        firstName: "Robin",
        person: {
          top: "hoodie",
          bottom: "pants",
          bottomColor: "#2b2f36",
          height: "medium",
          size: "medium",
          skinColor: "#f1c27d",
          clothingColor: "#7A4FA3",
          hair: true,
          hairColor: "#3b2a1a",
        },
      },
      {
        id: "kai",
        firstName: "Kai",
        person: {
          top: "t-shirt",
          bottom: "shorts",
          bottomColor: "#7a6a55",
          height: "short",
          size: "small",
          skinColor: "#8d5524",
          clothingColor: "#2F6F8F",
          hair: true,
          hairColor: "#111111",
        },
      },
    ],
  },
  "cfg/setup.json": {
    ...layout("9to5-setup", "NPCs", "setup", 3),
    npcPlacements: npcs,
    roomBindings: [],
    personBindings: [],
    objectBindings: [],
  },
  "cfg/furnishings.json": {
    ...layout("9to5-furnishing-layout", "Furnishings", "layout", 2),
    placements: furnishings,
  },
  "cfg/pictures.json": {
    ...layout("9to5-picture-layout", "Pictures", "pictures"),
    pictures,
  },
  "cfg/collectibles.json": {
    ...header("9to5-collectibles", "Collectibles", "collectibles"),
    sets: [{ id: "path-keepsakes", name: "Path keepsakes", items: keepsakes }],
  },
  "cfg/access.json": {
    ...layout("9to5-access", "Access", "access"),
    doors: [
      ...doorsOpen.map((connectionId) => ({ connectionId, state: "closed", access: "unlocked" })),
      ...doorsLocked.map((connectionId) => ({ connectionId, state: "closed", access: "locked" })),
    ],
    floors: [],
  },
  "cfg/building-finishes.json": {
    ...layout("9to5-building-finishes", "Finishes", "finishes-layout"),
    defaultPresetId: "hall-gray",
    proceduralWindows: false,
    roomOverrides: roomFinishes,
  },
  "cfg/gameplay-rules.json": {
    ...header("9to5-gameplay-rules", "Rules", "rules"),
    clock: { dayStart: "09:00", dayEnd: "17:00" },
    reputation: { start: 50, min: 0, max: 100 },
    meeting: { joinCutoffMinutes: 15, latestEnd: "16:30" },
  },
  "cfg/player-schedule-setup.json": {
    ...header("9to5-player-schedule-setup", "Schedule", "schedule"),
    days: [{ day: "mon", emails: [], meetingsToSelect: 0, meetingCandidates: [] }],
  },
  "cfg/sounds.json": {
    ...layout("9to5-sound-layout", "Sounds", "sounds"),
    music: {
      default: MUSIC,
      floors: floorNo.map((n) => ({ floorId: `f${n}-hall`, clipId: MUSIC })),
    },
  },
  "lib/furnishing-bank.json": {
    ...header("9to5-furnishing-bank", "Objects", "furnishings", 2),
    definitions,
  },
  "lib/decoration-bank.json": {
    ...header("9to5-decoration-bank", "Decor", "finishes", 2),
    presets: finishPresets,
  },
  "lib/image-bank.json": { ...header("9to5-image-bank", "Images", "images"), images },
  "lib/people-bank.json": {
    ...header("9to5-people-bank", "People", "people"),
    personalities: [{ id: "regular", label: "Regular", capitals: [] }],
    people,
  },
  "lib/dialogue-bank.json": {
    ...header("9to5-dialogue-bank", "Dialogue", "dialogue"),
    linePools: [
      ...lines,
      {
        id: "follow-up",
        personalityId: "regular",
        use: "follow-up",
        lines: [{ id: "line-1", text: "Good to know." }],
      },
    ],
  },
  "lib/task-bank.json": { ...header("9to5-task-bank", "Tasks", "tasks"), epics, tasks },
  "lib/trivia-bank.json": {
    ...header("9to5-trivia-bank", "Trivia", "trivia"),
    categories: [],
    questions: [],
  },
  "lib/schedule-bank.json": {
    ...header("9to5-schedule-bank", "Events", "schedule-bank"),
    emails: [],
    meetings: [],
  },
  "lib/question-bank.json": {
    ...header("9to5-question-bank", "Questions", "question"),
    reputation: [
      {
        id: "quiet",
        personalityId: "regular",
        question: "Ready for the next room?",
        followUpPoolId: "follow-up",
        choices: ["Yes.", "Almost.", "Not yet."].map((text, i) => ({
          id: ["yes", "soon", "no"][i],
          text,
          reward: { reputation: 1, percent: 100 },
          penalty: { reputation: -1, percent: 0 },
        })),
      },
    ],
    social: [],
  },
};

rmSync(OUT, { recursive: true, force: true });
for (const [name, value] of Object.entries(files)) {
  const file = `${OUT}/${name}`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}
execFileSync("npx", ["prettier", "--write", "--log-level=warn", OUT], { stdio: "inherit" });
console.log(`${ID}: ${floors} floors, ${PATHS.length} paths, ${tasks.length} games`);

// Skyport Nine's four floors: angled rooms as polygons, walls derived from their edges. Plan
// coordinates are meters, x to the right and y down. The lift and stair stand at the same place on
// every floor.
import { polar } from "../geometry.mjs";
import { blueprint as stacked } from "../capeside/geometry.mjs";

/** The ring floor's middle and radii; angles run clockwise from north. */
export const C = [31, 23.5];
const ATRIUM = 9;
const WALK = 13;
const OUTER = 18;

/** One angle grid for the whole ring, so that neighbouring rooms share their corners. */
const GRID = [...Array.from({ length: 37 }, (_, i) => i * 10), 15].sort((a, b) => a - b);
const arc = (r, from, to) => GRID.filter((d) => d >= from && d <= to).map((d) => polar(C, r, d));
const sector = (inner, outer, from, to) => [
  ...arc(outer, from, to),
  ...arc(inner, from, to).reverse(),
];
const chord = (r, from, to) => {
  const [a, b] = [polar(C, r, from), polar(C, r, to)];
  return [0, 1].map((i) => Math.round(((a[i] + b[i]) / 2) * 100) / 100);
};

const room = (level, id, label, type, poly, preset, door, extra = {}) => ({
  level,
  id,
  label,
  type,
  rect: [0, 0, 0, 0],
  poly,
  preset,
  ...(door ? { door: { to: door[0], at: door[1], width: door[2], kind: door[3] } } : {}),
  ...extra,
});

/** Lift and stair of a rectangular floor, both opening into `hub` through the wall at `y`. */
const shaft = (level, hub, y, preset) => [
  room(
    level,
    `lift${level}`,
    "Lift",
    "elevator",
    [
      [31, 6],
      [35, 6],
      [35, 11],
      [31, 11],
    ],
    preset,
    [hub, [33, y], 1.6, "elevator-door"],
  ),
  room(
    level,
    `stair${level}`,
    "Stairs",
    "lobby",
    [
      [35, 6],
      [39, 6],
      [39, 11],
      [35, 11],
    ],
    preset,
    [hub, [37, y], 1.2],
  ),
];

const baggage = [
  room(
    1,
    "arrivals",
    "Arrivals Hall",
    "lobby",
    [
      [3, 0],
      [47, 0],
      [50, 3],
      [50, 6],
      [39, 6],
      [35, 6],
      [31, 6],
      [3, 6],
      [0, 6],
      [0, 3],
    ],
    "arrivals",
    undefined,
    { entrance: "lift1" },
  ),
  ...shaft(1, "arrivals", 6, "arrivals"),
  room(
    1,
    "westaisle",
    "West Aisle",
    "lobby",
    [
      [0, 6],
      [3, 6],
      [3, 33],
      [0, 30],
    ],
    "aisle",
    ["arrivals", [1.5, 6], 2.2, "opening"],
    { kind: "corridor" },
  ),
  room(
    1,
    "belt",
    "Belt Hall",
    "open-work",
    [
      [3, 6],
      [31, 6],
      [31, 16],
      [27, 20],
      [3, 20],
    ],
    "belt",
    ["westaisle", [3, 13], 1.6, "double-door"],
    { doorColor: "#22A6C9" },
  ),
  room(
    1,
    "cold",
    "Cold Store",
    "storage",
    [
      [39, 6],
      [50, 6],
      [50, 16],
      [46, 20],
      [39, 20],
    ],
    "cold",
    ["arrivals", [44, 6], 1.3],
    { doorColor: "#4B7BEC" },
  ),
  room(
    1,
    "lost",
    "Lost Property",
    "storage",
    [
      [3, 20],
      [17, 20],
      [17, 36],
      [6, 36],
      [3, 33],
    ],
    "lost",
    ["westaisle", [3, 26], 1.3],
    { doorColor: "#B33DC6" },
  ),
  room(
    1,
    "hangar",
    "Hangar",
    "open-work",
    [
      [17, 20],
      [27, 20],
      [31, 16],
      [31, 11],
      [39, 11],
      [39, 20],
      [46, 20],
      [50, 16],
      [50, 30],
      [44, 36],
      [17, 36],
    ],
    "hangar",
    ["lost", [17, 28], 2, "double-door"],
    { doorColor: "#FF8A3D" },
  ),
];

// The ring concourse. The lift and stair are its first two slices.
const concourse = [
  room(2, "lift2", "Lift", "elevator", sector(WALK, OUTER, 0, 15), "ring", [
    "econc",
    chord(WALK, 0, 10),
    1.3,
    "elevator-door",
  ]),
  room(2, "stair2", "Stairs", "lobby", sector(WALK, OUTER, 15, 30), "ring", [
    "econc",
    chord(WALK, 20, 30),
    1.2,
  ]),
  room(2, "econc", "East Concourse", "lobby", sector(ATRIUM, WALK, 0, 180), "ring", undefined, {
    kind: "corridor",
    entrance: "lift2",
  }),
  room(
    2,
    "wconc",
    "West Concourse",
    "lobby",
    sector(ATRIUM, WALK, 180, 360),
    "ring",
    ["econc", [C[0], C[1] + 11], 3, "opening"],
    { kind: "corridor" },
  ),
  room(
    2,
    "kiosk",
    "Kiosk Row",
    "open-work",
    sector(WALK, OUTER, 30, 110),
    "kiosk",
    ["econc", chord(WALK, 60, 70), 1.6, "double-door"],
    { doorColor: "#FF3D9A" },
  ),
  room(
    2,
    "lounge",
    "Lounge",
    "break",
    sector(WALK, OUTER, 110, 180),
    "lounge",
    ["econc", chord(WALK, 140, 150), 1.6, "double-door"],
    { doorColor: "#E8B931" },
  ),
  room(
    2,
    "records",
    "Records",
    "storage",
    sector(WALK, OUTER, 180, 230),
    "records",
    ["wconc", chord(WALK, 200, 210), 1.3],
    { doorColor: "#7A5CFF" },
  ),
  room(
    2,
    "office",
    "Office",
    "office",
    sector(WALK, OUTER, 230, 290),
    "office",
    ["wconc", chord(WALK, 260, 270), 1.3],
    { doorColor: "#2BD9A6" },
  ),
  room(
    2,
    "clinic",
    "Clinic Bench",
    "break",
    sector(WALK, OUTER, 290, 360),
    "clinic",
    ["wconc", chord(WALK, 320, 330), 1.3],
    { doorColor: "#F25F5C" },
  ),
];

const gates = [
  room(
    3,
    "ghall",
    "Gate Hall",
    "lobby",
    [
      [23, 11],
      [31, 11],
      [35, 11],
      [39, 11],
      [42, 15],
      [42, 21],
      [38, 25],
      [31, 25],
      [27, 25],
      [24, 25],
      [20, 21],
      [20, 18],
      [20, 14],
    ],
    "gatehall",
    undefined,
    { entrance: "lift3" },
  ),
  ...shaft(3, "ghall", 11, "gatehall"),
  room(
    3,
    "pier1",
    "Pier One",
    "lobby",
    [
      [20, 14],
      [20, 18],
      [8, 18],
      [4, 14],
      [4, 10],
      [8, 10],
      [8, 12],
      [10, 14],
    ],
    "pier",
    ["ghall", [20, 16], 3, "opening"],
    { kind: "corridor" },
  ),
  room(
    3,
    "gatea",
    "Gate A",
    "open-work",
    [
      [3, 0],
      [9, 0],
      [12, 3],
      [12, 7],
      [9, 10],
      [8, 10],
      [4, 10],
      [3, 10],
      [0, 7],
      [0, 3],
    ],
    "gate",
    ["pier1", [6, 10], 2, "double-door"],
    { doorColor: "#22A6C9" },
  ),
  room(
    3,
    "pier2",
    "Pier Two",
    "lobby",
    [
      [24, 11],
      [24, 5],
      [28, 1],
      [32, 1],
      [32, 5],
      [30, 5],
      [28, 7],
      [28, 11],
    ],
    "pier",
    ["ghall", [26, 11], 3, "opening"],
    { kind: "corridor" },
  ),
  room(
    3,
    "gateb",
    "Gate B",
    "open-work",
    [
      [32, 0],
      [41, 0],
      [44, 3],
      [41, 6],
      [39, 6],
      [35, 6],
      [32, 6],
      [32, 5],
      [32, 1],
    ],
    "gate",
    ["pier2", [32, 3], 2, "double-door"],
    { doorColor: "#2BD9A6" },
  ),
  room(
    3,
    "pier3",
    "Pier Three",
    "lobby",
    [
      [27, 25],
      [31, 25],
      [31, 27],
      [36, 32],
      [32, 32],
      [27, 27],
    ],
    "pier",
    ["ghall", [29, 25], 3, "opening"],
    { kind: "corridor" },
  ),
  room(
    3,
    "gatec",
    "Gate C",
    "open-work",
    [
      [30, 32],
      [32, 32],
      [36, 32],
      [40, 32],
      [43, 35],
      [40, 38],
      [30, 38],
      [27, 35],
    ],
    "vip",
    ["pier3", [34, 32], 2, "double-door"],
    { doorColor: "#E8B931" },
  ),
];

const roof = [
  room(
    4,
    "deck",
    "Deck",
    "open-work",
    [
      [4, 0],
      [24, 0],
      [31, 6],
      [31, 11],
      [35, 11],
      [39, 11],
      [39, 18],
      [39, 22],
      [30, 34],
      [8, 34],
      [0, 24],
      [0, 8],
    ],
    "deck",
    undefined,
    { entrance: "lift4" },
  ),
  ...shaft(4, "deck", 11, "deck"),
  room(
    4,
    "tower",
    "Tower Desk",
    "office",
    [
      [39, 11],
      [46, 6],
      [50, 10],
      [50, 17],
      [46, 20],
      [39, 18],
    ],
    "tower",
    ["deck", [39, 14.5], 1.3],
    { doorColor: "#7A5CFF" },
  ),
  room(
    4,
    "mast",
    "Weather Mast",
    "open-work",
    [
      [39, 18],
      [46, 20],
      [47, 27],
      [42, 31],
      [39, 22],
    ],
    "mast",
    ["deck", [39, 20], 1.3, "window-door"],
    { doorColor: "#22A6C9" },
  ),
];

export const ROOMS = [...baggage, ...concourse, ...gates, ...roof];

export const FLOORS = [
  { label: "Baggage", description: "Belts, lost property and the hangar" },
  { label: "Concourse", description: "A ring of shops, seats and paperwork" },
  { label: "Gates", description: "Three bent piers and the gate hall" },
  { label: "Roof", description: "Four pads, the tower and the mast" },
];

export function blueprint(name, building) {
  const lift = [33, 8.1];
  const stairs = [36.9, 9];
  const bp = stacked({
    name,
    building,
    floors: FLOORS,
    rooms: ROOMS,
    stairs: FLOORS.map(() => stairs),
    lift: FLOORS.map(() => lift),
    start: [16, 3.5],
    exit: { room: "arrivals", at: [20, 0], sign: [20, 0.8] },
  });
  bp.starts = [{ floor: "f1-floor", at: [16, 3.5] }];
  // A second way round the ring, so the concourse is a loop.
  bp.floors[1].connections.push({
    id: "f2-door-loop",
    kind: "opening",
    at: [C[0], C[1] - 11],
    width: 3,
    connects: ["f2-econc", "f2-wconc"],
  });
  return bp;
}

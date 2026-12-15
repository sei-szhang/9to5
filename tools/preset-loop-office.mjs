// Generated 3-floor "loop office" preset (SCR-014, issue #4). Produces one synthetic truth object
// per floor in the same shape as fixtures/truth/*.truth.json, so make-presets.mjs turns it into
// a FloorSpec exactly like the fixture floors. Coordinates are pixels of a virtual 900×640 image,
// 24 px per 36 in door (0.0381 m/px), identical on every floor so stairs and elevator line up.
//
// Layout: outer ring of rooms; a looping corridor around a central core (stairs A and B,
// restrooms, elevator lobby and car, riser, storage). Openings split the loop into four
// L-shaped corridor sections. Together the three floors use every notation element of doc 04:
// every POI kind, single and double doors, openings, exits, both overlay colors (one caption
// truncated), restricted areas, columns, shafts, stair treads and fixtures.

/** Virtual image size, px. */
export const LOOP_IMAGE = { width: 900, height: 640 };

const [X0, Y0, X1, Y1] = [40, 40, 860, 600]; // exterior wall
const [CX0, CY0, CX1, CY1] = [160, 160, 740, 480]; // corridor outer edge
const [KX0, KY0, KX1, KY1] = [208, 208, 692, 432]; // core (corridor inner edge)
const MX = 450;
const MY = 320;
const EXTERIOR_PX = 6;
const INTERIOR_PX = 3;
const DOOR_PX = 24;

// ---------- Shared core and corridor loop (every floor) ----------

function core(level) {
  const stairPoi = (connector) => {
    if (level === 1) return "stairs-up";
    if (level === 3) return "stairs-down";
    return connector === "stair-a" ? "stairs-up" : "stairs-down";
  };
  return [
    {
      r: [KX0, KY0, 300, KY1],
      name: "Stair A",
      type: "stair",
      doors: [{ at: [KX0, 250] }],
      badges: [{ poi: stairPoi("stair-a"), at: [254, 250], connector: "stair-a" }],
      obstacles: [{ kind: "stair-treads", bbox: [222, 300, 286, 420] }],
    },
    {
      r: [300, KY0, 370, MY],
      name: "Restroom",
      type: "restroom",
      doors: [{ at: [335, KY0] }],
      badges: [{ poi: "restroom", glyph: "bathroom-skirt", at: [335, 270] }],
    },
    {
      r: [300, MY, 370, KY1],
      name: "Restroom",
      type: "restroom",
      doors: [{ at: [335, KY1] }],
      badges: [{ poi: "restroom", glyph: "bathroom-straight", at: [335, 370] }],
    },
    {
      r: [370, KY0, 530, KY1],
      seed: [410, MY],
      name: "Elevator lobby",
      type: "lobby",
      doors: [
        { at: [420, KY0], kind: "opening", width: 32 },
        { at: [420, KY1], kind: "opening", width: 32 },
      ],
    },
    {
      r: [480, 280, 530, 360],
      name: "Elevator",
      type: "elevator",
      doors: [{ at: [480, MY], kind: "opening", width: 32 }],
      badges: [{ poi: "elevator", at: [505, MY], connector: "elevator-1" }],
    },
    {
      r: [530, KY0, 610, MY],
      name: "Riser",
      type: "utility",
      restricted: true,
      doors: [{ at: [570, KY0] }],
      obstacles: [{ kind: "shaft", bbox: [560, 240, 600, 300] }],
      badges: [{ poi: "warning", at: [590, 190] }],
    },
    {
      r: [530, MY, 610, KY1],
      name: "Storage",
      type: "storage",
      doors: [{ at: [570, KY1] }],
    },
    {
      r: [610, KY0, KX1, KY1],
      name: "Stair B",
      type: "stair",
      doors: [{ at: [KX1, 390] }],
      badges: [{ poi: stairPoi("stair-b"), at: [651, 390], connector: "stair-b" }],
      obstacles: [{ kind: "stair-treads", bbox: [624, 220, 678, 340] }],
    },
    // Corridor loop: four L-shaped sections joined by openings (no walls of their own).
    { seed: [184, 184], name: "North-west corridor", type: "corridor" },
    { seed: [716, 184], name: "North-east corridor", type: "corridor" },
    { seed: [716, 456], name: "South-east corridor", type: "corridor" },
    { seed: [184, 456], name: "South-west corridor", type: "corridor" },
  ];
}

/** Wall stubs across the corridor, each with an opening: they split the loop into sections. */
const LOOP_SPLITS = [
  { a: [MX, CY0], b: [MX, KY0], opening: [MX, (CY0 + KY0) / 2] },
  { a: [MX, KY1], b: [MX, CY1], opening: [MX, (KY1 + CY1) / 2] },
  { a: [CX0, MY], b: [KX0, MY], opening: [(CX0 + KX0) / 2, MY] },
  { a: [KX1, MY], b: [CX1, MY], opening: [(KX1 + CX1) / 2, MY] },
];

const COLUMNS = [
  [CX0, CY0],
  [CX1, CY0],
  [CX0, CY1],
  [CX1, CY1],
].map(([x, y]) => ({ kind: "column", bbox: [x - 6, y - 6, x + 6, y + 6] }));

// ---------- Outer ring of rooms, per floor ----------

const north = (x1, x2, extra) => ({ r: [x1, Y0, x2, CY0], ...extra });
const south = (x1, x2, extra) => ({ r: [x1, CY1, x2, Y1], ...extra });
const west = (y1, y2, extra) => ({ r: [X0, y1, CX0, y2], ...extra });
const east = (y1, y2, extra) => ({ r: [CX1, y1, X1, y2], ...extra });
/** A door in the middle of a room's corridor-facing wall. */
const toCorridor = (r, extra = {}) => {
  if (r[3] === CY0) return { at: [(r[0] + r[2]) / 2, CY0], ...extra };
  if (r[1] === CY1) return { at: [(r[0] + r[2]) / 2, CY1], ...extra };
  if (r[2] === CX0) return { at: [CX0, (r[1] + r[3]) / 2], ...extra };
  return { at: [CX1, (r[1] + r[3]) / 2], ...extra };
};
/** Room whose only door faces the corridor (`door` adds door fields, e.g. kind). */
const office = (place, label, type, fields = {}, door = {}) => {
  const room = place({ label, type, ...fields });
  return { ...room, doors: [toCorridor(room.r, door), ...(fields.doors ?? [])] };
};

function floor1() {
  return [
    north(X0, CX0, {
      label: "1101",
      name: "Security office",
      type: "office",
      doors: [{ at: [100, CY0] }],
      badges: [{ poi: "security", at: [100, 90] }],
    }),
    office((f) => north(CX0, 260, f), "1102", "office"),
    office((f) => north(260, 360, f), "1103", "office"),
    office(
      (f) => north(360, 540, f),
      "1104",
      "conference",
      { name: "Boardroom", booking: "available", caption: "BOARDROOM" },
      { kind: "double", at: [400, CY0] },
    ),
    office((f) => north(540, 640, f), "1105", "copy", {
      name: "Print and copy",
      badges: [
        { poi: "printer", at: [570, 90] },
        { poi: "recycling", at: [610, 90] },
      ],
    }),
    office((f) => north(640, CX1, f), "1106", "office"),
    north(CX1, X1, {
      label: "IT-1",
      name: "IT",
      type: "it",
      restricted: true,
      doors: [{ at: [800, CY0] }],
    }),
    office((f) => west(CY0, 270, f), "1110", "mail", {
      name: "Mail room",
      badges: [{ poi: "mail", at: [100, 230] }],
    }),
    office(
      (f) => west(270, 370, f),
      "1111",
      "office",
      { name: "Badge office", badges: [{ poi: "credential", at: [100, 300] }] },
      { at: [CX0, 345] },
    ),
    office((f) => west(370, CY1, f), "1112", "storage", {
      name: "Bike room",
      doors: [{ at: [X0, 425] }],
      badges: [{ poi: "bicycle", at: [100, 440] }],
    }),
    south(X0, CX0, {
      label: "1120",
      name: "Waiting area",
      type: "break",
      doors: [{ at: [CX0, 540] }],
      badges: [{ poi: "seating", at: [100, 540] }],
    }),
    south(CX0, 360, {
      label: "1121",
      name: "Main lobby",
      type: "lobby",
      doors: [
        { at: [260, CY1], kind: "opening", width: 40 },
        { at: [260, Y1], kind: "double", width: 40 },
      ],
      badges: [
        { poi: "exit", at: [260, 575] },
        { poi: "information", at: [210, 520] },
        { poi: "service", at: [320, 520] },
      ],
      obstacles: [{ kind: "other", bbox: [180, 560, 196, 576] }],
    }),
    office(
      (f) => south(360, 540, f),
      "1122",
      "kitchen",
      {
        name: "Cafe",
        badges: [{ poi: "food", at: [450, 540], vendor: "cafe" }],
        obstacles: [{ kind: "fixture", bbox: [480, 572, 530, 592] }],
      },
      { at: [400, CY1] },
    ),
    office((f) => south(540, 640, f), "1123", "break", {
      name: "Vending",
      badges: [{ poi: "appliance", at: [590, 550], vendor: "vending" }],
    }),
    office((f) => south(640, CX1, f), "1124", "office"),
    south(CX1, X1, { label: "1125", type: "office", doors: [{ at: [CX1, 540] }] }),
    office((f) => east(CY0, 270, f), "1130", "office", { name: "Reception" }),
    office(
      (f) => east(270, 370, f),
      "1131",
      "conference",
      { name: "Huddle 1", booking: "booked", caption: "HUDDLE 1" },
      { at: [CX1, 345] },
    ),
    office((f) => east(370, CY1, f), "1132", "office"),
  ];
}

const desks = (xs, ys) => xs.flatMap((x) => ys.map((y) => ({ poi: "workstation", at: [x, y] })));

function floor2() {
  return [
    north(X0, CX0, { label: "2101", type: "office", doors: [{ at: [CX0, 100] }] }),
    office(
      (f) => north(CX0, 360, f),
      "2102",
      "conference",
      {
        name: "Training",
        booking: "booked",
        caption: "TRAINING ROO…",
        truncated: true,
        marker: "trainingRoom",
      },
      { kind: "double", at: [300, CY0] },
    ),
    office((f) => north(360, MX, f), "2104", "office"),
    office((f) => north(MX, 540, f), "2105", "office"),
    office((f) => north(540, 640, f), "2106", "copy", {
      name: "Print room",
      badges: [{ poi: "printer", at: [590, 90] }],
    }),
    office((f) => north(640, CX1, f), "2107", "mail", {
      name: "Mail",
      badges: [{ poi: "mail", at: [690, 90] }],
    }),
    north(CX1, X1, { label: "2108", type: "office", doors: [{ at: [800, CY0] }] }),
    west(CY0, CY1, {
      label: "A201",
      name: "Hoteling west",
      type: "hoteling",
      booking: "available",
      caption: "HOTEL W",
      doors: [{ at: [CX0, 230] }, { at: [CX0, 420] }],
      badges: desks([100], [210, 300, 390]),
    }),
    east(CY0, CY1, {
      label: "A202",
      name: "Open office",
      type: "open-work",
      doors: [{ at: [CX1, 230] }, { at: [CX1, 420] }],
      badges: desks([780, 820], [230, 410]),
    }),
    south(X0, CX0, { label: "2120", type: "break", doors: [{ at: [CX0, 540] }] }),
    office((f) => south(CX0, 260, f), "2121", "office"),
    office((f) => south(260, 360, f), "2122", "office"),
    office((f) => south(360, 540, f), "2123", "kitchen", {
      name: "Kitchen",
      badges: [
        { poi: "appliance", at: [400, 560] },
        { poi: "water", at: [500, 560] },
      ],
      obstacles: [{ kind: "fixture", bbox: [420, 578, 480, 594] }],
    }),
    office((f) => south(540, 640, f), "2124", "conference", {
      name: "Huddle 2",
      booking: "available",
      caption: "HUDDLE 2",
    }),
    office((f) => south(640, CX1, f), "2125", "office"),
    south(CX1, X1, { label: "2126", type: "storage", doors: [{ at: [800, CY1] }] }),
  ];
}

function floor3() {
  return [
    north(X0, CX0, {
      label: "3101",
      name: "Manager",
      type: "office",
      marker: "managerOffice",
      doors: [{ at: [CX0, 100] }],
    }),
    office((f) => north(CX0, 260, f), "3102", "office", { name: "Assistant" }),
    office((f) => north(260, 360, f), "3103", "office"),
    office(
      (f) => north(360, 540, f),
      "3104",
      "conference",
      { name: "Conference C", booking: "booked", caption: "CONF C" },
      { at: [400, CY0] },
    ),
    office((f) => north(540, 640, f), "3106", "office"),
    office((f) => north(640, CX1, f), "3107", "office"),
    north(CX1, X1, { label: "3108", type: "storage", doors: [{ at: [800, CY0] }] }),
    west(CY0, CY1, {
      label: "B301",
      name: "Open office",
      type: "open-work",
      doors: [{ at: [CX0, 230] }, { at: [CX0, 420] }],
      badges: desks([80, 120], [230, 410]),
    }),
    east(CY0, CY1, {
      label: "B302",
      name: "Hoteling east",
      type: "hoteling",
      booking: "booked",
      caption: "HOTEL E",
      doors: [{ at: [CX1, 230] }, { at: [CX1, 420] }],
      badges: desks([800], [210, 300, 390]),
    }),
    south(X0, CX0, { label: "3120", type: "office", doors: [{ at: [CX0, 540] }] }),
    office(
      (f) => south(CX0, 360, f),
      "3121",
      "conference",
      { name: "Town hall", booking: "available", caption: "TOWN HALL" },
      { kind: "double" },
    ),
    office((f) => south(360, MX, f), "3123", "copy", {
      badges: [{ poi: "printer", at: [405, 550] }],
    }),
    office((f) => south(MX, 540, f), "3124", "office"),
    office(
      (f) => south(540, CX1, f),
      "3125",
      "break",
      {
        name: "Lounge",
        badges: [
          { poi: "seating", at: [600, 550] },
          { poi: "water", at: [700, 550] },
        ],
      },
      { at: [600, CY1] },
    ),
    south(CX1, X1, { label: "3127", type: "office", doors: [{ at: [CX1, 540] }] }),
  ];
}

// ---------- Rooms → truth ----------

const FLOORS = [floor1, floor2, floor3];
const EXTRA_BADGES = {
  1: [{ poi: "path", at: [600, 456] }],
  2: [{ poi: "water", at: [335, 184] }],
  3: [{ poi: "information", at: [600, 456] }],
};

/** Merges collinear touching edges of every room rectangle into wall segments. */
function wallsFrom(rooms) {
  const lines = new Map();
  const add = (key, lo, hi) => {
    if (!lines.has(key)) lines.set(key, []);
    lines.get(key).push([Math.min(lo, hi), Math.max(lo, hi)]);
  };
  for (const { r } of rooms) {
    if (!r) continue;
    add(`h:${r[1]}`, r[0], r[2]);
    add(`h:${r[3]}`, r[0], r[2]);
    add(`v:${r[0]}`, r[1], r[3]);
    add(`v:${r[2]}`, r[1], r[3]);
  }
  for (const s of LOOP_SPLITS)
    if (s.a[0] === s.b[0]) add(`v:${s.a[0]}`, s.a[1], s.b[1]);
    else add(`h:${s.a[1]}`, s.a[0], s.b[0]);
  const walls = [];
  for (const [key, spans] of [...lines.entries()].sort()) {
    const [axis, at] = [key[0], Number(key.slice(2))];
    spans.sort((p, q) => p[0] - q[0]);
    const merged = [];
    for (const s of spans) {
      const last = merged[merged.length - 1];
      if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
      else merged.push([...s]);
    }
    const exterior = axis === "h" ? at === Y0 || at === Y1 : at === X0 || at === X1;
    for (const [lo, hi] of merged)
      walls.push({
        kind: exterior ? "exterior" : "interior",
        a: axis === "h" ? [lo, at] : [at, lo],
        b: axis === "h" ? [hi, at] : [at, hi],
        strokePx: exterior ? EXTERIOR_PX : INTERIOR_PX,
      });
  }
  return walls;
}

const center = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];

/** Truth door (fixture shape): the leaf swings into the room that owns it. */
function truthDoor(d, room, id) {
  const horizontal = d.at[1] === room.r[1] || d.at[1] === room.r[3];
  const kind = d.kind ?? "single";
  const width = d.width ?? (kind === "double" ? 40 : DOOR_PX);
  if (kind === "opening") return { opening: { id, center: d.at, width } };
  const c = center(room.r);
  const swing = horizontal ? [0, Math.sign(c[1] - d.at[1])] : [Math.sign(c[0] - d.at[0]), 0];
  const hinge = horizontal ? [d.at[0] - width / 2, d.at[1]] : [d.at[0], d.at[1] - width / 2];
  const length = kind === "double" ? width / 2 : width;
  return {
    door: { id, kind, center: d.at, width, swingDirection: swing, leaves: [{ hinge, length }] },
  };
}

const inset = (r, n) => [r[0] + n, r[1] + n, r[2] - n, r[3] - n];

/** Synthetic truth for floor `level` (1–3), in the fixture truth format. */
export function loopOfficeTruth(level) {
  const rooms = [...FLOORS[level - 1](), ...core(level)];
  const truth = {
    floorName: `Floor ${level}`,
    image: { render: { zoom: 1, offsetX: 0, offsetY: 0 } },
    scale: { singleDoorOpeningPx: DOOR_PX },
    walls: wallsFrom(rooms),
    doors: [],
    openings: LOOP_SPLITS.map((s, i) => ({ id: `loop-${i + 1}`, center: s.opening, width: 32 })),
    badges: (EXTRA_BADGES[level] ?? []).map((b) => ({ ...b })),
    rooms: [],
    bookableAreas: [],
    restricted: [],
    obstacles: [...COLUMNS],
  };
  rooms.forEach((room, i) => {
    const seed = room.seed ?? center(room.r);
    truth.rooms.push({
      ...(room.label ? { label: room.label } : {}),
      ...(room.name ? { name: room.name } : {}),
      type: room.type,
      labelAt: [seed[0], seed[1] + 6],
      bookable: room.booking !== undefined,
      restricted: room.restricted === true,
      ...(room.marker ? { marker: room.marker } : {}),
    });
    (room.doors ?? []).forEach((d, j) => {
      const t = truthDoor(d, room, `room${i + 1}-door${j + 1}`);
      if (t.opening) truth.openings.push(t.opening);
      else truth.doors.push(t.door);
    });
    truth.badges.push(...(room.badges ?? []));
    truth.obstacles.push(...(room.obstacles ?? []));
    if (room.booking)
      truth.bookableAreas.push({
        overlay: room.booking === "available" ? "green" : "raspberry",
        bbox: inset(room.r, 6),
        caption: room.caption,
        truncated: room.truncated === true,
      });
    if (room.restricted) truth.restricted.push({ bbox: inset(room.r, 4) });
  });
  truth.badges = truth.badges.map((b, i) => ({
    id: `badge-${i + 1}`,
    glyph: b.glyph ?? b.poi,
    poi: b.poi,
    center: b.at,
    ...(b.connector ? { connector: b.connector } : {}),
    ...(b.vendor ? { vendor: b.vendor } : {}),
  }));
  return truth;
}

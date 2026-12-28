// Skyport Nine (docs/world-designs/story/skyport-nine.md): a rooftop terminal for flying taxis, on
// four angled floors. The building is in geometry.mjs, the people in people.mjs, the three weeks in
// s1.mjs to s3.mjs.
//
//   node tools/build-world.mjs skyport-nine
import { IMAGES } from "./art.mjs";
import { blueprint, ROOMS } from "./geometry.mjs";
import * as models from "./models.mjs";
import { CHARACTERS, PEOPLE, PERSONALITIES, THOUGHTS } from "./people.mjs";
import { S1 } from "./s1.mjs";
import { S2 } from "./s2.mjs";
import { S3 } from "./s3.mjs";

const NAME = "Skyport Nine";
const building = {
  id: "fb-skyport-nine",
  notes: "A made-up rooftop air-taxi terminal of four angled floors on one stair and one lift.",
};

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
  def("pylon", "Dispatch pylon", "workstation", [1.1, 1.1], { model: models.pylon }),
  def("air-taxi", "Air taxi", "furniture", [3.0, 2.7], { model: models.taxi }),
  def("pad", "Landing pad", "decor", [3.8, 3.8], { model: models.pad, solid: false }),
  def("charger", "Charging bay", "furniture", [1.2, 0.55], { model: models.charger }),
  def("belt", "Sorting belt", "furniture", [4.0, 0.8], { model: models.belt }),
  def("belt-planner", "Belt planner", "furniture", [1.2, 0.3], { model: models.planner }),
  def("snack-bar", "Snack counter", "furniture", [2.1, 0.8], { model: models.snackBar }),
  def("terminal", "Manifest terminal", "furniture", [0.9, 0.6], { model: models.terminal }),
  def("mast-pole", "Weather mast", "furniture", [0.9, 0.9], { model: models.mastPole }),
  def("beacon", "Pad beacon", "decor", [0.45, 0.45], { model: models.beacon }),
  def("tower-desk", "Tower desk", "furniture", [2.5, 0.9], { model: models.tower }),
  def("kiosk", "Kiosk", "furniture", [2.0, 0.8], { model: models.kiosk }),
  def("pod-seat", "Pod seat", "furniture", [1.8, 0.8], { model: models.pod }),
  def("stool", "Stool", "seat", [0.5, 0.5], { model: models.stool, solid: false }),
  def("cafe-table", "Table", "furniture", [1.8, 0.9], { model: models.table }),
  def("drums", "Coolant drums", "furniture", [1.0, 0.8], { model: models.drum }),
  def("sky-tree", "Potted tree", "decor", [0.6, 0.6], { model: models.tree }),
  def("cart", "Luggage cart", "pickup", [1.5, 0.7], { model: models.cart }),
  def("rack", "Rack", "pickup", [1.5, 0.45], { model: models.rack }),
  def("locker", "Lockers", "pickup", [1.3, 0.45], { model: models.locker }),
];

// [id, furnishing, room, [x, y], yaw, extra] in plan meters. Yaw 0 faces south, 90 west, 180
// north, 270 east.
const P = (id, furnishing, room, x, y, yaw = 0, extra) => [
  id,
  furnishing,
  room,
  [x, y],
  yaw,
  extra,
];
const placements = [
  // Baggage
  P("pylon", "pylon", "arrivals", 14, 2, 0, { canStart: true }),
  P("arrivals-locker", "locker", "arrivals", 8, 0.35),
  P("arrivals-pods", "pod-seat", "arrivals", 25, 0.55),
  P("arrivals-pods-b", "pod-seat", "arrivals", 29, 0.55),
  P("arrivals-tree", "sky-tree", "arrivals", 46, 1),
  P("belt-a", "belt", "belt", 10, 10),
  P("belt-b", "belt", "belt", 18, 10),
  P("belt-c", "belt", "belt", 12, 16),
  P("belt-cart", "cart", "belt", 24, 8),
  P("belt-planner", "belt-planner", "belt", 22, 6.25),
  P("cold-rack", "rack", "cold", 47.5, 6.35),
  P("cold-drums", "drums", "cold", 48.5, 14),
  P("cold-rack-b", "rack", "cold", 42, 19.6, 180),
  P("lost-shelf", "rack", "lost", 10, 20.35),
  P("lost-row", "rack", "lost", 10, 29),
  P("lost-bench", "pod-seat", "lost", 16.5, 33, 90),
  P("hangar-taxi", "air-taxi", "hangar", 33, 27, 30),
  P("hangar-taxi-b", "air-taxi", "hangar", 43, 30, 330),
  P("charging-bay", "charger", "hangar", 22, 20.4),
  P("parts-rack", "rack", "hangar", 25, 35.6, 180),
  P("hangar-drums", "drums", "hangar", 48, 24),
  // Concourse
  P("kiosk-a", "kiosk", "kiosk", 45.4, 17.4, 240),
  P("kiosk-shelf", "rack", "kiosk", 47.6, 21.4, 90),
  P("lounge-snacks", "snack-bar", "lounge", 41.6, 35.9, 225),
  P("lounge-pods", "pod-seat", "lounge", 35.6, 38.9, 200),
  P("lounge-cabinet", "locker", "lounge", 45.6, 31.3, 240),
  P("manifest-terminal", "terminal", "records", 23.5, 36.6, 150),
  P("records-shelf", "rack", "records", 20, 34.6, 135),
  P("office-tray", "locker", "office", 14.3, 23, 270),
  P("office-table", "cafe-table", "office", 15.6, 20, 280),
  P("clinic-cabinet", "locker", "clinic", 22, 8.9, 325),
  P("clinic-pod", "pod-seat", "clinic", 17.6, 13, 310),
  // Gates
  P("gate-desk", "tower-desk", "ghall", 27, 16),
  P("gatehall-bin", "rack", "ghall", 41.4, 18, 90),
  P("gatehall-pods", "pod-seat", "ghall", 35, 23),
  P("gatea-taxi", "air-taxi", "gatea", 7, 3.5),
  P("gatea-locker", "locker", "gatea", 0.4, 5, 270),
  P("gateb-taxi", "air-taxi", "gateb", 39.5, 2.6, 90),
  P("gateb-cart", "cart", "gateb", 36, 5.4, 180),
  P("gatec-taxi", "air-taxi", "gatec", 38.6, 35.4, 270),
  P("gatec-case", "locker", "gatec", 31, 37.6, 180),
  // Roof
  P("pad-one", "pad", "deck", 10, 8),
  P("pad-two", "pad", "deck", 22, 9),
  P("pad-three", "pad", "deck", 10, 24),
  P("pad-four", "pad", "deck", 22, 25),
  P("roof-taxi", "air-taxi", "deck", 10, 8, 40),
  P("roof-taxi-b", "air-taxi", "deck", 22, 25, 300),
  P("deck-locker", "locker", "deck", 0.45, 16, 270),
  P("beacon-a", "beacon", "deck", 16, 2),
  P("beacon-b", "beacon", "deck", 16, 31),
  P("tower-console", "tower-desk", "tower", 46, 9, 0),
  P("tower-cabinet", "locker", "tower", 49.6, 13.5, 90),
  P("mast", "mast-pole", "mast", 43.5, 24),
  P("mast-box", "rack", "mast", 43.3, 28, 180),
];

const pickups = [
  "arrivals-locker",
  "belt-cart",
  "cold-rack",
  "lost-shelf",
  "parts-rack",
  "kiosk-shelf",
  "lounge-cabinet",
  "records-shelf",
  "office-tray",
  "clinic-cabinet",
  "gatehall-bin",
  "gatea-locker",
  "gateb-cart",
  "gatec-case",
  "deck-locker",
  "tower-cabinet",
  "mast-box",
];

/** A spot in a room as a share of its bounding box, which is how a collectible is placed. */
const pct = (id, [x, y]) => {
  const poly = ROOMS.find((r) => r.id === id).poly;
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
const stub = (id, name, hint, flavor, room, at) => [id, name, hint, flavor, room, pct(room, at)];

const collectibles = {
  set: { id: "boarding-stubs", name: "The boarding stubs" },
  items: [
    stub(
      "stub-first",
      "The first flight",
      "Where everyone comes in.",
      "Flight 001. The pilot signed it twice, to be sure.",
      "arrivals",
      [44, 3],
    ),
    stub(
      "stub-dog",
      "The dog's ticket",
      "Among things nobody came back for.",
      "One dog, window seat. The dog did not enjoy the window.",
      "lost",
      [5, 33],
    ),
    stub(
      "stub-zero",
      "Seat zero",
      "Somewhere kept very cold.",
      "A misprint, framed by nobody. Somebody sat in it anyway.",
      "cold",
      [47, 9],
    ),
    stub(
      "stub-fog",
      "The fog night",
      "Where the old paper is filed.",
      "Every flight that night is marked late, and then, gently, arrived.",
      "records",
      [22, 36],
    ),
    stub(
      "stub-wedding",
      "The wedding party",
      "Past the shops.",
      "Twelve seats and one very large hat, booked as a thirteenth.",
      "kiosk",
      [46, 25],
    ),
    stub(
      "stub-comet",
      "The cancelled comet tour",
      "Out at the stand for special guests.",
      "The comet was on time. The clouds were not.",
      "gatec",
      [29, 34],
    ),
    stub(
      "stub-child",
      "A child's drawing pass",
      "Where the first gate stands.",
      "Crayon, with a star for the pilot. It was honored.",
      "gatea",
      [10, 7],
    ),
    stub(
      "stub-chief",
      "The chief's own first ride",
      "As high as you can go.",
      "Seat 7, age nine. In the margin: I will run this.",
      "mast",
      [44.5, 27],
    ),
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
  wall("port-logo", "logo", "arrivals", "north", 9, undefined, 1.3, 1.3),
  wall("festival", "festival", "arrivals", "north", 40, [
    "The festival",
    "Three nights of lights. Somebody has written under it: three nights of luggage.",
  ]),
  wall("old-board", "old-board", "arrivals", "north", 28, [
    "Opening week",
    "Four gates on the board. The port has three. Gate D has a little lamp drawn beside it.",
  ]),
  wall("seating", "seating", "lounge", "north", undefined, [
    "Who sits where",
    "One seat is colored in and labeled YARROW, in three different inks.",
  ]),
  wall("pad-sketch", "pad-sketch", "hangar", "south", 12, [
    "Gearhart's sketch",
    "Four pads. Pad four is circled twice and says hmmm.",
  ]),
  wall("safety", "safety", "westaisle", "west", 14, undefined, 1.3, 1),
  wall("routes", "routes", "belt", "west", 3.5, [
    "Routes from Nine",
    "Every line starts in the middle. Bo has added: and every bag.",
  ]),
  wall(
    "night-crew",
    "staff",
    "lost",
    "north",
    3,
    [
      "The night crew",
      "Five people on the fog night. The one in white is holding a very young passenger's hand.",
    ],
    1.3,
    1,
  ),
  wall("routes-office", "routes", "office", "east", undefined, undefined, 1.3, 1),
  wall("safety-tower", "safety", "tower", "west", undefined, undefined, 1.3, 1),
];

// The story each scenario should close before the Friday flights leave.
const CLEARED = {
  "festival-rush": "belt-team",
  "lost-luggage": "lost-found",
  "mayors-flight": "red-carpet",
};

export const world = {
  // Friday's bonus is one whole story cleared, on top of the PP.
  bonus: (s, d, n) => (n === 4 ? [{ kind: "epic", epicId: CLEARED[s.id], ep: 1 }] : []),
  meta: {
    name: NAME,
    description:
      "You keep people, bags and air taxis moving at a rooftop terminal in a neon city, on the busiest week of the year. The announcer is polite and wrong about once an hour.",
    author: "Claude",
    source:
      "Designed and written by Claude for 9to5; the design is docs/world-designs/story/skyport-nine.md.",
    created: "2026-12-27",
    modified: "2026-12-27T13:00:00.000Z",
    days: 5,
    style: "cyber",
    startingPoint: {
      name: "dispatch pylon",
      desktop: "Tower Console",
      mark: "◈",
      apps: {
        inbox: { name: "Calls", icon: "📡" },
        help: { name: "Flight Rules", icon: "📘" },
        ai: { name: "Co-pilot", icon: "🤖" },
        map: { name: "Deck Chart", icon: "🗺️" },
        tasks: { name: "Manifest", icon: "📋" },
        calendar: { name: "Departures", icon: "🛫" },
        directory: { name: "Crew", icon: "👥" },
        me: { name: "Crew Pass", icon: "🎫" },
        leaveWork: { name: "Clock Off", icon: "🌙" },
      },
    },
  },
  building,
  floor: { rooms: ROOMS },
  blueprint: blueprint(NAME, building),
  startRoom: "arrivals",
  presets: [
    { id: "arrivals", label: "Arrivals: night blue", floorColor: "#2A3158", wallColor: "#5B6BC0" },
    { id: "aisle", label: "Aisle: hazard", floorColor: "#3B3F52", wallColor: "#FFD23F" },
    { id: "belt", label: "Belt hall: steel", floorColor: "#4A5170", wallColor: "#7FD8E0" },
    { id: "cold", label: "Cold store: frost", floorColor: "#7FA8C9", wallColor: "#D6F1FF" },
    { id: "lost", label: "Lost property: plum", floorColor: "#4B2E63", wallColor: "#C9A7E8" },
    { id: "hangar", label: "Hangar: tar and orange", floorColor: "#33363F", wallColor: "#E0793C" },
    { id: "ring", label: "Concourse: violet", floorColor: "#2F2860", wallColor: "#9F8CFF" },
    { id: "kiosk", label: "Kiosks: magenta", floorColor: "#4A2450", wallColor: "#FF7AB8" },
    { id: "lounge", label: "Lounge: amber", floorColor: "#5A3A24", wallColor: "#FFD591" },
    { id: "records", label: "Records: indigo", floorColor: "#242A55", wallColor: "#B5BBF0" },
    { id: "office", label: "Office: teal", floorColor: "#1F4A4A", wallColor: "#9FE8D4" },
    { id: "clinic", label: "Clinic bench: coral", floorColor: "#6A3440", wallColor: "#FFC4BD" },
    { id: "gatehall", label: "Gate hall: glass blue", floorColor: "#1F3560", wallColor: "#8FCBFF" },
    { id: "pier", label: "Piers: runway", floorColor: "#262B45", wallColor: "#21B8C4" },
    { id: "gate", label: "Gates: green lights", floorColor: "#2C4A48", wallColor: "#BDF5E0" },
    { id: "vip", label: "VIP stand: gold", floorColor: "#5A1F3A", wallColor: "#F2CF6B" },
    { id: "deck", label: "Deck: open sky", floorColor: "#22263A", wallColor: "#3D4C8A" },
    { id: "tower", label: "Tower: dusk", floorColor: "#3A2F63", wallColor: "#D9CCFF" },
    { id: "mast", label: "Mast: rain", floorColor: "#2E3D52", wallColor: "#A7C4D9" },
  ],
  furnishings,
  placements,
  pickups,
  personalities: PERSONALITIES,
  people: PEOPLE,
  characters: CHARACTERS,
  thoughts: THOUGHTS,
  minigameText: [
    ["cable-connect", "Charge the pad", "Every lead to its own port, no crossings."],
    ["calendar-tetris", "Load the hold", "Everything aboard, nothing on top of the cake."],
    ["coffee-run", "Lounge orders", "Every cup right before the call."],
    ["spreadsheet-sum", "Balance the manifest", "Find the two numbers that make the total."],
    ["spot-the-typo", "Proofread the board", "One wrong letter sends people to the wrong pier."],
    ["inbox-sort", "Sort the calls", "Now, later, or never mind."],
    ["stapler-timing", "Quick turn", "Hit the window, not the door."],
    ["meeting-memory", "Faces and flights", "Pair each passenger with their seat."],
    ["copier-jam", "Belt jam", "Ease it out. Do not yank."],
  ],
  objectTasks: [
    {
      placement: "charging-bay",
      name: "The charging bay",
      game: "cable-connect",
      lines: [
        "I am at nine percent and I feel every one.",
        "Plug me in. The other way up. The other other way.",
        "Twelve taxis. Three leads. Good luck.",
      ],
    },
    {
      placement: "belt-planner",
      name: "The belt planner",
      game: "calendar-tetris",
      lines: [
        "Belt two has a tuba. Plan around the tuba.",
        "I fit two hundred bags into one hour, on paper.",
        "Move one block. I dare you.",
      ],
    },
    {
      placement: "lounge-snacks",
      name: "The snack counter",
      game: "coffee-run",
      lines: [
        "Welcome. I remember your order. I remember it wrong.",
        "Today's special is whatever is warm.",
        "Mrs. Yarrow takes hers with a sigh.",
      ],
    },
    {
      placement: "manifest-terminal",
      name: "The manifest terminal",
      game: "spreadsheet-sum",
      lines: [
        "Passengers boarded: 40. Passengers landed: 41. Discuss.",
        "Tally checks my sums. I check Tally's.",
        "One of these numbers is a phone number.",
      ],
    },
  ],
  collectibles,
  images: IMAGES,
  pictures,
  music: {
    clip: "departure-chime",
    title: "Departure Chime",
    mood: "Bright synthwave with a calm pulse: warm pads, a plucked arpeggio, a soft kick and a chime like a departure call.",
  },
  scenarios: [S1, S2, S3],
};

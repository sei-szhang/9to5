// How each week of Capeside looks (docs/world-designs/story/capeside.md, "The look of each week").
// The building as world.mjs has it is the first week's; see kit/looks.mjs.
import { floor, on, wall } from "../parts.mjs";

const D = "desk";

export const LOOK_ART = [
  ["cs-parade", "banner", "Parade on Friday", "#D7443E", "#F5C518", "PARADE"],
  ["cs-rehearse", "list", "Gear still misbehaving", "#D7443E", "#2E8B57"],
  ["cs-led", "rosette", "Best float, Capeside", "#D7443E", "#5B6FA8", "1st"],
  ["cs-courant", "portrait", "The Courant: Heroes march", "#8FC7F0", "#D7443E", "FRONT PAGE"],
  ["cs-masks", "warning", "No names past this point", "#6A3FA0", "#D7443E", "MASKS ON"],
  ["cs-streamers", "confetti", "Parade left on the floor", "#D7443E", "#5B6FA8"],
  ["cs-deadline", "calendar", "The Courant prints Friday", "#6A3FA0", "#D7443E", "FRI"],
  ["cs-wanted", "portrait", "Wanted: Professor Gloom", "#7C8A5A", "#3F2F5F", "WANTED"],
  ["cs-welcome", "banner", "A welcome for Robin", "#2E8B57", "#F5C518", "HI ROBIN"],
  ["cs-toast", "scorch", "Toaster ray, one shot", "#33363F", "#F2994A"],
  ["cs-vote", "poster", "Team vote on Friday", "#2E8B57", "#F5C518", "VOTE"],
];

export const LOOK_PRESETS = [
  { id: "press", label: "Press week: violet", floorColor: "#5E4A80", wallColor: "#D9C4F2" },
  { id: "gloom", label: "Gloom: bottle green", floorColor: "#2F4A3C", wallColor: "#9CC7A0" },
  { id: "dusk", label: "Bay at dusk", floorColor: "#5A5F72", wallColor: "#E89B4C" },
];

const gadgetMonday = {
  pictures: [
    wall("d-parade", "cs-parade", D, "north", 1.9, undefined, 1.8, 1.15, on("wed", "thu", "fri")),
    wall("d-list", "cs-rehearse", D, "north", 10.4, undefined, 1.4, 1.1, on("tue", "wed", "thu")),
  ],
  add: [["parade-bunting", "bunting", D, [10.4, 0.15], 0, on("thu", "fri")]],
};

const secretIdentities = {
  rooms: { desk: "press", bay: "dusk" },
  move: {
    hotline: [D, [10.6, 1.25], 0],
    "start-chair": [D, [10.6, 0.35], 0],
    "front-desk": [D, [5.6, 2.6], 0],
    "desk-desk": [D, [3.4, 8.6], 180],
    "desk-copier": [D, [0.5, 5.6], 270],
    "desk-planter": [D, [11.5, 0.4], 0],
  },
  add: [
    ["mask-rack", "costume-rack", D, [2.4, 0.35], 0],
    ["witness-pigeon", "pigeon-cage", D, [9.6, 9.4], 180],
    ["float-trophy", "trophy-wall", D, [8.6, 0.35], 0],
  ],
  pictures: [
    floor(
      "d-streamers",
      "cs-streamers",
      D,
      [50, 62],
      ["After the parade", "Nobody will admit to owning a broom."],
      3,
      2.2,
    ),
    wall("d-float", "cs-led", D, "north", 2.3),
    wall("d-courant", "cs-courant", D, "north", 11.6, [
      "Last Saturday's Courant",
      "Dana Quill has circled one boot and written: whose?",
    ]),
    wall(
      "d-masks",
      "cs-masks",
      D,
      "west",
      6.5,
      undefined,
      1.4,
      1.1,
      on("tue", "wed", "thu", "fri"),
    ),
    wall("d-deadline", "cs-deadline", D, "south", 9, undefined, 1.4, 1.1, on("wed", "thu")),
  ],
};

const villainsIntern = {
  rooms: { desk: "gloom", bay: "dusk" },
  move: {
    hotline: [D, [2.4, 4.6], 270],
    "start-chair": [D, [1.5, 4.6], 270],
    "front-desk": [D, [9.6, 7], 0],
    "desk-desk": [D, [6.4, 2.6], 0],
    "desk-fountain": [D, [0.4, 2.2], 270],
    "desk-cabinet": [D, [0.45, 5.6], 270],
  },
  add: [
    ["gloom-ray", "shrink-ray", D, [6.4, 6.4], 0],
    ["gloom-crates", "crates", D, [8.2, 0.6], 0],
    ["gloom-crates-2", "crates", D, [9.5, 0.6], 0],
    ["gloom-fuses", "fuse-panel", D, [3.6, 0.2], 0],
  ],
  pictures: [
    floor(
      "d-toast",
      "cs-toast",
      D,
      [45, 40],
      ["The first morning", "The toaster ray, by itself. Robin says so, loudly."],
      2.4,
      1.8,
    ),
    wall("d-wanted", "cs-wanted", D, "north", 2),
    wall("d-welcome", "cs-welcome", D, "north", 8.6, undefined, 1.8, 1.15),
    wall("d-vote", "cs-vote", D, "south", 9, undefined, 1.4, 1.1, on("wed", "thu", "fri")),
  ],
};

export const LOOKS = {
  "gadget-monday": gadgetMonday,
  "secret-identities": secretIdentities,
  "villains-intern": villainsIntern,
};

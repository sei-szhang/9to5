// Topple & Co. is written by hand, not built. This gives its second and third weeks their own look
// (docs/world-designs/story/topple-and-co.md, "The look of each week"): the `scenarios` blocks of
// the finishes, furnishings and pictures, their finishes and their pictures. The first week is the
// files as they are. Running it again changes nothing.
//
//   node tools/worlds/topple-looks.mjs && node tools/worlds/topple-finish.mjs &&
//     npx prettier --write content/story/topple-and-co
import { readFileSync, writeFileSync } from "node:fs";
import { motifImages } from "./look-art.mjs";
import { makeStudio } from "./studio.mjs";

const DIR = "content/story/topple-and-co/";
const read = (file) => JSON.parse(readFileSync(DIR + file, "utf8"));
const write = (file, doc) => writeFileSync(DIR + file, `${JSON.stringify(doc, null, 2)}\n`);

const studio = makeStudio("papercraft");
const sheet = (title, draw) => studio.picture(240, 180, { title, bg: "#FBF3E2" }, draw);

const ART = [
  ["tc-ada", "letters", "Ada's letter", "#FBF3E2", "#3E6FA8"],
  ["tc-returns", "chart", "Boxes sent back", "#3E6FA8", "#C0503A"],
  ["tc-recall", "warning", "Recall: all hands", "#C0503A", "#3E6FA8", "RECALL"],
  ["tc-buttons", "rug", "Every button, laid out", "#3E6FA8", "#C0503A"],
  ["tc-shh", "banner", "Not a word to Winifred", "#C0503A", "#D9A21B", "SHHH!"],
  ["tc-plots", "list", "Six small plots", "#4E7D4A", "#C0503A"],
  ["tc-sixty", "rosette", "Sixty years of falling over", "#D9A21B", "#C0503A", "60"],
  ["tc-scraps", "confetti", "Decorations, in progress", "#C0503A", "#D9A21B"],
];
// Room colors of the later weeks: floor, wall.
const PRESETS = [
  ["recall-office", "Recall week: rain blue", "#6E8199", "#8FB3D9"],
  ["recall-hall", "Recall week: gray blue", "#8A93A0", "#C5D3E0"],
  ["party-office", "Party week: berry", "#9A4C6A", "#F6C1D4"],
  ["party-hall", "Party week: sage", "#8A9A6A", "#E4EFC8"],
];

const images = read("lib/image-bank.json");
for (const image of motifImages(sheet, ART))
  if (!images.images.some((i) => i.id === image.id)) images.images.push(image);
write("lib/image-bank.json", images);

const decoration = read("lib/decoration-bank.json");
for (const [id, label, floorColor, wallColor] of PRESETS) {
  const preset = { id, label, floorColor, wallColor };
  const at = decoration.presets.findIndex((p) => p.id === id);
  if (at < 0) decoration.presets.push(preset);
  else decoration.presets[at] = preset;
}
write("lib/decoration-bank.json", decoration);

const floorOf = (spaceId) => `${spaceId.slice(0, 2)}-floor`;
const room = (spaceId, presetId) => ({ floorId: floorOf(spaceId), spaceId, presetId });
const put = (id, furnishingId, at, yawDeg = 0, spaceId = "f1-desk") => ({
  id,
  furnishingId,
  floorId: floorOf(spaceId),
  spaceId,
  yawDeg,
  at,
});
const wall = (id, imageId, side, offsetM, popup, widthM = 1.5, heightM = 1.15) => ({
  id,
  imageId,
  floorId: "f1-floor",
  spaceId: "f1-desk",
  on: "wall",
  side,
  offsetM,
  bottomM: 1,
  widthM,
  heightM,
  ...(popup && { popup: { title: popup[0], text: popup[1] } }),
});
const ground = (id, imageId, at, widthM, heightM, popup) => ({
  id,
  imageId,
  floorId: "f1-floor",
  spaceId: "f1-desk",
  on: "floor",
  at,
  yawDeg: 0,
  widthM,
  heightM,
  ...(popup && { popup: { title: popup[0], text: popup[1] } }),
});

const placements = read("cfg/furnishings.json");
const base = (id) => {
  const found = placements.placements.find((p) => p.id === id);
  if (!found) throw new Error(`no placement ${id}`);
  return found;
};
const move = (id, at, yawDeg = base(id).yawDeg) => ({ ...base(id), at, yawDeg });

const LOOKS = {
  // The launched penguin is back, and so are the boxes.
  "return-to-sender": {
    rooms: [
      room("f1-desk", "recall-office"),
      room("f1-lobby", "recall-hall"),
      room("f1-corridor-north", "recall-hall"),
    ],
    placements: [
      move("your-desk", [1.7, 2.4], 90),
      move("f1-desk-toy-shelf-1", [6.6, 2], 90),
      move("f1-desk-guest-chair-1", [3.4, 4.4], 180),
      move("f1-desk-wall-cabinet-1", [1.6, 0.4], 0),
      move("f1-desk-plant-1", [0.5, 4.5], 0),
      put("return-penguin", "wobbert", [4.6, 2.4], 270),
      put("return-crates", "toy-crates", [4.6, 0.5]),
      put("return-shelf", "parcel-shelf", [1.8, 4.6], 180),
    ],
    pictures: [
      ground("desk-rug", "tc-buttons", [3.4, 2.8], 2.2, 1.7, [
        "Every button",
        "Laid out by size on the office floor. Two of them do not match.",
      ]),
      wall("desk-letter", "tc-ada", "north", 3, [
        "From Ada, aged five",
        "“Wobbert is lying down again. I think he is tired. His button is in my sock.”",
      ]),
      wall("desk-returns", "tc-returns", "west", 2.5),
      wall("desk-recall", "tc-recall", "east", 4, undefined, 1.4, 1.1),
    ],
  },
  // The office is the party's secret storeroom.
  "secret-send-off": {
    rooms: [
      room("f1-desk", "party-office"),
      room("f1-lobby", "party-hall"),
      room("f1-corridor-north", "party-hall"),
    ],
    placements: [
      move("your-desk", [5, 2.6], 270),
      move("f1-desk-toy-shelf-1", [2.4, 4.5], 180),
      move("f1-desk-wall-cabinet-1", [0.45, 3.6], 270),
      move("f1-desk-guest-chair-1", [0.5, 2.2], 270),
      put("party-cake", "cake-table", [1.7, 1.4]),
      put("party-penguin", "wobbert", [3.5, 0.6]),
      put("party-bunting", "bunting", [1.8, 0.15]),
      put("party-bunting-2", "bunting", [5.2, 0.15]),
    ],
    pictures: [
      ground("desk-rug", "tc-scraps", [3, 3], 2.6, 2, [
        "Decorations",
        "Nobody sweeps. Winifred does not come down here before Friday. Probably.",
      ]),
      wall("desk-shh", "tc-shh", "west", 1.4, undefined, 1.8, 1.15),
      wall("desk-sixty", "tc-sixty", "south", 4.2),
      wall("desk-portrait", "winifred-1962", "east", 2, [
        "Borrowed from the lobby",
        "For the slideshow. A card on the frame says “BACK BY FRIDAY”.",
      ]),
      wall("desk-plots", "tc-plots", "north", 1.8, undefined, 1.4, 1.1),
    ],
  },
};

const block = (doc, key) => {
  doc.scenarios = Object.fromEntries(
    Object.entries(LOOKS).map(([sid, look]) => [
      sid,
      { [key]: look[key === "roomOverrides" ? "rooms" : key] },
    ]),
  );
  return doc;
};
write("cfg/building-finishes.json", block(read("cfg/building-finishes.json"), "roomOverrides"));
write("cfg/furnishings.json", block(placements, "placements"));
write("cfg/pictures.json", block(read("cfg/pictures.json"), "pictures"));
console.log("Topple & Co.: looks written");

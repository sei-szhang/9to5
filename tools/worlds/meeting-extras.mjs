// Meeting pictures (SCR-2460) of the worlds that are written by hand, not built: each is put in its
// world's image bank and named by its schedule bank. Running it again changes nothing.
//
//   node tools/worlds/meeting-extras.mjs && npx prettier --write content
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { figure, meetingPicture } from "./meeting-art.mjs";
import { makeStudio } from "./studio.mjs";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const write = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

const WHITE = "#fffdf6";
const INK = "#2a2630";

/** A board with a chart, and a window. */
function officeRoom(a, accent) {
  a.rect(16, 12, 104, 60, "#8a8f98");
  a.rect(20, 16, 96, 52, WHITE);
  a.line(
    [
      [30, 58],
      [48, 46],
      [66, 50],
      [84, 32],
      [104, 24],
    ],
    accent,
    3,
  );
  a.rect(146, 12, 76, 62, "#8a5a34");
  a.rect(150, 16, 68, 54, "#bfe0f2");
  a.rect(182, 16, 4, 54, "#8a5a34");
}

/** Shelves of toys round Topple's table. */
function toyRoom(a) {
  for (const y of [34, 66]) a.rect(10, y, 220, 5, "#8a5a34");
  for (const [x, c] of [
    [18, "#c8452f"],
    [38, "#2f4b7c"],
    [58, "#e9c13b"],
    [150, "#3c9c98"],
    [172, "#c8452f"],
  ])
    a.rect(x, 20, 15, 14, c);
  // The toy that falls over.
  a.oval(116, 22, 12, 13, "#e07a5f");
  a.dot(116, 9, 7, "#f1c9a5");
  a.oval(204, 57, 10, 9, "#8a6b4a");
  a.dot(198, 48, 3, "#8a6b4a");
  a.dot(210, 48, 3, "#8a6b4a");
  for (let x = 20; x < 100; x += 18)
    a.poly(
      [
        [x, 65],
        [x + 8, 50],
        [x + 16, 65],
      ],
      "#2f6b4f",
    );
}

/** Papers and cups on a table. */
function papers(a) {
  a.rect(96, 128, 48, 18, WHITE);
  for (const y of [133, 138])
    a.line(
      [
        [102, y],
        [136, y],
      ],
      "#8c8a84",
      2,
    );
  for (const x of [46, 182]) a.rect(x, 130, 12, 12, WHITE);
  a.line(
    [
      [154, 144],
      [172, 134],
    ],
    INK,
    2,
  );
}

const WORLDS = [
  {
    dir: "content/story/topple-and-co",
    style: "papercraft",
    cast: ["nell", "bea", "winifred", "otto", "ines", "marcus"],
    label: "The toy makers' table",
    bg: "#f3e6cf",
    room: toyRoom,
    table: "#b98252",
  },
  {
    dir: "content/tutorial/tutorial-meetings",
    style: "sketch",
    label: "The table in the meeting room",
    bg: "#eef1f4",
    room: (a) => officeRoom(a, "#2456c5"),
    table: "#b98252",
  },
  {
    dir: "content/tutorial/full-world-test",
    style: "storybook",
    label: "The table in the review room",
    bg: "#f4efe4",
    room: (a) => officeRoom(a, "#2e9e5b"),
    table: "#6b7f99",
  },
];

for (const w of WORLDS) {
  const people = read(`${w.dir}/lib/people-bank.json`).people;
  const meeting = read(`${w.dir}/lib/schedule-bank.json`);
  const cast = (w.cast ?? people.slice(0, 5).map((p) => p.id)).map((id) => {
    const found = people.find((p) => p.id === id || p.id.startsWith(`${id}-`));
    if (!found) throw new Error(`${w.dir}: nobody called ${id}`);
    return figure(found.person);
  });
  const svg = meetingPicture(makeStudio(w.style), {
    bg: w.bg,
    room: w.room,
    cast,
    table: w.table,
    things: papers,
  }).replace("<svg ", "<svg data-finish='lifelike' ");

  const bankPath = `${w.dir}/lib/image-bank.json`;
  const bank = existsSync(bankPath)
    ? read(bankPath)
    : {
        format: "9to5-image-bank",
        version: 1,
        simplename: "Images",
        id: `${meeting.id.replace(/-schedule-bank$/, "")}-image-bank`,
        images: [],
      };
  const image = { id: "meeting-room", label: w.label, svg };
  bank.images = [...bank.images.filter((i) => i.id !== image.id), image];
  write(bankPath, bank);

  const { format, version, simplename, id, ...rest } = meeting;
  write(`${w.dir}/lib/schedule-bank.json`, {
    format,
    version,
    simplename,
    id,
    meetingImageId: image.id,
    ...rest,
  });
  console.log(`${w.dir}: meeting picture written`);
}

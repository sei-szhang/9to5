// The pictures of Two Names on the Door, in a loose pencil hand with a light wash.
import { cloud, cup, house, pane, paper, person, sun, table, tree } from "../props.mjs";
import { meetingPicture, figure } from "../meeting-art.mjs";
import { PEOPLE } from "./people.mjs";
import { makeStudio } from "../studio.mjs";
import { lookImages } from "./looks-art.mjs";

const INK = "#2B2F38";
const RUST = "#B4533A";
const MOSS = "#6F7F5A";
const BLUE = "#4C6FA8";
const WOOD = "#B98252";
const GOLD = "#C9A24B";
const CREAM = "#F3E6C4";

const S = makeStudio("sketch");

/** A napkin with a first sketch on it, coffee ring and all. */
const napkin = (title, draw) =>
  S.picture(200, 200, { frame: "card" }, (a) => {
    a.line(
      [
        [140, 44],
        [152, 38],
        [166, 42],
        [170, 56],
        [162, 68],
        [148, 68],
        [139, 58],
        [140, 44],
      ],
      "#c9a06a",
      2,
    );
    draw(a);
    a.text(100, 158, title, 14, INK);
  });

const DOODLES = {
  "bus-shelter": [
    "a shelter for bus 9",
    (a) => {
      a.poly(
        [
          [38, 72],
          [100, 46],
          [164, 72],
          [156, 80],
          [46, 80],
        ],
        RUST,
      );
      a.rect(52, 80, 6, 58, INK);
      a.rect(146, 80, 6, 58, INK);
      a.rect(62, 84, 80, 34, "#bfe0f2");
      person(a, 80, 138, 0.5, { shirt: MOSS });
      a.rect(98, 116, 44, 6, WOOD);
      a.line(
        [
          [104, 122],
          [104, 138],
        ],
        INK,
        3,
      );
      a.line(
        [
          [136, 122],
          [136, 138],
        ],
        INK,
        3,
      );
      a.dot(170, 96, 11, GOLD);
      a.text(170, 101, "9", 14, INK);
      a.line(
        [
          [170, 107],
          [170, 138],
        ],
        INK,
        3,
      );
      a.line(
        [
          [32, 138],
          [176, 138],
        ],
        INK,
        2,
      );
    },
  ],
  "bakery-counter": [
    "counter, both sides",
    (a) => {
      a.rect(42, 52, 116, 14, RUST);
      for (let x = 46; x < 154; x += 18)
        a.poly(
          [
            [x, 66],
            [x + 12, 66],
            [x + 6, 76],
          ],
          CREAM,
        );
      person(a, 74, 124, 0.55, { hat: "chef", shirt: "#ffffff" });
      person(a, 134, 126, 0.55, { shirt: BLUE, style: "bun" });
      a.rect(40, 106, 120, 36, WOOD);
      for (const x of [62, 92, 122]) {
        a.oval(x, 101, 13, 8, "#d8913f");
        a.line(
          [
            [x - 6, 98],
            [x - 2, 104],
          ],
          "#8a5a34",
          1.5,
        );
        a.line(
          [
            [x + 2, 97],
            [x + 6, 103],
          ],
          "#8a5a34",
          1.5,
        );
      }
    },
  ],
  "bat-house": [
    "bat house, two doors",
    (a) => {
      a.dot(150, 60, 14, "#f0d57a");
      a.rect(98, 60, 12, 86, "#7a5236");
      a.poly(
        [
          [66, 72],
          [96, 46],
          [126, 72],
        ],
        RUST,
      );
      a.rect(74, 72, 44, 56, WOOD);
      a.oval(86, 112, 5, 9, INK);
      a.oval(106, 112, 5, 9, INK);
      a.line(
        [
          [80, 88],
          [112, 88],
        ],
        INK,
        2,
      );
      for (const [x, y, k] of [
        [46, 66, 1],
        [52, 104, 0.8],
        [154, 100, 0.9],
      ])
        a.poly(
          [
            [x, y],
            [x - 16 * k, y - 8 * k],
            [x - 12 * k, y + 2 * k],
            [x - 5 * k, y],
            [x, y + 8 * k],
            [x + 5 * k, y],
            [x + 12 * k, y + 2 * k],
            [x + 16 * k, y - 8 * k],
          ],
          "#55506a",
        );
    },
  ],
  "school-steps": [
    "steps up, ramp too",
    (a) => {
      a.rect(112, 46, 58, 40, CREAM);
      a.poly(
        [
          [106, 48],
          [141, 28],
          [176, 48],
        ],
        RUST,
      );
      a.rect(134, 62, 14, 24, BLUE);
      a.poly(
        [
          [36, 142],
          [36, 128],
          [60, 128],
          [60, 114],
          [84, 114],
          [84, 100],
          [108, 100],
          [108, 86],
          [170, 86],
          [170, 142],
        ],
        "#cfc6b2",
      );
      a.line(
        [
          [34, 118],
          [104, 76],
        ],
        INK,
        3,
      );
      person(a, 72, 114, 0.45, { shirt: RUST, arms: "wave" });
      person(a, 128, 86, 0.4, { shirt: MOSS });
    },
  ],
  "chapel-roof": [
    "new roof, same bell",
    (a) => {
      cloud(a, 46, 52, 0.6, "#dfe8ee");
      a.rect(62, 92, 76, 50, CREAM);
      a.poly(
        [
          [52, 94],
          [100, 58],
          [148, 94],
        ],
        RUST,
      );
      a.rect(88, 44, 24, 24, CREAM);
      a.poly(
        [
          [84, 46],
          [100, 28],
          [116, 46],
        ],
        MOSS,
      );
      a.dot(100, 58, 6, GOLD);
      a.blob(
        [
          [90, 142],
          [90, 118],
          [100, 108],
          [110, 118],
          [110, 142],
        ],
        WOOD,
      );
      for (const x of [72, 120]) a.rect(x, 106, 9, 18, BLUE);
      a.line(
        [
          [140, 142],
          [158, 84],
        ],
        INK,
        2.5,
      );
      a.line(
        [
          [152, 142],
          [170, 84],
        ],
        INK,
        2.5,
      );
      for (let k = 1; k < 5; k += 1)
        a.line(
          [
            [140 + k * 3.6, 142 - k * 11.6],
            [152 + k * 3.6, 142 - k * 11.6],
          ],
          INK,
          2,
        );
    },
  ],
  "leaking-pool": [
    "the pool. the leak.",
    (a) => {
      a.poly(
        [
          [34, 70],
          [164, 70],
          [152, 124],
          [46, 124],
        ],
        "#d6d2c4",
      );
      a.blob(
        [
          [46, 84],
          [70, 78],
          [98, 86],
          [128, 78],
          [152, 84],
          [146, 116],
          [52, 116],
        ],
        "#8fc3de",
      );
      a.curve(
        [
          [60, 96],
          [72, 90],
          [84, 98],
          [96, 92],
          [110, 100],
          [124, 92],
          [138, 96],
        ],
        BLUE,
        2,
      );
      person(a, 66, 104, 0.3, { shirt: RUST, arms: "up" });
      a.line(
        [
          [150, 76],
          [150, 56],
          [162, 56],
          [162, 80],
        ],
        INK,
        3,
      );
      for (const [x, y, r] of [
        [122, 132, 5],
        [128, 144, 4],
        [136, 136, 3],
      ])
        a.dot(x, y, r, BLUE);
      a.oval(128, 146, 26, 4, "#8fc3de");
    },
  ],
  "shared-bench": [
    "one bench, two names",
    (a) => {
      tree(a, 52, 134, 1.3, MOSS);
      sun(a, 156, 50, 10, GOLD);
      person(a, 88, 134, 0.62, { shirt: RUST, arms: "out" });
      person(a, 130, 134, 0.62, { shirt: MOSS, style: "bun", glasses: true });
      a.rect(64, 106, 92, 8, WOOD);
      a.rect(64, 92, 92, 7, WOOD);
      for (const x of [72, 146])
        a.line(
          [
            [x, 92],
            [x, 138],
          ],
          INK,
          4,
        );
    },
  ],
  "first-handshake": [
    "deal?",
    (a) => {
      a.blob(
        [
          [24, 92],
          [56, 76],
          [72, 96],
          [40, 118],
          [22, 114],
        ],
        RUST,
      );
      a.blob(
        [
          [176, 92],
          [144, 76],
          [128, 96],
          [160, 118],
          [178, 114],
        ],
        MOSS,
      );
      a.blob(
        [
          [56, 78],
          [92, 70],
          [118, 92],
          [126, 108],
          [108, 120],
          [74, 100],
        ],
        "#dfa97c",
      );
      a.blob(
        [
          [144, 78],
          [112, 74],
          [82, 96],
          [78, 112],
          [96, 122],
          [128, 100],
        ],
        "#b97c52",
      );
      for (const x of [88, 99, 110])
        a.line(
          [
            [x, 110],
            [x + 6, 122],
          ],
          INK,
          2,
        );
      for (const [x, y] of [
        [100, 46],
        [70, 52],
        [130, 52],
      ])
        a.line(
          [
            [x, y],
            [100 + (x - 100) * 0.7, y + 14],
          ],
          GOLD,
          3,
        );
    },
  ],
};

/** A framed sheet on the wall. */
const sheet = (title, draw, w = 240, h = 180) => S.picture(w, h, { title }, draw);

/** The office door with both names on it. */
const door = (a) => {
  a.rect(62, 24, 116, 188, "#8a6a48");
  a.rect(70, 32, 100, 180, WOOD);
  for (const y of [142, 176]) a.rect(84, y, 72, 26, "#a87344");
  a.rect(92, 44, 56, 10, "#bfe0f2");
  a.rect(80, 62, 80, 26, RUST);
  a.rect(80, 94, 80, 26, MOSS);
  a.text(120, 81, "LARKIN", 17, "#FBF7EC", { bold: true });
  a.text(120, 113, "ODUNSI", 17, "#FBF7EC", { bold: true });
  a.dot(158, 132, 6, GOLD);
  a.line(
    [
      [46, 212],
      [196, 212],
    ],
    INK,
    4,
  );
};

const seat = (id, extra) => figure(PEOPLE.find((p) => p.id === id).person, extra);

export const IMAGES = [
  {
    id: "logo",
    label: "Two names on one door",
    svg: S.picture(240, 240, { frame: "full" }, (a) => {
      door(a);
      person(a, 36, 212, 0.95, { shirt: RUST, arms: "wave" });
      person(a, 204, 212, 0.95, { shirt: MOSS, style: "bun", glasses: true });
    }),
  },
  {
    id: "logo-mark",
    label: "The door, no background",
    svg: S.picture(240, 240, { frame: "bare" }, door),
  },
  ...Object.entries(DOODLES).map(([id, [title, draw]]) => ({
    id,
    label: `A first sketch: ${id.replace("-", " ")}`,
    svg: napkin(title, draw),
  })),
  {
    id: "nameplates",
    label: "Two nameplates in a drawer",
    svg: sheet("Drawer, second shelf", (a) => {
      a.poly(
        [
          [18, 26],
          [222, 26],
          [210, 144],
          [30, 144],
        ],
        "#a87344",
      );
      a.poly(
        [
          [32, 36],
          [208, 36],
          [200, 134],
          [40, 134],
        ],
        "#7a5236",
      );
      for (const [y, s] of [
        [48, "OD·LAR·UNSI·KIN"],
        [92, "AND?"],
      ]) {
        a.rect(48, y, 144, 30, GOLD);
        a.dot(56, y + 15, 3, INK);
        a.dot(184, y + 15, 3, INK);
        a.text(120, y + 21, s, 15, INK, { bold: true });
      }
      a.line(
        [
          [58, 130],
          [96, 126],
        ],
        "#c9c2b0",
        5,
      );
      a.dot(176, 128, 8, RUST);
      a.line(
        [
          [140, 130],
          [160, 126],
          [152, 134],
        ],
        INK,
        2,
      );
    }),
  },
  {
    id: "students",
    label: "Two students at one desk",
    svg: sheet("Year two, one desk", (a) => {
      pane(a, 92, 24, 56, 42);
      a.rect(22, 30, 46, 6, WOOD);
      for (const [x, c] of [
        [26, RUST],
        [36, BLUE],
        [46, MOSS],
        [56, GOLD],
      ])
        a.rect(x, 14, 8, 16, c);
      person(a, 68, 138, 0.95, { shirt: RUST, arms: "out" });
      person(a, 172, 138, 0.95, {
        shirt: MOSS,
        glasses: true,
        style: "long",
        hair: "#2b1d16",
        skin: "#a86f4a",
      });
      table(a, 30, 114, 180, WOOD, 28);
      paper(a, 94, 92, 52, 20, "#fffdf4", 2);
      // Odunsi's half, squared off with tape; Larkin's napkins cross it.
      a.line(
        [
          [122, 106],
          [122, 88],
          [206, 88],
          [206, 106],
          [122, 106],
        ],
        BLUE,
        2,
      );
      for (const [x, y] of [
        [84, 100],
        [112, 98],
        [134, 101],
      ])
        a.poly(
          [
            [x, y],
            [x + 14, y - 5],
            [x + 19, y + 8],
            [x + 5, y + 12],
          ],
          "#fffdf4",
        );
      cup(a, 190, 108, 0.6, BLUE);
      a.line(
        [
          [58, 108],
          [80, 98],
        ],
        GOLD,
        3,
      );
    }),
  },
  {
    id: "merger-chart",
    label: "A chart of the last two mergers",
    svg: sheet("Days until one kettle", (a) => {
      paper(a, 18, 18, 204, 126, "#fffdf4");
      for (let y = 44; y < 130; y += 22)
        a.line(
          [
            [36, y],
            [214, y],
          ],
          "#d6d2c4",
          1,
        );
      a.line(
        [
          [36, 26],
          [36, 132],
          [214, 132],
        ],
        INK,
        2.5,
      );
      a.rect(52, 50, 36, 82, BLUE);
      a.rect(108, 104, 36, 28, MOSS);
      a.text(70, 44, "41", 14, INK, { bold: true });
      a.text(126, 98, "12", 14, INK, { bold: true });
      a.text(184, 50, "3rd: ?", 14, RUST, { bold: true });
      a.blob(
        [
          [164, 132],
          [166, 96],
          [180, 84],
          [196, 96],
          [198, 132],
        ],
        "#c9c2b0",
      );
      a.line(
        [
          [196, 104],
          [210, 90],
        ],
        INK,
        4,
      );
      a.curve(
        [
          [174, 80],
          [170, 70],
          [178, 62],
        ],
        "#9a948a",
        2,
      );
      a.dot(52, 22, 5, RUST);
    }),
  },
  {
    id: "larkin-wall",
    label: "Larkin's wall of ideas",
    svg: sheet("IDEAS (do not wipe)", (a) => {
      a.rect(16, 16, 208, 130, "#ffffff");
      const notes = [
        [26, 24, "#F2D36B"],
        [80, 36, "#E99B8A"],
        [138, 22, "#A9C58F"],
        [176, 62, "#9fc4e0"],
        [34, 92, "#A9C58F"],
        [128, 96, "#F2D36B"],
      ];
      for (const [x, y, c] of notes) {
        a.poly(
          [
            [x, y],
            [x + 40, y - 2],
            [x + 42, y + 36],
            [x + 2, y + 38],
          ],
          c,
        );
        a.line(
          [
            [x + 8, y + 12],
            [x + 32, y + 10],
          ],
          INK,
          1.5,
        );
        a.line(
          [
            [x + 8, y + 22],
            [x + 28, y + 21],
          ],
          INK,
          1.5,
        );
      }
      a.curve(
        [
          [50, 62],
          [70, 90],
          [112, 78],
          [130, 62],
          [160, 82],
          [196, 40],
        ],
        RUST,
        3,
      );
      a.line(
        [
          [184, 42],
          [196, 40],
          [194, 52],
        ],
        RUST,
        3,
      );
      // A light bulb, the best idea of all.
      a.dot(100, 114, 15, "#ffe27a");
      a.rect(94, 127, 12, 10, "#9a948a");
      for (const [x, y] of [
        [78, 110],
        [84, 94],
        [100, 90],
        [118, 96],
        [122, 114],
      ])
        a.line(
          [
            [x, y],
            [100 + (x - 100) * 0.82, 114 + (y - 114) * 0.82],
          ],
          GOLD,
          2.5,
        );
      a.rect(172, 128, 36, 10, BLUE);
    }),
  },
  {
    id: "odunsi-process",
    label: "Odunsi's process chart",
    svg: sheet("Process, rev. 14", (a) => {
      paper(a, 16, 16, 208, 130, "#eef4fa");
      for (let x = 36; x < 220; x += 22)
        a.line(
          [
            [x, 18],
            [x, 144],
          ],
          "#cfdde8",
          1,
        );
      for (const [x, y, c] of [
        [28, 34, CREAM],
        [94, 34, "#c9dcc0"],
        [160, 34, "#f0c9bd"],
        [94, 102, "#cbd8ee"],
      ]) {
        a.rect(x, y, 52, 28, c);
        a.line(
          [
            [x + 10, y + 10],
            [x + 40, y + 10],
          ],
          INK,
          1.5,
        );
        a.curve(
          [
            [x + 12, y + 22],
            [x + 18, y + 16],
            [x + 24, y + 23],
            [x + 30, y + 17],
            [x + 42, y + 20],
          ],
          BLUE,
          1.5,
        );
      }
      const arrow = (pts) => {
        a.line(pts, INK, 2);
        const [px, py] = pts.at(-2);
        const [x, y] = pts.at(-1);
        const t = Math.atan2(y - py, x - px);
        a.poly(
          [
            [x, y],
            [x - 8 * Math.cos(t - 0.5), y - 8 * Math.sin(t - 0.5)],
            [x - 8 * Math.cos(t + 0.5), y - 8 * Math.sin(t + 0.5)],
          ],
          INK,
          { flat: true },
        );
      };
      arrow([
        [80, 48],
        [93, 48],
      ]);
      arrow([
        [146, 48],
        [159, 48],
      ]);
      arrow([
        [186, 62],
        [186, 116],
        [148, 116],
      ]);
      arrow([
        [94, 116],
        [54, 116],
        [54, 64],
      ]);
      a.poly(
        [
          [120, 68],
          [136, 82],
          [120, 96],
          [104, 82],
        ],
        "#ffe27a",
      );
      a.text(120, 87, "?", 14, INK, { bold: true });
      a.line(
        [
          [196, 136],
          [214, 118],
        ],
        RUST,
        5,
      );
    }),
  },
  {
    id: "lunch-rota",
    label: "A lunch rota with crumbs",
    svg: sheet("Who cooks: all of us", (a) => {
      paper(a, 20, 18, 132, 124, "#fffdf4");
      for (const y of [48, 80, 112])
        a.line(
          [
            [26, y],
            [146, y],
          ],
          "#9a9a9a",
          1.5,
        );
      a.line(
        [
          [72, 24],
          [72, 136],
        ],
        "#9a9a9a",
        1.5,
      );
      [
        ["Mon", "soup", 40],
        ["Wed", "rice", 72],
        ["Fri", "??", 104],
      ].forEach(([day, food, y]) => {
        a.text(48, y, day, 15, INK, { bold: true });
        a.text(110, y, food, 15, RUST);
      });
      // The pot, steaming, and what fell off the spoon.
      a.curve(
        [
          [180, 58],
          [174, 46],
          [184, 38],
          [178, 26],
        ],
        "#9a948a",
        2,
      );
      a.curve(
        [
          [200, 60],
          [194, 50],
          [204, 40],
          [198, 30],
        ],
        "#9a948a",
        2,
      );
      a.poly(
        [
          [164, 72],
          [216, 72],
          [208, 118],
          [172, 118],
        ],
        BLUE,
      );
      a.oval(190, 72, 27, 7, "#e0a14a");
      a.line(
        [
          [196, 72],
          [220, 46],
        ],
        WOOD,
        6,
      );
      a.curve(
        [
          [164, 80],
          [154, 84],
          [164, 96],
        ],
        BLUE,
        4,
      );
      a.curve(
        [
          [216, 80],
          [224, 84],
          [214, 96],
        ],
        BLUE,
        4,
      );
      for (const [x, y] of [
        [160, 130],
        [172, 138],
        [200, 128],
        [214, 136],
        [120, 134],
        [34, 130],
      ])
        a.dot(x, y, 3, "#c8964f");
    }),
  },
  {
    id: "jar-guide",
    label: "A guide to labeling jars",
    svg: sheet("How to label a jar", (a) => {
      a.rect(16, 126, 108, 8, WOOD);
      for (const [x, fill, lid] of [
        [24, "#d8913f", BLUE],
        [62, "#8E3F5C", RUST],
      ]) {
        a.blob(
          [
            [x, 70],
            [x + 4, 62],
            [x + 28, 62],
            [x + 32, 70],
            [x + 32, 124],
            [x, 124],
          ],
          "#dcebf2",
        );
        a.rect(x + 3, 92, 26, 30, fill);
        a.rect(x, 50, 32, 12, lid);
        a.rect(x + 5, 76, 22, 18, "#ffffff");
        a.line(
          [
            [x + 9, 82],
            [x + 23, 82],
          ],
          INK,
          1.2,
        );
        a.line(
          [
            [x + 9, 88],
            [x + 19, 88],
          ],
          INK,
          1.2,
        );
      }
      [
        ["1. Name", 52],
        ["2. Date", 82],
        ["3. Owner", 112],
      ].forEach(([s, y]) => {
        a.text(188, y, s, 16, INK, { bold: true });
        a.line(
          [
            [132, y - 6],
            [142, y + 2],
            [152, y - 14],
          ],
          MOSS,
          3,
        );
      });
    }),
  },
  {
    id: "town-model",
    label: "A plan of Quillmere",
    svg: sheet("Quillmere, 1:1000", (a) => {
      a.rect(14, 14, 212, 132, "#cfe0b8");
      a.blob(
        [
          [14, 108],
          [70, 92],
          [130, 112],
          [190, 92],
          [226, 98],
          [226, 122],
          [180, 116],
          [128, 138],
          [70, 116],
          [14, 130],
        ],
        "#8fc3de",
      );
      a.line(
        [
          [14, 76],
          [226, 62],
        ],
        "#efe6cc",
        9,
      );
      a.line(
        [
          [92, 16],
          [108, 146],
        ],
        "#efe6cc",
        8,
      );
      house(a, 46, 62, 0.62);
      house(a, 184, 52, 0.55, { roof: BLUE });
      house(a, 206, 92, 0.5, { roof: MOSS });
      a.rect(120, 30, 42, 28, RUST);
      a.text(141, 76, "site", 15, INK, { bold: true });
      for (const [x, y] of [
        [74, 40],
        [30, 92],
        [64, 142],
        [190, 142],
        [210, 128],
        [80, 62],
      ])
        tree(a, x, y, 0.4, MOSS);
      a.line(
        [
          [206, 34],
          [206, 18],
        ],
        INK,
        2,
      );
      a.poly(
        [
          [206, 14],
          [201, 24],
          [211, 24],
        ],
        INK,
      );
    }),
  },
  {
    id: "meeting-room",
    label: "The meeting table at Two Names",
    svg: meetingPicture(S, {
      cast: [
        seat("larkin"),
        seat("juniper"),
        seat("ambrose"),
        seat("odunsi", { glasses: true }),
        seat("ren"),
        seat("sade"),
      ],
      bg: CREAM,
      room: (a) => {
        a.rect(14, 12, 74, 56, WOOD);
        a.rect(19, 17, 64, 46, "#CFE0EA");
        a.rect(49, 17, 4, 46, WOOD);
        for (const [x, y, w, h] of [
          [24, 46, 14, 17],
          [40, 38, 9, 25],
          [56, 44, 12, 19],
          [70, 34, 11, 29],
        ])
          a.rect(x, y, w, h, BLUE);
        for (const [x, y, c] of [
          [100, 16, RUST],
          [136, 24, MOSS],
          [172, 14, BLUE],
        ]) {
          a.rect(x, y, 30, 36, "#FFFDF6");
          a.line(
            [
              [x + 6, y + 27],
              [x + 6, y + 15],
              [x + 15, y + 8],
              [x + 24, y + 15],
              [x + 24, y + 27],
              [x + 6, y + 27],
            ],
            c,
            2,
          );
          a.dot(x + 15, y + 4, 2, c);
        }
        a.line(
          [
            [208, 0],
            [208, 28],
          ],
          INK,
          2,
        );
        a.poly(
          [
            [196, 40],
            [202, 28],
            [214, 28],
            [220, 40],
          ],
          GOLD,
        );
      },
      table: WOOD,
      things: (a) => {
        a.rect(86, 126, 68, 20, "#FFFDF6");
        for (const [x, w, h] of [
          [94, 14, 12],
          [112, 12, 18],
          [128, 18, 9],
        ]) {
          a.rect(x, 140 - h, w, h, CREAM);
          a.poly(
            [
              [x - 1, 140 - h],
              [x + w / 2, 132 - h],
              [x + w + 1, 140 - h],
            ],
            RUST,
          );
        }
        a.dot(148, 134, 6, MOSS);
        a.line(
          [
            [38, 140],
            [62, 130],
          ],
          GOLD,
          3,
        );
        a.rect(178, 130, 26, 14, "#CFE0EA");
      },
    }),
  },
  ...lookImages(sheet),
];

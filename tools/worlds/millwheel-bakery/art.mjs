// The pictures of The Millwheel Bakery, painted like a picture book.
import { cat, cloud, house, paper, person, sun, tree } from "../props.mjs";
import { meetingPicture, figure } from "../meeting-art.mjs";
import { PEOPLE } from "./people.mjs";
import { makeStudio } from "../studio.mjs";
import { motifImages } from "../look-art.mjs";
import { LOOK_ART } from "./looks.mjs";

const INK = "#4A3426";
const PAPER = "#FDF4E0";
const BERRY = "#8E3F5C";
const LEAF = "#6E9A57";
const SKY = "#BFDCEB";
const CRUST = "#D8913F";
const SLATE = "#3A4550";
const WOOD = "#8A5A34";
const BRICK = "#C9724F";
const WHITE = "#FFFDF6";
const GOLD = "#E9C13B";

const S = makeStudio("storybook");

const sheet = (title, draw, { w = 240, h = 180, bg = PAPER } = {}) =>
  S.picture(w, h, { title, bg }, draw);

const mill = (a, turn = 0) => {
  a.poly(
    [
      [78, 190],
      [92, 90],
      [148, 90],
      [162, 190],
    ],
    BRICK,
  );
  for (let y = 104; y < 186; y += 16)
    a.line(
      [
        [92 - (y - 90) * 0.1, y],
        [148 + (y - 90) * 0.1, y],
      ],
      "#a85a3c",
      1.5,
    );
  a.poly(
    [
      [86, 92],
      [120, 54],
      [154, 92],
    ],
    SLATE,
  );
  a.blob(
    [
      [108, 190],
      [108, 162],
      [120, 150],
      [132, 162],
      [132, 190],
    ],
    WOOD,
  );
  a.dot(120, 124, 9, "#ffe9a0");
  for (let i = 0; i < 4; i += 1) {
    const t = Math.PI / 4 + (i * Math.PI) / 2 + turn;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const p = (r, o) => [120 + c * r - s * o, 80 + s * r + c * o];
    a.line([p(0, 0), p(78, 0)], INK, 4);
    a.poly([p(22, 2), p(76, 2), p(76, 20), p(22, 16)], "#f4e3bc");
    for (const r of [34, 48, 62]) a.line([p(r, 3), p(r, 18)], WOOD, 1.2);
  }
  a.dot(120, 80, 9, CRUST);
};

const loaf = (a, x, y, s = 1, color = CRUST) => {
  a.blob(
    [
      [x - 30 * s, y],
      [x - 28 * s, y - 22 * s],
      [x, y - 32 * s],
      [x + 28 * s, y - 22 * s],
      [x + 30 * s, y],
    ],
    color,
  );
  for (const k of [-14, 0, 14])
    a.line(
      [
        [x + k * s - 4 * s, y - 24 * s],
        [x + k * s + 4 * s, y - 14 * s],
      ],
      PAPER,
      2.5,
    );
};

const goose = (a, x, y, s = 1) => {
  const p = (pts) => pts.map(([px, py]) => [x + px * s, y + py * s]);
  a.line(
    p([
      [-6, 18],
      [-10, 34],
      [-18, 35],
    ]),
    CRUST,
    3,
  );
  a.line(
    p([
      [12, 18],
      [12, 34],
      [4, 36],
    ]),
    CRUST,
    3,
  );
  a.blob(
    p([
      [-38, -2],
      [-20, -6],
      [2, -10],
      [6, -42],
      [18, -52],
      [30, -46],
      [28, -36],
      [20, -34],
      [24, -4],
      [28, 8],
      [14, 22],
      [-14, 22],
      [-30, 12],
    ]),
    WHITE,
  );
  a.blob(
    p([
      [-24, 2],
      [0, -2],
      [12, 8],
      [-6, 14],
    ]),
    "#dfe6ea",
  );
  a.poly(
    p([
      [28, -45],
      [46, -40],
      [28, -35],
    ]),
    CRUST,
  );
  a.dot(x + 20 * s, y - 43 * s, 2.5 * s, INK, { flat: true });
};

/** A slip from the margin of the recipe book. */
const slip = (title, draw) =>
  S.picture(200, 200, { frame: "card", bg: "#F4E3BC" }, (a) => {
    a.line(
      [
        [40, 38],
        [160, 38],
      ],
      "#C9AC74",
      2,
    );
    draw(a);
    a.text(100, 172, title, 14, INK);
  });

const SLIPS = {
  "idas-pinch": [
    "Ida's pinch",
    (a) => {
      a.blob(
        [
          [46, 122],
          [154, 122],
          [140, 152],
          [60, 152],
        ],
        SKY,
      );
      a.blob(
        [
          [62, 120],
          [100, 108],
          [138, 120],
        ],
        WHITE,
      );
      a.blob(
        [
          [74, 40],
          [96, 46],
          [104, 78],
          [96, 84],
          [82, 66],
          [70, 58],
        ],
        "#E2B58C",
      );
      a.blob(
        [
          [136, 44],
          [116, 50],
          [104, 80],
          [112, 84],
          [128, 70],
          [140, 60],
        ],
        "#E2B58C",
      );
      for (const [x, y] of [
        [101, 90],
        [98, 98],
        [106, 100],
        [102, 108],
      ])
        a.dot(x, y, 2.5, BERRY);
    },
  ],
  "plum-1902": [
    "plums, 1902",
    (a) => {
      a.dot(82, 108, 30, BERRY);
      a.dot(122, 116, 26, "#6d2f58");
      a.curve(
        [
          [82, 78],
          [88, 58],
          [108, 50],
        ],
        WOOD,
        4,
      );
      a.blob(
        [
          [106, 50],
          [128, 40],
          [146, 52],
          [128, 64],
        ],
        LEAF,
      );
      a.line(
        [
          [108, 52],
          [142, 52],
        ],
        "#4f7a40",
        1.5,
      );
      a.curve(
        [
          [68, 98],
          [72, 88],
          [84, 84],
        ],
        WHITE,
        3,
      );
    },
  ],
  "goose-clause": [
    "the goose clause",
    (a) => {
      goose(a, 92, 100, 1.15);
      paper(a, 128, 84, 36, 46, WHITE, 4);
      a.dot(146, 130, 8, BERRY);
    },
  ],
  "left-whisk": [
    "the left whisk",
    (a) => {
      a.line(
        [
          [100, 152],
          [100, 102],
        ],
        WOOD,
        9,
      );
      a.curve(
        [
          [100, 102],
          [72, 76],
          [76, 48],
          [100, 42],
          [124, 48],
          [128, 76],
          [100, 102],
        ],
        SLATE,
        3,
      );
      a.curve(
        [
          [100, 102],
          [88, 70],
          [100, 42],
          [112, 70],
          [100, 102],
        ],
        SLATE,
        3,
      );
      for (const [x, y] of [
        [52, 66],
        [148, 90],
        [60, 128],
      ])
        a.dot(x, y, 7, WHITE);
      a.text(148, 134, "L", 22, BERRY);
    },
  ],
  "winter-loaf": [
    "winter loaf",
    (a) => {
      pane(a);
      loaf(a, 100, 144, 1.7);
      for (const [x, y] of [
        [46, 56],
        [152, 68],
        [70, 76],
      ])
        a.text(x, y, "❄", 24, "#5d8fb4");
    },
  ],
  "burnt-one": [
    "the burnt one",
    (a) => {
      a.rect(46, 138, 108, 10, SLATE);
      loaf(a, 100, 138, 1.5, "#3b2a20");
      for (const x of [78, 102, 126])
        a.curve(
          [
            [x, 88],
            [x - 10, 74],
            [x + 4, 62],
            [x - 6, 46],
          ],
          "#9a9a9a",
          3,
        );
      cat(a, 160, 138, 0.7, "#8a8a92");
    },
  ],
  "secret-zest": [
    "the secret zest",
    (a) => {
      a.dot(84, 102, 42, GOLD);
      a.dot(84, 102, 34, "#fff2b0");
      for (let i = 0; i < 8; i += 1) {
        const t = (i / 8) * Math.PI * 2;
        a.line(
          [
            [84, 102],
            [84 + Math.cos(t) * 33, 102 + Math.sin(t) * 33],
          ],
          GOLD,
          3,
        );
      }
      a.blob(
        [
          [108, 134],
          [126, 108],
          [158, 104],
          [166, 124],
          [146, 146],
        ],
        "#f2a93b",
      );
      a.blob(
        [
          [140, 62],
          [158, 46],
          [170, 58],
          [154, 72],
        ],
        LEAF,
      );
    },
  ],
  "last-page": [
    "the last page",
    (a) => {
      a.poly(
        [
          [30, 58],
          [100, 70],
          [170, 58],
          [170, 146],
          [100, 156],
          [30, 146],
        ],
        BERRY,
      );
      a.poly(
        [
          [38, 54],
          [98, 66],
          [98, 148],
          [38, 138],
        ],
        WHITE,
      );
      a.poly(
        [
          [162, 54],
          [102, 66],
          [102, 148],
          [162, 138],
        ],
        WHITE,
      );
      for (const y of [78, 92, 106, 120]) {
        a.line(
          [
            [48, y - 4],
            [88, y + 2],
          ],
          "#b09a78",
          1.5,
        );
        if (y < 100)
          a.line(
            [
              [112, y + 2],
              [152, y - 4],
            ],
            "#b09a78",
            1.5,
          );
      }
      a.curve(
        [
          [132, 112],
          [124, 100],
          [112, 110],
          [132, 128],
          [152, 110],
          [140, 100],
          [132, 112],
        ],
        BERRY,
        2.5,
      );
    },
  ],
};

function pane(a) {
  a.rect(56, 44, 88, 60, "#5b7694");
  a.line(
    [
      [100, 44],
      [100, 104],
    ],
    WOOD,
    4,
  );
  a.line(
    [
      [56, 74],
      [144, 74],
    ],
    WOOD,
    4,
  );
  for (const [x, y] of [
    [68, 56],
    [86, 90],
    [116, 60],
    [132, 88],
    [110, 96],
  ])
    a.dot(x, y, 2.5, WHITE, { flat: true });
}

const COUNTDOWN = [
  ["3 days to the fair", "ovens: two. orders: many"],
  ["2 days to the fair", "do not ask about the cake"],
  ["Fair day", "up the hill!"],
];

const seat = (id, extra) => figure(PEOPLE.find((p) => p.id === id).person, extra);

export const IMAGES = [
  {
    id: "logo-mark",
    label: "The mill",
    svg: S.picture(240, 220, { frame: "bare" }, (a) => {
      a.blob(
        [
          [30, 196],
          [80, 176],
          [160, 178],
          [214, 196],
          [160, 212],
          [70, 212],
        ],
        LEAF,
      );
      mill(a);
      tree(a, 50, 196, 0.8, LEAF);
      loaf(a, 190, 200, 0.7);
    }),
  },
  {
    id: "mill-poster",
    label: "Valley fair poster",
    svg: sheet("Valley Fair, Wednesday", (a) => {
      a.rect(14, 14, 212, 134, SKY);
      sun(a, 196, 40, 13, GOLD);
      cloud(a, 52, 38, 0.8, WHITE);
      a.blob(
        [
          [14, 110],
          [70, 88],
          [140, 112],
          [200, 94],
          [226, 104],
          [226, 148],
          [14, 148],
        ],
        "#a9c47c",
      );
      house(a, 190, 116, 0.6);
      a.poly(
        [
          [96, 122],
          [102, 68],
          [138, 68],
          [144, 122],
        ],
        BRICK,
      );
      a.poly(
        [
          [98, 70],
          [120, 46],
          [142, 70],
        ],
        SLATE,
      );
      for (const [x, y] of [
        [82, 28],
        [158, 28],
        [82, 98],
        [158, 98],
      ]) {
        a.line(
          [
            [120, 63],
            [x, y],
          ],
          INK,
          3,
        );
        a.poly(
          [
            [120 + (x - 120) * 0.35, 63 + (y - 63) * 0.35],
            [x, y],
            [x + (x < 120 ? 14 : -14), y],
          ],
          "#f4e3bc",
        );
      }
      a.dot(120, 63, 6, CRUST);
      a.blob(
        [
          [14, 134],
          [80, 120],
          [150, 138],
          [226, 126],
          [226, 148],
          [14, 148],
        ],
        LEAF,
      );
      for (const [x, c] of [
        [34, BERRY],
        [66, GOLD],
      ]) {
        a.poly(
          [
            [x - 18, 118],
            [x, 102],
            [x + 18, 118],
          ],
          c,
        );
        a.rect(x - 14, 118, 28, 18, WHITE);
      }
      a.curve(
        [
          [16, 58],
          [60, 72],
          [104, 56],
        ],
        INK,
        1.2,
      );
      for (let i = 0; i < 6; i += 1)
        a.poly(
          [
            [22 + i * 14, 62],
            [32 + i * 14, 64],
            [26 + i * 14, 76],
          ],
          [BERRY, GOLD, LEAF][i % 3],
        );
      person(a, 176, 144, 0.38, { shirt: BERRY, style: "bun" });
    }),
  },
  {
    id: "height-chart",
    label: "Fair cakes by height",
    svg: sheet("Fair cakes, by height", (a) => {
      for (let y = 40; y < 146; y += 21)
        a.line(
          [
            [22, y],
            [172, y],
          ],
          "#dcc99c",
          1,
        );
      [
        [24, 46, "'61", BERRY],
        [60, 70, "'69", SKY],
        [96, 112, "'78", "#f2b6c0"],
        [132, 62, "'84", LEAF],
      ].forEach(([x, h, year, icing]) => {
        const tiers = Math.max(2, Math.round(h / 30));
        for (let t = 0; t < tiers; t += 1) {
          const th = h / tiers;
          const inset = t * 3;
          a.rect(x + inset, 134 - (t + 1) * th, 32 - inset * 2, th, t % 2 ? PAPER : CRUST);
          a.line(
            [
              [x + inset, 134 - (t + 1) * th + 3],
              [x + 32 - inset, 134 - (t + 1) * th + 3],
            ],
            icing,
            5,
          );
        }
        a.dot(x + 16, 130 - h, 4, "#c0392b");
        a.text(x + 16, 147, year, 11, INK);
      });
      a.line(
        [
          [22, 20],
          [216, 20],
        ],
        BERRY,
        2,
      );
      a.rect(184, 20, 32, 114, WOOD);
      a.dot(192, 80, 3, GOLD);
      person(a, 222, 146, 0.4, { shirt: "#ffffff", hat: "chef", arms: "up" });
    }),
  },
  {
    id: "cat-plan",
    label: "Where the cat slept",
    svg: sheet("Where Crumpet slept", (a) => {
      a.blob(
        [
          [36, 90],
          [46, 54],
          [90, 40],
          [134, 56],
          [144, 90],
          [132, 126],
          [90, 142],
          [46, 126],
        ],
        "#e8d3a8",
      );
      a.rect(140, 46, 76, 88, "#d9b98a");
      a.dot(90, 90, 30, "#f4e3bc");
      a.text(90, 96, "flour", 13, INK);
      for (const [x, y] of [
        [64, 68],
        [116, 122],
      ]) {
        a.blob(
          [
            [x - 11, y + 5],
            [x - 8, y - 7],
            [x + 8, y - 6],
            [x + 11, y + 6],
          ],
          "#d98a3d",
        );
        a.poly(
          [
            [x - 9, y - 4],
            [x - 8, y - 13],
            [x - 2, y - 7],
          ],
          "#d98a3d",
        );
        a.text(x + 16, y - 8, "z", 12, BERRY);
      }
      a.rect(160, 54, 40, 30, SLATE);
      a.rect(166, 60, 28, 18, "#f2a93b");
      cat(a, 180, 108, 0.62);
      a.text(178, 128, "warmest", 13, INK);
      for (const [x, y] of [
        [26, 30],
        [40, 24],
        [56, 30],
      ])
        a.dot(x, y, 3, BERRY);
    }),
  },
  {
    id: "four-generations",
    label: "Four generations and a crock",
    svg: sheet("Four of us and the crock", (a) => {
      a.rect(14, 14, 212, 134, "#efdcb4");
      for (const x of [40, 96, 152, 208])
        a.line(
          [
            [x, 14],
            [x, 118],
          ],
          "#e0c796",
          2,
        );
      a.rect(14, 118, 212, 30, WOOD);
      person(a, 42, 134, 1.02, {
        shirt: BERRY,
        style: "bun",
        hair: "#d8d8d8",
        glasses: true,
        apron: WHITE,
      });
      person(a, 90, 136, 0.98, { shirt: SLATE, hair: "#8a8a8a", hat: "chef" });
      person(a, 188, 136, 0.66, { shirt: CRUST, hair: "#a5521f", arms: "up" });
      person(a, 142, 136, 0.88, { shirt: LEAF, style: "long", hair: "#6b3f22", apron: WHITE });
      a.blob(
        [
          [104, 148],
          [100, 130],
          [108, 118],
          [128, 118],
          [136, 130],
          [132, 148],
        ],
        "#b9603f",
      );
      a.rect(106, 114, 24, 7, "#8a4630");
      a.poly(
        [
          [104, 120],
          [112, 126],
          [103, 132],
        ],
        PAPER,
      );
      a.dot(114, 110, 5, PAPER);
      a.dot(124, 112, 4, PAPER);
    }),
  },
  ...COUNTDOWN.map(([title, note], i) => ({
    id: `countdown-${String(i)}`,
    label: title,
    svg: S.picture(240, 160, { bg: SLATE }, (a) => {
      a.rect(8, 8, 224, 144, SLATE);
      a.text(120, 56, title, 24, PAPER);
      a.text(120, 84, note, 15, GOLD);
      if (i < 2) {
        a.rect(34, 98, 62, 46, BRICK);
        a.blob(
          [
            [48, 138],
            [48, 118],
            [65, 108],
            [82, 118],
            [82, 138],
          ],
          "#2a1c14",
        );
        a.blob(
          [
            [54, 138],
            [58, 122],
            [65, 130],
            [70, 116],
            [78, 138],
          ],
          "#f2a93b",
        );
        for (let k = 0; k < 3 - i; k += 1) loaf(a, 122 + k * 34, 140, 0.55);
      } else {
        a.blob(
          [
            [20, 148],
            [90, 120],
            [160, 104],
            [220, 148],
          ],
          LEAF,
        );
        a.poly(
          [
            [164, 108],
            [164, 90],
            [186, 98],
          ],
          BERRY,
        );
        person(a, 84, 138, 0.42, { shirt: BERRY, arms: "up" });
        loaf(a, 100, 100, 0.4);
        goose(a, 46, 132, 0.45);
        sun(a, 202, 100, 7, GOLD);
      }
      a.line(
        [
          [20, 20],
          [60, 20],
        ],
        PAPER,
        1.5,
      );
    }),
  })),
  {
    id: "goose-portrait",
    label: "The goose",
    svg: sheet("Admiral, by appointment", (a) => {
      a.oval(120, 80, 76, 66, GOLD);
      a.oval(120, 80, 68, 58, SKY);
      a.blob(
        [
          [56, 112],
          [100, 100],
          [150, 116],
          [184, 106],
          [170, 130],
          [120, 138],
          [76, 130],
        ],
        "#7fb4c4",
      );
      goose(a, 112, 96, 1.4);
      a.poly(
        [
          [118, 30],
          [130, 16],
          [152, 22],
          [164, 34],
          [140, 36],
        ],
        SLATE,
      );
      a.dot(142, 27, 4, GOLD);
      a.line(
        [
          [124, 76],
          [152, 90],
        ],
        BERRY,
        6,
      );
      a.dot(140, 90, 7, GOLD);
      for (const [x, y] of [
        [30, 34],
        [210, 34],
        [30, 130],
        [210, 130],
      ])
        a.dot(x, y, 8, LEAF);
    }),
  },
  {
    id: "oven-rules",
    label: "Oven rules",
    svg: sheet("Barnaby's oven rules", (a) => {
      paper(a, 16, 16, 160, 130, WHITE);
      a.text(24, 46, "1. Write it in the log.", 13, INK, { anchor: "start" });
      a.text(24, 76, "2. Write the time.", 13, INK, { anchor: "start" });
      a.text(24, 106, "3. No geese.", 13, INK, { anchor: "start" });
      a.line(
        [
          [30, 122],
          [150, 122],
        ],
        BERRY,
        2,
      );
      goose(a, 122, 116, 0.42);
      a.line(
        [
          [104, 96],
          [146, 132],
        ],
        "#c0392b",
        4,
      );
      a.rect(182, 44, 38, 102, BRICK);
      a.blob(
        [
          [188, 108],
          [188, 82],
          [201, 72],
          [214, 82],
          [214, 108],
        ],
        "#2a1c14",
      );
      a.blob(
        [
          [191, 108],
          [196, 90],
          [201, 100],
          [206, 86],
          [211, 108],
        ],
        "#f2a93b",
      );
      a.dot(201, 58, 8, WHITE);
      a.line(
        [
          [201, 58],
          [201, 52],
        ],
        INK,
        1.5,
      );
    }),
  },
  ...Object.entries(SLIPS).map(([id, [title, draw]]) => ({
    id,
    label: id,
    svg: slip(title, draw),
  })),
  {
    id: "meeting-room",
    label: "The bakery's table by the oven",
    svg: meetingPicture(S, {
      cast: [
        seat("mabel"),
        seat("osric"),
        seat("hettie"),
        seat("barnaby", { hat: "chef", apron: WHITE }),
        seat("lark"),
        seat("pim"),
      ],
      bg: PAPER,
      room: (a) => {
        a.rect(12, 14, 66, 66, SKY);
        a.oval(45, 47, 27, 27, WOOD);
        a.oval(45, 47, 22, 22, SKY);
        for (const [x, y] of [
          [45, 23],
          [62, 30],
          [69, 47],
          [62, 64],
        ])
          a.line(
            [
              [x, y],
              [90 - x, 94 - y],
            ],
            WOOD,
            3,
          );
        a.rect(150, 10, 78, 80, BRICK);
        for (let y = 22; y < 90; y += 13)
          a.line(
            [
              [150, y],
              [228, y],
            ],
            PAPER,
            1.5,
          );
        a.blob(
          [
            [166, 76],
            [168, 46],
            [189, 34],
            [210, 46],
            [212, 76],
          ],
          SLATE,
        );
        a.blob(
          [
            [176, 74],
            [182, 58],
            [188, 66],
            [195, 52],
            [203, 74],
          ],
          CRUST,
        );
        a.rect(88, 30, 54, 5, WOOD);
        for (const x of [100, 116, 130]) a.oval(x, 25, 7, 6, CRUST);
      },
      table: WOOD,
      things: (a) => {
        a.rect(100, 138, 40, 6, WHITE);
        a.rect(106, 124, 28, 14, BERRY);
        a.rect(106, 124, 28, 5, WHITE);
        a.dot(120, 121, 4, "#d9534f");
        for (const x of [46, 78, 172, 200]) {
          a.oval(x, 138, 12, 5, WHITE);
          a.oval(x, 134, 7, 5, CRUST);
        }
      },
    }),
  },
  ...motifImages(sheet, LOOK_ART),
];

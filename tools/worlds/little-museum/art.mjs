// The pictures of The Little Museum, built up from layers of cut paper.
import { cloud, house, person, star, sun, tree } from "../props.mjs";
import { meetingPicture, figure } from "../meeting-art.mjs";
import { PEOPLE } from "./people.mjs";
import { makeStudio } from "../studio.mjs";
import { motifImages } from "../look-art.mjs";
import { LOOK_ART } from "./looks.mjs";

const INK = "#2B2F38";
const PAPER = "#F6EDD8";
const CARD = "#E3D2AE";
const RED = "#A8453B";
const TEAL = "#3F8E8A";
const GREEN = "#2F6B55";
const BRASS = "#C9A24B";
const BLUE = "#3E6FA8";
const SKY = "#BFDDE4";
const WHITE = "#FFFDF4";

const S = makeStudio("papercraft");

/** A ticket stub: a picture cut from colored paper, and the year. */
const stub = (year, picture) =>
  S.picture(200, 200, { frame: "card", bg: CARD }, (a) => {
    picture(a);
    a.text(90, 148, year, 17, INK);
  });

const whale = (a, x, y, s, color) => {
  const p = (pts) => pts.map(([px, py]) => [x + px * s, y + py * s]);
  a.blob(
    p([
      [-44, 0],
      [-34, -20],
      [-6, -24],
      [20, -12],
      [34, -6],
      [48, -22],
      [52, -20],
      [44, -2],
      [54, 14],
      [48, 16],
      [34, 4],
      [8, 18],
      [-26, 18],
    ]),
    color,
  );
  a.blob(
    p([
      [-38, 6],
      [-10, 8],
      [12, 12],
      [-6, 18],
      [-28, 16],
    ]),
    PAPER,
    { lift: 1 },
  );
  a.dot(x - 28 * s, y - 6 * s, 3 * s, INK);
  a.curve(
    p([
      [-20, -24],
      [-24, -36],
      [-34, -36],
    ]),
    TEAL,
    2,
  );
  a.curve(
    p([
      [-20, -24],
      [-16, -36],
      [-6, -38],
    ]),
    TEAL,
    2,
  );
};

const STUBS = {
  "moon-rock": stub("1911", (a) => {
    a.blob(
      [
        [40, 54],
        [150, 54],
        [150, 128],
        [40, 128],
      ],
      "#2c3a5c",
    );
    a.dot(122, 72, 14, "#f4e6a8");
    for (const [x, y] of [
      [54, 66],
      [76, 60],
      [140, 98],
      [52, 100],
    ])
      star(a, x, y, 4, WHITE);
    a.poly(
      [
        [62, 120],
        [70, 88],
        [96, 76],
        [118, 90],
        [112, 118],
        [88, 126],
      ],
      "#9a9aa2",
    );
    for (const [x, y, r] of [
      [82, 96, 6],
      [102, 106, 4],
      [80, 114, 3],
    ])
      a.dot(x, y, r, "#76767f", { lift: 1 });
  }),
  spoon: stub("No. 15", (a) => {
    a.blob(
      [
        [44, 62],
        [136, 62],
        [146, 122],
        [34, 122],
      ],
      RED,
    );
    for (const [x, t] of [
      [70, -1],
      [110, 1],
    ]) {
      a.poly(
        [
          [x - 3, 86],
          [x + 3, 86],
          [x + 3 - t * 12, 122],
          [x - 5 - t * 12, 122],
        ],
        "#aeb4bc",
      );
      a.oval(x, 76, 12, 17, "#d8dde4");
      a.oval(x - 3, 72, 4, 7, WHITE, { lift: 0 });
    }
  }),
  flood: stub("The flood", (a) => {
    cloud(a, 68, 66, 0.9, "#8a93a8");
    cloud(a, 118, 60, 0.8, "#aab2c4");
    for (const x of [56, 72, 108, 124])
      a.line(
        [
          [x, 76],
          [x - 5, 88],
        ],
        BLUE,
        2,
      );
    house(a, 92, 112, 0.8);
    a.blob(
      [
        [38, 106],
        [62, 98],
        [86, 108],
        [112, 98],
        [146, 108],
        [146, 128],
        [38, 128],
      ],
      TEAL,
    );
    a.blob(
      [
        [38, 120],
        [70, 112],
        [100, 122],
        [126, 112],
        [146, 120],
        [146, 130],
        [38, 130],
      ],
      BLUE,
    );
  }),
  "first-whale": stub("Whale I", (a) => {
    a.blob(
      [
        [40, 54],
        [150, 54],
        [150, 126],
        [40, 126],
      ],
      SKY,
    );
    whale(a, 90, 94, 0.95, TEAL);
    a.blob(
      [
        [40, 112],
        [70, 106],
        [100, 116],
        [130, 106],
        [150, 112],
        [150, 126],
        [40, 126],
      ],
      BLUE,
    );
  }),
  "clock-week": stub("Clocks", (a) => {
    a.rect(66, 52, 52, 76, "#8a5a34");
    a.poly(
      [
        [60, 56],
        [92, 38],
        [124, 56],
      ],
      RED,
    );
    a.dot(92, 80, 21, PAPER);
    a.line(
      [
        [92, 66],
        [92, 80],
        [104, 88],
      ],
      INK,
      3,
    );
    a.line(
      [
        [92, 104],
        [92, 118],
      ],
      BRASS,
      3,
    );
    a.dot(92, 121, 7, BRASS);
    for (const x of [48, 138]) {
      a.dot(x, 92, 11, BRASS);
      a.dot(x, 92, 8, PAPER, { lift: 1 });
      a.line(
        [
          [x, 87],
          [x, 92],
          [x + 4, 94],
        ],
        INK,
        1.5,
      );
    }
  }),
  mummy: stub("Cancelled", (a) => {
    a.blob(
      [
        [68, 62],
        [92, 50],
        [116, 62],
        [110, 126],
        [74, 126],
      ],
      CARD,
    );
    a.blob(
      [
        [74, 68],
        [92, 58],
        [110, 68],
        [106, 122],
        [78, 122],
      ],
      PAPER,
    );
    for (const y of [74, 90, 104, 114])
      a.line(
        [
          [76, y],
          [108, y + 6],
        ],
        "#c9bc98",
        4,
      );
    a.rect(80, 78, 24, 8, INK);
    a.dot(86, 82, 2.5, WHITE);
    a.dot(98, 82, 2.5, WHITE);
    a.line(
      [
        [48, 122],
        [136, 58],
      ],
      RED,
      7,
    );
  }),
  choir: stub("Choir", (a) => {
    [
      [60, RED, "#4a3022"],
      [92, TEAL, "#e0c070"],
      [124, GREEN, "#2b1d16"],
    ].forEach(([x, c, hair], i) =>
      person(a, x, 128 - (i === 1 ? 8 : 0), 0.58, {
        shirt: c,
        hair,
        mouth: "o",
        style: i === 1 ? "bun" : "short",
      }),
    );
    for (const [x, y] of [
      [44, 56],
      [110, 50],
      [146, 66],
    ]) {
      a.dot(x, y + 10, 4, INK);
      a.line(
        [
          [x + 3, y + 10],
          [x + 3, y - 4],
          [x + 10, y - 2],
        ],
        INK,
        2,
      );
    }
  }),
  "very-first": stub("No. 1", (a) => {
    a.poly(
      [
        [70, 92],
        [60, 128],
        [76, 122],
        [86, 132],
        [92, 96],
      ],
      RED,
    );
    a.poly(
      [
        [114, 92],
        [124, 128],
        [108, 122],
        [98, 132],
        [92, 96],
      ],
      BLUE,
    );
    a.dot(92, 82, 34, BRASS);
    a.dot(92, 82, 26, "#e9c873", { lift: 2 });
    star(a, 92, 84, 22, WHITE);
  }),
};

/** A framed sheet on the wall. */
const sheet = (title, draw) => S.picture(240, 180, { title, bg: PAPER }, draw);

const museum = (a) => {
  a.poly(
    [
      [34, 92],
      [120, 36],
      [206, 92],
    ],
    RED,
  );
  a.poly(
    [
      [60, 86],
      [120, 48],
      [180, 86],
    ],
    "#c4685c",
    { lift: 1 },
  );
  a.rect(48, 92, 144, 14, CARD);
  a.rect(56, 106, 128, 64, "#8a6a48");
  a.blob(
    [
      [104, 170],
      [104, 130],
      [120, 118],
      [136, 130],
      [136, 170],
    ],
    INK,
  );
  for (const x of [66, 92, 148, 174]) {
    a.rect(x - 7, 106, 14, 62, PAPER);
    a.rect(x - 10, 104, 20, 6, CARD);
  }
  a.rect(44, 168, 152, 10, CARD);
  a.rect(34, 178, 172, 10, "#cdbb94");
  a.dot(120, 72, 10, BRASS);
  a.line(
    [
      [120, 36],
      [120, 14],
    ],
    INK,
    2,
  );
  a.poly(
    [
      [121, 14],
      [144, 20],
      [121, 28],
    ],
    TEAL,
  );
};

const seat = (id, extra) => figure(PEOPLE.find((p) => p.id === id).person, extra);

export const IMAGES = [
  {
    id: "logo",
    label: "The Little Museum",
    svg: S.picture(240, 240, { frame: "full", bg: SKY }, (a) => {
      sun(a, 196, 44, 14, "#f2c14e");
      cloud(a, 48, 44, 0.9, WHITE);
      a.blob(
        [
          [12, 168],
          [70, 148],
          [140, 166],
          [228, 150],
          [228, 194],
          [12, 194],
        ],
        "#9dbb7a",
      );
      tree(a, 26, 182, 0.9, GREEN);
      tree(a, 214, 180, 1, GREEN);
      museum(a);
      a.rect(16, 198, 208, 28, PAPER);
      a.text(120, 218, "THE LITTLE MUSEUM", 16, INK);
    }),
  },
  {
    id: "logo-mark",
    label: "The museum front",
    svg: S.picture(240, 240, { frame: "bare" }, museum),
  },
  ...Object.entries(STUBS).map(([id, picture]) => ({
    id,
    label: `Ticket stub: ${id.replaceAll("-", " ")}`,
    svg: picture,
  })),
  {
    id: "old-photo",
    label: "An old photograph of the great hall",
    svg: sheet("The great hall, 1911", (a) => {
      a.rect(18, 18, 204, 128, "#C8B493");
      for (const x of [34, 76, 154, 196]) {
        a.blob(
          [
            [x - 16, 100],
            [x - 16, 44],
            [x, 28],
            [x + 16, 44],
            [x + 16, 100],
          ],
          "#e4d6b6",
        );
      }
      a.rect(18, 112, 204, 34, "#9c8765");
      a.rect(100, 92, 40, 34, "#7b6a50");
      a.blob(
        [
          [108, 92],
          [100, 76],
          [110, 64],
          [112, 52],
          [128, 52],
          [130, 64],
          [140, 76],
          [132, 92],
        ],
        "#e7d9bb",
      );
      a.text(120, 84, "NA", 11, "#4b4030");
      person(a, 58, 138, 0.62, {
        shirt: "#5b4c38",
        legs: "#4b4030",
        skin: "#cdb48c",
        hair: "#3a3022",
        hat: "brim",
      });
      person(a, 184, 138, 0.62, {
        shirt: "#6b5a44",
        legs: "#4b4030",
        skin: "#cdb48c",
        hair: "#3a3022",
        style: "bun",
      });
      for (const x of [88, 152]) {
        a.line(
          [
            [x, 104],
            [x, 130],
          ],
          BRASS,
          3,
        );
        a.dot(x, 104, 4, BRASS);
      }
      a.curve(
        [
          [88, 108],
          [120, 122],
          [152, 108],
        ],
        RED,
        3,
      );
    }),
  },
  {
    id: "crayon",
    label: "A crayon drawing of the skeleton",
    svg: sheet("By Ola, age 7", (a) => {
      a.rect(18, 18, 204, 128, WHITE);
      a.blob(
        [
          [18, 134],
          [70, 128],
          [130, 136],
          [222, 128],
          [222, 146],
          [18, 146],
        ],
        "#9dbb7a",
      );
      sun(a, 44, 40, 12, "#f2c14e");
      a.line(
        [
          [56, 108],
          [150, 108],
        ],
        RED,
        6,
      );
      for (const x of [66, 94, 122, 144])
        a.line(
          [
            [x, 108],
            [x - 4, 136],
          ],
          RED,
          6,
        );
      a.curve(
        [
          [150, 108],
          [172, 96],
          [172, 66],
        ],
        GREEN,
        6,
      );
      a.blob(
        [
          [164, 54],
          [190, 52],
          [198, 64],
          [174, 72],
          [162, 66],
        ],
        GREEN,
      );
      a.dot(176, 60, 3, WHITE);
      a.curve(
        [
          [56, 108],
          [36, 114],
          [28, 132],
        ],
        GREEN,
        5,
      );
      for (const x of [74, 98, 122])
        a.curve(
          [
            [x, 108],
            [x + 2, 86],
            [x + 12, 78],
          ],
          BLUE,
          4,
        );
      a.line(
        [
          [92, 50],
          [118, 42],
        ],
        BRASS,
        9,
      );
      for (const [x, y] of [
        [92, 46],
        [92, 56],
        [118, 38],
        [120, 48],
      ])
        a.dot(x, y, 4, BRASS);
      a.text(168, 36, "one more bone!", 11, RED);
      person(a, 204, 138, 0.46, { shirt: RED, arms: "up", style: "long", hair: "#c9702f" });
      a.poly(
        [
          [18, 22],
          [34, 18],
          [30, 30],
        ],
        "#f2c14e",
      );
      a.poly(
        [
          [222, 22],
          [206, 18],
          [210, 30],
        ],
        "#f2c14e",
      );
    }),
  },
  {
    id: "family-tree",
    label: "The director's family tree",
    svg: sheet("The Amsels, mostly keepers", (a) => {
      a.poly(
        [
          [108, 150],
          [114, 70],
          [126, 70],
          [134, 150],
        ],
        "#8a5a34",
      );
      a.blob(
        [
          [34, 78],
          [44, 38],
          [96, 20],
          [152, 20],
          [204, 40],
          [214, 88],
          [170, 104],
          [120, 90],
          [70, 106],
        ],
        "#7fa86a",
      );
      for (const [x, y] of [
        [48, 62],
        [196, 68],
        [160, 34],
        [82, 34],
      ])
        a.dot(x, y, 7, RED);
      a.line(
        [
          [120, 48],
          [120, 62],
          [60, 62],
          [60, 72],
        ],
        "#8a5a34",
        3,
      );
      a.line(
        [
          [120, 62],
          [180, 62],
          [180, 72],
        ],
        "#8a5a34",
        3,
      );
      a.line(
        [
          [180, 96],
          [180, 108],
          [144, 120],
        ],
        "#8a5a34",
        3,
      );
      for (const [x, y, s] of [
        [120, 36, "1872"],
        [60, 84, "1899"],
        [180, 84, "1911"],
        [120, 128, "Dr. A"],
      ]) {
        a.rect(x - 24, y - 13, 48, 25, CARD);
        a.text(x, y + 5, s, 13, INK);
      }
      a.blob(
        [
          [18, 146],
          [80, 138],
          [160, 140],
          [222, 146],
        ],
        GREEN,
      );
    }),
  },
  {
    id: "poster",
    label: "Friday's poster",
    svg: sheet("Friday, 6 o'clock", (a) => {
      a.rect(18, 18, 204, 128, "#2c3a5c");
      for (const [x, y] of [
        [36, 36],
        [206, 34],
        [190, 62],
        [30, 88],
      ])
        star(a, x, y, 5, "#f4e6a8");
      a.rect(46, 24, 148, 28, RED);
      a.text(120, 44, "NEW EXHIBITION", 16, WHITE);
      a.poly(
        [
          [40, 146],
          [96, 70],
          [152, 146],
        ],
        "#d9b25a",
        { lift: 2 },
      );
      a.blob(
        [
          [56, 126],
          [66, 96],
          [104, 82],
          [134, 92],
          [146, 70],
          [170, 62],
          [190, 70],
          [182, 82],
          [162, 82],
          [150, 108],
          [112, 116],
          [76, 112],
        ],
        PAPER,
      );
      a.dot(170, 70, 3, INK);
      for (const x of [88, 106, 128, 140])
        a.line(
          [
            [x, 110],
            [x + 2, 138],
          ],
          PAPER,
          5,
        );
      a.curve(
        [
          [60, 120],
          [40, 128],
          [26, 116],
        ],
        PAPER,
        5,
      );
      for (const x of [94, 106, 118, 130])
        a.line(
          [
            [x, 90],
            [x + 2, 106],
          ],
          "#c9bc98",
          2,
        );
      person(a, 204, 144, 0.56, { shirt: TEAL, arms: "up" });
    }),
  },
  {
    id: "whale-chart",
    label: "A chart of whales",
    svg: sheet("Whales, to scale", (a) => {
      a.rect(18, 18, 204, 128, SKY);
      a.blob(
        [
          [18, 104],
          [70, 96],
          [130, 108],
          [222, 98],
          [222, 146],
          [18, 146],
        ],
        "#7fb4c4",
      );
      whale(a, 92, 58, 1.35, TEAL);
      whale(a, 92, 116, 0.82, "#6b7fa8");
      person(a, 178, 140, 0.34, { shirt: RED });
      a.text(205, 132, "you", 12, INK);
      for (const [x, y, r] of [
        [190, 40, 5],
        [200, 58, 3],
        [34, 132, 4],
        [152, 130, 3],
      ])
        a.dot(x, y, r, WHITE, { lift: 1 });
      for (const x of [30, 46, 210])
        a.curve(
          [
            [x, 146],
            [x - 5, 134],
            [x + 3, 122],
          ],
          GREEN,
          4,
        );
    }),
  },
  {
    id: "map-town",
    label: "A map of the town",
    svg: sheet("The town, roughly", (a) => {
      a.rect(18, 18, 204, 128, "#cfe0b0");
      a.blob(
        [
          [18, 104],
          [68, 78],
          [118, 106],
          [168, 118],
          [222, 90],
          [222, 112],
          [170, 140],
          [112, 126],
          [70, 100],
          [18, 126],
        ],
        TEAL,
      );
      a.line(
        [
          [20, 66],
          [86, 72],
          [150, 52],
          [220, 46],
        ],
        "#efe2bd",
        8,
      );
      house(a, 80, 58, 0.62, { roof: BLUE });
      house(a, 42, 54, 0.5, { roof: GREEN });
      a.poly(
        [
          [124, 76],
          [134, 46],
          [176, 40],
          [188, 70],
        ],
        "#b9ab92",
      );
      a.rect(138, 54, 30, 24, RED);
      a.text(160, 94, "quarry road", 13, INK);
      for (const [x, y] of [
        [40, 142],
        [56, 138],
        [196, 138],
        [208, 80],
        [30, 92],
        [116, 46],
      ])
        tree(a, x, y, 0.38, GREEN);
      a.rect(100, 90, 22, 8, "#8a5a34");
    }),
  },
  {
    id: "meeting-room",
    label: "The great hall, under the dinosaur",
    svg: meetingPicture(S, {
      cast: [
        seat("amsel", { glasses: true }),
        seat("bruno"),
        seat("celeste"),
        seat("dov"),
        seat("eira"),
        seat("gilly"),
      ],
      bg: SKY,
      room: (a) => {
        for (const x of [8, 214]) {
          a.rect(x, 0, 18, 120, CARD);
          a.rect(x - 4, 0, 26, 8, BRASS);
        }
        a.curve(
          [
            [46, 68],
            [82, 52],
            [118, 34],
            [146, 36],
            [164, 18],
            [188, 14],
          ],
          WHITE,
          6,
        );
        a.poly(
          [
            [182, 6],
            [208, 10],
            [210, 20],
            [186, 22],
          ],
          WHITE,
        );
        a.dot(192, 13, 2, INK);
        for (let i = 0; i < 6; i += 1) {
          const x = 92 + i * 11;
          a.curve(
            [
              [x, 46 - i * 2],
              [x + 4, 62 - i],
              [x, 74 - i],
            ],
            WHITE,
            3,
          );
        }
        for (const x of [104, 140])
          a.line(
            [
              [x, 46],
              [x - 6, 90],
              [x + 2, 100],
            ],
            WHITE,
            4,
          );
      },
      table: GREEN,
      things: (a) => {
        a.oval(120, 134, 13, 10, "#e8dcc0");
        a.line(
          [
            [114, 130],
            [120, 136],
            [126, 131],
          ],
          INK,
          1.5,
        );
        for (const [x, c] of [
          [52, WHITE],
          [78, CARD],
          [166, WHITE],
        ])
          a.rect(x, 130, 18, 13, c);
        a.line(
          [
            [190, 144],
            [202, 132],
          ],
          BRASS,
          3,
        );
        a.oval(206, 130, 6, 6, BRASS);
      },
    }),
  },
  ...motifImages(sheet, LOOK_ART),
];

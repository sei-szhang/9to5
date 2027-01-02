// The pictures of The Harbor Gazette: hard light, deep shadow, and one red thing at a time.
import { cup, lampost, paper, person } from "../props.mjs";
import { meetingPicture, figure } from "../meeting-art.mjs";
import { PEOPLE } from "./people.mjs";
import { makeStudio } from "../studio.mjs";
import { motifImages } from "../look-art.mjs";
import { LOOK_ART } from "./looks.mjs";

const INK = "#1b1b20";
const PAPER = "#e9e4d6";
const GREY = "#8c8a84";
const DARK = "#3a3d46";
const RED = "#9c2f2a";
const WOOD = "#6b675f";
const LAMP = "#f4eccb";

const S = makeStudio("noir");

const sheet = (title, draw, bg = PAPER) => S.picture(240, 180, { title, bg }, draw);

/** Lines of small print. */
const print = (a, x, y, w, n) => {
  for (let i = 0; i < n; i += 1)
    a.line(
      [
        [x, y + i * 8],
        [x + w - ((i * 7) % 17), y + i * 8],
      ],
      GREY,
      2,
    );
};

const gull = (a, x, y, s = 1) =>
  a.curve(
    [
      [x - 9 * s, y - 2 * s],
      [x - 4 * s, y - 5 * s],
      [x, y],
      [x + 4 * s, y - 5 * s],
      [x + 9 * s, y - 2 * s],
    ],
    INK,
    1.8,
  );

const ship = (a, x, y, s = 1) => {
  a.poly(
    [
      [x - 40 * s, y],
      [x + 40 * s, y],
      [x + 30 * s, y + 14 * s],
      [x - 30 * s, y + 14 * s],
    ],
    INK,
  );
  a.rect(x - 18 * s, y - 14 * s, 34 * s, 14 * s, WOOD);
  a.rect(x - 4 * s, y - 30 * s, 10 * s, 16 * s, RED);
  a.blob(
    [
      [x, y - 32 * s],
      [x - 14 * s, y - 44 * s],
      [x - 32 * s, y - 40 * s],
      [x - 24 * s, y - 34 * s],
    ],
    "#b9b5aa",
    { flat: true },
  );
  a.line(
    [
      [x + 26 * s, y],
      [x + 26 * s, y - 28 * s],
    ],
    INK,
    2,
  );
};

const waves = (a, x0, x1, y, color = GREY) => {
  const pts = [];
  for (let x = x0; x <= x1; x += 9) pts.push([x, y + (((x - x0) / 9) % 2) * 5]);
  a.curve(pts, color, 2);
};

/** A lead type block with one letter cut in it, backwards as type is. */
const type = (letter, i) =>
  S.picture(200, 200, { frame: "bare" }, (a) => {
    a.poly(
      [
        [44, 58],
        [70, 32],
        [176, 32],
        [150, 58],
      ],
      "#a5a7ae",
    );
    a.poly(
      [
        [150, 58],
        [176, 32],
        [176, 138],
        [150, 164],
      ],
      "#4a4c53",
    );
    a.rect(44, 58, 106, 106, "#6f7178");
    a.rect(54, 68, 86, 86, "#85878e");
    // Mirror letters: the studio draws text the right way round, so these are cut as strokes.
    const flip = (pts) =>
      a.line(
        pts.map(([x, y]) => [97 - x, 111 + y]),
        PAPER,
        11,
      );
    const strokes = {
      F: [
        [
          [-20, 30],
          [-20, -30],
          [22, -30],
        ],
        [
          [-20, -2],
          [12, -2],
        ],
      ],
      O: [
        [
          [-10, -30],
          [12, -30],
          [22, -18],
          [22, 18],
          [12, 30],
          [-10, 30],
          [-20, 18],
          [-20, -18],
          [-10, -30],
        ],
      ],
      U: [
        [
          [-20, -30],
          [-20, 18],
          [-8, 30],
          [10, 30],
          [22, 18],
          [22, -30],
        ],
      ],
      N: [
        [
          [-20, 30],
          [-20, -30],
          [22, 30],
          [22, -30],
        ],
      ],
      D: [
        [
          [-20, -30],
          [8, -30],
          [22, -14],
          [22, 14],
          [8, 30],
          [-20, 30],
          [-20, -30],
        ],
      ],
      E: [
        [
          [22, -30],
          [-20, -30],
          [-20, 30],
          [22, 30],
        ],
        [
          [-20, 0],
          [12, 0],
        ],
      ],
      R: [
        [
          [-20, 30],
          [-20, -30],
          [12, -30],
          [22, -20],
          [22, -10],
          [12, 0],
          [-20, 0],
        ],
        [
          [0, 0],
          [22, 30],
        ],
      ],
    };
    for (const stroke of strokes[letter] ?? []) flip(stroke);
    a.line(
      [
        [50, 172],
        [160, 172],
      ],
      INK,
      3,
    );
    for (let k = 0; k <= i % 4; k += 1) a.dot(58 + k * 9, 160, 2, INK, { flat: true });
  });

const BLOCKS = ["F", "O", "U", "N", "D", "E", "R", ""];

const masthead = (a) => {
  a.text(120, 38, "The Harbor Gazette", 17, INK);
  a.line(
    [
      [26, 46],
      [214, 46],
    ],
    INK,
    2,
  );
};

const countdown = (days) =>
  sheet("days to the run", (a) => {
    a.rect(14, 14, 212, 130, DARK);
    a.dot(46, 42, 18, LAMP, { flat: true });
    person(a, 48, 146, 1.05, { shirt: INK, legs: INK, hat: "brim", mouth: "flat" });
    a.rect(92, 24, 92, 110, PAPER);
    a.rect(92, 24, 92, 16, RED);
    a.text(138, 112, days, 80, RED);
    for (let k = 0; k < 4; k += 1)
      a.line(
        [
          [194, 40 + k * 24],
          [216, 40 + k * 24],
        ],
        k < 4 - Number(days) ? RED : GREY,
        6,
      );
  });

const seat = (id, extra) => figure(PEOPLE.find((p) => p.id === id).person, extra);

export const IMAGES = [
  {
    id: "logo-mark",
    label: "The masthead lamp",
    svg: S.picture(240, 220, { frame: "bare" }, (a) => {
      a.rect(20, 14, 200, 188, PAPER);
      lampost(a, 52, 122, 1);
      a.text(136, 96, "HG", 62, INK);
      a.line(
        [
          [34, 134],
          [206, 134],
        ],
        RED,
        4,
      );
      print(a, 34, 148, 76, 5);
      print(a, 130, 148, 76, 5);
    }),
  },
  {
    id: "first-front",
    label: "The first front page",
    svg: sheet(
      "Vol. 1, No. 1, 1927",
      (a) => {
        paper(a, 18, 16, 204, 130, PAPER);
        masthead(a);
        a.text(120, 62, "Harbor Opens to Steam", 13, INK);
        a.text(120, 74, "by Tobais Sell", 10, RED);
        a.rect(28, 80, 86, 56, "#b9b5aa");
        ship(a, 72, 116, 0.8);
        waves(a, 32, 108, 130, INK);
        print(a, 124, 84, 88, 7);
      },
      DARK,
    ),
  },
  {
    id: "harbor-photo",
    label: "The harbor, 1926",
    svg: sheet("Pier Street, 1926", (a) => {
      a.rect(14, 14, 212, 132, "#b9b5aa");
      a.dot(186, 40, 14, LAMP, { flat: true });
      a.rect(24, 44, 58, 52, WOOD);
      a.poly(
        [
          [20, 46],
          [53, 26],
          [86, 46],
        ],
        INK,
      );
      a.text(53, 60, "GAZETTE", 11, PAPER);
      for (const x of [32, 50, 68]) a.rect(x, 68, 9, 14, LAMP);
      a.line(
        [
          [108, 96],
          [108, 34],
          [142, 46],
        ],
        INK,
        4,
      );
      a.line(
        [
          [140, 46],
          [140, 72],
        ],
        INK,
        1.5,
      );
      a.rect(132, 72, 16, 12, WOOD);
      ship(a, 176, 98, 0.9);
      a.rect(14, 96, 110, 10, "#54514b");
      for (let x = 22; x < 120; x += 22) a.rect(x, 106, 6, 30, INK);
      waves(a, 20, 220, 120);
      waves(a, 126, 220, 134);
      person(a, 96, 96, 0.34, { shirt: INK, legs: INK, hat: "cap" });
      gull(a, 120, 30);
      gull(a, 144, 22, 0.7);
      a.text(204, 140, "1926", 12, INK);
    }),
  },
  {
    id: "ledger",
    label: "A ledger page",
    svg: sheet(
      "Accounts, March 1926",
      (a) => {
        a.poly(
          [
            [16, 20],
            [120, 26],
            [224, 20],
            [224, 144],
            [120, 150],
            [16, 144],
          ],
          WOOD,
        );
        paper(a, 20, 20, 200, 122, PAPER);
        a.line(
          [
            [32, 22],
            [32, 140],
          ],
          RED,
          2,
        );
        a.line(
          [
            [178, 22],
            [178, 140],
          ],
          RED,
          2,
        );
        print(a, 38, 34, 130, 5);
        a.text(96, 88, "T.S., lunch, paid", 12, INK);
        a.text(202, 88, "412", 13, INK);
        print(a, 38, 102, 130, 5);
        a.line(
          [
            [40, 92],
            [170, 92],
          ],
          RED,
          2,
        );
        a.line(
          [
            [150, 128],
            [206, 66],
          ],
          INK,
          5,
        );
        a.poly(
          [
            [146, 133],
            [150, 122],
            [156, 128],
          ],
          INK,
        );
        a.dot(52, 124, 10, "#6b5a48", { flat: true });
        a.dot(52, 124, 6, PAPER, { flat: true });
      },
      DARK,
    ),
  },
  {
    id: "noir-window",
    label: "Rain on the window",
    svg: sheet("Still raining", (a) => {
      a.rect(36, 14, 168, 132, INK);
      a.rect(44, 22, 152, 116, DARK);
      a.dot(164, 48, 16, LAMP, { flat: true });
      for (const [x, w, h] of [
        [48, 30, 40],
        [80, 22, 58],
        [106, 34, 32],
        [144, 24, 48],
        [172, 22, 36],
      ]) {
        a.rect(x, 138 - h, w, h, "#22242b");
        a.rect(x + 6, 138 - h + 8, 6, 8, LAMP, { flat: true });
      }
      for (let i = 0; i < 34; i += 1) {
        const x = 48 + ((i * 41) % 140);
        const y = 24 + ((i * 29) % 94);
        a.line(
          [
            [x + 8, y],
            [x, y + 16],
          ],
          PAPER,
          1.2,
        );
      }
      a.line(
        [
          [120, 22],
          [120, 138],
        ],
        PAPER,
        4,
      );
      a.line(
        [
          [44, 80],
          [196, 80],
        ],
        PAPER,
        4,
      );
      a.blob(
        [
          [52, 138],
          [58, 112],
          [72, 104],
          [86, 112],
          [92, 138],
        ],
        INK,
      );
      a.dot(72, 98, 11, INK);
      a.rect(58, 90, 28, 4, INK);
      a.line(
        [
          [84, 108],
          [94, 104],
        ],
        RED,
        3,
      );
    }),
  },
  {
    id: "ad-poster",
    label: "Vance's poster",
    svg: sheet("Ads: ask Vance", (a) => {
      a.poly(
        [
          [14, 14],
          [226, 14],
          [226, 146],
          [14, 146],
        ],
        PAPER,
      );
      for (let i = 0; i < 9; i += 1) {
        const t = Math.PI + (i / 9) * Math.PI;
        a.poly(
          [
            [120, 140],
            [120 + Math.cos(t) * 180, 140 + Math.sin(t) * 120],
            [120 + Math.cos(t + 0.17) * 180, 140 + Math.sin(t + 0.17) * 120],
          ],
          "#c4bfb2",
          { flat: true },
        );
      }
      a.text(130, 46, "YOUR NAME", 24, RED);
      a.text(130, 70, "on page one", 16, INK);
      person(a, 48, 142, 0.85, { shirt: DARK, hat: "brim", arms: "wave" });
      a.rect(86, 84, 118, 48, INK);
      a.text(145, 114, "rates inside", 14, PAPER);
      a.dot(204, 84, 12, RED);
      a.text(204, 89, "!", 14, PAPER);
    }),
  },
  ...[4, 3, 2, 1].map((n) => ({
    id: `countdown-${String(n)}`,
    label: `Days to the run: ${["one", "two", "three", "four"][n - 1]}`,
    svg: countdown(String(n)),
  })),
  {
    id: "countdown-0",
    label: "The run is tonight",
    svg: sheet("tonight", (a) => {
      a.rect(14, 14, 212, 132, DARK);
      a.rect(24, 96, 192, 40, INK);
      for (const x of [56, 104, 152]) {
        a.dot(x, 112, 22, WOOD);
        a.dot(x, 112, 8, GREY);
      }
      a.poly(
        [
          [30, 96],
          [60, 70],
          [196, 60],
          [216, 84],
          [100, 96],
        ],
        PAPER,
      );
      print(a, 88, 72, 90, 3);
      a.text(120, 58, "RUN", 46, RED);
      for (const [x, y] of [
        [30, 40],
        [206, 36],
        [196, 52],
      ])
        a.line(
          [
            [x, y],
            [x + 12, y - 8],
          ],
          PAPER,
          2,
        );
    }),
  },
  {
    id: "rules",
    label: "The pressroom rules",
    svg: sheet(
      "Pressroom rules",
      (a) => {
        paper(a, 14, 14, 212, 134, PAPER);
        a.text(24, 40, "1. Stop, then touch.", 14, INK, { anchor: "start" });
        a.text(24, 66, "2. Ten means ten.", 14, INK, { anchor: "start" });
        a.text(24, 92, "3. No tea on the plates.", 13, INK, { anchor: "start" });
        print(a, 24, 110, 130, 4);
        cup(a, 196, 134, 0.85, RED);
        a.line(
          [
            [176, 116],
            [216, 140],
          ],
          RED,
          3,
        );
        for (const [x, y] of [
          [26, 18],
          [214, 18],
        ])
          a.dot(x, y, 4, INK);
      },
      DARK,
    ),
  },
  {
    id: "staff-1927",
    label: "Staff, 1927",
    svg: sheet("Staff, 1927", (a) => {
      a.rect(14, 14, 212, 132, "#c4bfb2");
      a.rect(24, 22, 192, 24, WOOD);
      a.text(120, 39, "THE HARBOR GAZETTE", 12, PAPER);
      a.rect(84, 52, 72, 82, INK);
      [
        [40, "brim"],
        [78, undefined],
        [120, "cap"],
        [162, undefined],
        [188, "brim"],
      ].forEach(([x, hat], i) =>
        person(a, x, 138 - (i % 2) * 8, 0.66, {
          shirt: i === 2 ? PAPER : DARK,
          legs: INK,
          hat,
          style: i === 1 ? "bun" : i === 3 ? "bald" : "short",
          glasses: i === 3,
          mouth: "flat",
        }),
      );
      a.rect(206, 100, 18, 40, WOOD);
      for (const y of [106, 118, 130])
        a.line(
          [
            [208, y],
            [222, y],
          ],
          PAPER,
          2,
        );
      person(a, 222, 140, 0.3, { shirt: PAPER, hat: "cap" });
      a.line(
        [
          [16, 140],
          [224, 140],
        ],
        INK,
        3,
      );
    }),
  },
  {
    id: "morgue-map",
    label: "Harbor map",
    svg: sheet(
      "The old wharves",
      (a) => {
        paper(a, 14, 14, 212, 132, PAPER);
        a.poly(
          [
            [14, 112],
            [60, 122],
            [120, 108],
            [170, 124],
            [226, 110],
            [226, 146],
            [14, 146],
          ],
          GREY,
        );
        a.line(
          [
            [20, 100],
            [80, 100],
            [80, 58],
            [110, 58],
            [110, 100],
            [150, 100],
            [150, 40],
            [174, 40],
            [174, 100],
            [220, 100],
          ],
          INK,
          3,
        );
        for (const x of [42, 96, 132, 196]) a.rect(x - 5, 100, 10, 26, WOOD);
        for (const [x, y] of [
          [28, 70],
          [50, 74],
          [184, 66],
          [112, 30],
        ])
          a.rect(x, y, 18, 16, "#b9b5aa");
        waves(a, 20, 218, 132, INK);
        lampost(a, 204, 98, 0.6);
        a.line(
          [
            [58, 34],
            [74, 50],
          ],
          RED,
          4,
        );
        a.line(
          [
            [74, 34],
            [58, 50],
          ],
          RED,
          4,
        );
        a.line(
          [
            [34, 22],
            [34, 44],
          ],
          INK,
          1.5,
        );
        a.poly(
          [
            [34, 18],
            [29, 30],
            [39, 30],
          ],
          INK,
        );
        ship(a, 130, 130, 0.45);
      },
      DARK,
    ),
  },
  ...BLOCKS.map((letter, i) => ({
    id: `type-${String(i)}`,
    label: letter ? `Lead letter ${letter}` : "Blank lead block",
    svg: type(letter, i),
  })),
  {
    id: "meeting-room",
    label: "The editor's table, blinds half shut",
    svg: meetingPicture(S, {
      cast: [
        seat("osei"),
        seat("vance"),
        seat("ida", { glasses: true }),
        seat("mina"),
        seat("joe"),
        seat("harlan"),
      ],
      bg: DARK,
      room: (a) => {
        a.rect(14, 8, 112, 72, PAPER);
        ship(a, 70, 66, 0.7);
        for (let y = 14; y < 46; y += 8)
          a.line(
            [
              [14, y],
              [126, y],
            ],
            INK,
            3,
          );
        a.line(
          [
            [70, 8],
            [70, 80],
          ],
          INK,
          3,
        );
        a.rect(144, 14, 44, 56, PAPER);
        a.text(166, 28, "GAZETTE", 8, INK, { bold: true });
        a.line(
          [
            [150, 33],
            [182, 33],
          ],
          RED,
          2,
        );
        print(a, 150, 40, 32, 4);
        a.line(
          [
            [214, 0],
            [214, 24],
          ],
          INK,
          2,
        );
        a.poly(
          [
            [198, 40],
            [206, 24],
            [222, 24],
            [230, 40],
          ],
          RED,
        );
        a.poly(
          [
            [198, 40],
            [230, 40],
            [240, 104],
            [186, 104],
          ],
          "#4a4c52",
        );
      },
      table: WOOD,
      things: (a) => {
        a.rect(92, 126, 56, 20, PAPER);
        a.line(
          [
            [98, 131],
            [142, 131],
          ],
          INK,
          3,
        );
        print(a, 98, 136, 20, 2);
        print(a, 124, 136, 18, 2);
        a.line(
          [
            [154, 144],
            [174, 134],
          ],
          RED,
          3,
        );
        for (const x of [44, 190]) {
          a.rect(x, 130, 12, 12, PAPER);
          a.oval(x + 6, 131, 5, 2, INK);
        }
      },
    }),
  },
  ...motifImages(sheet, LOOK_ART),
];

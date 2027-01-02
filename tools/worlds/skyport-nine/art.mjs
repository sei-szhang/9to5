// The pictures of Skyport Nine: neon tubes over a night city.
import { person, star } from "../props.mjs";
import { meetingPicture, figure } from "../meeting-art.mjs";
import { PEOPLE } from "./people.mjs";
import { makeStudio } from "../studio.mjs";
import { motifImages } from "../look-art.mjs";
import { LOOK_ART } from "./looks.mjs";

const NIGHT = "#10142E";
const PANEL = "#1D2450";
const CYAN = "#21E6F0";
const PINK = "#FF3D9A";
const YELLOW = "#FFD23F";
const WHITE = "#F4F7FF";
const GREEN = "#2BD9A6";
const VIOLET = "#9D6BFF";

const S = makeStudio("cyber");

const frame = (title, draw, { w = 240, h = 180 } = {}) => S.picture(w, h, { title }, draw);

/** A flying taxi seen from the side. */
const craft = (a, x, y, s = 1, color = WHITE) => {
  const p = (pts) => pts.map(([px, py]) => [x + px * s, y + py * s]);
  a.blob(
    p([
      [-36, 2],
      [-24, -14],
      [6, -20],
      [28, -14],
      [42, 0],
      [32, 8],
      [-28, 9],
    ]),
    color,
  );
  a.poly(
    p([
      [-8, -16],
      [14, -16],
      [26, -3],
      [-10, -3],
    ]),
    CYAN,
  );
  a.poly(
    p([
      [-34, -2],
      [-48, -16],
      [-30, -12],
    ]),
    color,
  );
  for (const [px, c] of [
    [-18, PINK],
    [18, PINK],
  ]) {
    a.oval(x + px * s, y + 12 * s, 9 * s, 3 * s, c);
    a.line(
      p([
        [px - 4, 18],
        [px - 7, 24],
      ]),
      c,
      1.5,
    );
    a.line(
      p([
        [px + 4, 18],
        [px + 1, 24],
      ]),
      c,
      1.5,
    );
  }
  a.dot(x + 36 * s, y + 1 * s, 3 * s, YELLOW, { flat: true });
  a.line(
    p([
      [-74, -6],
      [-52, -6],
    ]),
    PINK,
    2,
  );
  a.line(
    p([
      [-66, 3],
      [-46, 3],
    ]),
    CYAN,
    2,
  );
};

const emblem = (a) => {
  a.dot(120, 120, 96, PANEL);
  a.line(
    Array.from({ length: 49 }, (_, i) => [
      120 + Math.cos((i / 48) * Math.PI * 2) * 108,
      120 + Math.sin((i / 48) * Math.PI * 2) * 108,
    ]),
    CYAN,
    5,
  );
  for (let i = 0; i < 9; i += 1) {
    const t = (i / 9) * Math.PI * 2 - Math.PI / 2;
    a.dot(120 + Math.cos(t) * 108, 120 + Math.sin(t) * 108, 5, i ? YELLOW : PINK, { flat: true });
  }
  a.poly(
    [
      [104, 160],
      [112, 74],
      [128, 74],
      [136, 160],
    ],
    PANEL,
  );
  a.line(
    [
      [120, 74],
      [120, 36],
    ],
    CYAN,
    3,
  );
  craft(a, 130, 84, 1.35);
  a.text(120, 190, "9", 62, PINK);
};

const stub = (no, label, mark) =>
  S.picture(200, 200, { frame: "card" }, (a) => {
    a.rect(10, 26, 180, 148, PANEL);
    a.line(
      [
        [142, 34],
        [142, 166],
      ],
      CYAN,
      1.5,
    );
    for (let y = 40; y < 166; y += 14) a.dot(142, y, 2.5, NIGHT, { flat: true });
    a.text(76, 46, "SKYPORT NINE", 12, CYAN);
    mark(a);
    a.text(76, 138, label, 15, WHITE);
    a.text(167, 84, no, no.length > 3 ? 17 : 22, PINK);
    for (let i = 0; i < 11; i += 1)
      a.line(
        [
          [154, 100 + i * 5],
          [180, 100 + i * 5],
        ],
        WHITE,
        i % 3 ? 1 : 2.5,
      );
    for (let x = 24, i = 0; x < 128; x += 5, i += 1)
      a.line(
        [
          [x, 150],
          [x, 164],
        ],
        YELLOW,
        i % 4 ? 1 : 3,
      );
  });

const ring = (a, x, y, r, color, width = 3) =>
  a.line(
    Array.from({ length: 25 }, (_, i) => [
      x + Math.cos((i / 24) * Math.PI * 2) * r,
      y + Math.sin((i / 24) * Math.PI * 2) * r,
    ]),
    color,
    width,
  );

const STUBS = {
  "stub-first": [
    "The first flight",
    stub("001", "FIRST FLIGHT", (a) => {
      a.dot(108, 70, 12, YELLOW);
      craft(a, 76, 92, 0.9);
    }),
  ],
  "stub-dog": [
    "The dog's ticket",
    stub("D-1", "ONE DOG", (a) => {
      a.blob(
        [
          [50, 70],
          [62, 66],
          [68, 92],
          [56, 104],
          [46, 92],
        ],
        VIOLET,
      );
      a.blob(
        [
          [102, 70],
          [90, 66],
          [84, 92],
          [96, 104],
          [106, 92],
        ],
        VIOLET,
      );
      a.blob(
        [
          [58, 74],
          [76, 62],
          [94, 74],
          [94, 100],
          [76, 114],
          [58, 100],
        ],
        YELLOW,
      );
      a.dot(68, 84, 3.5, CYAN, { flat: true });
      a.dot(84, 84, 3.5, CYAN, { flat: true });
      a.oval(76, 97, 6, 4, PINK);
      a.curve(
        [
          [68, 106],
          [76, 110],
          [84, 106],
        ],
        PINK,
        2,
      );
    }),
  ],
  "stub-zero": [
    "Seat zero",
    stub("0", "SEAT ZERO", (a) => {
      a.rect(58, 56, 14, 48, VIOLET);
      a.rect(58, 96, 46, 12, VIOLET);
      a.line(
        [
          [64, 108],
          [64, 122],
        ],
        CYAN,
        3,
      );
      a.line(
        [
          [98, 108],
          [98, 122],
        ],
        CYAN,
        3,
      );
      ring(a, 92, 74, 13, PINK);
      for (const [x, y] of [
        [40, 62],
        [116, 96],
        [110, 52],
      ])
        star(a, x, y, 4, YELLOW);
    }),
  ],
  "stub-fog": [
    "The fog night",
    stub("???", "FOG NIGHT", (a) => {
      a.dot(98, 72, 16, YELLOW);
      craft(a, 70, 88, 0.7, VIOLET);
      for (const [y, x0, x1] of [
        [76, 26, 94],
        [92, 52, 128],
        [106, 30, 108],
        [118, 44, 120],
      ])
        a.curve(
          [
            [x0, y],
            [(x0 + x1) / 2, y - 5],
            [x1, y],
          ],
          "#8892B8",
          4,
        );
    }),
  ],
  "stub-wedding": [
    "The wedding party",
    stub("x12", "WEDDING", (a) => {
      ring(a, 64, 90, 22, YELLOW, 4);
      ring(a, 90, 90, 22, PINK, 4);
      a.poly(
        [
          [58, 68],
          [64, 60],
          [70, 68],
          [64, 74],
        ],
        CYAN,
      );
      for (const [x, y] of [
        [36, 62],
        [118, 68],
        [112, 116],
        [40, 114],
      ])
        star(a, x, y, 5, WHITE);
    }),
  ],
  "stub-comet": [
    "The cancelled comet tour",
    stub("VOID", "COMET TOUR", (a) => {
      a.line(
        [
          [34, 114],
          [82, 80],
        ],
        VIOLET,
        8,
      );
      a.line(
        [
          [38, 100],
          [76, 74],
        ],
        CYAN,
        3,
      );
      a.line(
        [
          [50, 118],
          [88, 92],
        ],
        CYAN,
        3,
      );
      a.dot(94, 74, 16, YELLOW);
      a.line(
        [
          [40, 62],
          [112, 116],
        ],
        PINK,
        5,
      );
      for (const [x, y] of [
        [40, 66],
        [118, 98],
        [62, 58],
      ])
        star(a, x, y, 4, WHITE);
    }),
  ],
  "stub-child": [
    "A child's drawing pass",
    stub("1st", "BY ME", (a) => {
      a.rect(30, 54, 92, 66, NIGHT);
      a.curve(
        [
          [42, 94],
          [58, 74],
          [92, 72],
          [110, 92],
        ],
        CYAN,
        3,
      );
      a.line(
        [
          [40, 95],
          [112, 93],
        ],
        CYAN,
        3,
      );
      a.line(
        [
          [60, 80],
          [56, 66],
          [44, 66],
        ],
        PINK,
        3,
      );
      a.line(
        [
          [90, 78],
          [96, 64],
          [108, 66],
        ],
        PINK,
        3,
      );
      ring(a, 58, 104, 6, YELLOW, 2);
      ring(a, 94, 104, 6, YELLOW, 2);
      ring(a, 76, 84, 5, WHITE, 2);
    }),
  ],
  "stub-chief": [
    "The chief's own first ride",
    stub("No.7", "MISS ORA", (a) => {
      craft(a, 92, 108, 0.6, VIOLET);
      person(a, 60, 122, 0.66, { shirt: PINK, style: "bun", hair: "#d8d8f0", arms: "wave" });
      star(a, 104, 66, 8, YELLOW);
    }),
  ],
};

const seat = (id, extra) => figure(PEOPLE.find((p) => p.id === id).person, extra);

export const IMAGES = [
  {
    id: "logo",
    label: "Skyport Nine",
    svg: S.picture(240, 240, { frame: "full" }, (a) => {
      for (const [x, y] of [
        [24, 26],
        [210, 34],
        [36, 210],
        [214, 200],
      ])
        star(a, x, y, 4, WHITE);
      emblem(a);
    }),
  },
  {
    id: "logo-mark",
    label: "The port's mark",
    svg: S.picture(240, 240, { frame: "bare" }, emblem),
  },
  ...Object.entries(STUBS).map(([id, [label, body]]) => ({ id, label, svg: body })),
  {
    id: "old-board",
    label: "A departures board photo",
    svg: frame("Opening week", (a) => {
      a.rect(16, 16, 208, 126, PANEL);
      craft(a, 196, 30, 0.35);
      a.text(96, 33, "DEPARTURES", 12, YELLOW);
      [
        ["HARBOR", "GATE A", GREEN],
        ["OLD TOWN", "GATE B", GREEN],
        ["THE HILLS", "GATE C", GREEN],
        ["LIGHTHOUSE", "GATE D", PINK],
      ].forEach(([to, gate, c], i) => {
        const y = 58 + i * 23;
        a.line(
          [
            [22, y + 7],
            [218, y + 7],
          ],
          VIOLET,
          1,
        );
        a.dot(30, y - 5, 3.5, c, { flat: true });
        a.text(42, y, to, 13, WHITE, { anchor: "start" });
        a.text(204, y, gate, 13, c, { anchor: "end" });
        if (i === 3) {
          a.dot(214, y - 8, 5, YELLOW);
          a.line(
            [
              [214, y - 3],
              [214, y + 3],
            ],
            YELLOW,
            2,
          );
        }
      });
    }),
  },
  {
    id: "seating",
    label: "The lounge seating chart",
    svg: frame("Who sits where", (a) => {
      for (let i = 0; i < 6; i += 1) {
        const x = 24 + (i % 3) * 68;
        const y = 20 + Math.floor(i / 3) * 62;
        const c = i === 2 ? PINK : CYAN;
        a.rect(x, y, 56, 52, PANEL);
        a.rect(x + 14, y + 30, 28, 14, c);
        a.line(
          [
            [x + 16, y + 44],
            [x + 16, y + 50],
          ],
          c,
          2,
        );
        a.line(
          [
            [x + 40, y + 44],
            [x + 40, y + 50],
          ],
          c,
          2,
        );
        if (i === 2) a.text(x + 28, y + 20, "YARROW", 11, PINK);
        else {
          a.dot(x + 28, y + 17, 8, [GREEN, YELLOW, PINK, VIOLET, WHITE, GREEN][i]);
          a.line(
            [
              [x + 18, y + 30],
              [x + 38, y + 30],
            ],
            WHITE,
            3,
          );
        }
      }
    }),
  },
  {
    id: "pad-sketch",
    label: "A mechanic's sketch",
    svg: frame("Which one hums", (a) => {
      a.line(
        [
          [14, 134],
          [226, 134],
        ],
        VIOLET,
        3,
      );
      for (let i = 0; i < 4; i += 1) {
        const x = 36 + i * 56;
        const c = i === 3 ? PINK : CYAN;
        a.poly(
          [
            [x - 14, 112],
            [x + 14, 112],
            [x + 22, 134],
            [x - 22, 134],
          ],
          PANEL,
        );
        a.oval(x, 106, 24, 8, c);
        a.oval(x, 102, 14, 4, c);
        a.text(x, 74, String(i + 1), 18, WHITE);
      }
      // Pad four, circled twice.
      for (const [rx, ry] of [
        [28, 20],
        [25, 25],
      ])
        a.line(
          Array.from({ length: 25 }, (_, i) => [
            204 + Math.cos((i / 24) * Math.PI * 2) * rx,
            112 + Math.sin((i / 24) * Math.PI * 2) * ry,
          ]),
          PINK,
          1.5,
        );
      a.text(196, 38, "hmmm", 14, PINK);
      a.curve(
        [
          [196, 46],
          [186, 56],
          [200, 62],
        ],
        PINK,
        2,
      );
      a.line(
        [
          [20, 30],
          [44, 54],
        ],
        YELLOW,
        6,
      );
      ring(a, 18, 28, 8, YELLOW, 4);
      ring(a, 46, 56, 8, YELLOW, 4);
    }),
  },
  {
    id: "festival",
    label: "The festival poster",
    svg: frame(
      "Three nights of lights",
      (a) => {
        for (const [x, y, c] of [
          [46, 74, CYAN],
          [196, 70, PINK],
          [122, 90, YELLOW],
        ])
          for (let i = 0; i < 10; i += 1) {
            const t = (i / 10) * Math.PI * 2;
            a.line(
              [
                [x + Math.cos(t) * 8, y + Math.sin(t) * 8],
                [x + Math.cos(t) * 26, y + Math.sin(t) * 26],
              ],
              c,
              2,
            );
          }
        a.text(120, 42, "FESTIVAL", 30, PINK);
        craft(a, 90, 120, 0.9);
        craft(a, 190, 140, 0.55, YELLOW);
        a.curve(
          [
            [12, 52],
            [70, 64],
            [120, 52],
            [170, 64],
            [228, 52],
          ],
          WHITE,
          1,
        );
        for (let i = 0; i < 9; i += 1)
          a.dot(22 + i * 24.5, i % 2 ? 62 : 58, 4, [YELLOW, PINK, CYAN][i % 3], { flat: true });
        for (const x of [30, 52, 140, 162]) person(a, x, 166, 0.32, { shirt: VIOLET, arms: "up" });
      },
      { h: 200 },
    ),
  },
  {
    id: "safety",
    label: "A boarding notice",
    svg: frame("Hats on, or held", (a) => {
      a.rect(14, 14, 212, 132, PANEL);
      a.text(120, 36, "BOARD IN ORDER", 16, CYAN);
      craft(a, 184, 92, 0.85);
      [
        [34, PINK, "cap"],
        [76, YELLOW, undefined],
        [118, GREEN, "brim"],
      ].forEach(([x, c, hat], i) => {
        person(a, x, 134, 0.62, { shirt: c, hat, arms: i === 1 ? "up" : "down" });
        a.text(x, 62, String(i + 1), 14, WHITE);
      });
      a.oval(76, 76, 12, 4, VIOLET);
      a.line(
        [
          [18, 138],
          [222, 138],
        ],
        YELLOW,
        3,
      );
    }),
  },
  {
    id: "routes",
    label: "The route map",
    svg: frame("Routes from Nine", (a) => {
      a.blob(
        [
          [14, 118],
          [60, 104],
          [110, 138],
          [60, 146],
          [14, 146],
        ],
        "#1b4a8a",
      );
      for (let x = 30; x < 220; x += 26)
        a.line(
          [
            [x, 16],
            [x, 144],
          ],
          "#3a3f7a",
          1,
        );
      for (let y = 30; y < 140; y += 26)
        a.line(
          [
            [16, y],
            [224, y],
          ],
          "#3a3f7a",
          1,
        );
      [
        [[50, 40], PINK],
        [[200, 46], YELLOW],
        [[48, 128], CYAN],
        [[194, 126], GREEN],
      ].forEach(([[x, y], c]) => {
        a.curve(
          [
            [120, 86],
            [(120 + x) / 2, (86 + y) / 2 - 16],
            [x, y],
          ],
          c,
          3,
        );
        ring(a, x, y, 8, c);
        a.dot(x, y, 3, WHITE, { flat: true });
      });
      a.dot(120, 86, 18, PANEL);
      a.text(120, 93, "9", 20, PINK);
      craft(a, 156, 58, 0.3);
    }),
  },
  {
    id: "staff",
    label: "The night crew",
    svg: frame("Night crew, fog week", (a) => {
      a.rect(14, 118, 212, 26, PANEL);
      [34, 68, 102, 136, 174].forEach((x, i) =>
        person(a, x, 136, 0.82, {
          shirt: [PINK, CYAN, YELLOW, GREEN, WHITE][i],
          hat: i % 2 ? "cap" : undefined,
          style: ["bun", "short", "long", "bald", "short"][i],
          arms: ["down", "wave", "down", "down", "up"][i],
          glasses: i === 3,
        }),
      );
      person(a, 207, 136, 0.45, { shirt: VIOLET });
      a.line(
        [
          [189, 112],
          [200, 120],
        ],
        WHITE,
        3,
      );
      for (const [y, x0, x1] of [
        [52, 14, 110],
        [96, 90, 226],
        [130, 24, 160],
      ])
        a.curve(
          [
            [x0, y],
            [(x0 + x1) / 2, y - 7],
            [x1, y],
          ],
          "#5b6390",
          5,
        );
      craft(a, 176, 34, 0.45);
    }),
  },
  {
    id: "meeting-room",
    label: "The tower table, over the night sky",
    svg: meetingPicture(S, {
      cast: [
        seat("zip"),
        seat("gearhart"),
        seat("ora"),
        seat("tally", { glasses: true }),
        seat("lumi"),
        seat("sable"),
      ],
      bg: NIGHT,
      room: (a) => {
        a.rect(8, 6, 224, 74, PANEL);
        for (const [x, y] of [
          [24, 18],
          [58, 44],
          [96, 14],
          [150, 30],
          [184, 58],
          [214, 16],
          [128, 62],
          [34, 66],
        ])
          a.dot(x, y, 1.6, WHITE);
        for (const x of [82, 158])
          a.line(
            [
              [x, 6],
              [x, 80],
            ],
            CYAN,
            3,
          );
        craft(a, 46, 34, 0.45, PINK);
        craft(a, 196, 36, 0.35, GREEN);
        ring(a, 120, 40, 20, CYAN, 2);
        ring(a, 120, 40, 9, VIOLET, 2);
        a.line(
          [
            [120, 40],
            [134, 26],
          ],
          YELLOW,
          2,
        );
      },
      table: PANEL,
      things: (a) => {
        a.oval(120, 136, 42, 11, CYAN);
        a.oval(120, 135, 34, 7, NIGHT);
        for (const [x, y, c] of [
          [104, 134, PINK],
          [122, 132, YELLOW],
          [140, 137, GREEN],
        ])
          a.dot(x, y, 3, c);
        for (const x of [42, 182]) a.rect(x, 131, 20, 12, VIOLET);
      },
    }),
  },
  ...motifImages(frame, LOOK_ART),
];

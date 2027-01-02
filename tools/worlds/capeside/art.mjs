// The pictures of Capeside Support, in flat comic colors with heavy ink.
import { cat, cloud, house, person, star, table } from "../props.mjs";
import { meetingPicture, figure } from "../meeting-art.mjs";
import { PEOPLE } from "./people.mjs";
import { makeStudio } from "../studio.mjs";
import { motifImages } from "../look-art.mjs";
import { LOOK_ART } from "./looks.mjs";

const INK = "#1B1B2F";
const PAPER = "#FFF6DC";
const RED = "#D7372F";
const BLUE = "#2456C5";
const YELLOW = "#F5C518";
const GREEN = "#2E9E5B";
const PURPLE = "#7B52AB";
const SKY = "#8fd0f2";
const WHITE = "#ffffff";

const S = makeStudio("comic");

const burst = (a, cx, cy, out, inner, color, spikes = 12) =>
  a.poly(
    Array.from({ length: spikes * 2 }, (_, i) => {
      const t = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 ? inner : out;
      return [cx + Math.cos(t) * r, cy + Math.sin(t) * r];
    }),
    color,
  );

const city = (a, base, color = "#5b6fa8", width = 200) => {
  for (let i = 0, x = 8; x < width - 20; i += 1) {
    const w = 22 + ((i * 7) % 16);
    const h = 26 + ((i * 23) % 42);
    a.rect(x, base - h, w, h, color);
    for (let y = base - h + 7; y < base - 8; y += 12)
      a.rect(x + 6, y, 6, 6, YELLOW, { flat: true });
    x += w + 2;
  }
};

/** A collector's card: a hero on a city rooftop, named below. */
const card = (name, bg, draw) =>
  S.picture(200, 200, { frame: "full", bg }, (a) => {
    city(a, 166);
    a.rect(8, 164, 184, 28, YELLOW);
    draw(a);
    a.text(100, 185, name, 15, INK);
  });

const hero = (a, x, y, s, shirt, cape, look = {}) =>
  person(a, x, y, s, { shirt, cape, legs: shirt, arms: "out", ...look });

const emblemShield = (a, x, y) => star(a, x, y, 7, RED);

const FIGURES = {
  "fig-meridian": [
    "Captain Meridian in the wrong cape",
    "CAPTAIN MERIDIAN",
    "#ffd3e2",
    (a) => {
      hero(a, 100, 162, 1.35, RED, "#F48FB1", { arms: "up" });
      a.text(100, 104, "M", 22, YELLOW);
      a.rect(140, 20, 46, 24, WHITE);
      a.text(163, 37, "PINK?!", 12, RED);
    },
  ],
  "fig-gust": [
    "The Gust mid-blur",
    "THE GUST",
    "#bfeaf5",
    (a) => {
      for (const [y, x] of [
        [56, 20],
        [84, 10],
        [112, 24],
        [136, 14],
      ])
        a.line(
          [
            [x, y],
            [x + 56, y],
          ],
          WHITE,
          6,
        );
      cloud(a, 56, 150, 1.1);
      hero(a, 124, 156, 1.3, "#22A6C9", BLUE, { arms: "up", hair: "#e8e8f0" });
    },
  ],
  "fig-stone": [
    "Baby Stone",
    "BABY STONE",
    "#d9e2c2",
    (a) => {
      a.blob(
        [
          [30, 162],
          [44, 128],
          [78, 122],
          [86, 162],
        ],
        "#9A8F86",
      );
      hero(a, 112, 162, 1.1, "#9A8F86", "#2F4858", { skin: "#c9c0b4", style: "bald", mouth: "o" });
      a.blob(
        [
          [136, 36],
          [184, 34],
          [190, 62],
          [156, 66],
          [142, 80],
          [144, 64],
          [132, 56],
        ],
        WHITE,
      );
      a.text(162, 55, "goo.", 18, INK);
      a.line(
        [
          [42, 134],
          [56, 146],
          [52, 160],
        ],
        INK,
        2,
      );
    },
  ],
  "fig-mothwing": [
    "Mothwing in 1971",
    "MOTHWING 1971",
    "#3d3560",
    (a) => {
      a.dot(160, 40, 22, "#fff2a8");
      a.blob(
        [
          [100, 90],
          [30, 30],
          [14, 90],
          [52, 126],
          [100, 108],
        ],
        PURPLE,
      );
      a.blob(
        [
          [100, 90],
          [170, 30],
          [186, 90],
          [148, 126],
          [100, 108],
        ],
        PURPLE,
      );
      for (const [x, y] of [
        [46, 70],
        [154, 70],
        [60, 104],
        [140, 104],
      ])
        a.dot(x, y, 9, YELLOW);
      hero(a, 100, 162, 1.15, "#6B5B95", undefined, { style: "long", hair: "#eadfa0" });
      a.curve(
        [
          [92, 48],
          [80, 32],
          [68, 30],
        ],
        INK,
        2.5,
      );
      a.curve(
        [
          [108, 48],
          [120, 32],
          [132, 30],
        ],
        INK,
        2.5,
      );
    },
  ],
  "fig-pip": [
    "Tuck with no mask",
    "TUCK, UNMASKED",
    "#fff1a8",
    (a) => {
      burst(a, 100, 86, 84, 58, "#ffb347");
      hero(a, 100, 162, 1.3, GREEN, YELLOW, { hair: "#a5521f", mouth: "smile" });
      emblemShield(a, 112, 64);
      a.blob(
        [
          [140, 150],
          [156, 140],
          [176, 146],
          [172, 160],
          [148, 162],
        ],
        INK,
      );
      a.dot(150, 150, 4, WHITE);
      a.dot(166, 151, 4, WHITE);
    },
  ],
  "fig-fizz": [
    "The recalled Dr. Fizz",
    "DR. FIZZ",
    "#c9f0d8",
    (a) => {
      for (const [x, y, r] of [
        [40, 130, 9],
        [32, 104, 6],
        [46, 84, 4],
        [164, 120, 11],
        [172, 90, 6],
      ])
        a.dot(x, y, r, "#8ee6c0");
      hero(a, 100, 162, 1.25, "#EDEFF2", PURPLE, { glasses: true, hair: "#c9c9d6" });
      a.poly(
        [
          [140, 150],
          [152, 122],
          [152, 108],
          [164, 108],
          [164, 122],
          [176, 150],
        ],
        GREEN,
      );
      a.poly(
        [
          [24, 18],
          [176, 10],
          [178, 38],
          [26, 46],
        ],
        RED,
      );
      a.text(101, 36, "RECALLED", 22, WHITE);
    },
  ],
  "fig-villain": [
    "The villain nobody remembers",
    "THE... UM...",
    "#b9bfd0",
    (a) => {
      hero(a, 100, 162, 1.3, "#4B5563", INK, { hat: "brim", mouth: "flat", hair: "#1b1b2f" });
      a.curve(
        [
          [90, 70],
          [100, 74],
          [110, 70],
        ],
        INK,
        3,
      );
      for (const [x, y, s] of [
        [36, 52, 34],
        [164, 64, 26],
        [46, 118, 20],
      ])
        a.text(x, y, "?", s, PURPLE);
    },
  ],
  "fig-marigold": [
    "Marigold at her desk",
    "MARIGOLD",
    "#ffe0b0",
    (a) => {
      a.rect(118, 22, 64, 50, WHITE);
      for (const y of [34, 46, 58])
        a.line(
          [
            [126, y],
            [172, y],
          ],
          BLUE,
          3,
        );
      hero(a, 82, 160, 1.25, "#E8862E", undefined, { style: "bun", arms: "down", glasses: true });
      a.curve(
        [
          [60, 58],
          [60, 34],
          [104, 34],
          [104, 58],
        ],
        INK,
        5,
      );
      a.line(
        [
          [104, 62],
          [96, 72],
        ],
        INK,
        3,
      );
      table(a, 30, 132, 144, "#B98252", 30);
      a.rect(132, 102, 34, 22, "#9fc4e0");
      a.dot(52, 116, 8, RED);
    },
  ],
};

const frame = (title, draw, { w = 240, h = 180, bg = "#bfe0f2" } = {}) =>
  S.picture(w, h, { title, bg }, draw);

/** A shield with a headset: the help desk of heroes. */
const emblem = (a) => {
  a.blob(
    [
      [120, 20],
      [164, 44],
      [206, 54],
      [198, 130],
      [164, 186],
      [120, 218],
      [76, 186],
      [42, 130],
      [34, 54],
      [76, 44],
    ],
    RED,
  );
  a.blob(
    [
      [120, 44],
      [150, 62],
      [184, 70],
      [176, 126],
      [150, 166],
      [120, 190],
      [90, 166],
      [64, 126],
      [56, 70],
      [90, 62],
    ],
    YELLOW,
  );
  a.curve(
    [
      [82, 118],
      [86, 80],
      [120, 68],
      [154, 80],
      [158, 118],
    ],
    INK,
    10,
  );
  a.rect(70, 104, 24, 40, BLUE);
  a.rect(146, 104, 24, 40, BLUE);
  a.curve(
    [
      [160, 142],
      [152, 164],
      [126, 162],
    ],
    INK,
    6,
  );
  a.dot(120, 161, 10, INK);
  star(a, 120, 112, 18, WHITE);
};

const seat = (id, extra) => figure(PEOPLE.find((p) => p.id === id).person, extra);

export const IMAGES = [
  {
    id: "logo",
    label: "Capeside Support",
    svg: S.picture(240, 240, { frame: "full", bg: "#8fd0f2" }, (a) => {
      burst(a, 120, 120, 150, 90, WHITE, 16);
      emblem(a);
      a.rect(24, 196, 192, 34, BLUE);
      a.text(120, 219, "CAPESIDE SUPPORT", 17, WHITE);
    }),
  },
  {
    id: "logo-mark",
    label: "The support shield",
    svg: S.picture(240, 240, { frame: "bare" }, emblem),
  },
  ...Object.entries(FIGURES).map(([id, [label, name, bg, draw]]) => ({
    id,
    label,
    svg: card(name, bg, draw),
  })),
  {
    id: "costume-sketch",
    label: "A costume sketch",
    svg: frame("Sidekick, version 3", (a) => {
      a.rect(16, 14, 208, 128, PAPER);
      for (let x = 32; x < 220; x += 18)
        a.line(
          [
            [x, 16],
            [x, 140],
          ],
          "#d8e4f4",
          1,
        );
      hero(a, 66, 140, 1.15, GREEN, YELLOW);
      emblemShield(a, 78, 54);
      hero(a, 134, 140, 0.7, "#9a9aa8", "#c9c9d6");
      a.line(
        [
          [122, 100],
          [148, 134],
        ],
        RED,
        3,
      );
      a.line(
        [
          [148, 100],
          [122, 134],
        ],
        RED,
        3,
      );
      a.line(
        [
          [84, 52],
          [150, 40],
        ],
        INK,
        2,
      );
      a.rect(150, 26, 68, 28, YELLOW);
      a.text(184, 45, "cover it!", 13, INK);
      a.line(
        [
          [180, 132],
          [208, 92],
        ],
        "#E8862E",
        6,
      );
      a.poly(
        [
          [176, 138],
          [180, 128],
          [185, 134],
        ],
        INK,
      );
    }),
  },
  {
    id: "staff-photo",
    label: "A staff photo",
    svg: frame("The team, all seven", (a) => {
      city(a, 120, "#7d8fc0", 226);
      a.rect(10, 118, 220, 28, "#b98a5a");
      [
        [36, RED, 0],
        [66, "#EDEFF2", 1],
        [96, GREEN, 0],
        [126, "#22A6C9", 1],
        [156, "#E8862E", 0],
        [186, "#9A8F86", 1],
        [211, "#6B5B95", 0],
      ].forEach(([x, c, back], i) =>
        hero(a, x, back ? 126 : 140, 0.62, c, i % 2 ? undefined : YELLOW, {
          arms: ["wave", "down", "up"][i % 3],
          hair: ["#4a3022", "#e8d28a", "#a5521f", "#2b1d16"][i % 4],
          style: ["short", "bun", "long"][i % 3],
        }),
      );
      // Someone is leaning in from the corner.
      person(a, 214, 64, 0.34, { shirt: INK, legs: INK, hat: "brim", arms: "wave" });
    }),
  },
  {
    id: "damage-map",
    label: "The damage map",
    svg: frame("Damage this quarter", (a) => {
      a.rect(14, 14, 212, 130, "#DCE6F2");
      a.blob(
        [
          [14, 110],
          [70, 96],
          [130, 118],
          [190, 100],
          [226, 110],
          [226, 144],
          [14, 144],
        ],
        SKY,
      );
      a.line(
        [
          [14, 72],
          [226, 60],
        ],
        WHITE,
        10,
      );
      a.line(
        [
          [100, 14],
          [112, 120],
        ],
        WHITE,
        10,
      );
      house(a, 40, 58, 0.55);
      house(a, 190, 52, 0.55, { roof: BLUE });
      house(a, 76, 100, 0.55, { roof: GREEN });
      a.rect(132, 82, 26, 26, "#c9b0e0");
      for (const [x, y] of [
        [64, 34],
        [130, 32],
        [166, 84],
        [196, 96],
        [44, 100],
        [130, 112],
        [208, 40],
      ]) {
        burst(a, x, y, 12, 6, YELLOW, 8);
        a.dot(x, y, 4, RED);
      }
    }),
  },
  {
    id: "parade-poster",
    label: "The parade poster",
    svg: frame(
      "Friday, rain or shine",
      (a) => {
        burst(a, 120, 56, 150, 70, "#ffe27a", 18);
        a.text(120, 46, "PARADE!", 36, RED);
        hero(a, 58, 160, 0.95, RED, BLUE, { arms: "wave" });
        hero(a, 182, 160, 0.95, GREEN, YELLOW, { arms: "up" });
        cat(a, 120, 158, 0.9, "#e8862e");
        cloud(a, 120, 86, 0.9);
        a.text(120, 108, "?", 26, PURPLE);
        for (let i = 0; i < 26; i += 1)
          a.rect(
            14 + ((i * 47) % 210),
            62 + ((i * 29) % 96),
            5,
            8,
            [RED, BLUE, GREEN, PURPLE][i % 4],
          );
      },
      { h: 200, bg: "#8fd0f2" },
    ),
  },
  {
    id: "old-poster",
    label: "An old rescue poster",
    svg: frame(
      "Mothwing saves the tram",
      (a) => {
        city(a, 130, "#b0906a", 226);
        a.line(
          [
            [10, 136],
            [230, 136],
          ],
          INK,
          5,
        );
        a.rect(44, 90, 152, 40, YELLOW);
        for (let x = 56; x < 180; x += 32) a.rect(x, 97, 22, 16, SKY);
        a.dot(72, 134, 8, INK);
        a.dot(168, 134, 8, INK);
        a.blob(
          [
            [120, 40],
            [72, 16],
            [68, 52],
            [100, 64],
          ],
          PURPLE,
        );
        a.blob(
          [
            [120, 40],
            [168, 16],
            [172, 52],
            [140, 64],
          ],
          PURPLE,
        );
        hero(a, 120, 90, 0.68, "#6B5B95", undefined, {
          arms: "out",
          style: "long",
          hair: "#eadfa0",
        });
        a.line(
          [
            [96, 62],
            [84, 92],
          ],
          INK,
          2,
        );
        a.line(
          [
            [144, 62],
            [156, 92],
          ],
          INK,
          2,
        );
        // The crowd below, and a very brave hat.
        [22, 44, 66, 174, 196, 218].forEach((x, i) =>
          person(a, x, 146, 0.3, { shirt: [RED, BLUE, GREEN][i % 3], arms: "up" }),
        );
        person(a, 120, 62, 0.3, { shirt: "#6B5B95", hat: "brim" });
      },
      { bg: "#e8d8b0" },
    ),
  },
  {
    id: "badge-rules",
    label: "Badge rules",
    svg: frame("Worn visibly. Thank you.", (a) => {
      a.line(
        [
          [88, 10],
          [112, 44],
        ],
        BLUE,
        6,
      );
      a.line(
        [
          [152, 10],
          [128, 44],
        ],
        BLUE,
        6,
      );
      a.rect(64, 40, 112, 104, WHITE);
      a.rect(108, 34, 24, 14, "#9a9aa8");
      a.rect(64, 52, 112, 18, RED);
      a.text(120, 66, "CAPESIDE", 12, WHITE);
      a.rect(72, 76, 44, 50, SKY);
      person(a, 94, 140, 0.55, { shirt: BLUE });
      a.rect(72, 126, 44, 14, WHITE, { flat: true });
      for (const y of [86, 100, 114])
        a.line(
          [
            [124, y],
            [166, y],
          ],
          INK,
          3,
        );
      star(a, 160, 130, 10, YELLOW);
      a.dot(36, 84, 17, GREEN);
      a.line(
        [
          [27, 84],
          [34, 92],
          [46, 76],
        ],
        WHITE,
        5,
      );
      a.dot(204, 84, 17, RED);
      a.line(
        [
          [196, 76],
          [212, 92],
        ],
        WHITE,
        5,
      );
      a.line(
        [
          [212, 76],
          [196, 92],
        ],
        WHITE,
        5,
      );
    }),
  },
  {
    id: "pow",
    label: "Pow",
    svg: S.picture(200, 200, { frame: "bare" }, (a) => {
      burst(a, 100, 100, 98, 68, YELLOW, 11);
      burst(a, 100, 100, 70, 52, WHITE, 11);
      a.text(100, 116, "POW!", 44, RED);
      star(a, 46, 62, 9, BLUE);
      star(a, 154, 140, 11, GREEN);
    }),
  },
  {
    id: "meeting-room",
    label: "The lounge at Capeside, with tea",
    svg: meetingPicture(S, {
      cast: [
        seat("marigold"),
        seat("fizz", { glasses: true }),
        seat("meridian", { cape: RED }),
        seat("stone"),
        seat("gust"),
        seat("pip"),
      ],
      bg: YELLOW,
      room: (a) => {
        a.rect(10, 8, 150, 74, INK);
        a.rect(14, 12, 142, 66, SKY);
        city(a, 78, "#5b6fa8", 142);
        a.rect(84, 12, 4, 66, INK);
        burst(a, 196, 34, 27, 17, RED);
        a.text(196, 40, "HQ", 18, WHITE, { bold: true });
        a.line(
          [
            [196, 62],
            [196, 84],
          ],
          INK,
          2,
        );
        a.poly(
          [
            [182, 84],
            [210, 84],
            [204, 70],
            [188, 70],
          ],
          PURPLE,
        );
      },
      table: BLUE,
      things: (a) => {
        a.oval(120, 136, 17, 11, RED);
        a.curve(
          [
            [136, 134],
            [148, 128],
            [146, 122],
          ],
          RED,
          5,
        );
        a.curve(
          [
            [104, 130],
            [94, 136],
            [106, 142],
          ],
          RED,
          4,
        );
        a.dot(120, 123, 4, YELLOW);
        for (const x of [42, 74, 164, 196]) {
          a.rect(x - 6, 132, 12, 11, WHITE);
          a.curve(
            [
              [x, 129],
              [x - 3, 124],
              [x + 1, 119],
            ],
            WHITE,
            2,
          );
        }
      },
    }),
  },
  ...motifImages(frame, LOOK_ART),
];

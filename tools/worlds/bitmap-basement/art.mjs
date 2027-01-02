// The pictures of Bitmap Basement: scenes and sprites on one grid of big square pixels.
import { paper, star } from "../props.mjs";
import { meetingPicture, figure } from "../meeting-art.mjs";
import { PEOPLE } from "./people.mjs";
import { makeStudio } from "../studio.mjs";
import { motifImages } from "../look-art.mjs";
import { LOOK_ART } from "./looks.mjs";

const INK = "#16121f";
const PAPER = "#f2eedf";
const RED = "#d9534f";
const BLUE = "#3e6fd8";
const GREEN = "#4fe08a";
const YELLOW = "#f0c445";
const PURPLE = "#7a4fb0";
const BROWN = "#8a5a36";
const GREY = "#8f99a6";
const NIGHT = "#2a2142";

const S = makeStudio("pixel");

const PALETTE = {
  r: RED,
  b: BLUE,
  g: GREEN,
  y: YELLOW,
  p: PURPLE,
  n: BROWN,
  s: GREY,
  k: INK,
  w: PAPER,
};

/** A sprite from rows of letters, one letter a square; a dot is empty. */
const sprite = (a, rows, size, x0, y0) =>
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (PALETTE[c]) a.rect(x0 + x * size, y0 + y * size, size, size, PALETTE[c], { flat: true });
    }),
  );

const SPRITES = {
  "first-hero": [
    "...rrrrrr...",
    "..rrrrrrrr..",
    "..rwwwwwwr..",
    ".swkwwwwkws.",
    "..wwwrrwww..",
    "..bbbbbbbb..",
    ".wbbyyyybbw.",
    ".wbbbbbbbbw.",
    "...bbbbbb...",
    "...bb..bb...",
    "...bb..bb...",
    "..nnn..nnn..",
  ],
  "square-dragon": [
    "yg........gy",
    "gg........gg",
    "gggggggggggg",
    "gwkggggggkwg",
    "gggggggggggg",
    "gkkkkkkkkkkg",
    "gwrwrwrwrwrg",
    "ggggyyyygggg",
    "rgggyyyygggr",
    "g.ggyyyygg.g",
    "..gg....gg..",
    ".ggg....ggg.",
  ],
  "toothed-key": [
    "..yyyy......",
    ".yy..yy.....",
    "yy....yy....",
    "yw....yy....",
    "yy....yy....",
    ".yy..yy.....",
    "..yyyyyy....",
    "......yyy...",
    ".......yyyyy",
    "........yyyw",
    ".........w.y",
    "..........w.",
  ],
  "bush-cloud": [
    "............",
    ".....ggg....",
    "..gggggggg..",
    ".gggwggggg..",
    "gggwwgggggg.",
    "ggggggggwggg",
    "gwgggggggggg",
    "ggggggwggggg",
    ".gggggggggg.",
    "..ggg..ggg..",
    ".....nn.....",
    "....nnnn....",
  ],
  "unused-boss": [
    "s..........s",
    "ss........ss",
    ".pp.pppp.pp.",
    "..pppppppp..",
    ".prrppprrpp.",
    "pppppppppppp",
    "p.kwkwkwkw.p",
    "pp.kkkkkk.pp",
    "ppp.wkwk.ppp",
    "..pppppppp..",
    "..pp....pp..",
    ".yyy....yyy.",
  ],
  "two-frame-cat": [
    "y.....y.....",
    "yy...yy.....",
    "yyyyyyy.....",
    "ygkygky.....",
    "yyyryyy...yy",
    "wwwwwww....y",
    ".yyyyy.....y",
    ".ynynyyyyyyy",
    ".yyyyyyyyyy.",
    ".yy.....yy..",
    ".y.......y..",
    "ww......ww..",
  ],
  "debug-skull": [
    "...wwwwww...",
    "..wwwwwwww..",
    ".wwwwwwwwww.",
    "wwkkkwwkkkww",
    "wwkrkwwkrkww",
    "wwkkkwwkkkww",
    "wwwwwkkwwwww",
    ".wwwwkkwwww.",
    "..wwwwwwww..",
    "..wkwkwkww..",
    "..wkwkwkww..",
    "............",
  ],
  "ending-star": [
    ".....yy.....",
    "....ywyy....",
    "....ywyy....",
    "yyyyywyyyyyy",
    ".yywyyyyyyy.",
    "..yykyykyy..",
    "...ykyyky...",
    "...yyyyyy...",
    "..yyyrryyy..",
    "..yyy..yyy..",
    ".yy......yy.",
    ".y........y.",
  ],
};

/** A printed sprite on a square of paper. */
const printed = (id) =>
  S.picture(200, 200, { frame: "card" }, (a) => {
    if (id === "debug-skull") a.rect(22, 20, 156, 156, BLUE, { flat: true });
    sprite(a, SPRITES[id], 12, 28, 26);
  });

const sheet = (title, draw, bg = NIGHT, w = 240, h = 180) => S.picture(w, h, { title, bg }, draw);

/** The level map, pinned upside down: the dead end at the top of level eight is a door. */
const turned = (svg) =>
  svg.replace(/(<svg[^>]*>)(.*)(<\/svg>)/, "$1<g transform='rotate(180 120 90)'>$2</g>$3");
const levelMap = () =>
  turned(
    sheet("", (a) => {
      a.text(120, 24, "WORLD MAP", 14, YELLOW);
      const rooms = [
        [24, 34],
        [76, 34],
        [128, 34],
        [128, 82],
        [76, 82],
        [24, 82],
        [24, 130],
        [76, 130],
      ];
      for (let i = 0; i + 1 < rooms.length; i += 1) {
        const [x, y] = rooms[i];
        const [nx, ny] = rooms[i + 1];
        a.line(
          [
            [x + 20, y + 16],
            [nx + 20, ny + 16],
          ],
          GREY,
          8,
        );
      }
      rooms.forEach(([x, y], i) => {
        a.rect(x, y, 40, 32, i === 7 ? RED : BLUE);
        a.text(x + 20, y + 24, String(i + 1), 16, PAPER);
      });
      a.line(
        [
          [116, 146],
          [176, 146],
        ],
        GREEN,
        8,
      );
      a.rect(176, 130, 36, 32, GREEN);
      a.text(194, 154, "?", 16, INK);
      // Scenery between the rooms: trees, water and a tiny hero at the start.
      a.blob(
        [
          [176, 36],
          [214, 40],
          [218, 70],
          [192, 80],
          [172, 64],
        ],
        "#2f8f6b",
      );
      a.blob(
        [
          [184, 86],
          [220, 90],
          [214, 118],
          [180, 112],
        ],
        "#9ad1f5",
      );
      sprite(a, SPRITES["first-hero"], 2, 4, 36);
    }),
  );

const scores = sheet("", (a) => {
  a.rect(18, 12, 204, 156, INK, { flat: true });
  a.text(120, 36, "HIGH SCORES", 26, YELLOW);
  [
    ["1  TPE", "99990"],
    ["2  PAR", "41200"],
    ["3  HEX", "40960"],
    ["4  DOT", "00500"],
  ].forEach(([name, score], i) => {
    const y = 66 + i * 24;
    a.text(48, y, name, 16, i ? PAPER : RED, { anchor: "start" });
    a.text(200, y, score, 16, i ? GREEN : RED, { anchor: "end" });
  });
  star(a, 32, 60, 10, YELLOW);
  sprite(a, SPRITES["square-dragon"], 2, 24, 140);
  sprite(a, SPRITES["debug-skull"], 2, 192, 140);
});

const memory = () =>
  sheet("", (a) => {
    a.rect(14, 10, 212, 160, PAPER);
    a.text(120, 28, "MEMORY CHART", 14, INK);
    for (let i = 0; i < 40; i += 1) {
      const color =
        i === 27 ? YELLOW : i === 26 ? RED : [BLUE, GREEN, PURPLE, GREY][Math.floor(i / 10)];
      a.rect(24 + (i % 8) * 24, 34 + Math.floor(i / 8) * 20, 22, 18, color);
    }
    a.text(120, 148, "RED = MUSIC COUNT", 12, RED);
    a.text(120, 164, "YELLOW = DO NOT", 12, INK);
  });

const seat = (id, extra) => figure(PEOPLE.find((p) => p.id === id).person, extra);

export const IMAGES = [
  {
    id: "logo",
    label: "Bitmap Basement",
    svg: S.picture(240, 240, { frame: "full", bg: INK }, (a) => {
      for (let i = 0; i < 12; i += 1)
        for (let j = 0; j < 2; j += 1) a.rect(i * 20, 138 + j * 10, 18, 8, j ? "#4a3a66" : PURPLE);
      sprite(a, SPRITES["square-dragon"], 8, 72, 40);
      sprite(a, SPRITES["first-hero"], 4, 16, 90);
      sprite(a, SPRITES["toothed-key"], 3, 186, 70);
      for (const [x, y] of [
        [30, 34],
        [204, 30],
        [52, 58],
      ])
        star(a, x, y, 8, YELLOW);
      a.text(120, 190, "BITMAP", 30, YELLOW);
      a.text(120, 222, "BASEMENT", 30, GREEN);
    }),
  },
  {
    id: "logo-mark",
    label: "The square dragon, no background",
    svg: S.picture(240, 240, { frame: "bare" }, (a) =>
      sprite(a, SPRITES["square-dragon"], 18, 12, 12),
    ),
  },
  { id: "level-map", label: "The level map", svg: levelMap() },
  { id: "high-scores", label: "High scores", svg: scores },
  { id: "memory-chart", label: "The memory chart", svg: memory() },
  {
    id: "poster-hero",
    label: "The box art, draft",
    svg: sheet(
      "SQUARE DRAGON",
      (a) => {
        a.rect(10, 10, 160, 206, BLUE, { flat: true });
        a.dot(136, 44, 22, YELLOW);
        a.poly(
          [
            [10, 180],
            [50, 100],
            [92, 180],
          ],
          PURPLE,
        );
        a.poly(
          [
            [60, 180],
            [120, 86],
            [170, 180],
          ],
          "#4a3a66",
        );
        a.rect(10, 180, 160, 36, "#2f8f6b");
        sprite(a, SPRITES["square-dragon"], 4, 112, 90);
        sprite(a, SPRITES["first-hero"], 8, 16, 100);
        a.line(
          [
            [108, 156],
            [128, 116],
          ],
          PAPER,
          4,
        );
        for (const [x, y] of [
          [30, 30],
          [66, 52],
          [100, 26],
        ])
          star(a, x, y, 6, PAPER);
      },
      NIGHT,
      180,
      240,
    ),
  },
  {
    id: "rules",
    label: "Factory form 7-B",
    svg: sheet(
      "",
      (a) => {
        paper(a, 14, 14, 152, 212, PAPER);
        a.text(90, 38, "FORM 7-B", 28, INK);
        a.text(90, 66, "TWO COPIES", 14, INK);
        a.text(90, 90, "SIGN IN BLUE", 12, BLUE);
        a.text(90, 112, "BY THURSDAY", 12, RED);
        a.text(90, 134, "17:00", 12, RED);
        for (const y of [144, 154])
          a.line(
            [
              [26, y],
              [152, y],
            ],
            GREY,
            2,
          );
        a.line(
          [
            [34, 172],
            [46, 160],
            [54, 176],
            [66, 162],
            [78, 170],
            [96, 166],
          ],
          BLUE,
          3,
        );
        a.line(
          [
            [26, 182],
            [110, 182],
          ],
          INK,
          2,
        );
        a.dot(132, 190, 22, RED);
        a.text(132, 196, "OK", 14, PAPER);
        sprite(a, SPRITES["debug-skull"], 2, 30, 194);
        a.rect(68, 8, 44, 14, GREY);
      },
      NIGHT,
      180,
      240,
    ),
  },
  {
    id: "sixteen",
    label: "Sixteen colors",
    svg: sheet("THE SIXTEEN", (a) => {
      const colors = [
        INK,
        PAPER,
        RED,
        BLUE,
        GREEN,
        YELLOW,
        PURPLE,
        BROWN,
        GREY,
        "#f29ab2",
        "#2f8f6b",
        "#e07b39",
        "#9ad1f5",
        "#4a3a66",
        "#c7d36f",
        "#5a2f2f",
      ];
      a.rect(16, 14, 208, 96, PAPER);
      colors.forEach((c, i) => {
        const x = 26 + (i % 8) * 24;
        const y = 24 + Math.floor(i / 8) * 40;
        a.rect(x, y + 8, 20, 26, c);
        a.rect(x + 4, y + 2, 12, 8, GREY);
      });
      a.text(120, 134, "NO SEVENTEENTH. -L", 12, RED);
    }),
  },
  {
    id: "pizza",
    label: "Pizza rota",
    svg: sheet("PIZZA ROTA", (a) => {
      paper(a, 10, 14, 182, 130, PAPER);
      ["MON MARGHERITA", "TUE MUSHROOM", "WED EVERYTHING", "THU YOU DECIDE"].forEach((s, i) => {
        a.text(16, 40 + i * 30, s, 12, INK, { anchor: "start" });
        a.line(
          [
            [16, 48 + i * 30],
            [184, 48 + i * 30],
          ],
          GREY,
          2,
        );
      });
      // A slice, still hot.
      a.poly(
        [
          [196, 46],
          [230, 46],
          [213, 130],
        ],
        YELLOW,
      );
      a.poly(
        [
          [194, 36],
          [232, 36],
          [230, 50],
          [196, 50],
        ],
        "#e07b39",
      );
      for (const [x, y] of [
        [206, 62],
        [219, 72],
        [212, 96],
      ])
        a.dot(x, y, 7, RED);
      for (const [x, y] of [
        [219, 56],
        [208, 80],
      ])
        a.dot(x, y, 4, "#2f8f6b");
      for (const x of [202, 213, 224])
        a.line(
          [
            [x, 28],
            [x + 4, 20],
            [x, 12],
          ],
          PAPER,
          2,
        );
    }),
  },
  {
    id: "cables",
    label: "Cable sign",
    svg: sheet("THE GREY ONE", (a) => {
      a.rect(16, 14, 208, 40, YELLOW);
      for (let x = 16; x < 220; x += 24)
        a.poly(
          [
            [x, 14],
            [x + 10, 14],
            [x + 2, 24],
          ],
          INK,
          { flat: true },
        );
      a.text(120, 46, "DO NOT PULL", 26, INK);
      a.rect(16, 64, 34, 84, GREY);
      a.rect(190, 64, 34, 84, GREY);
      [GREY, RED, YELLOW].forEach((c, i) => {
        const y = 78 + i * 24;
        a.curve(
          [
            [46, y],
            [92, y + 22 - i * 16],
            [148, y - 16 + i * 14],
            [194, y],
          ],
          c,
          6,
        );
        for (const x of [30, 208]) a.dot(x, y, 6, INK);
      });
      // A hand reaching, and thinking better of it.
      a.blob(
        [
          [104, 148],
          [110, 118],
          [118, 112],
          [122, 126],
          [136, 124],
          [140, 150],
        ],
        "#dfa97c",
      );
      a.rect(100, 146, 46, 12, BLUE);
      a.text(168, 148, "!", 28, RED);
    }),
  },
  ...Object.keys(SPRITES).map((id) => ({ id, label: id.replace(/-/g, " "), svg: printed(id) })),
  {
    id: "meeting-room",
    label: "The meeting room in the basement",
    svg: meetingPicture(S, {
      cast: [
        seat("vic"),
        seat("nova"),
        seat("hex"),
        seat("lumen"),
        seat("parity", { glasses: true }),
        seat("dot"),
      ],
      bg: NIGHT,
      room: (a) => {
        a.rect(16, 8, 76, 24, GREY);
        a.rect(20, 12, 68, 16, "#6fb7e0");
        for (let x = 24; x < 88; x += 10) a.rect(x, 20, 3, 8, GREEN);
        a.rect(110, 14, 62, 44, PAPER);
        a.line(
          [
            [118, 48],
            [118, 32],
            [134, 32],
            [134, 42],
            [150, 42],
            [150, 22],
            [162, 22],
          ],
          RED,
          3,
        );
        a.rect(158, 18, 8, 8, YELLOW);
        a.rect(186, 22, 40, 34, GREY);
        a.rect(190, 26, 32, 24, INK);
        for (const [x, y, w] of [
          [194, 30, 16],
          [194, 36, 22],
          [194, 42, 10],
        ])
          a.rect(x, y, w, 3, GREEN);
        a.line(
          [
            [0, 4],
            [240, 4],
          ],
          PURPLE,
          3,
        );
      },
      table: BROWN,
      things: (a) => {
        a.rect(92, 128, 48, 18, PAPER);
        a.poly(
          [
            [98, 131],
            [134, 131],
            [116, 144],
          ],
          YELLOW,
        );
        for (const [x, y] of [
          [108, 134],
          [122, 133],
          [116, 139],
        ])
          a.dot(x, y, 2, RED);
        for (const x of [40, 186]) {
          a.rect(x, 126, 12, 18, x < 100 ? RED : BLUE);
          a.rect(x, 130, 12, 3, PAPER);
        }
        a.line(
          [
            [148, 144],
            [166, 132],
            [178, 146],
            [200, 150],
          ],
          INK,
          2,
        );
      },
    }),
  },
  ...motifImages(sheet, LOOK_ART),
];

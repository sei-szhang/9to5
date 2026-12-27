// The pictures of Bitmap Basement, drawn as SVG in big square pixels.

const INK = "#16121F";
const PAPER = "#F2EEDF";
const RED = "#D9534F";
const BLUE = "#3E6FD8";
const GREEN = "#4FE08A";
const YELLOW = "#F0C445";
const PURPLE = "#7A4FB0";
const BROWN = "#8A5A36";
const GREY = "#8F99A6";

const svg = (w, h, body) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${String(w)} ${String(h)}' shape-rendering='crispEdges'>${body}</svg>`;
const rect = (x, y, w, h, fill) =>
  `<rect x='${String(x)}' y='${String(y)}' width='${String(w)}' height='${String(h)}' fill='${fill}'/>`;
const text = (x, y, s, size = 16, fill = INK, anchor = "middle") =>
  `<text x='${String(x)}' y='${String(y)}' font-family='monospace' font-weight='bold' font-size='${String(size)}' fill='${fill}' text-anchor='${anchor}'>${s}</text>`;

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

/** A sprite from rows of letters, one letter a pixel; a dot is empty. */
const pixels = (rows, size, x0 = 0, y0 = 0) =>
  rows
    .flatMap((row, y) =>
      [...row].map((c, x) =>
        PALETTE[c] ? rect(x0 + x * size, y0 + y * size, size, size, PALETTE[c]) : "",
      ),
    )
    .join("");

/** A printed sprite on a square of paper. */
const printed = (rows) => svg(200, 200, rect(10, 10, 180, 180, PAPER) + pixels(rows, 16, 36, 36));

const SPRITES = {
  "first-hero": [
    "..rrrr..",
    ".rwwwwr.",
    ".wkwwkw.",
    ".wwwwww.",
    "..bbbb..",
    ".bbbbbb.",
    "..b..b..",
    ".nn..nn.",
  ],
  "square-dragon": [
    "gg....gg",
    "gggggggg",
    "gkggggkg",
    "gggggggg",
    "gwwwwwwg",
    "gggyyggg",
    "g.gggg.g",
    "gg....gg",
  ],
  "toothed-key": [
    ".yyy....",
    "yy.yy...",
    "y...y...",
    "yy.yy...",
    ".yyy....",
    "..yyyyyy",
    "....y.wy",
    "....y..w",
  ],
  "bush-cloud": [
    "........",
    "...gg...",
    ".gggggg.",
    "gggwgggg",
    "gwgggggg",
    "gggggwgg",
    ".gggggg.",
    "...nn...",
  ],
  "unused-boss": [
    "p......p",
    "pp....pp",
    ".pppppp.",
    "prpppprp",
    "pppppppp",
    ".pwpwpw.",
    "..pppp..",
    ".pp..pp.",
  ],
  "two-frame-cat": [
    "y....y..",
    "yy..yy..",
    "yyyyyy..",
    "ykyyky..",
    "yyrryy..",
    ".yyyy..y",
    ".y..y.y.",
    ".y..yy..",
  ],
  "debug-skull": [
    "..wwww..",
    ".wwwwww.",
    "wkkwwkkw",
    "wkkwwkkw",
    "wwwkkwww",
    ".wwwwww.",
    "..wkwk..",
    "..wkwk..",
  ],
  "ending-star": [
    "...yy...",
    "...yy...",
    "yyyyyyyy",
    ".yyyyyy.",
    "..yyyy..",
    ".yyyyyy.",
    ".yy..yy.",
    "yy....yy",
  ],
};

const frame = (w, h, body) =>
  svg(w, h, rect(0, 0, w, h, INK) + rect(6, 6, w - 12, h - 12, PAPER) + body);

/** The level map, hung upside down: the dead end at the top of level eight is a door. */
const levelMap = () => {
  let body = "";
  const rooms = [
    [30, 40],
    [78, 40],
    [126, 40],
    [126, 84],
    [78, 84],
    [30, 84],
    [30, 128],
    [78, 128],
  ];
  rooms.forEach(([x, y], i) => {
    body += rect(x, y, 36, 30, i === 7 ? RED : BLUE);
    body += `<g transform='rotate(180 ${String(x + 18)} ${String(y + 15)})'>${text(x + 18, y + 21, String(i + 1), 16, PAPER)}</g>`;
  });
  body += rect(174, 128, 30, 30, GREEN) + rect(114, 140, 60, 6, GREEN);
  body += `<g transform='rotate(180 189 144)'>${text(189, 150, "?", 18, INK)}</g>`;
  body += `<g transform='rotate(180 120 20)'>${text(120, 26, "WORLD MAP", 16)}</g>`;
  return frame(240, 180, body);
};

const scores = frame(
  240,
  180,
  text(120, 34, "HIGH SCORES", 18, PURPLE) +
    [
      ["1  TPE", "99990"],
      ["2  PAR", "41200"],
      ["3  HEX", "40960"],
      ["4  DOT", "00500"],
    ]
      .map(
        ([a, b], i) =>
          text(40, 68 + i * 28, a, 18, INK, "start") +
          text(200, 68 + i * 28, b, 18, i ? INK : RED, "end"),
      )
      .join(""),
);

const memory = () => {
  let body = text(120, 28, "MEMORY CHART", 16);
  for (let i = 0; i < 40; i += 1) {
    const x = 24 + (i % 8) * 24;
    const y = 40 + Math.floor(i / 8) * 22;
    body += rect(
      x,
      y,
      22,
      20,
      i === 27 ? YELLOW : i === 26 ? RED : [BLUE, GREEN, PURPLE, GREY][Math.floor(i / 10)],
    );
  }
  body += text(120, 166, "RED = MUSIC COUNT  YELLOW = DO NOT", 10);
  return frame(240, 180, body);
};

export const IMAGES = [
  {
    id: "logo",
    label: "Bitmap Basement",
    svg: svg(
      240,
      240,
      rect(0, 0, 240, 240, INK) +
        pixels(SPRITES["square-dragon"], 16, 56, 40) +
        text(120, 196, "BITMAP", 30, YELLOW) +
        text(120, 224, "BASEMENT", 30, GREEN),
    ),
  },
  {
    id: "logo-mark",
    label: "The square dragon, no background",
    svg: svg(240, 240, pixels(SPRITES["square-dragon"], 26, 16, 16)),
  },
  { id: "level-map", label: "The level map", svg: levelMap() },
  { id: "high-scores", label: "High scores", svg: scores },
  { id: "memory-chart", label: "The memory chart", svg: memory() },
  {
    id: "poster-hero",
    label: "The box art, draft",
    svg: frame(
      180,
      240,
      rect(14, 14, 152, 190, BLUE) +
        pixels(SPRITES["first-hero"], 14, 34, 90) +
        pixels(SPRITES["square-dragon"], 8, 96, 30) +
        text(90, 228, "SQUARE DRAGON", 14),
    ),
  },
  {
    id: "rules",
    label: "Factory form 7-B",
    svg: frame(
      180,
      240,
      text(90, 36, "FORM 7-B", 20) +
        text(90, 66, "TWO COPIES", 14) +
        text(90, 90, "SIGN IN BLUE", 14, BLUE) +
        text(90, 114, "BY THURSDAY 17:00", 13, RED) +
        [140, 158, 176, 194].map((y) => rect(24, y, 132, 4, GREY)).join(""),
    ),
  },
  {
    id: "sixteen",
    label: "Sixteen colors",
    svg: frame(
      240,
      180,
      text(120, 30, "THE SIXTEEN", 16) +
        Array.from({ length: 16 }, (_, i) =>
          rect(
            28 + (i % 8) * 23,
            46 + Math.floor(i / 8) * 40,
            21,
            34,
            [
              INK,
              PAPER,
              RED,
              BLUE,
              GREEN,
              YELLOW,
              PURPLE,
              BROWN,
              GREY,
              "#F29AB2",
              "#2F8F6B",
              "#E07B39",
              "#9AD1F5",
              "#4A3A66",
              "#C7D36F",
              "#5A2F2F",
            ][i],
          ),
        ).join("") +
        text(120, 150, "NO SEVENTEENTH.  -L", 13, RED),
    ),
  },
  {
    id: "pizza",
    label: "Pizza rota",
    svg: frame(
      240,
      180,
      text(120, 34, "PIZZA ROTA", 18, RED) +
        text(120, 68, "MON MARGHERITA", 14) +
        text(120, 92, "TUE MUSHROOM", 14) +
        text(120, 116, "WED EVERYTHING", 14) +
        text(120, 140, "THU YOU DECIDE", 14),
    ),
  },
  {
    id: "cables",
    label: "Cable sign",
    svg: frame(
      240,
      180,
      text(120, 44, "DO NOT PULL", 24, RED) +
        text(120, 78, "THE GREY ONE", 20) +
        rect(30, 108, 180, 10, GREY) +
        rect(30, 130, 180, 10, RED) +
        rect(30, 152, 180, 10, YELLOW),
    ),
  },
  ...Object.entries(SPRITES).map(([id, rows]) => ({
    id,
    label: id.replace(/-/g, " "),
    svg: printed(rows),
  })),
];

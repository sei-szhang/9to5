// The pictures of Capeside Support, drawn as SVG in flat comic colors with heavy ink.

const INK = "#1B1B2F";
const PAPER = "#FFF6DC";
const RED = "#D7372F";
const BLUE = "#2456C5";
const YELLOW = "#F5C518";
const GREEN = "#2E9E5B";
const PURPLE = "#7B52AB";
const SKIN = "#E0AC69";

const svg = (w, h, body) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${String(w)} ${String(h)}'>${body}</svg>`;
const rect = (x, y, w, h, fill, stroke = INK) =>
  `<rect x='${String(x)}' y='${String(y)}' width='${String(w)}' height='${String(h)}' fill='${fill}' stroke='${stroke}' stroke-width='4'/>`;
const path = (d, fill = "none", width = 4) =>
  `<path d='${d}' fill='${fill}' stroke='${INK}' stroke-width='${String(width)}' stroke-linecap='round' stroke-linejoin='round'/>`;
const dot = (x, y, r, fill) =>
  `<circle cx='${String(x)}' cy='${String(y)}' r='${String(r)}' fill='${fill}' stroke='${INK}' stroke-width='3'/>`;
const text = (x, y, s, size = 16, fill = INK) =>
  `<text x='${String(x)}' y='${String(y)}' font-family='sans-serif' font-weight='bold' font-size='${String(size)}' fill='${fill}' text-anchor='middle'>${s}</text>`;

/** A little hero: cape, body, head, with what tells them apart drawn on top. */
const hero = (x, y, suit, cape, extra = "") =>
  `<g transform='translate(${String(x)} ${String(y)})'>` +
  path("M-26 -8L-44 62H44L26 -8Z", cape) +
  path("M-20 -6H20L17 40H-17Z", suit) +
  path("M-15 40V66M15 40V66", "none", 9) +
  dot(0, -28, 20, SKIN) +
  dot(-7, -30, 2, INK) +
  dot(7, -30, 2, INK) +
  path("M-8 -20Q0 -13 8 -20", "none", 3) +
  extra +
  `</g>`;

const card = (body) => svg(200, 200, rect(6, 6, 188, 188, PAPER) + body);

const FIGURES = {
  "fig-meridian": [
    "Captain Meridian in the wrong cape",
    hero(100, 90, RED, "#F48FB1", text(0, 14, "M", 20, YELLOW)),
  ],
  "fig-gust": [
    "The Gust mid-blur",
    path("M20 70H70M14 100H62M26 130H70", "none", 5) + hero(122, 90, "#22A6C9", BLUE),
  ],
  "fig-stone": [
    "Baby Stone",
    hero(100, 105, "#9A8F86", "#2F4858", rect(-9, 2, 18, 12, PAPER)) + text(100, 40, "goo.", 20),
  ],
  "fig-mothwing": [
    "Mothwing in 1971",
    path("M100 90Q30 20 36 110ZM100 90Q170 20 164 110Z", PURPLE) +
      hero(100, 92, "#6B5B95", "#C9A0DC") +
      text(100, 186, "1971", 18),
  ],
  "fig-pip": [
    "Tuck with no mask",
    hero(100, 92, GREEN, YELLOW, path("M10 -26l3 5 5 1-4 4 1 5-5-3-5 3 1-5-4-4 5-1z", RED, 1)),
  ],
  "fig-fizz": [
    "The recalled Dr. Fizz",
    hero(100, 92, "#EDEFF2", PURPLE, path("M-12 -46L0 -62L12 -46", PURPLE)) +
      text(100, 36, "RECALLED", 20, RED),
  ],
  "fig-villain": [
    "The villain nobody remembers",
    hero(100, 92, "#4B5563", INK, rect(-22, -52, 44, 10, INK) + rect(-13, -70, 26, 18, INK)) +
      text(100, 186, "?", 24),
  ],
  "fig-marigold": [
    "Marigold at her desk",
    hero(100, 80, "#E8862E", "#E8862E") + rect(36, 130, 128, 34, "#B98252") + dot(146, 118, 9, RED),
  ],
};

const frame = (title, body, w = 240, h = 180) =>
  svg(
    w,
    h,
    rect(0, 0, w, h, INK) +
      rect(9, 9, w - 18, h - 18, PAPER) +
      body +
      text(w / 2, h - 18, title, 15),
  );

/** A shield with a headset: the help desk of heroes. */
const emblem =
  path("M120 24L204 56Q200 164 120 214Q40 164 36 56Z", RED, 6) +
  path("M120 44L184 68Q180 150 120 188Q60 150 56 68Z", YELLOW) +
  path("M84 116Q84 74 120 74T156 116", "none", 9) +
  rect(74, 108, 18, 34, BLUE) +
  rect(148, 108, 18, 34, BLUE) +
  path("M157 142Q150 162 126 160", "none", 6) +
  dot(122, 160, 8, INK);

export const IMAGES = [
  {
    id: "logo",
    label: "Capeside Support",
    svg: svg(240, 240, rect(0, 0, 240, 240, PAPER) + emblem),
  },
  { id: "logo-mark", label: "The support shield", svg: svg(240, 240, emblem) },
  ...Object.entries(FIGURES).map(([id, [label, body]]) => ({ id, label, svg: card(body) })),
  {
    id: "costume-sketch",
    label: "A costume sketch",
    svg: frame(
      "Sidekick, version 3",
      hero(100, 62, GREEN, YELLOW, path("M10 -26l3 5 5 1-4 4 1 5-5-3-5 3 1-5-4-4 5-1z", RED, 1)) +
        path("M114 36L164 30", "none", 2) +
        text(186, 34, "star mark", 13),
    ),
  },
  {
    id: "staff-photo",
    label: "A staff photo",
    svg: frame(
      "The team, all seven",
      [
        [34, RED],
        [63, "#EDEFF2"],
        [92, GREEN],
        [121, "#22A6C9"],
        [150, "#E8862E"],
        [179, "#9A8F86"],
        [208, "#6B5B95"],
      ]
        .map(
          ([x, c]) => `<g transform='translate(${String(x)} 80) scale(.5)'>${hero(0, 0, c, c)}</g>`,
        )
        .join("") + `<g transform='translate(222 44) scale(.3)'>${hero(0, 0, INK, INK)}</g>`,
    ),
  },
  {
    id: "damage-map",
    label: "The damage map",
    svg: frame(
      "Damage this quarter",
      rect(40, 26, 160, 110, "#DCE6F2") +
        path("M40 80H200M110 26V136", "none", 2) +
        [
          [70, 52],
          [92, 60],
          [150, 44],
          [168, 112],
          [80, 110],
          [136, 98],
        ]
          .map(([x, y]) => dot(x, y, 7, RED))
          .join(""),
    ),
  },
  {
    id: "parade-poster",
    label: "The parade poster",
    svg: frame(
      "Friday, rain or shine",
      text(120, 48, "PARADE!", 30, RED) + hero(70, 90, RED, BLUE) + hero(170, 90, GREEN, YELLOW),
      240,
      200,
    ),
  },
  {
    id: "old-poster",
    label: "An old rescue poster",
    svg: frame(
      "Mothwing saves the tram",
      rect(30, 100, 180, 34, YELLOW) +
        dot(60, 140, 8, INK) +
        dot(180, 140, 8, INK) +
        `<g transform='translate(120 56) scale(.6)'>${hero(0, 0, "#6B5B95", PURPLE)}</g>`,
    ),
  },
  {
    id: "badge-rules",
    label: "Badge rules",
    svg: frame(
      "Worn visibly. Thank you.",
      rect(70, 34, 100, 100, PAPER) + dot(120, 70, 18, SKIN) + rect(88, 100, 64, 18, BLUE),
    ),
  },
  {
    id: "pow",
    label: "Pow",
    svg: svg(
      200,
      200,
      path(
        "M100 8L122 56L172 30L156 84L196 108L148 124L164 180L112 148L80 194L72 140L14 154L52 110L6 72L62 68L54 18L92 52Z",
        YELLOW,
        5,
      ) + text(100, 114, "POW!", 40, RED),
    ),
  },
];

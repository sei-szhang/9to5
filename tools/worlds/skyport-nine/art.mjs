// The pictures of Skyport Nine, drawn as SVG: neon on a night sky.

const NIGHT = "#10142E";
const PANEL = "#1D2450";
const CYAN = "#21E6F0";
const PINK = "#FF3D9A";
const YELLOW = "#FFD23F";
const WHITE = "#F4F7FF";
const GREEN = "#2BD9A6";

const svg = (w, h, body) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${String(w)} ${String(h)}'>${body}</svg>`;
const rect = (x, y, w, h, fill, stroke = "none") =>
  `<rect x='${String(x)}' y='${String(y)}' width='${String(w)}' height='${String(h)}' rx='6' fill='${fill}' stroke='${stroke}' stroke-width='3'/>`;
const path = (d, stroke = CYAN, width = 4, fill = "none") =>
  `<path d='${d}' fill='${fill}' stroke='${stroke}' stroke-width='${String(width)}' stroke-linecap='round' stroke-linejoin='round'/>`;
const dot = (x, y, r, fill) =>
  `<circle cx='${String(x)}' cy='${String(y)}' r='${String(r)}' fill='${fill}'/>`;
const text = (x, y, s, size = 14, fill = WHITE) =>
  `<text x='${String(x)}' y='${String(y)}' font-family='monospace' font-weight='bold' font-size='${String(size)}' fill='${fill}' text-anchor='middle'>${s}</text>`;

const frame = (title, body, w = 240, h = 180) =>
  svg(
    w,
    h,
    rect(0, 0, w, h, NIGHT) +
      rect(8, 8, w - 16, h - 16, PANEL, CYAN) +
      body +
      text(w / 2, h - 18, title, 13, YELLOW),
  );

/** A flying taxi seen from the side. */
const craft = (x, y, s = 1, color = WHITE) =>
  `<g transform='translate(${String(x)} ${String(y)}) scale(${String(s)})'>` +
  path("M-34 0Q-24 -22 10 -20Q34 -16 36 2L-30 6Z", color, 3, color) +
  path("M-6 -16H16L24 -2H-8Z", CYAN, 2, NIGHT) +
  path("M-48 -12H-18M22 -24H56", PINK, 4) +
  path("M-22 12H24", CYAN, 3) +
  `</g>`;

const emblem =
  dot(120, 120, 92, PANEL) +
  path("M120 30a90 90 0 1 1 -0.1 0", CYAN, 6) +
  craft(120, 96, 1.6) +
  text(120, 180, "9", 56, PINK);

const stub = (no, label, mark) =>
  svg(
    200,
    200,
    rect(6, 40, 188, 120, "#F4F7FF", PINK) +
      path("M140 40V160", NIGHT, 2) +
      text(72, 70, "SKYPORT NINE", 12, NIGHT) +
      text(72, 100, label, 15, NIGHT) +
      `<g transform='translate(72 130) scale(.8)'>${mark}</g>` +
      text(167, 106, no, 26, PINK),
  );

const STUBS = {
  "stub-first": ["The first flight", stub("001", "FIRST FLIGHT", craft(0, 0, 1, NIGHT))],
  "stub-dog": [
    "The dog's ticket",
    stub("D-1", "ONE DOG", dot(0, 0, 14, NIGHT) + dot(-13, -11, 7, NIGHT) + dot(13, -11, 7, NIGHT)),
  ],
  "stub-zero": ["Seat zero", stub("0", "SEAT ZERO", path("M-14 10V-14M-14 10H14V16", NIGHT, 6))],
  "stub-fog": [
    "The fog night",
    stub("???", "FOG NIGHT", path("M-30 -8H30M-20 4H36M-34 16H20", "#8892B8", 6)),
  ],
  "stub-wedding": [
    "The wedding party",
    stub("x12", "WEDDING", path("M-10 0a12 12 0 1 0 .1 0M8 0a12 12 0 1 0 .1 0", PINK, 4)),
  ],
  "stub-comet": [
    "The cancelled comet tour",
    stub(
      "VOID",
      "COMET TOUR",
      dot(18, -6, 9, YELLOW) + path("M-28 14L10 -4M-24 2L6 -10", YELLOW, 4),
    ),
  ],
  "stub-child": [
    "A child's drawing pass",
    stub(
      "1st",
      "BY ME",
      path("M-26 4Q0 -26 26 4Z M-30 -16H-8 M8 -16H30 M-10 4V16 M10 4V16", "#2456C5", 4),
    ),
  ],
  "stub-chief": [
    "The chief's own first ride",
    stub(
      "No.7",
      "MISS ORA",
      dot(0, -10, 9, NIGHT) + path("M0 0V12M0 3L-12 10M0 3L12 10", NIGHT, 4),
    ),
  ],
};

const rows = (list, y0 = 40) =>
  list
    .map(([a, b, c = GREEN], i) => text(80, y0 + i * 24, a, 14) + text(180, y0 + i * 24, b, 14, c))
    .join("");

export const IMAGES = [
  { id: "logo", label: "Skyport Nine", svg: svg(240, 240, rect(0, 0, 240, 240, NIGHT) + emblem) },
  { id: "logo-mark", label: "The port's mark", svg: svg(240, 240, emblem) },
  ...Object.entries(STUBS).map(([id, [label, body]]) => ({ id, label, svg: body })),
  {
    id: "old-board",
    label: "A departures board photo",
    svg: frame(
      "Opening week",
      rows([
        ["HARBOR", "GATE A"],
        ["OLD TOWN", "GATE B"],
        ["THE HILLS", "GATE C"],
        ["LIGHTHOUSE", "GATE D", PINK],
      ]),
    ),
  },
  {
    id: "seating",
    label: "The lounge seating chart",
    svg: frame(
      "Who sits where",
      [0, 1, 2, 3, 4, 5]
        .map((i) =>
          rect(
            34 + (i % 3) * 62,
            30 + Math.floor(i / 3) * 52,
            48,
            38,
            i === 2 ? PINK : NIGHT,
            CYAN,
          ),
        )
        .join("") + text(182, 54, "YARROW", 13),
    ),
  },
  {
    id: "pad-sketch",
    label: "A mechanic's sketch",
    svg: frame(
      "Which one hums",
      [0, 1, 2, 3]
        .map(
          (i) =>
            path(`M${String(40 + i * 52)} 90a22 22 0 1 1 .1 0`, i === 3 ? PINK : CYAN, 4) +
            text(40 + i * 52, 73, String(i + 1), 18),
        )
        .join("") + text(196, 40, "hmmm", 14, PINK),
    ),
  },
  {
    id: "festival",
    label: "The festival poster",
    svg: frame(
      "Three nights of lights",
      text(120, 60, "FESTIVAL", 30, PINK) +
        craft(70, 100) +
        craft(170, 120, 0.8, YELLOW) +
        dot(200, 40, 6, YELLOW) +
        dot(40, 40, 4, CYAN),
      240,
      200,
    ),
  },
  {
    id: "safety",
    label: "A boarding notice",
    svg: frame(
      "Hats on, or held",
      craft(120, 70, 1.3) + text(120, 130, "BOARD IN ORDER", 16, CYAN),
    ),
  },
  {
    id: "routes",
    label: "The route map",
    svg: frame(
      "Routes from Nine",
      path("M120 90L50 40M120 90L200 46M120 90L60 140M120 90L190 134", CYAN, 3) +
        dot(120, 90, 12, PINK) +
        dot(50, 40, 7, YELLOW) +
        dot(200, 46, 7, YELLOW) +
        dot(60, 140, 7, YELLOW) +
        dot(190, 134, 7, YELLOW),
    ),
  },
  {
    id: "staff",
    label: "The night crew",
    svg: frame(
      "Night crew, fog week",
      [40, 80, 120, 160, 200]
        .map(
          (x, i) =>
            dot(x, 62, 14, [PINK, CYAN, YELLOW, GREEN, WHITE][i]) +
            rect(x - 15, 80, 30, 46, [PINK, CYAN, YELLOW, GREEN, WHITE][i]),
        )
        .join(""),
    ),
  },
];

// The pictures of The Millwheel Bakery, drawn as SVG like a picture book.

const INK = "#4A3426";
const PAPER = "#FDF4E0";
const BERRY = "#8E3F5C";
const LEAF = "#6E9A57";
const SKY = "#BFDCEB";
const CRUST = "#D8913F";
const SLATE = "#3A4550";

const svg = (w, h, body) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${String(w)} ${String(h)}'>${body}</svg>`;
const rect = (x, y, w, h, fill, stroke = "none", extra = "") =>
  `<rect x='${String(x)}' y='${String(y)}' width='${String(w)}' height='${String(h)}' fill='${fill}' stroke='${stroke}' stroke-width='3' ${extra}/>`;
const path = (d, fill = "none", stroke = INK, width = 3) =>
  `<path d='${d}' fill='${fill}' stroke='${stroke}' stroke-width='${String(width)}' stroke-linecap='round' stroke-linejoin='round'/>`;
const dot = (x, y, r, fill) =>
  `<circle cx='${String(x)}' cy='${String(y)}' r='${String(r)}' fill='${fill}'/>`;
const text = (x, y, s, size = 16, fill = INK) =>
  `<text x='${String(x)}' y='${String(y)}' font-family='serif' font-size='${String(size)}' fill='${fill}' text-anchor='middle'>${s}</text>`;

const sheet = (title, body, w = 240, h = 180) =>
  svg(
    w,
    h,
    rect(0, 0, w, h, "#8A5A34") +
      rect(8, 8, w - 16, h - 16, PAPER) +
      body +
      text(w / 2, h - 18, title),
  );

const mill =
  path("M80 190L92 90h56l12 100z", "#C9724F") +
  path("M88 92l32-34 32 34z", SLATE) +
  path("M120 80L62 30M120 80L180 34M120 80L66 134M120 80L178 130", "none", INK, 7) +
  rect(108, 150, 24, 40, "#8A5A34", INK) +
  dot(120, 80, 9, CRUST);

/** A slip from the margin of the recipe book. */
const slip = (doodle) =>
  svg(
    200,
    200,
    rect(22, 14, 156, 172, "#F4E3BC", "#B89A66", "transform='rotate(3 100 100)'") +
      path("M40 44h120M40 160h120", "none", "#C9AC74", 2) +
      doodle,
  );

const SLIPS = {
  "idas-pinch": path("M70 130q30 26 60 0M84 118l12-40M116 118l-12-40") + dot(100, 68, 5, BERRY),
  "plum-1902": dot(100, 108, 30, BERRY) + path("M100 78q6-20 24-22") + text(100, 150, "1902", 20),
  "goose-clause":
    path("M62 130q10-36 50-28q4-44 24-40q18 6 2 16q-10 8-4 34q-6 30-42 28z", "#fff") +
    path("M140 70l16 4-14 7", CRUST),
  "left-whisk": path("M100 150v-46M100 104q-34-20-20-50q22 4 20 50q-2-46 20-50q14 30-20 50"),
  "winter-loaf":
    path("M52 132q4-52 48-52t48 52z", CRUST) +
    path("M78 98l10 16M100 92l8 18M120 98l6 16") +
    text(100, 66, "❄", 26),
  "burnt-one":
    path("M56 134q6-46 44-46t44 46z", "#3b2a20") +
    path("M82 78q-10-14 0-26M112 76q10-14 0-28", "none", "#888"),
  "secret-zest":
    dot(100, 106, 30, "#E9C13B") +
    path("M70 106h60M100 76v60M79 85l42 42M121 85l-42 42", "none", "#fff", 2),
  "last-page":
    rect(62, 58, 76, 96, PAPER, INK) +
    path("M74 80h52M74 96h52M74 112h30") +
    path("M116 154l22-22v22z", "#C9AC74"),
};

export const IMAGES = [
  {
    id: "logo-mark",
    label: "The mill",
    svg: svg(240, 220, mill),
  },
  {
    id: "mill-poster",
    label: "Valley fair poster",
    svg: sheet(
      "Valley Fair, Wednesday",
      rect(16, 16, 208, 130, SKY) +
        `<g transform='translate(52 4) scale(0.6)'>${mill}</g>` +
        path("M16 140q60-30 104 0t104 0v6H16z", LEAF, LEAF),
    ),
  },
  {
    id: "height-chart",
    label: "Fair cakes by height",
    svg: sheet(
      "Fair cakes, by height",
      rect(178, 26, 34, 120, "#8A5A34", INK) +
        dot(186, 88, 3, CRUST) +
        [
          [30, 46, "'61"],
          [66, 70, "'69"],
          [102, 120, "'78"],
          [138, 62, "'84"],
        ]
          .map(([x, h, y]) => rect(x, 146 - h, 28, h, CRUST, INK) + text(x + 14, 158, y, 11))
          .join("") +
        path("M24 26h188", "none", BERRY, 2),
    ),
  },
  {
    id: "cat-plan",
    label: "Where the cat slept",
    svg: sheet(
      "Where Crumpet slept",
      path("M40 90a50 50 0 0 1 100 0a50 50 0 0 1-100 0zM140 50h70v80h-70") +
        dot(64, 74, 7, BERRY) +
        dot(112, 116, 7, BERRY) +
        dot(180, 74, 12, BERRY) +
        text(180, 108, "warmest", 13) +
        text(90, 94, "flour", 13),
    ),
  },
  {
    id: "four-generations",
    label: "Four generations and a crock",
    svg: sheet(
      "Four of us and the crock",
      [44, 92, 140, 188]
        .map(
          (x, i) =>
            dot(x, 60 + i * 8, 13, "#E2B58C") +
            rect(x - 16, 74 + i * 8, 32, 50 - i * 4, [BERRY, SLATE, LEAF, CRUST][i], INK) +
            rect(x - 9, 108, 18, 22, "#E8DCC0", INK),
        )
        .join(""),
    ),
  },
  ...["3 days to the fair", "2 days to the fair", "Fair day"].map((s, i) => ({
    id: `countdown-${String(i)}`,
    label: s,
    svg: svg(
      240,
      160,
      rect(0, 0, 240, 160, "#8A5A34") +
        rect(8, 8, 224, 144, SLATE) +
        text(120, 74, s, 24, PAPER) +
        text(
          120,
          114,
          ["ovens: two. orders: many", "do not ask about the cake", "up the hill!"][i],
          16,
          "#E9C13B",
        ),
    ),
  })),
  {
    id: "goose-portrait",
    label: "The goose",
    svg: sheet(
      "Admiral, by appointment",
      dot(120, 80, 46, SKY) +
        path("M92 112q8-30 36-24q0-40 22-36q16 8 0 15q-10 6-2 28q-6 24-36 22z", "#fff") +
        path("M160 56l18 5-16 7", CRUST) +
        dot(146, 60, 3, INK),
    ),
  },
  {
    id: "oven-rules",
    label: "Oven rules",
    svg: sheet(
      "Barnaby's oven rules",
      text(120, 50, "1. Write it in the log.") +
        text(120, 78, "2. Write the time.") +
        text(120, 106, "3. No geese.") +
        path("M60 120h120", "none", BERRY),
    ),
  },
  ...Object.entries(SLIPS).map(([id, doodle]) => ({ id, label: id, svg: slip(doodle) })),
];

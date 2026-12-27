// The pictures of The Harbor Gazette, drawn as SVG in ink and newsprint.
const INK = "#1b1b20";
const PAPER = "#e9e4d6";
const GREY = "#8c8a84";
const RED = "#9c2f2a";

const svg = (w, h, body) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${String(w)} ${String(h)}'>${body}</svg>`;
const rect = (x, y, w, h, fill, stroke = "none") =>
  `<rect x='${String(x)}' y='${String(y)}' width='${String(w)}' height='${String(h)}' fill='${fill}' stroke='${stroke}' stroke-width='3'/>`;
const path = (d, fill = "none", stroke = INK, width = 3) =>
  `<path d='${d}' fill='${fill}' stroke='${stroke}' stroke-width='${String(width)}' stroke-linecap='round' stroke-linejoin='round'/>`;
const text = (x, y, s, size = 16, fill = INK) =>
  `<text x='${String(x)}' y='${String(y)}' font-family='serif' font-size='${String(size)}' fill='${fill}' text-anchor='middle'>${s}</text>`;

const sheet = (title, body) =>
  svg(
    240,
    180,
    rect(0, 0, 240, 180, INK) + rect(8, 8, 224, 164, PAPER) + body + text(120, 164, title, 14),
  );

const lines = (x, y, w, n) =>
  Array.from({ length: n }, (_, i) =>
    path(`M${x} ${y + i * 10}h${w - (i % 3) * 8}`, "none", GREY, 2),
  ).join("");

const masthead = text(120, 36, "The Harbor Gazette", 22) + path("M20 44h200", "none", INK, 2);
const harbor =
  path("M20 112h200M30 112l14-22h26l8 22M150 112v-44l26 26-26 4", "none", INK, 3) +
  path("M20 124q14-8 28 0t28 0 28 0 28 0 28 0 28 0", "none", GREY, 2);
const lamp = (x, y) => path(`M${x} ${y}v-46M${x - 12} ${y - 46}h24l-6-14h-12z`, "#d9b85a");

/** A lead type block with one letter cut in it, backwards as type is. */
const type = (letter) =>
  svg(
    200,
    200,
    rect(46, 52, 108, 108, "#6f7178", INK) +
      path("M46 52l18-18h108v108l-18 18M154 52l18-18", "none", INK, 3) +
      `<g transform='translate(100 0) scale(-1 1)'>${text(0, 130, letter, 70, PAPER)}</g>`,
  );

const BLOCKS = ["F", "O", "U", "N", "D", "E", "R", ""];

export const IMAGES = [
  {
    id: "logo-mark",
    label: "The masthead lamp",
    svg: svg(
      240,
      220,
      rect(20, 20, 200, 180, PAPER, INK) + text(120, 80, "HG", 56) + lines(50, 110, 140, 6),
    ),
  },
  {
    id: "first-front",
    label: "The first front page",
    svg: sheet(
      "Vol. 1, No. 1, 1927",
      masthead +
        text(120, 62, "Harbor Opens to Steam", 14) +
        text(120, 76, "by Tobais Sell", 10, RED) +
        lines(24, 90, 90, 6) +
        lines(130, 90, 90, 6),
    ),
  },
  {
    id: "harbor-photo",
    label: "The harbor, 1926",
    svg: sheet(
      "Pier Street, 1926",
      rect(16, 16, 208, 130, "#b9b5aa") +
        harbor +
        rect(86, 66, 58, 46, "#6b675f", INK) +
        text(115, 82, "GAZETTE", 11, PAPER) +
        text(200, 140, "1926", 12),
    ),
  },
  {
    id: "ledger",
    label: "A ledger page",
    svg: sheet(
      "Accounts, March 1926",
      path("M30 20v126M178 20v126", "none", RED, 2) +
        lines(34, 36, 120, 4) +
        text(102, 88, "T.S., lunch, paid", 15) +
        lines(34, 102, 130, 4) +
        text(204, 88, "412", 14),
    ),
  },
  {
    id: "noir-window",
    label: "Rain on the window",
    svg: sheet(
      "Still raining",
      rect(40, 20, 160, 126, "#3a3d46", INK) +
        path("M120 20v126M40 83h160", "none", PAPER, 3) +
        path(
          "M60 30l-8 22M90 50l-8 22M150 34l-8 22M180 66l-8 22M70 100l-8 22M160 108l-8 22",
          "none",
          PAPER,
          2,
        ),
    ),
  },
  {
    id: "ad-poster",
    label: "Vance's poster",
    svg: sheet(
      "Ads: ask Vance",
      text(120, 54, "YOUR NAME", 24, RED) +
        text(120, 82, "on page one", 16) +
        rect(60, 96, 120, 40, "none", INK) +
        text(120, 122, "rates inside", 14),
    ),
  },
  {
    id: "countdown-4",
    label: "Days to the run: four",
    svg: sheet("days to the run", text(120, 110, "4", 90, RED)),
  },
  {
    id: "countdown-3",
    label: "Days to the run: three",
    svg: sheet("days to the run", text(120, 110, "3", 90, RED)),
  },
  {
    id: "countdown-2",
    label: "Days to the run: two",
    svg: sheet("days to the run", text(120, 110, "2", 90, RED)),
  },
  {
    id: "countdown-1",
    label: "Days to the run: one",
    svg: sheet("days to the run", text(120, 110, "1", 90, RED)),
  },
  {
    id: "countdown-0",
    label: "The run is tonight",
    svg: sheet("tonight", text(120, 100, "RUN", 58, RED)),
  },
  {
    id: "rules",
    label: "The pressroom rules",
    svg: sheet(
      "Pressroom rules",
      text(120, 40, "1. Stop, then touch.", 15) +
        text(120, 68, "2. Ten means ten.", 15) +
        text(120, 96, "3. No tea on the plates.", 15) +
        lines(60, 112, 120, 3),
    ),
  },
  {
    id: "staff-1927",
    label: "Staff, 1927",
    svg: sheet(
      "Staff, 1927",
      rect(16, 16, 208, 130, "#c4bfb2") +
        [40, 80, 120, 160, 200]
          .map(
            (x, i) =>
              `<circle cx='${x}' cy='${70 + (i % 2) * 6}' r='13' fill='#55524c'/>` +
              rect(x - 16, 86 + (i % 2) * 6, 32, 50, "#55524c"),
          )
          .join(""),
    ),
  },
  {
    id: "morgue-map",
    label: "Harbor map",
    svg: sheet(
      "The old wharves",
      path("M20 100h60v-40h30v40h40v-60h24v60h46", "none", INK, 3) +
        path("M20 120q40 14 80 0t80 4 40-4", "none", GREY, 3) +
        lamp(200, 92),
    ),
  },
  ...BLOCKS.map((letter, i) => ({
    id: `type-${String(i)}`,
    label: letter ? `Lead letter ${letter}` : "Blank lead block",
    svg: type(letter),
  })),
];

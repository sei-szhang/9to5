// The pictures of The Little Museum, drawn as flat cut paper in SVG.

const INK = "#2B2F38";
const PAPER = "#F6EDD8";
const CARD = "#E3D2AE";
const RED = "#A8453B";
const TEAL = "#3F8E8A";
const GREEN = "#2F6B55";
const BRASS = "#C9A24B";

const svg = (w, h, body) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${String(w)} ${String(h)}'>${body}</svg>`;
const rect = (x, y, w, h, fill, stroke = "none", extra = "") =>
  `<rect x='${String(x)}' y='${String(y)}' width='${String(w)}' height='${String(h)}' fill='${fill}' stroke='${stroke}' stroke-width='3' ${extra}/>`;
const line = (d, stroke = INK, width = 3, fill = "none") =>
  `<path d='${d}' fill='${fill}' stroke='${stroke}' stroke-width='${String(width)}' stroke-linecap='round' stroke-linejoin='round'/>`;
const dot = (x, y, r, fill) =>
  `<circle cx='${String(x)}' cy='${String(y)}' r='${String(r)}' fill='${fill}'/>`;
const text = (x, y, s, size = 16, fill = INK, anchor = "middle") =>
  `<text x='${String(x)}' y='${String(y)}' font-family='serif' font-size='${String(size)}' fill='${fill}' text-anchor='${anchor}'>${s}</text>`;

/** A ticket stub with a torn edge and a little picture. */
const stub = (year, picture) =>
  svg(
    200,
    200,
    line("M16 50h168v36q-14 4-14 14t14 14v36H16v-36q14-4 14-14t-14-14z", INK, 3, CARD) +
      line("M150 56v88", RED, 2, "none") +
      picture +
      text(90, 140, year, 18),
  );

const STUBS = {
  "moon-rock": stub("1911", line("M70 110l10-36 30-8 18 22-12 26z", INK, 3, "#9a9a9a")),
  spoon: stub(
    "No. 15",
    dot(72, 80, 14, BRASS) + dot(108, 80, 14, BRASS) + line("M72 90l18 26 18-26", BRASS, 6),
  ),
  flood: stub(
    "The flood",
    line("M46 90q12-14 24 0t24 0 24 0M46 108q12-14 24 0t24 0 24 0", TEAL, 5),
  ),
  "first-whale": stub(
    "Whale I",
    line("M52 100q30-40 66-4l18-16v36l-18-12q-36 30-66-4z", INK, 3, TEAL),
  ),
  "clock-week": stub(
    "Clocks",
    dot(92, 90, 30, PAPER) + line("M92 68a22 22 0 1 0 .1 0M92 74v16l12 8"),
  ),
  mummy: stub(
    "Cancelled",
    line("M72 62h40v60H72zM72 76l40 8M72 92l40-6M72 106l40 6", INK, 2, PAPER) +
      line("M52 122l80-64", RED, 6),
  ),
  choir: stub(
    "Choir",
    dot(64, 92, 10, RED) +
      dot(92, 84, 10, TEAL) +
      dot(120, 92, 10, GREEN) +
      line("M64 102v18M92 94v26M120 102v18"),
  ),
  "very-first": stub(
    "No. 1",
    line("M92 56l10 24 26 2-20 16 7 26-23-14-23 14 7-26-20-16 26-2z", INK, 2, BRASS),
  ),
};

/** A framed sheet on the wall. */
const sheet = (title, body, w = 240, h = 180) =>
  svg(
    w,
    h,
    rect(0, 0, w, h, "#6B4A33") +
      rect(8, 8, w - 16, h - 16, PAPER) +
      body +
      text(w / 2, h - 18, title, 15),
  );

const logoBody =
  line("M40 90l80-52 80 52z", INK, 4, RED) +
  rect(52, 92, 136, 12, CARD, INK) +
  [66, 100, 134, 168].map((x) => rect(x - 7, 106, 14, 62, PAPER, INK)).join("") +
  rect(46, 170, 148, 14, CARD, INK) +
  dot(120, 70, 9, BRASS);

export const IMAGES = [
  {
    id: "logo",
    label: "The Little Museum",
    svg: svg(
      240,
      240,
      rect(0, 0, 240, 240, PAPER) + logoBody + text(120, 215, "THE LITTLE MUSEUM", 17),
    ),
  },
  { id: "logo-mark", label: "The museum front", svg: svg(240, 240, logoBody) },
  ...Object.entries(STUBS).map(([id, picture]) => ({
    id,
    label: `Ticket stub: ${id.replaceAll("-", " ")}`,
    svg: picture,
  })),
  {
    id: "old-photo",
    label: "An old photograph of the great hall",
    svg: sheet(
      "The great hall, 1911",
      rect(20, 20, 200, 126, "#C8B493") +
        line("M20 120h200", "#7b6a50") +
        rect(100, 92, 40, 40, "#9c8765") +
        line("M108 92q-12-14 0-26l6-4v-8h12v8l6 4q12 12 0 26z", "#4b4030", 2, "#e7d9bb") +
        text(120, 82, "NA", 10, "#4b4030") +
        dot(56, 78, 10, "#5b4c38") +
        line("M56 88v34M56 98l-12 14M56 98l30-14", "#5b4c38") +
        dot(188, 80, 10, "#5b4c38") +
        line("M188 90v32", "#5b4c38"),
    ),
  },
  {
    id: "crayon",
    label: "A crayon drawing of the skeleton",
    svg: sheet(
      "By Ola, age 7",
      line("M50 110h100M60 110v30M90 110v30M120 110v30M146 110v30", RED, 5) +
        line("M150 110q20-10 22-46h24v16h-20", GREEN, 5) +
        line("M50 110q-20 0-30 26", GREEN, 5) +
        line("M70 110q0-30 10-30M90 110q0-34 10-34M110 110q0-30 10-30", "#3E6FA8", 4) +
        line("M96 52l24-8", BRASS, 9) +
        text(150, 40, "one more bone!", 12, RED),
    ),
  },
  {
    id: "family-tree",
    label: "The director's family tree",
    svg: sheet(
      "The Amsels, mostly keepers",
      rect(96, 24, 48, 24, CARD, INK) +
        rect(36, 72, 48, 24, CARD, INK) +
        rect(156, 72, 48, 24, CARD, INK) +
        rect(96, 118, 48, 24, CARD, INK) +
        line("M120 48v12H60v12M120 60h60v12M180 96v10h-60v12") +
        text(120, 41, "1872", 12) +
        text(60, 89, "1899", 12) +
        text(180, 89, "1911", 12) +
        text(120, 135, "Dr. A", 12),
    ),
  },
  {
    id: "poster",
    label: "Friday's poster",
    svg: sheet(
      "Friday, 6 o'clock",
      text(120, 45, "NEW EXHIBITION", 18, RED) +
        line("M50 120q20-60 80-40t30-30l24 8-6 14-20-4", INK, 5) +
        line("M70 118v20M110 104v34"),
    ),
  },
  {
    id: "whale-chart",
    label: "A chart of whales",
    svg: sheet(
      "Whales, to scale",
      line("M24 54q40-34 90-6l22-14v36l-22-10q-50 30-90-6z", INK, 2, TEAL) +
        line("M60 114q24-20 52-4l14-9v24l-14-7q-28 18-52-4z", INK, 2, "#6b7fa8") +
        rect(170, 110, 8, 26, RED) +
        text(186, 135, "you", 12, INK, "start"),
    ),
  },
  {
    id: "map-town",
    label: "A map of the town",
    svg: sheet(
      "The town, roughly",
      line("M20 110q60-40 100 0t100-20", TEAL, 9) +
        rect(62, 44, 36, 28, CARD, INK) +
        rect(128, 52, 30, 24, RED) +
        text(143, 98, "quarry road", 13),
    ),
  },
];

// The pictures of Two Names on the Door, drawn as SVG in a loose pencil hand.

const INK = "#2B2F38";
const PAPER = "#FBF7EC";
const RUST = "#B4533A";
const MOSS = "#6F7F5A";
const BLUE = "#4C6FA8";

const svg = (w, h, body) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${String(w)} ${String(h)}'>${body}</svg>`;
const rect = (x, y, w, h, fill, stroke = "none", extra = "") =>
  `<rect x='${String(x)}' y='${String(y)}' width='${String(w)}' height='${String(h)}' fill='${fill}' stroke='${stroke}' stroke-width='3' ${extra}/>`;
const line = (d, stroke = INK, width = 3) =>
  `<path d='${d}' fill='none' stroke='${stroke}' stroke-width='${String(width)}' stroke-linecap='round' stroke-linejoin='round'/>`;
const dot = (x, y, r, fill) =>
  `<circle cx='${String(x)}' cy='${String(y)}' r='${String(r)}' fill='${fill}'/>`;
const text = (x, y, s, size = 16, fill = INK, anchor = "middle") =>
  `<text x='${String(x)}' y='${String(y)}' font-family='sans-serif' font-size='${String(size)}' fill='${fill}' text-anchor='${anchor}'>${s}</text>`;

/** A napkin with a doodle on it. */
const napkin = (doodle) =>
  svg(
    200,
    200,
    rect(16, 16, 168, 168, PAPER, "#BFB49B", "transform='rotate(-4 100 100)'") +
      line("M30 36h140M30 166h140", "#D8CDB2", 2) +
      doodle,
  );

const DOODLES = {
  "bus-shelter":
    line("M50 140V78l50-20 50 20v62M50 140h100M70 122h60M74 122v18M126 122v18") +
    dot(100, 100, 6, RUST),
  "bakery-counter":
    line("M40 130h120v30H40zM52 130v-26h96v26") +
    dot(72, 116, 9, RUST) +
    dot(100, 116, 9, RUST) +
    dot(128, 116, 9, RUST),
  "bat-house":
    line("M70 60h60v90H70zM70 60l30-24 30 24M82 122h36") + line("M84 96q8-10 16 0q8-10 16 0", BLUE),
  "school-steps": line("M42 154h28v-22h28v-22h28V88h28V66") + dot(56, 132, 7, RUST),
  "chapel-roof": line("M50 130l50-70 50 70M62 130v30h76v-30M100 60V38M90 46h20"),
  "leaking-pool":
    line("M44 90h112v44H44z", BLUE) +
    line("M56 106q12-10 24 0t24 0 24 0", BLUE) +
    dot(120, 152, 6, BLUE) +
    dot(134, 164, 4, BLUE),
  "shared-bench":
    line("M46 122h108M56 122v26M144 122v26M50 100h100") +
    dot(78, 92, 9, RUST) +
    dot(122, 92, 9, MOSS),
  "first-handshake":
    line("M36 122l38-22 30 20-10 12M164 122l-38-22-30 20 14 14M88 128l16 14") +
    text(100, 66, "deal?", 20),
};

/** A framed sheet on the wall. */
const sheet = (title, body, w = 240, h = 180) =>
  svg(
    w,
    h,
    rect(0, 0, w, h, "#7A6B52") +
      rect(8, 8, w - 16, h - 16, PAPER) +
      body +
      text(w / 2, h - 18, title, 15),
  );

const logoBody =
  rect(70, 34, 100, 170, "#B98252", INK) +
  dot(154, 122, 7, INK) +
  rect(82, 62, 76, 24, RUST) +
  rect(82, 90, 76, 24, MOSS) +
  text(120, 80, "LARKIN", 17, PAPER) +
  text(120, 108, "ODUNSI", 17, PAPER);

export const IMAGES = [
  {
    id: "logo",
    label: "Two names on one door",
    svg: svg(240, 240, rect(0, 0, 240, 240, PAPER) + logoBody),
  },
  { id: "logo-mark", label: "The door, no background", svg: svg(240, 240, logoBody) },
  ...Object.entries(DOODLES).map(([id, doodle]) => ({
    id,
    label: `A first sketch: ${id.replace("-", " ")}`,
    svg: napkin(doodle),
  })),
  {
    id: "nameplates",
    label: "Two nameplates in a drawer",
    svg: sheet(
      "Drawer, second shelf",
      rect(40, 40, 160, 34, "#C9A24B", INK) +
        text(120, 63, "OD·LAR·UNSI·KIN", 16) +
        rect(40, 90, 160, 34, "#C9A24B", INK) +
        text(120, 113, "AND?", 16),
    ),
  },
  {
    id: "students",
    label: "Two students at one desk",
    svg: sheet(
      "Year two, one desk",
      line("M40 118h160M60 118v30M180 118v30") +
        dot(86, 62, 17, RUST) +
        dot(154, 62, 17, MOSS) +
        line("M86 80v38M154 80v38M86 92l26 22M154 92l-26 22") +
        rect(104, 104, 32, 12, "#fff", INK),
    ),
  },
  {
    id: "merger-chart",
    label: "A chart of the last two mergers",
    svg: sheet(
      "Days until one kettle",
      line("M40 40v96h170") +
        rect(68, 66, 34, 70, BLUE) +
        rect(132, 104, 34, 32, MOSS) +
        text(85, 58, "41", 14) +
        text(149, 96, "12", 14) +
        text(190, 62, "3rd: ?", 14),
    ),
  },
  {
    id: "larkin-wall",
    label: "Larkin's wall of ideas",
    svg: sheet(
      "IDEAS (do not wipe)",
      rect(36, 34, 52, 44, "#F2D36B") +
        rect(102, 46, 52, 44, "#E99B8A") +
        rect(168, 30, 44, 44, "#A9C58F") +
        line("M44 120q30-60 70-20t90-10", RUST, 4),
    ),
  },
  {
    id: "odunsi-process",
    label: "Odunsi's process chart",
    svg: sheet(
      "Process, rev. 14",
      rect(30, 40, 54, 30, "none", INK) +
        rect(96, 40, 54, 30, "none", INK) +
        rect(162, 40, 54, 30, "none", INK) +
        rect(96, 100, 54, 30, "none", INK) +
        line("M84 55h12M150 55h12M189 70v45h-39M96 115H57V70"),
    ),
  },
  {
    id: "lunch-rota",
    label: "A lunch rota with crumbs",
    svg: sheet(
      "Who cooks: all of us",
      line("M40 40h160M40 66h160M40 92h160M40 118h160M100 30v100", "#9a9a9a", 2) +
        text(70, 58, "Mon", 14) +
        text(150, 58, "soup", 14) +
        text(70, 84, "Wed", 14) +
        text(150, 84, "rice", 14) +
        text(70, 110, "Fri", 14) +
        text(150, 110, "??", 14),
    ),
  },
  {
    id: "jar-guide",
    label: "A guide to labeling jars",
    svg: sheet(
      "How to label a jar",
      rect(50, 56, 44, 66, "none", INK) +
        rect(46, 46, 52, 12, BLUE) +
        rect(56, 76, 32, 24, "#fff", INK) +
        text(162, 64, "1. Name", 14) +
        text(162, 90, "2. Date", 14) +
        text(162, 116, "3. Owner", 14),
    ),
  },
  {
    id: "town-model",
    label: "A plan of Quillmere",
    svg: sheet(
      "Quillmere, 1:1000",
      line("M20 120q60-30 100 0t100-20", BLUE, 8) +
        rect(60, 50, 34, 24, "none", INK) +
        rect(110, 44, 46, 34, RUST) +
        rect(176, 56, 26, 20, "none", INK) +
        text(133, 100, "site", 14),
    ),
  },
];

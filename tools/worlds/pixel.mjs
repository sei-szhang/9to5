// The pixel hand of the studio: shapes and words are set on a grid of 2 x 2 squares, with an
// outline and a dithered shade, and written out as as few rectangles as cover them.

const CELL = 2;
const INK = "#16121f";

// 5 x 7 letters, one string a letter, rows of bits from the top.
const GLYPHS = {
  A: "0E11111F111111",
  B: "1E11111E11111E",
  C: "0E11101010110E",
  D: "1E11111111111E",
  E: "1F10101E10101F",
  F: "1F10101E101010",
  G: "0E11101713110F",
  H: "1111111F111111",
  I: "0E04040404040E",
  J: "0702020202120C",
  K: "11121418141211",
  L: "1010101010101F",
  M: "111B1515111111",
  N: "11191915131311",
  O: "0E11111111110E",
  P: "1E11111E101010",
  Q: "0E11111115120D",
  R: "1E11111E141211",
  S: "0F10100E01011E",
  T: "1F040404040404",
  U: "1111111111110E",
  V: "11111111110A04",
  W: "1111111515150A",
  X: "11110A040A1111",
  Y: "11110A04040404",
  Z: "1F01020408101F",
  0: "0E11131519110E",
  1: "040C040404040E",
  2: "0E11010204081F",
  3: "1F02040201110E",
  4: "02060A121F0202",
  5: "1F101E0101110E",
  6: "0608101E11110E",
  7: "1F010204080808",
  8: "0E11110E11110E",
  9: "0E11110F01020C",
  ".": "00000000000C0C",
  ",": "000000000C0408",
  ":": "000C0C000C0C00",
  "?": "0E110102040004",
  "!": "04040404040004",
  "-": "0000001F000000",
  "=": "00001F001F0000",
  "+": "0004041F040400",
  "/": "00010204081000",
  "'": "04040800000000",
  "&": "0C12140815120D",
  " ": "00000000000000",
};

const inside = (pts, x, y) => {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

const shade = (c, t) => {
  const to = t > 0 ? 255 : 0;
  const k = Math.abs(t);
  const parts = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return `#${parts
    .map((v) =>
      Math.round(v + (to - v) * k)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};

export function pixelPainter(w, h, { frame, title, bg = "#2a2142", titleColor }, ops) {
  const cols = Math.round(w / CELL);
  const rows = Math.round(h / CELL);
  const grid = new Array(cols * rows).fill(null);
  const set = (x, y, c) => {
    if (x >= 0 && y >= 0 && x < cols && y < rows) grid[y * cols + x] = c;
  };
  const block = (x0, y0, x1, y1, color) => {
    for (let y = y0; y < y1; y += 1)
      for (let x = x0; x < x1; x += 1) set(x, y, typeof color === "function" ? color(x, y) : color);
  };

  const fill = (pts, color, { flat } = {}) => {
    const xs = pts.map((p) => p[0] / CELL);
    const ys = pts.map((p) => p[1] / CELL);
    const scaled = pts.map((_, i) => [xs[i], ys[i]]);
    const [x0, x1] = [Math.floor(Math.min(...xs)), Math.ceil(Math.max(...xs))];
    const [y0, y1] = [Math.floor(Math.min(...ys)), Math.ceil(Math.max(...ys))];
    const has = (x, y) => inside(scaled, x + 0.5, y + 0.5);
    for (let y = y0; y <= y1; y += 1)
      for (let x = x0; x <= x1; x += 1) {
        if (!has(x, y)) continue;
        let c = color;
        if (!flat) {
          const down = (y - y0) / Math.max(1, y1 - y0);
          const check = (x + y) % 2 === 0;
          if (!has(x - 1, y) || !has(x + 1, y) || !has(x, y - 1) || !has(x, y + 1)) c = INK;
          else if (down > 0.72 || (down > 0.55 && check)) c = shade(color, -0.3);
          else if (down < 0.14 && check) c = shade(color, 0.35);
        }
        set(x, y, c);
      }
  };

  const stroke = (pts, color, width) => {
    const r = Math.max(1, Math.round(width / CELL));
    for (let i = 0; i + 1 < pts.length; i += 1) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let k = 0; k <= steps; k += 1) {
        const x = Math.round((x0 + ((x1 - x0) * k) / steps) / CELL - r / 2);
        const y = Math.round((y0 + ((y1 - y0) * k) / steps) / CELL - r / 2);
        block(x, y, x + r, y + r, color);
      }
    }
  };

  const write = ({ x, y, s, size, color, anchor }) => {
    const letters = [...String(s).toUpperCase()];
    let k = Math.max(1, Math.round(size / 14));
    while (k > 1 && letters.length * 6 * k > cols - 4) k -= 1;
    const wide = (letters.length * 6 - 1) * k;
    const left = Math.round(
      x / CELL - (anchor === "start" ? 0 : anchor === "end" ? wide : wide / 2),
    );
    const top = Math.round(y / CELL - 7 * k);
    letters.forEach((letter, i) => {
      const glyph = GLYPHS[letter];
      if (!glyph) throw new Error(`No pixel letter for "${letter}" in "${s}"`);
      for (let row = 0; row < 7; row += 1) {
        const bits = parseInt(glyph.slice(row * 2, row * 2 + 2), 16);
        for (let col = 0; col < 5; col += 1)
          if (bits & (16 >> col)) {
            const px = left + (i * 6 + col) * k;
            block(px, top + row * k, px + k, top + (row + 1) * k, color);
          }
      }
    });
  };

  if (frame !== "bare") {
    block(0, 0, cols, rows, (x, y) => {
      const deep = y / rows;
      return deep > 0.62 && (x + y) % 2 === 0
        ? shade(bg, -0.25)
        : deep > 0.84
          ? shade(bg, -0.25)
          : bg;
    });
    // A scatter of stars, the same every time.
    for (let i = 0; i < (cols * rows) / 260; i += 1)
      set((i * 37 + 11) % cols, (i * 53 + 7) % rows, shade(bg, 0.35));
  }
  if (frame === "card") {
    block(5, 5, cols - 5, rows - 5, INK);
    block(7, 7, cols - 7, rows - 7, "#f2eedf");
    block(9, 9, cols - 9, rows - 9, (x, y) =>
      y > rows * 0.72 && (x + y) % 2 === 0 ? "#d9d2bd" : "#f2eedf",
    );
  }
  for (const o of ops) {
    if (o.kind === "shape") fill(o.pts, o.fill, o);
    else if (o.kind === "line") stroke(o.pts, o.color, o.width);
    else write(o);
  }
  if (frame === "wall") {
    if (title) {
      block(3, rows - 17, cols - 3, rows - 3, INK);
      write({
        x: w / 2,
        y: h - 13,
        s: title,
        size: 14,
        color: titleColor ?? "#f0c445",
        anchor: "middle",
      });
    }
    const edge = (at, color) => {
      block(at, at, cols - at, at + 1, color);
      block(at, rows - at - 1, cols - at, rows - at, color);
      block(at, at, at + 1, rows - at, color);
      block(cols - at - 1, at, cols - at, rows - at, color);
    };
    [INK, "#7a4fb0", "#b58ae0", INK].forEach((color, at) => edge(at, color));
  }

  // Runs of one color along a row, joined with the same run below, one path a color.
  const paths = new Map();
  const done = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y += 1)
    for (let x = 0; x < cols; x += 1) {
      const c = grid[y * cols + x];
      if (c === null || done[y * cols + x]) continue;
      let wide = 1;
      while (x + wide < cols && grid[y * cols + x + wide] === c && !done[y * cols + x + wide])
        wide += 1;
      let tall = 1;
      const same = (row) => {
        for (let i = x; i < x + wide; i += 1)
          if (grid[row * cols + i] !== c || done[row * cols + i]) return false;
        return true;
      };
      while (y + tall < rows && same(y + tall)) tall += 1;
      for (let j = y; j < y + tall; j += 1) done.fill(1, j * cols + x, j * cols + x + wide);
      paths.set(
        c,
        `${paths.get(c) ?? ""}M${x * CELL} ${y * CELL}h${wide * CELL}v${tall * CELL}h${-wide * CELL}z`,
      );
    }
  return (
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' shape-rendering='crispEdges'>` +
    [...paths].map(([c, path]) => `<path fill='${c}' d='${path}'/>`).join("") +
    `</svg>`
  );
}

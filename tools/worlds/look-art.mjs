// Pictures for how a story world changes from week to week and day to day: plain motifs that each
// world paints in its own hand and colors. `sheet(title, draw)` is the world's 240 × 180 picture
// with its caption at the foot.
import { person } from "./props.mjs";

const INK = "#262A33";
const PAPER = "#FFFDF4";

const line = (a, points, color = INK, width = 2) => a.line(points, color, width);
const frame = (a, c, fill = PAPER) => {
  a.rect(20, 14, 200, 128, c);
  a.rect(28, 22, 184, 112, fill);
};
const star = (a, cx, cy, r, color, points = 8) =>
  a.poly(
    Array.from({ length: points * 2 }, (_, i) => {
      const t = (i / (points * 2)) * Math.PI * 2;
      const k = i % 2 ? r * 0.6 : r;
      return [cx + Math.cos(t) * k, cy + Math.sin(t) * k];
    }),
    color,
  );

/** Each motif draws with a main and a second color, and some with a word. */
const MOTIFS = {
  poster: (a, c, d, word) => {
    a.rect(50, 12, 140, 130, PAPER);
    a.rect(50, 12, 140, 34, c);
    a.text(120, 36, word, 18, PAPER, { bold: true });
    star(a, 120, 94, 36, d);
    a.dot(120, 94, 14, c);
  },
  banner: (a, c, d, word) => {
    line(
      a,
      [
        [10, 24],
        [120, 44],
        [230, 24],
      ],
      INK,
      3,
    );
    for (let i = 0; i < 7; i += 1) {
      const x = 20 + i * 30;
      const y = 28 + 16 - Math.abs(3 - i) * 5;
      a.poly(
        [
          [x, y],
          [x + 22, y],
          [x + 11, y + 26],
        ],
        i % 2 ? d : c,
      );
    }
    a.rect(30, 86, 180, 46, c);
    a.text(120, 116, word, 22, PAPER, { bold: true });
  },
  calendar: (a, c, d, word) => {
    a.rect(56, 18, 128, 122, PAPER);
    a.rect(56, 18, 128, 30, c);
    for (const x of [82, 158]) a.dot(x, 18, 6, INK);
    for (let row = 0; row < 3; row += 1)
      for (let col = 0; col < 5; col += 1) a.rect(66 + col * 23, 58 + row * 26, 16, 18, "#E4E0D6");
    a.text(120, 40, word, 16, PAPER, { bold: true });
    line(
      a,
      [
        [112, 84],
        [128, 102],
      ],
      d,
      5,
    );
    line(
      a,
      [
        [128, 84],
        [112, 102],
      ],
      d,
      5,
    );
  },
  chart: (a, c, d) => {
    frame(a, INK);
    [34, 52, 44, 70, 92].forEach((h, i) => a.rect(48 + i * 30, 124 - h, 20, h, i === 4 ? d : c));
    line(a, [
      [40, 30],
      [40, 126],
      [200, 126],
    ]);
    line(
      a,
      [
        [58, 92],
        [88, 74],
        [118, 82],
        [148, 56],
        [178, 34],
      ],
      d,
      3,
    );
  },
  letters: (a, c, d) => {
    for (const [x, y, dx, dy, fill] of [
      [22, 26, 70, 12, PAPER],
      [82, 70, 66, -14, c],
      [140, 30, 70, 18, PAPER],
      [36, 94, 72, -6, c],
      [132, 100, 68, 8, PAPER],
    ]) {
      a.poly(
        [
          [x, y],
          [x + dx, y + dy],
          [x + dx - 6, y + dy + 34],
          [x - 6, y + 34],
        ],
        fill,
      );
      line(a, [
        [x, y],
        [x + dx / 2 - 3, y + dy / 2 + 18],
        [x + dx, y + dy],
      ]);
      a.dot(x + dx / 2 - 3, y + dy / 2 + 18, 5, d);
    }
  },
  parcel: (a, c, d) => {
    a.rect(58, 46, 124, 86, c);
    line(a, [
      [58, 46],
      [120, 90],
      [182, 46],
    ]);
    a.rect(111, 46, 18, 86, d);
    a.dot(192, 40, 20, d);
    line(
      a,
      [
        [182, 40],
        [190, 48],
        [203, 32],
      ],
      PAPER,
      4,
    );
  },
  rosette: (a, c, d, word) => {
    frame(a, d);
    a.poly(
      [
        [104, 84],
        [84, 132],
        [102, 126],
        [112, 134],
        [122, 90],
      ],
      c,
    );
    a.poly(
      [
        [136, 84],
        [156, 132],
        [138, 126],
        [128, 134],
        [118, 90],
      ],
      c,
    );
    star(a, 120, 68, 40, c, 12);
    a.dot(120, 68, 24, PAPER);
    a.text(120, 75, word, 18, INK, { bold: true });
  },
  portrait: (a, c, d, word) => {
    frame(a, d);
    a.rect(28, 22, 184, 88, c);
    person(a, 120, 128, 0.85, { shirt: d, arms: "wave" });
    a.rect(50, 112, 140, 20, PAPER);
    a.text(120, 127, word, 13, INK, { bold: true });
  },
  plan: (a, c, d) => {
    a.rect(16, 12, 208, 132, PAPER);
    for (const [x, y, w, h] of [
      [28, 24, 62, 48],
      [96, 24, 116, 34],
      [28, 80, 96, 52],
      [132, 68, 80, 64],
    ]) {
      a.rect(x, y, w, h, c);
      a.rect(x + 4, y + 4, w - 8, h - 8, PAPER);
    }
    line(
      a,
      [
        [52, 112],
        [96, 88],
        [112, 48],
        [180, 42],
      ],
      d,
      4,
    );
    a.dot(180, 42, 8, d);
  },
  list: (a, c, d) => {
    a.rect(56, 10, 128, 134, PAPER);
    a.rect(56, 10, 128, 16, c);
    for (let i = 0; i < 5; i += 1) {
      const y = 42 + i * 21;
      a.rect(68, y - 8, 12, 12, c);
      line(a, [
        [90, y],
        [170, y],
      ]);
      if (i < 3)
        line(
          a,
          [
            [69, y - 4],
            [74, y + 2],
            [84, y - 12],
          ],
          d,
          3,
        );
    }
  },
  prints: (a, c) => {
    for (let i = 0; i < 6; i += 1) {
      const x = 30 + i * 34;
      const y = 120 - i * 17 + (i % 2 ? -10 : 10);
      a.oval(x, y, 10, 13, c);
      for (const [dx, dy] of [
        [-9, -16],
        [0, -20],
        [9, -16],
      ])
        a.dot(x + dx, y + dy, 4, c);
    }
  },
  scorch: (a, c, d) => {
    star(a, 120, 78, 68, c, 14);
    star(a, 120, 78, 40, INK, 11);
    a.dot(120, 78, 14, d);
    for (const [x, y] of [
      [34, 34],
      [206, 40],
      [48, 128],
      [196, 124],
    ])
      a.dot(x, y, 7, c);
  },
  confetti: (a, c, d) => {
    for (let i = 0; i < 46; i += 1) {
      const x = 16 + ((i * 53) % 208);
      const y = 16 + ((i * 37) % 122);
      const color = [c, d, "#F2C94C", PAPER][i % 4];
      a.poly(
        [
          [x, y],
          [x + 9, y + 3],
          [x + 6, y + 10],
          [x - 3, y + 7],
        ],
        color,
      );
    }
  },
  rug: (a, c, d) => {
    a.rect(16, 18, 208, 120, c);
    a.rect(30, 30, 180, 96, d);
    a.poly(
      [
        [120, 38],
        [196, 78],
        [120, 118],
        [44, 78],
      ],
      c,
    );
    a.dot(120, 78, 18, PAPER);
    for (let x = 22; x < 224; x += 16)
      line(
        a,
        [
          [x, 138],
          [x, 150],
        ],
        c,
        3,
      );
  },
  warning: (a, c, d, word) => {
    a.poly(
      [
        [120, 10],
        [196, 104],
        [44, 104],
      ],
      c,
    );
    a.poly(
      [
        [120, 26],
        [178, 96],
        [62, 96],
      ],
      PAPER,
    );
    a.rect(115, 46, 10, 30, d);
    a.dot(120, 86, 6, d);
    a.rect(40, 112, 160, 28, c);
    a.text(120, 132, word, 16, PAPER, { bold: true });
  },
};

/** Image bank entries from rows of `[id, motif, caption, color, second color, word]`. */
export const motifImages = (sheet, rows) =>
  rows.map(([id, motif, caption, color, second, word = ""]) => ({
    id,
    label: caption,
    svg: sheet(caption, (a) => MOTIFS[motif](a, color, second, word)),
  }));

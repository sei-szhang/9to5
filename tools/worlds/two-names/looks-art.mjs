// The pictures that change with the weeks and days of Two Names on the Door.
import { cup, paper, pane } from "../props.mjs";

const INK = "#2B2F38";
const RUST = "#B4533A";
const MOSS = "#6F7F5A";
const BLUE = "#4C6FA8";
const WOOD = "#B98252";
const GOLD = "#C9A24B";
const CREAM = "#F3E6C4";
const PAPER = "#FFFDF4";

const line = (a, points, color = INK, width = 2) => a.line(points, color, width);

/** `sheet(title, draw)` draws in the world's hand. */
export const lookImages = (sheet) => {
  const picture = (id, label, title, draw) => ({ id, label, svg: sheet(title, draw) });
  return [
    picture("tool-lists", "Two lists of tools", "Two tool lists", (a) => {
      for (const [x, color] of [
        [24, BLUE],
        [128, RUST],
      ]) {
        paper(a, x, 20, 88, 120, PAPER);
        a.rect(x, 20, 88, 14, color);
        for (let y = 50; y < 130; y += 16) {
          a.rect(x + 10, y - 5, 8, 8, color);
          line(a, [
            [x + 26, y],
            [x + 74, y],
          ]);
        }
      }
    }),
    picture("chair-count", "A tally of the chairs", "Chairs, counted twice", (a) => {
      paper(a, 20, 16, 200, 126, PAPER);
      for (let row = 0; row < 2; row += 1)
        for (let i = 0; i < 4; i += 1) {
          const x = 36 + i * 46;
          const y = 36 + row * 56;
          for (let k = 0; k < 4; k += 1)
            line(a, [
              [x + k * 7, y],
              [x + k * 7, y + 32],
            ]);
          if (row === 0 || i < 2)
            line(
              a,
              [
                [x - 4, y + 28],
                [x + 26, y + 4],
              ],
              RUST,
              3,
            );
        }
    }),
    picture("name-ballot", "A ballot box for the name", "Put a name in", (a) => {
      a.rect(66, 68, 108, 72, WOOD);
      a.rect(94, 68, 52, 8, INK);
      paper(a, 100, 30, 40, 42, PAPER, 2);
      for (const [x, y, c] of [
        [26, 96, BLUE],
        [186, 90, RUST],
        [190, 126, MOSS],
      ])
        paper(a, x, y, 30, 22, c);
    }),
    picture("new-name", "A banner for the new name", "One door, one name", (a) => {
      line(
        a,
        [
          [12, 30],
          [120, 52],
          [228, 30],
        ],
        INK,
        3,
      );
      [BLUE, RUST, GOLD, MOSS, BLUE, RUST, GOLD].forEach((c, i) => {
        const x = 22 + i * 29;
        const y = 34 + 16 - Math.abs(3 - i) * 5;
        a.poly(
          [
            [x, y],
            [x + 24, y],
            [x + 12, y + 28],
          ],
          c,
        );
      });
      a.rect(50, 90, 140, 44, "#8a6a48");
      a.text(120, 118, "TOGETHER", 20, CREAM, { bold: true });
    }),
    picture("site-plan", "The site of the reading room", "Quillmere, the slope", (a) => {
      a.rect(12, 12, 216, 130, "#E9F0DC");
      a.poly(
        [
          [12, 96],
          [90, 88],
          [150, 112],
          [228, 102],
          [228, 142],
          [12, 142],
        ],
        "#BFE0F2",
      );
      for (const d of [28, 48, 68])
        line(
          a,
          [
            [12, d + 10],
            [90, d],
            [150, d + 20],
            [228, d + 6],
          ],
          MOSS,
          1,
        );
      a.rect(94, 40, 58, 34, RUST);
      a.rect(104, 48, 18, 18, CREAM);
      line(
        a,
        [
          [30, 20],
          [80, 56],
          [94, 60],
        ],
        INK,
        3,
      );
      for (const [x, y] of [
        [180, 40],
        [196, 58],
        [176, 70],
        [36, 70],
      ])
        a.dot(x, y, 9, MOSS);
    }),
    picture("entry-due", "A poster for the entry date", "Entry due Friday", (a) => {
      a.rect(60, 16, 120, 126, PAPER);
      a.rect(60, 16, 120, 30, RUST);
      a.text(120, 38, "FRIDAY", 20, PAPER, { bold: true });
      a.dot(120, 94, 34, CREAM);
      line(
        a,
        [
          [120, 94],
          [120, 70],
        ],
        INK,
        4,
      );
      line(
        a,
        [
          [120, 94],
          [138, 102],
        ],
        INK,
        4,
      );
    }),
    picture("scheme-roof", "Larkin's scheme", "Scheme A: one big roof", (a) => {
      paper(a, 16, 14, 208, 130, "#DCE6F2");
      a.poly(
        [
          [28, 78],
          [104, 30],
          [212, 66],
          [208, 74],
          [104, 44],
          [32, 88],
        ],
        BLUE,
      );
      for (const x of [56, 96, 136, 176])
        line(
          a,
          [
            [x, 70],
            [x, 128],
          ],
          INK,
          3,
        );
      line(
        a,
        [
          [28, 130],
          [212, 130],
        ],
        INK,
        3,
      );
    }),
    picture("scheme-yard", "Odunsi's scheme", "Scheme B: a courtyard", (a) => {
      paper(a, 16, 14, 208, 130, "#F0DCD1");
      a.rect(48, 30, 144, 100, RUST);
      a.rect(80, 56, 80, 48, "#F0DCD1");
      a.dot(120, 80, 16, MOSS);
      for (let x = 56; x < 184; x += 24) a.rect(x, 36, 12, 10, CREAM);
    }),
    picture("sent-parcel", "The entry, sent", "Sent at 16:52", (a) => {
      a.rect(62, 50, 116, 78, "#D9C9A6");
      line(a, [
        [62, 50],
        [120, 90],
        [178, 50],
      ]);
      a.rect(112, 50, 16, 78, RUST);
      a.dot(190, 42, 20, MOSS);
      line(
        a,
        [
          [180, 42],
          [188, 50],
          [201, 34],
        ],
        PAPER,
        4,
      );
    }),
    picture("late-chart", "A chart three months behind", "Reading room: week 61", (a) => {
      paper(a, 16, 14, 208, 130, PAPER);
      [
        [30, 70],
        [56, 88],
        [80, 60],
        [104, 96],
      ].forEach(([x, w], i) => {
        const y = 30 + i * 26;
        a.rect(x, y, w, 12, BLUE);
        a.rect(x + w, y, 40, 12, RUST);
      });
      line(
        a,
        [
          [150, 18],
          [150, 138],
        ],
        INK,
        2,
      );
    }),
    picture("framed-napkin", "The first napkin, framed", "Rule one: be kind", (a) => {
      a.rect(48, 18, 144, 122, GOLD);
      a.rect(58, 28, 124, 102, PAPER);
      line(
        a,
        [
          [78, 96],
          [104, 60],
          [130, 96],
          [78, 96],
        ],
        INK,
        2,
      );
      line(
        a,
        [
          [96, 96],
          [96, 80],
          [110, 80],
          [110, 96],
        ],
        INK,
        2,
      );
      a.oval(156, 60, 16, 14, "#E8D6B0");
    }),
    picture("unopened", "A drift of unopened letters", "Unopened", (a) => {
      for (const [x, y, dx, dy, c] of [
        [24, 30, 70, 12, PAPER],
        [80, 70, 66, -14, CREAM],
        [140, 34, 70, 18, PAPER],
        [40, 96, 72, -6, CREAM],
        [132, 104, 68, 10, PAPER],
        [96, 22, 60, 4, CREAM],
      ]) {
        a.poly(
          [
            [x, y],
            [x + dx, y + dy],
            [x + dx - 6, y + dy + 34],
            [x - 6, y + 34],
          ],
          c,
        );
        line(a, [
          [x, y],
          [x + dx / 2 - 3, y + dy / 2 + 18],
          [x + dx, y + dy],
        ]);
        a.dot(x + dx / 2 - 3, y + dy / 2 + 18, 5, RUST);
      }
    }),
    picture("two-kettles", "A kettle for each side", "Ours. Theirs.", (a) => {
      for (const [x, c] of [
        [36, BLUE],
        [136, RUST],
      ]) {
        a.rect(x, 62, 58, 66, c);
        line(
          a,
          [
            [x + 58, 76],
            [x + 76, 88],
            [x + 58, 108],
          ],
          c,
          5,
        );
        line(
          a,
          [
            [x, 74],
            [x - 14, 62],
          ],
          c,
          6,
        );
        a.rect(x + 14, 50, 30, 12, INK);
      }
      line(
        a,
        [
          [120, 20],
          [120, 142],
        ],
        INK,
        4,
      );
    }),
    picture("soup-night", "An invitation to supper", "Long table, one pot", (a) => {
      pane(a, 96, 16, 48, 36);
      a.rect(30, 96, 180, 14, WOOD);
      for (const x of [44, 190])
        line(
          a,
          [
            [x, 110],
            [x, 140],
          ],
          INK,
          4,
        );
      a.rect(96, 70, 48, 28, RUST);
      a.rect(90, 64, 60, 8, INK);
      for (const x of [56, 168]) cup(a, x, 88, 0.6, GOLD);
    }),
  ];
};

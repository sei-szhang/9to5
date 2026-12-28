// Things that turn up in more than one world's pictures, built from the studio's shapes. Each
// takes the recorder `a`, a spot and a scale. Positions are where the thing stands or is centered.
import { dark, light } from "./studio.mjs";

const INK = "#2a2630";

/** Draws in a coordinate system of its own, at (x, y), `s` times the size. */
export function at(a, x, y, s = 1) {
  const p = ([px, py]) => [x + px * s, y + py * s];
  const map = (pts) => pts.map(p);
  return {
    poly: (pts, fill, o) => a.poly(map(pts), fill, o),
    blob: (pts, fill, o) => a.blob(map(pts), fill, o),
    rect: (px, py, w, h, fill, o) => a.rect(...p([px, py]), w * s, h * s, fill, o),
    oval: (px, py, rx, ry, fill, o) => a.oval(...p([px, py]), rx * s, ry * s, fill, o),
    dot: (px, py, r, fill, o) => a.dot(...p([px, py]), r * s, fill, o),
    line: (pts, color, width = 3, o) => a.line(map(pts), color, Math.max(1, width * s), o),
    curve: (pts, color, width = 3, o) => a.curve(map(pts), color, Math.max(1, width * s), o),
    text: (px, py, str, size, color, o) => a.text(...p([px, py]), str, size * s, color, o),
  };
}

/** A person, feet at (x, y), about 100 units tall at scale 1. */
export function person(a, x, y, s = 1, look = {}) {
  const {
    shirt = "#4c6fa8",
    legs = "#3b3f52",
    skin = "#dfa97c",
    hair = "#4a3022",
    cape,
    arms = "down",
    style = "short",
    hat,
    glasses,
    apron,
    mouth = "smile",
  } = look;
  const g = at(a, x, y, s);
  if (cape)
    g.blob(
      [
        [-12, -66],
        [-32, -30],
        [-36, -4],
        [-8, -12],
        [8, -12],
        [36, -4],
        [32, -30],
        [12, -66],
      ],
      cape,
    );
  g.rect(-13, -30, 11, 28, legs);
  g.rect(2, -30, 11, 28, legs);
  g.oval(-9, -2, 10, 4, INK);
  g.oval(9, -2, 10, 4, INK);
  const reach = {
    down: [
      [
        [-15, -60],
        [-25, -44],
        [-23, -30],
      ],
      [
        [15, -60],
        [25, -44],
        [23, -30],
      ],
    ],
    up: [
      [
        [-15, -60],
        [-28, -72],
        [-30, -90],
      ],
      [
        [15, -60],
        [28, -72],
        [30, -90],
      ],
    ],
    wave: [
      [
        [-15, -60],
        [-25, -44],
        [-23, -30],
      ],
      [
        [15, -60],
        [30, -66],
        [30, -84],
      ],
    ],
    out: [
      [
        [-15, -58],
        [-28, -52],
        [-40, -50],
      ],
      [
        [15, -58],
        [28, -52],
        [40, -50],
      ],
    ],
  }[arms];
  for (const arm of reach) {
    g.curve(arm, dark(shirt, 0.15), 9);
    g.dot(...arm[2], 5, skin);
  }
  g.blob(
    [
      [-17, -62],
      [0, -66],
      [17, -62],
      [15, -28],
      [-15, -28],
    ],
    shirt,
  );
  if (apron)
    g.poly(
      [
        [-9, -52],
        [9, -52],
        [13, -24],
        [-13, -24],
      ],
      apron,
    );
  if (style === "long")
    g.blob(
      [
        [-20, -88],
        [0, -104],
        [20, -88],
        [22, -60],
        [-22, -60],
      ],
      hair,
    );
  g.oval(0, -80, 17, 18, skin);
  if (style === "bun") g.dot(0, -101, 9, hair);
  if (style !== "bald")
    g.blob(
      [
        [-18, -82],
        [-15, -97],
        [0, -102],
        [15, -97],
        [18, -82],
        [9, -91],
        [-8, -90],
      ],
      hair,
    );
  g.dot(-6, -80, 2.2, INK, { flat: true });
  g.dot(6, -80, 2.2, INK, { flat: true });
  if (glasses) {
    for (const side of [-7, 7])
      g.line(
        [
          [side - 5, -84],
          [side + 5, -84],
          [side + 5, -76],
          [side - 5, -76],
          [side - 5, -84],
        ],
        INK,
        1.6,
      );
    g.line(
      [
        [-2, -81],
        [2, -81],
      ],
      INK,
      1.6,
    );
  }
  g.curve(
    mouth === "o"
      ? [
          [-3, -71],
          [0, -68],
          [3, -71],
          [0, -73],
          [-3, -71],
        ]
      : mouth === "flat"
        ? [
            [-5, -71],
            [5, -71],
          ]
        : [
            [-6, -73],
            [0, -69],
            [6, -73],
          ],
    "#7a2e2a",
    2,
  );
  if (hat === "cap") {
    g.blob(
      [
        [-18, -90],
        [-12, -102],
        [6, -103],
        [17, -92],
      ],
      dark(shirt, 0.3),
    );
    g.rect(2, -94, 24, 5, dark(shirt, 0.3));
  }
  if (hat === "brim") {
    g.rect(-28, -96, 56, 6, "#2f2b28");
    g.poly(
      [
        [-15, -95],
        [-12, -112],
        [12, -112],
        [15, -95],
      ],
      "#2f2b28",
    );
  }
  if (hat === "chef") {
    for (const [hx, r] of [
      [-10, 9],
      [0, 12],
      [10, 9],
    ])
      g.dot(hx, -106, r, "#ffffff");
    g.rect(-13, -102, 26, 9, "#ffffff");
  }
}

export function cloud(a, x, y, s = 1, color = "#ffffff") {
  at(a, x, y, s).blob(
    [
      [-30, 6],
      [-24, -6],
      [-10, -5],
      [-2, -16],
      [14, -12],
      [18, -2],
      [30, 0],
      [30, 8],
      [-28, 10],
    ],
    color,
  );
}

export function sun(a, x, y, r, color = "#f5c542") {
  for (let i = 0; i < 10; i += 1) {
    const t = (i / 10) * Math.PI * 2;
    a.line(
      [
        [x + Math.cos(t) * r * 1.35, y + Math.sin(t) * r * 1.35],
        [x + Math.cos(t) * r * 1.85, y + Math.sin(t) * r * 1.85],
      ],
      color,
      2.5,
    );
  }
  a.dot(x, y, r, color);
}

export function star(a, x, y, r, color = "#f5c542") {
  a.poly(
    Array.from({ length: 10 }, (_, i) => {
      const t = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const k = i % 2 ? r * 0.45 : r;
      return [x + Math.cos(t) * k, y + Math.sin(t) * k];
    }),
    color,
  );
}

export function tree(a, x, y, s = 1, color = "#5d8a4a") {
  const g = at(a, x, y, s);
  g.poly(
    [
      [-5, 0],
      [-3, -24],
      [3, -24],
      [5, 0],
    ],
    "#7a5236",
  );
  g.blob(
    [
      [-20, -28],
      [-18, -46],
      [-2, -54],
      [16, -46],
      [20, -30],
      [6, -22],
      [-8, -22],
    ],
    color,
  );
  g.dot(-7, -40, 5, light(color, 0.25), { flat: true });
}

export function house(
  a,
  x,
  y,
  s = 1,
  { wall = "#e2c9a0", roof = "#a8453b", door = "#6b4a33" } = {},
) {
  const g = at(a, x, y, s);
  g.rect(-24, -34, 48, 34, wall);
  g.rect(10, -58, 8, 16, dark(wall, 0.25));
  g.poly(
    [
      [-31, -32],
      [0, -58],
      [31, -32],
    ],
    roof,
  );
  g.rect(-7, -20, 14, 20, door);
  for (const wx of [-18, 11]) g.rect(wx, -26, 8, 9, "#ffe9a0");
}

export function cup(a, x, y, s = 1, color = "#c9533f") {
  const g = at(a, x, y, s);
  g.curve(
    [
      [-4, -24],
      [-9, -32],
      [-2, -38],
      [-6, -46],
    ],
    "#b9b4ae",
    2,
  );
  g.curve(
    [
      [6, -24],
      [1, -32],
      [8, -38],
      [4, -46],
    ],
    "#b9b4ae",
    2,
  );
  g.curve(
    [
      [11, -16],
      [20, -15],
      [19, -6],
      [10, -5],
    ],
    color,
    4,
  );
  g.poly(
    [
      [-12, -20],
      [12, -20],
      [9, 0],
      [-9, 0],
    ],
    color,
  );
  g.oval(0, -20, 12, 3, dark(color, 0.4));
}

export function table(a, x, y, w, color = "#a9764a", height = 34) {
  a.rect(x + 8, y, 7, height, dark(color, 0.3));
  a.rect(x + w - 15, y, 7, height, dark(color, 0.3));
  a.rect(x, y - 7, w, 10, color);
}

export function pane(a, x, y, w, h, sky = "#bfe0f2", wood = "#8a5a34") {
  a.rect(x - 5, y - 5, w + 10, h + 10, wood);
  a.rect(x, y, w, h, sky);
  a.line(
    [
      [x + w / 2, y],
      [x + w / 2, y + h],
    ],
    wood,
    4,
  );
  a.line(
    [
      [x, y + h / 2],
      [x + w, y + h / 2],
    ],
    wood,
    4,
  );
  a.rect(x - 9, y + h + 4, w + 18, 6, dark(wood, 0.2));
}

export function cat(a, x, y, s = 1, color = "#d98a3d") {
  const g = at(a, x, y, s);
  g.curve(
    [
      [16, -8],
      [32, -10],
      [34, -26],
      [26, -32],
    ],
    color,
    8,
  );
  g.blob(
    [
      [-14, 0],
      [-16, -18],
      [-4, -28],
      [12, -22],
      [20, -6],
      [16, 0],
    ],
    color,
  );
  g.poly(
    [
      [-24, -36],
      [-22, -54],
      [-12, -43],
    ],
    color,
  );
  g.poly(
    [
      [-4, -43],
      [6, -54],
      [7, -36],
    ],
    color,
  );
  g.oval(-9, -34, 16, 14, color);
  g.dot(-15, -36, 2.4, INK, { flat: true });
  g.dot(-3, -36, 2.4, INK, { flat: true });
  g.poly(
    [
      [-11, -31],
      [-7, -31],
      [-9, -28],
    ],
    "#c9566a",
    { flat: true },
  );
  for (const side of [-1, 1])
    g.line(
      [
        [-9 + side * 8, -29],
        [-9 + side * 24, -31],
      ],
      INK,
      1,
    );
}

export function plant(a, x, y, s = 1, leaf = "#4f8a52") {
  const g = at(a, x, y, s);
  g.blob(
    [
      [0, -18],
      [-22, -34],
      [-26, -52],
      [-8, -42],
    ],
    leaf,
  );
  g.blob(
    [
      [0, -18],
      [20, -36],
      [28, -54],
      [8, -44],
    ],
    dark(leaf, 0.12),
  );
  g.blob(
    [
      [0, -18],
      [-9, -46],
      [1, -62],
      [10, -46],
    ],
    light(leaf, 0.12),
  );
  g.poly(
    [
      [-13, -18],
      [13, -18],
      [9, 2],
      [-9, 2],
    ],
    "#b9603f",
  );
}

export function paper(a, x, y, w, h, color = "#fffdf4", lines = 0, ink = "#9a948a") {
  a.rect(x, y, w, h, color);
  for (let i = 0; i < lines; i += 1) {
    const ly = y + ((i + 1) * h) / (lines + 1);
    a.line(
      [
        [x + 6, ly],
        [x + w - 8 - ((i * 7) % 13), ly],
      ],
      ink,
      1.6,
    );
  }
}

export function lampost(a, x, y, s = 1, glow = "#f2d178") {
  const g = at(a, x, y, s);
  g.oval(0, -62, 20, 20, light(glow, 0.55), { flat: true });
  g.line(
    [
      [0, 0],
      [0, -56],
    ],
    INK,
    4,
  );
  g.poly(
    [
      [-9, -56],
      [9, -56],
      [12, -70],
      [-12, -70],
    ],
    glow,
  );
  g.poly(
    [
      [-13, -70],
      [13, -70],
      [0, -80],
    ],
    INK,
  );
  g.rect(-8, -3, 16, 5, INK);
}

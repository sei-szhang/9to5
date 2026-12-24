/**
 * Makes the built-in models of the objects that offer a minigame (SCR-1051): one small low-poly
 * GLB per game in src/game/props/, from boxes and cylinders with flat colors, floor pivot, +Z
 * front, at their real size in meters. Run `node tools/make-game-props.mjs` after changing one.
 */
import { writeFileSync } from "node:fs";

const OUT = new URL("../src/game/props/", import.meta.url);

const WOOD = "#B98252";
const DARK = "#7A4F30";
const RED = "#C8452F";
const YELLOW = "#F2B632";
const BLUE = "#3F74C4";
const GREEN = "#2F6B4F";
const BRASS = "#C79A3B";
const WHITE = "#F7F4EC";
const INK = "#2B2F38";
const ORANGE = "#F08A24";
const STEEL = "#9AA3AD";
const CREAM = "#EBDDC3";

/** A color as linear RGBA, which glTF wants. */
const linear = (hex) => [
  ...[1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return Number((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(5));
  }),
  1,
];

function prop() {
  /** Triangles by color. */
  const tris = new Map();
  const tri = (color, ...points) => {
    if (!tris.has(color)) tris.set(color, []);
    tris.get(color).push(points);
  };
  const quad = (color, a, b, c, d) => {
    tri(color, a, b, c);
    tri(color, a, c, d);
  };
  return {
    tris,
    /** Centered at x,z with its bottom at y; `tilt` leans it about its own middle (degrees). */
    box(color, x, y, z, w, h, d, tilt = 0) {
      const t = (tilt * Math.PI) / 180;
      const p = (i, j, k) => {
        const a = (i * w) / 2;
        const b = (j * h) / 2;
        const c = (k * d) / 2;
        return [
          x + a,
          y + h / 2 + b * Math.cos(t) - c * Math.sin(t),
          z + b * Math.sin(t) + c * Math.cos(t),
        ];
      };
      for (const face of [
        [
          [-1, -1, 1],
          [1, -1, 1],
          [1, 1, 1],
          [-1, 1, 1],
        ],
        [
          [1, -1, -1],
          [-1, -1, -1],
          [-1, 1, -1],
          [1, 1, -1],
        ],
        [
          [1, -1, 1],
          [1, -1, -1],
          [1, 1, -1],
          [1, 1, 1],
        ],
        [
          [-1, -1, -1],
          [-1, -1, 1],
          [-1, 1, 1],
          [-1, 1, -1],
        ],
        [
          [-1, 1, 1],
          [1, 1, 1],
          [1, 1, -1],
          [-1, 1, -1],
        ],
        [
          [-1, -1, -1],
          [1, -1, -1],
          [1, -1, 1],
          [-1, -1, 1],
        ],
      ])
        quad(color, ...face.map((q) => p(...q)));
      return this;
    },
    /** An upright cylinder of `n` sides, capped. */
    cylinder(color, x, y, z, r, h, n = 10) {
      const at = (i, dy) => [
        x + r * Math.cos((2 * Math.PI * i) / n),
        y + dy,
        z - r * Math.sin((2 * Math.PI * i) / n),
      ];
      for (let i = 0; i < n; i += 1) {
        quad(color, at(i, 0), at(i + 1, 0), at(i + 1, h), at(i, h));
        tri(color, [x, y + h, z], at(i, h), at(i + 1, h));
        tri(color, [x, y, z], at(i + 1, 0), at(i, 0));
      }
      return this;
    },
  };
}

/** A small stand: a top on four legs, its surface at `h`. */
function table(p, w, d, h, color = WOOD) {
  p.box(color, 0, h - 0.06, 0, w, 0.06, d);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      p.box(DARK, x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05), 0.06, h - 0.06, 0.06);
  return p;
}

/** A board on two legs, its face at z = 0.03. */
function easel(p, color) {
  for (const x of [-0.36, 0.36]) {
    p.box(DARK, x, 0, 0, 0.06, 1.5, 0.05);
    p.box(DARK, x, 0, 0, 0.1, 0.05, 0.44);
  }
  p.box(color, 0, 0.7, 0, 0.88, 0.76, 0.05);
  return p;
}

const PROPS = {
  // The end of a Challenge path (SCR-1670): a gold cup on a plinth.
  trophy() {
    const p = prop().box(DARK, 0, 0, 0, 0.55, 0.5, 0.55).box(CREAM, 0, 0.5, 0, 0.62, 0.06, 0.62);
    p.cylinder(BRASS, 0, 0.56, 0, 0.17, 0.07).cylinder(BRASS, 0, 0.63, 0, 0.045, 0.2);
    p.cylinder(YELLOW, 0, 0.83, 0, 0.13, 0.1).cylinder(YELLOW, 0, 0.93, 0, 0.2, 0.3);
    for (const x of [-1, 1]) {
      p.box(YELLOW, x * 0.25, 1.17, 0, 0.14, 0.035, 0.05);
      p.box(YELLOW, x * 0.31, 0.99, 0, 0.035, 0.21, 0.05);
      p.box(YELLOW, x * 0.24, 0.98, 0, 0.13, 0.035, 0.05);
    }
    return p;
  },
  sudoku() {
    const p = easel(prop(), WHITE);
    for (const x of [-0.12, 0.12]) p.box(INK, x, 0.74, 0.03, 0.018, 0.68, 0.01);
    for (const y of [0.955, 1.18]) p.box(INK, 0, y, 0.03, 0.72, 0.018, 0.01);
    for (const [x, y, c] of [
      [-0.24, 1.25, BLUE],
      [0, 1.02, RED],
      [0.24, 0.8, GREEN],
      [0.24, 1.25, ORANGE],
      [-0.24, 0.8, BLUE],
    ])
      p.box(c, x, y, 0.032, 0.09, 0.13, 0.012);
    return p;
  },
  "inbox-sort"() {
    const p = table(prop(), 0.9, 0.55, 0.75);
    for (const [x, c] of [
      [-0.21, RED],
      [0.21, BLUE],
    ]) {
      for (const y of [0.75, 0.86, 0.97]) p.box(c, x, y, 0, 0.34, 0.025, 0.38);
      for (const z of [-0.18, 0.18]) p.box(STEEL, x, 0.75, z, 0.02, 0.24, 0.02);
      p.box(WHITE, x, 0.995, 0.02, 0.24, 0.03, 0.17);
      p.box(CREAM, x + 0.03, 0.885, 0.08, 0.24, 0.03, 0.17);
    }
    return p;
  },
  "cable-connect"() {
    const p = prop().box(INK, 0, 0, 0, 0.7, 1.4, 0.4).box(STEEL, 0, 1.4, 0, 0.74, 0.05, 0.44);
    for (const y of [0.25, 0.55, 0.85, 1.15]) {
      p.box(STEEL, 0, y, 0.2, 0.6, 0.18, 0.02);
      for (let i = 0; i < 6; i += 1)
        p.box(INK, -0.23 + i * 0.092, y + 0.06, 0.212, 0.05, 0.06, 0.01);
    }
    for (const [x, c, y] of [
      [-0.2, YELLOW, 0.3],
      [-0.02, RED, 0.6],
      [0.15, GREEN, 0.3],
      [0.22, BLUE, 0.6],
    ])
      p.box(c, x, y, 0.235, 0.03, 0.6, 0.03);
    return p;
  },
  "stapler-timing"() {
    const p = prop()
      .cylinder(CREAM, 0, 0, 0, 0.3, 0.68, 12)
      .cylinder(BRASS, 0, 0.68, 0, 0.34, 0.05, 12);
    p.box(INK, 0, 0.73, 0, 0.56, 0.06, 0.2).box(STEEL, 0.19, 0.79, 0, 0.14, 0.03, 0.13);
    p.box(RED, -0.22, 0.79, 0, 0.1, 0.12, 0.18).box(RED, 0.03, 0.9, 0, 0.58, 0.09, 0.2);
    p.box(STEEL, 0.05, 0.86, 0, 0.46, 0.04, 0.12);
    return p;
  },
  "spreadsheet-sum"() {
    const p = table(prop(), 0.7, 0.55, 0.75);
    p.box(CREAM, 0, 0.77, 0.02, 0.48, 0.08, 0.44);
    p.box(INK, 0, 0.83, -0.17, 0.46, 0.2, 0.06).box(GREEN, 0, 0.9, -0.135, 0.38, 0.09, 0.01);
    for (let row = 0; row < 3; row += 1)
      for (let col = 0; col < 4; col += 1)
        p.box(
          col === 3 ? ORANGE : INK,
          -0.15 + col * 0.1,
          0.85,
          -0.05 + row * 0.09,
          0.07,
          0.035,
          0.06,
        );
    return p;
  },
  "meeting-memory"() {
    const p = easel(prop(), "#B07B45");
    const colors = [BLUE, RED, GREEN, YELLOW, GREEN, BLUE, YELLOW, RED];
    colors.forEach((c, i) => {
      const x = -0.3 + (i % 4) * 0.2;
      const y = i < 4 ? 1.12 : 0.79;
      p.box(WHITE, x, y, 0.03, 0.15, 0.22, 0.01).box(c, x, y + 0.07, 0.038, 0.1, 0.11, 0.008);
    });
    return p;
  },
  "copier-jam"() {
    const p = prop().box(STEEL, 0, 0, 0, 0.72, 0.85, 0.6).box(CREAM, 0, 0.85, 0, 0.76, 0.2, 0.64);
    p.box(INK, 0, 1.05, -0.05, 0.6, 0.05, 0.44).box(INK, 0.24, 1.05, 0.26, 0.2, 0.07, 0.1);
    p.box(GREEN, 0.21, 1.12, 0.26, 0.06, 0.015, 0.06).box(RED, 0.29, 1.12, 0.26, 0.04, 0.015, 0.04);
    for (const y of [0.18, 0.42]) p.box(INK, 0, y, 0.3, 0.56, 0.02, 0.01);
    p.box(WHITE, -0.08, 0.72, 0.38, 0.36, 0.015, 0.2, 24);
    p.box(WHITE, 0.14, 0.62, 0.35, 0.24, 0.015, 0.16, 55);
    return p;
  },
  "coffee-run"() {
    const p = table(prop(), 0.8, 0.55, 0.8, CREAM);
    p.box(INK, -0.13, 0.8, -0.1, 0.34, 0.08, 0.3).box(RED, -0.13, 0.88, -0.19, 0.34, 0.34, 0.14);
    p.box(RED, -0.13, 1.22, -0.08, 0.38, 0.13, 0.34).box(STEEL, -0.13, 1.14, 0, 0.1, 0.08, 0.1);
    p.cylinder(WHITE, -0.13, 0.88, 0.0, 0.055, 0.12);
    for (const [x, z] of [
      [0.19, -0.05],
      [0.29, 0.08],
      [0.16, 0.13],
    ])
      p.cylinder(WHITE, x, 0.8, z, 0.05, 0.1).cylinder(DARK, x, 0.9, z, 0.04, 0.008);
    return p;
  },
  "spot-the-typo"() {
    const p = table(prop(), 0.75, 0.55, 0.7);
    p.box(GREEN, 0, 0.7, 0.02, 0.48, 0.12, 0.38).box(INK, 0, 0.82, -0.12, 0.52, 0.07, 0.09);
    p.box(WHITE, 0, 0.86, -0.14, 0.34, 0.34, 0.012, -12);
    for (const y of [1.02, 1.08, 1.14]) p.box(INK, -0.01, y, -0.14, 0.24, 0.012, 0.022);
    p.box(RED, 0.08, 1.075, -0.13, 0.07, 0.018, 0.022);
    for (let row = 0; row < 3; row += 1)
      for (let col = 0; col < 6; col += 1)
        p.box(
          CREAM,
          -0.175 + col * 0.07,
          0.82 + (2 - row) * 0.018,
          0.02 + row * 0.065,
          0.045,
          0.02,
          0.04,
        );
    return p;
  },
  "calendar-tetris"() {
    const p = easel(prop(), WHITE);
    p.box(RED, 0, 1.34, 0.03, 0.88, 0.12, 0.012);
    for (const x of [-0.264, -0.088, 0.088, 0.264]) p.box(STEEL, x, 0.72, 0.03, 0.008, 0.6, 0.008);
    for (const [x, y, w, h, c] of [
      [-0.264, 0.74, 0.34, 0.14, BLUE],
      [-0.352, 0.88, 0.165, 0.14, BLUE],
      [0.088, 0.74, 0.165, 0.28, YELLOW],
      [0.264, 1.02, 0.34, 0.14, GREEN],
      [-0.088, 1.16, 0.165, 0.14, ORANGE],
    ])
      p.box(c, x, y, 0.036, w, h, 0.012);
    return p;
  },
};

/** The prop as a GLB: one mesh, one primitive and material per color, flat normals. */
function glb(name, tris) {
  const views = [];
  const accessors = [];
  const primitives = [];
  const materials = [];
  const chunks = [];
  let offset = 0;
  const add = (points, bounds) => {
    const data = Buffer.alloc(points.length * 12);
    points.forEach((p, i) => p.forEach((v, k) => data.writeFloatLE(v, i * 12 + k * 4)));
    views.push({ buffer: 0, byteOffset: offset, byteLength: data.length, target: 34962 });
    chunks.push(data);
    offset += data.length;
    const accessor = {
      bufferView: views.length - 1,
      componentType: 5126,
      count: points.length,
      type: "VEC3",
    };
    if (bounds) {
      const axis = (k) => points.map((p) => Math.fround(p[k]));
      accessor.min = [0, 1, 2].map((k) => Math.min(...axis(k)));
      accessor.max = [0, 1, 2].map((k) => Math.max(...axis(k)));
    }
    accessors.push(accessor);
    return accessors.length - 1;
  };
  for (const [color, list] of tris) {
    const positions = [];
    const normals = [];
    for (const [a, b, c] of list) {
      const u = b.map((v, k) => v - a[k]);
      const v = c.map((x, k) => x - a[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const length = Math.hypot(...n) || 1;
      for (const point of [a, b, c]) {
        positions.push(point);
        normals.push(n.map((x) => x / length));
      }
    }
    primitives.push({
      attributes: { POSITION: add(positions, true), NORMAL: add(normals, false) },
      mode: 4,
      material: materials.length,
    });
    materials.push({
      name: color,
      pbrMetallicRoughness: {
        baseColorFactor: linear(color),
        metallicFactor: 0,
        roughnessFactor: 0.88,
      },
    });
  }
  const json = Buffer.from(
    JSON.stringify({
      asset: { version: "2.0", generator: "9to5 game props" },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name, mesh: 0 }],
      meshes: [{ name, primitives }],
      materials,
      buffers: [{ byteLength: offset }],
      bufferViews: views,
      accessors,
    }),
  );
  const text = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, " ")]);
  const header = (length, type) => {
    const b = Buffer.alloc(8);
    b.writeUInt32LE(length, 0);
    b.write(type, 4, "latin1");
    return b;
  };
  const head = Buffer.alloc(12);
  head.write("glTF", 0, "latin1");
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + text.length + offset, 8);
  return Buffer.concat([
    head,
    header(text.length, "JSON"),
    text,
    header(offset, "BIN\0"),
    ...chunks,
  ]);
}

for (const [name, make] of Object.entries(PROPS)) {
  const { tris } = make();
  const points = [...tris.values()].flat(2);
  const span = (k) => Math.max(...points.map((p) => p[k])) - Math.min(...points.map((p) => p[k]));
  const data = glb(name, tris);
  writeFileSync(new URL(`${name}.glb`, OUT), data);
  const size = [span(0), span(2), span(1)].map((v) => v.toFixed(2));
  console.log(`game-${name}: ${size[0]} x ${size[1]} m, ${size[2]} m high, ${data.length} bytes`);
}

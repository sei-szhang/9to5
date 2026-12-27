/**
 * A tiny low-poly modeler shared by the built-in minigame props and the story world builders:
 * boxes and cylinders with flat colors, written as one GLB (SCR-1051).
 */

/** A color as linear RGBA, which glTF wants. */
export const linear = (hex) => [
  ...[1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return Number((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(5));
  }),
  1,
];

export function prop() {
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

/** The prop as a GLB: one mesh, one primitive and material per color, flat normals. */
export function glb(name, tris) {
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

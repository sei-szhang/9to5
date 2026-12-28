// One drawing, eight hands. A world's art.mjs describes each picture as shapes, lines and words;
// the studio paints them the way that world's rendering style would.
//
//   const studio = makeStudio("sketch");
//   studio.picture(240, 180, { frame: "wall", title: "A boat" }, (a) => a.rect(...));
//
// Frames: "wall" (framed, with its caption), "card" (a small thing on its own paper),
// "full" (edge to edge) and "bare" (no background, for marks and figures).
import { pixelPainter } from "./pixel.mjs";

const n = (v) => String(Math.round(v * 10) / 10);
const esc = (s) =>
  String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const rgb = (hex) => {
  const h = hex.slice(1);
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
};
const hex = (c) =>
  `#${c
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
/** `a` moved the share `t` of the way to `b`. */
export const mix = (a, b, t) => {
  const x = rgb(a);
  const y = rgb(b);
  return hex(x.map((v, i) => v + (y[i] - v) * t));
};
export const light = (c, t = 0.3) => mix(c, "#ffffff", t);
export const dark = (c, t = 0.3) => mix(c, "#000000", t);
export const luma = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

/** A repeatable random number source, so a rebuild draws the same picture. */
function seeded(seed) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646;
}

export const ovalPoints = (cx, cy, rx, ry = rx, count = 28) =>
  Array.from({ length: count }, (_, i) => {
    const t = (i / count) * Math.PI * 2;
    return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry];
  });

const rectPoints = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** A smooth line through the points (Catmull-Rom), as more points. */
export function smooth(points, closed = false, steps = 6) {
  const at = (i) =>
    closed
      ? points[(i + points.length) % points.length]
      : points[Math.max(0, Math.min(points.length - 1, i))];
  const out = [];
  const spans = closed ? points.length : points.length - 1;
  for (let i = 0; i < spans; i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k += 1) {
      const t = k / steps;
      out.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * p1[j] +
              (p2[j] - p0[j]) * t +
              (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t +
              (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t),
        ),
      );
    }
  }
  if (!closed) out.push(points.at(-1));
  return out;
}

const d = (points, closed) =>
  `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}${closed ? "Z" : ""}`;
const pathTag = (pts, closed, attrs) => `<path d='${d(pts, closed)}' ${attrs}/>`;
const bounds = (pts) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
const words = (o, font, extra = "") =>
  `<text x='${n(o.x)}' y='${n(o.y)}' font-family='${font}' font-size='${n(o.size)}' text-anchor='${o.anchor}' fill='${o.color}'${o.bold ? " font-weight='bold'" : ""} ${extra}>${esc(o.s)}</text>`;
const round = `stroke-linecap='round' stroke-linejoin='round'`;

/** What the painter of a picture records: shapes, lines and words, in the order drawn. */
function recorder() {
  const ops = [];
  const a = {
    ops,
    poly: (pts, fill, opts = {}) => ops.push({ kind: "shape", pts, fill, ...opts }),
    blob: (pts, fill, opts = {}) => a.poly(smooth(pts, true), fill, opts),
    rect: (x, y, w, h, fill, opts) => a.poly(rectPoints(x, y, w, h), fill, opts),
    oval: (cx, cy, rx, ry, fill, opts) => a.poly(ovalPoints(cx, cy, rx, ry), fill, opts),
    dot: (cx, cy, r, fill, opts) => a.oval(cx, cy, r, r, fill, opts),
    line: (pts, color, width = 3, opts = {}) =>
      ops.push({ kind: "line", pts, color, width, ...opts }),
    curve: (pts, color, width, opts) => a.line(smooth(pts), color, width, opts),
    text: (x, y, s, size = 14, color = "#222222", opts = {}) =>
      ops.push({ kind: "text", x, y, s, size, color, anchor: "middle", ...opts }),
  };
  return a;
}

const defs = (body) => (body ? `<defs>${body}</defs>` : "");
const grain = (w, h, rand, color, count, opacity, size = 1.2) =>
  `<g fill='${color}' fill-opacity='${n(opacity)}'>${Array.from(
    { length: count },
    () => `<circle cx='${n(rand() * w)}' cy='${n(rand() * h)}' r='${n(size * (0.4 + rand()))}'/>`,
  ).join("")}</g>`;
const jitter = (pts, rand, amount) =>
  pts.map(([x, y]) => [x + (rand() - 0.5) * amount, y + (rand() - 0.5) * amount]);
/** Points no further apart than `step`, so that jitter bends long edges too. */
const dense = (pts, closed, step) => {
  const out = [];
  const spans = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < spans; i += 1) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    const parts = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < parts; k += 1)
      out.push([x0 + ((x1 - x0) * k) / parts, y0 + ((y1 - y0) * k) / parts]);
  }
  if (!closed) out.push(pts.at(-1));
  return out;
};

// ---------------------------------------------------------------------------------------------
// Each painter: ground(f) draws the paper and frame behind the picture, shape/line/text draw
// one op, and over(f) lays whatever goes on top. `f` = { w, h, frame, title, bg, rand, body }.

const sketch = {
  font: "cursive, sans-serif",
  ink: "#33363f",
  ground({ w, h, frame, bg = "#fbf7ec", rand }) {
    if (frame === "bare") return "";
    const paper = (x, y, pw, ph) =>
      pathTag(dense(rectPoints(x, y, pw, ph), true, 18), true, `fill='${bg}'`);
    let out = "";
    if (frame === "card")
      out += `<g transform='rotate(-3 ${n(w / 2)} ${n(h / 2)})'>${paper(14, 14, w - 28, h - 28)}<path d='${d(rectPoints(14, 14, w - 28, h - 28), true)}' fill='none' stroke='#b9ad90' stroke-width='2'/><path d='M26 34H${n(w - 26)}M26 ${n(h - 34)}H${n(w - 26)}' stroke='#d8cdb2' stroke-width='2'/></g>`;
    else {
      out += paper(0, 0, w, h);
      if (frame === "wall") {
        for (let i = 0; i < 2; i += 1)
          out += pathTag(
            jitter(dense(rectPoints(5, 5, w - 10, h - 10), true, 30), rand, 3),
            true,
            `fill='none' stroke='#6d6253' stroke-width='2.5' ${round}`,
          );
        out += `<g stroke='#7d7262' stroke-width='1.2'>${[
          [5, 5],
          [w - 5, 5],
        ]
          .map(
            ([x, y]) =>
              `<path d='M${n(x - 9)} ${n(y + 9)}L${n(x + 9)} ${n(y - 9)}' stroke='#d9c27a' stroke-width='9' stroke-opacity='.75'/>`,
          )
          .join("")}</g>`;
      }
    }
    return out + grain(w, h, rand, "#8a7f66", Math.round((w * h) / 500), 0.18, 0.6);
  },
  shape(o, f) {
    const { rand } = f;
    const pts = dense(o.pts, true, 14);
    if (o.flat) return pathTag(pts, true, `fill='${o.fill}'`);
    const id = `h${f.next()}`;
    const [x0, y0, x1, y1] = bounds(o.pts);
    let hatch = "";
    for (let x = x0 - (y1 - y0); x < x1; x += 6)
      hatch += `M${n(x + rand() * 2)} ${n(y1)}L${n(x + (y1 - y0) + rand() * 2)} ${n(y0)}`;
    const shade = dark(o.fill, luma(o.fill) > 0.85 ? 0.18 : 0.3);
    return (
      pathTag(pts, true, `fill='${light(o.fill, 0.28)}'`) +
      `<clipPath id='${id}'>${pathTag(pts, true, "")}</clipPath><path d='${hatch}' clip-path='url(#${id})' stroke='${shade}' stroke-width='1.4' stroke-opacity='.55' fill='none'/>` +
      [0, 1]
        .map(() =>
          pathTag(
            jitter(pts, rand, 1.8),
            true,
            `fill='none' stroke='${this.ink}' stroke-width='1.3' stroke-opacity='.85' ${round}`,
          ),
        )
        .join("")
    );
  },
  line(o, f) {
    const pts = dense(o.pts, false, 14);
    const color = luma(o.color) < 0.3 ? this.ink : o.color;
    return [0, 1]
      .map((i) =>
        pathTag(
          jitter(pts, f.rand, 1.6),
          false,
          `fill='none' stroke='${color}' stroke-width='${n(o.width * (i ? 0.45 : 0.85))}' ${round}`,
        ),
      )
      .join("");
  },
  text(o) {
    return words(o, this.font);
  },
  over: () => "",
};

const comic = {
  font: "Comic Sans MS, Comic Neue, Bangers, sans-serif",
  ink: "#15131f",
  ground({ w, h, frame, bg = "#ffe9a8", rand }) {
    if (frame === "bare") return "";
    const cx = w * (0.3 + rand() * 0.4);
    const cy = h * 0.45;
    let rays = "";
    for (let i = 0; i < 18; i += 1) {
      const t = (i / 18) * Math.PI * 2;
      const far = w + h;
      rays += `M${n(cx)} ${n(cy)}L${n(cx + Math.cos(t) * far)} ${n(cy + Math.sin(t) * far)}L${n(cx + Math.cos(t + 0.17) * far)} ${n(cy + Math.sin(t + 0.17) * far)}Z`;
    }
    return (
      `<rect width='${w}' height='${h}' fill='${bg}'/><path d='${rays}' fill='${light(bg, 0.55)}'/>` +
      `<rect width='${w}' height='${h}' fill='url(#dots)' opacity='.5'/>`
    );
  },
  defs: (f) =>
    `<pattern id='dots' width='7' height='7' patternUnits='userSpaceOnUse' patternTransform='rotate(30)'><circle cx='3.5' cy='3.5' r='1.5' fill='#000' fill-opacity='.28'/></pattern>` +
    `<clipPath id='page'><rect width='${f.w}' height='${f.h}'/></clipPath>`,
  shape(o, f) {
    if (o.flat) return pathTag(o.pts, true, `fill='${o.fill}'`);
    const id = `c${f.next()}`;
    const [x0, y0, x1, y1] = bounds(o.pts);
    const bw = x1 - x0;
    const bh = y1 - y0;
    return (
      pathTag(o.pts, true, `fill='${o.fill}'`) +
      `<clipPath id='${id}'>${pathTag(o.pts, true, "")}</clipPath><g clip-path='url(#${id})'>` +
      `<path d='M${n(x1)} ${n(y0)}V${n(y1)}H${n(x0)}Q${n(x0 + bw * 0.8)} ${n(y0 + bh * 0.8)} ${n(x1)} ${n(y0)}Z' fill='#000' fill-opacity='.18'/>` +
      `<path d='M${n(x1)} ${n(y0)}V${n(y1)}H${n(x0)}Q${n(x0 + bw * 0.7)} ${n(y0 + bh * 0.7)} ${n(x1)} ${n(y0)}Z' fill='url(#dots)'/>` +
      `<path d='M${n(x0 + bw * 0.12)} ${n(y0 + bh * 0.4)}Q${n(x0 + bw * 0.14)} ${n(y0 + bh * 0.14)} ${n(x0 + bw * 0.42)} ${n(y0 + bh * 0.1)}' stroke='#fff' stroke-opacity='.75' stroke-width='2.5' fill='none' ${round}/></g>` +
      pathTag(o.pts, true, `fill='none' stroke='${this.ink}' stroke-width='3.2' ${round}`)
    );
  },
  line(o) {
    return pathTag(
      o.pts,
      false,
      `fill='none' stroke='${o.color}' stroke-width='${n(o.width * 1.15)}' ${round}`,
    );
  },
  text(o) {
    const halo =
      o.size >= 20
        ? `stroke='${luma(o.color) > 0.6 ? this.ink : "#ffffff"}' stroke-width='${n(o.size / 5)}' paint-order='stroke' stroke-linejoin='round'`
        : "";
    return words({ ...o, bold: true }, this.font, halo);
  },
  over({ w, h, frame, title }) {
    if (frame === "bare") return "";
    let out = "";
    if (frame === "wall" && title)
      out += `<path d='M6 ${n(h - 35)}H${n(w - 6)}V${n(h - 6)}H6Z' fill='#fff3b0' stroke='${this.ink}' stroke-width='3'/>`;
    return (
      out +
      `<rect x='3' y='3' width='${w - 6}' height='${h - 6}' fill='none' stroke='${this.ink}' stroke-width='6'/><rect x='8' y='8' width='${w - 16}' height='${h - 16}' fill='none' stroke='#fff' stroke-width='2'/>`
    );
  },
};

const storybook = {
  font: "Palatino Linotype, Book Antiqua, Cinzel, Georgia, serif",
  ink: "#5b3b28",
  ground({ w, h, frame, bg = "#fbf0d6", rand }) {
    if (frame === "bare") return "";
    const washes = Array.from({ length: 7 }, (_, i) => {
      const c = ["#f2c98a", "#c9ddb0", "#bcd8e6", "#eab9b0"][i % 4];
      return `<ellipse cx='${n(rand() * w)}' cy='${n(rand() * h)}' rx='${n(w * (0.14 + rand() * 0.2))}' ry='${n(h * (0.1 + rand() * 0.18))}' fill='${c}' fill-opacity='.28'/>`;
    }).join("");
    const page = `<rect width='${w}' height='${h}' rx='10' fill='${bg}'/>${washes}${grain(w, h, rand, "#a9793f", Math.round((w * h) / 420), 0.16, 0.8)}<rect width='${w}' height='${h}' rx='10' fill='url(#age)'/>`;
    if (frame === "card")
      return `<g transform='rotate(3 ${n(w / 2)} ${n(h / 2)})'><clipPath id='slip'><rect x='18' y='12' width='${w - 36}' height='${h - 24}' rx='8'/></clipPath><g clip-path='url(#slip)'>${page}</g><rect x='18' y='12' width='${w - 36}' height='${h - 24}' rx='8' fill='none' stroke='#b08a52' stroke-width='3'/></g>`;
    return page;
  },
  defs: () =>
    `<radialGradient id='age' r='.75'><stop offset='.6' stop-color='#a86f2c' stop-opacity='0'/><stop offset='1' stop-color='#8a5420' stop-opacity='.35'/></radialGradient>`,
  shape(o, f) {
    const pts = dense(o.pts, true, 12);
    if (o.flat) return pathTag(pts, true, `fill='${o.fill}'`);
    const id = `s${f.next()}`;
    return (
      pathTag(jitter(pts, f.rand, 4), true, `fill='${o.fill}' fill-opacity='.3'`) +
      `<radialGradient id='${id}' cx='.35' cy='.3' r='.85'><stop offset='0' stop-color='${light(o.fill, 0.42)}'/><stop offset='.65' stop-color='${o.fill}'/><stop offset='1' stop-color='${dark(o.fill, 0.22)}'/></radialGradient>` +
      pathTag(pts, true, `fill='url(#${id})'`) +
      pathTag(
        jitter(pts, f.rand, 1.2),
        true,
        `fill='none' stroke='${this.ink}' stroke-width='1.8' stroke-opacity='.8' ${round}`,
      )
    );
  },
  line(o, f) {
    return pathTag(
      jitter(dense(o.pts, false, 12), f.rand, 1),
      false,
      `fill='none' stroke='${o.color}' stroke-width='${n(o.width)}' ${round}`,
    );
  },
  text(o) {
    return words(o, this.font, o.size < 14 ? "" : "font-style='italic'");
  },
  over({ w, h, frame }) {
    if (frame !== "wall") return "";
    const corner = (x, y, sx, sy) =>
      `<path d='M${n(x)} ${n(y + 22 * sy)}Q${n(x)} ${n(y)} ${n(x + 22 * sx)} ${n(y)}M${n(x + 5 * sx)} ${n(y + 13 * sy)}q${n(9 * sx)} ${n(-1 * sy)} ${n(8 * sx)} ${n(-8 * sy)}' fill='none' stroke='#f4d58a' stroke-width='2.5' ${round}/>`;
    return (
      `<rect x='4' y='4' width='${w - 8}' height='${h - 8}' rx='8' fill='none' stroke='#7a4a28' stroke-width='8'/>` +
      `<rect x='9' y='9' width='${w - 18}' height='${h - 18}' rx='4' fill='none' stroke='#d9a95c' stroke-width='2'/>` +
      corner(5, 5, 1, 1) +
      corner(w - 5, 5, -1, 1) +
      corner(5, h - 5, 1, -1) +
      corner(w - 5, h - 5, -1, -1)
    );
  },
};

/** Noir keeps its reds; every other color turns to a hard gray. */
const noirColor = (c) => {
  const [r, g, b] = rgb(c);
  if (r > 110 && r > g * 1.7 && r > b * 1.5) return "#b3261e";
  const v = Math.max(0, Math.min(1, (luma(c) - 0.5) * 1.3 + 0.5)) * 255;
  return hex([v, v, v * 1.03]);
};

const noir = {
  font: "Courier New, Special Elite, monospace",
  ink: "#0d0d10",
  ground({ w, h, frame, bg = "#d9d5ca" }) {
    if (frame === "bare") return "";
    return `<rect width='${w}' height='${h}' fill='${noirColor(bg)}'/><rect width='${w}' height='${h}' fill='url(#lamp)'/>`;
  },
  defs: () =>
    `<radialGradient id='lamp' cx='.3' cy='.2' r='1'><stop offset='0' stop-color='#fffbe8' stop-opacity='.55'/><stop offset='.55' stop-color='#888' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.6'/></radialGradient>`,
  shape(o, f) {
    const fill = noirColor(o.fill);
    if (o.flat) return pathTag(o.pts, true, `fill='${fill}'`);
    // Its own name: two shapes of one name would both be painted like the first.
    const id = `n${f.next()}`;
    return (
      `<g transform='translate(5 5)'>${pathTag(o.pts, true, "fill='#000' fill-opacity='.45'")}</g>` +
      `<linearGradient id='${id}' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${light(fill, 0.22)}'/><stop offset='.55' stop-color='${fill}'/><stop offset='1' stop-color='${dark(fill, 0.55)}'/></linearGradient>` +
      pathTag(o.pts, true, `fill='url(#${id})' stroke='${this.ink}' stroke-width='1.6' ${round}`)
    );
  },
  line(o) {
    return pathTag(
      o.pts,
      false,
      `fill='none' stroke='${noirColor(o.color)}' stroke-width='${n(o.width)}' ${round}`,
    );
  },
  text(o) {
    return words({ ...o, color: noirColor(o.color), bold: true }, this.font);
  },
  over({ w, h, frame, title, rand }) {
    if (frame === "bare") return "";
    // Light through a blind, then film grain.
    let out = "";
    const bottom = frame === "wall" && title ? h - 34 : h;
    for (let y = -w * 0.35; y < bottom; y += 34)
      out += `M0 ${n(y + w * 0.35)}L${w} ${n(y)}v11L0 ${n(y + w * 0.35 + 11)}Z`;
    out = `<clipPath id='blind'><rect width='${w}' height='${bottom}'/></clipPath><path d='${out}' fill='#000' fill-opacity='.11' clip-path='url(#blind)'/>`;
    if (frame === "wall" && title)
      out += `<rect x='10' y='${n(h - 34)}' width='${w - 20}' height='24' fill='#e8e4d8'/>`;
    out +=
      grain(w, h, rand, "#000", Math.round((w * h) / 350), 0.3, 0.6) +
      grain(w, h, rand, "#fff", Math.round((w * h) / 700), 0.3, 0.5);
    return (
      out +
      `<rect x='4' y='4' width='${w - 8}' height='${h - 8}' fill='none' stroke='#0d0d10' stroke-width='8'/><rect x='10' y='10' width='${w - 20}' height='${h - 20}' fill='none' stroke='#e8e4d8' stroke-width='1.5'/>`
    );
  },
};

const papercraft = {
  font: "Trebuchet MS, Fredoka, sans-serif",
  ink: "#33302c",
  ground({ w, h, frame, bg = "#e8dcc0", rand }) {
    if (frame === "bare") return "";
    const fibers = () =>
      grain(w, h, rand, "#7a5c30", Math.round((w * h) / 260), 0.2, 0.7) +
      grain(w, h, rand, "#fff", Math.round((w * h) / 260), 0.45, 0.7);
    if (frame === "card") {
      const stub = `M16 46H${w - 16}V82Q${w - 30} 86 ${w - 30} 100T${w - 16} 118V154H16V118Q30 114 30 100T16 82Z`;
      return `<path d='${stub}' transform='translate(5 7)' fill='#000' fill-opacity='.25'/><path d='${stub}' fill='${bg}'/><clipPath id='stub'><path d='${stub}'/></clipPath><g clip-path='url(#stub)'>${fibers()}</g><path d='M${w - 48} 52V150' stroke='#a8453b' stroke-width='2' stroke-dasharray='4 5'/>`;
    }
    return (
      `<rect width='${w}' height='${h}' fill='#6b4a33'/>${fibers()}` +
      `<rect x='12' y='14' width='${w - 22}' height='${h - 22}' fill='#000' fill-opacity='.3'/>` +
      `<path d='${d(jitter(dense(rectPoints(9, 9, w - 18, h - 18), true, 22), rand, 2.5), true)}' fill='${bg}'/>${fibers()}`
    );
  },
  shape(o, f) {
    const pts = jitter(dense(o.pts, true, 16), f.rand, 1.6);
    if (o.flat) return pathTag(pts, true, `fill='${o.fill}'`);
    const lift = o.lift ?? 3;
    const id = `p${f.next()}`;
    return (
      `<g transform='translate(${n(lift * 0.8)} ${n(lift * 1.2)})'>${pathTag(pts, true, "fill='#2a1a08' fill-opacity='.28'")}</g>` +
      `<linearGradient id='${id}' x1='0' y1='0' x2='.6' y2='1'><stop offset='0' stop-color='${light(o.fill, 0.16)}'/><stop offset='1' stop-color='${dark(o.fill, 0.12)}'/></linearGradient>` +
      pathTag(pts, true, `fill='url(#${id})' stroke='#fff' stroke-opacity='.55' stroke-width='1.2'`)
    );
  },
  line(o, f) {
    const pts = jitter(dense(o.pts, false, 16), f.rand, 0.8);
    return (
      `<g transform='translate(1.5 2.5)'>${pathTag(pts, false, `fill='none' stroke='#2a1a08' stroke-opacity='.25' stroke-width='${n(o.width + 1)}' ${round}`)}</g>` +
      pathTag(
        pts,
        false,
        `fill='none' stroke='${o.color}' stroke-width='${n(o.width + 1)}' ${round}`,
      )
    );
  },
  text(o) {
    return words({ ...o, bold: true }, this.font);
  },
  over: () => "",
};

const NIGHT = "#0c1030";
/** A color as a neon tube would show it: dark ones become pale light. */
const neon = (c) => (luma(c) < 0.3 ? mix(c, "#9fb4ff", 0.65) : c);

const cyber = {
  font: "Consolas, Orbitron, Rajdhani, monospace",
  ink: "#21e6f0",
  ground({ w, h, frame, bg = NIGHT, rand }) {
    if (frame === "bare") return "";
    const horizon = h * 0.66;
    let grid = "";
    for (let i = -8; i <= 16; i += 1)
      grid += `M${n(w / 2 + (i - 4) * w * 0.05)} ${n(horizon)}L${n(w / 2 + (i - 4) * w * 0.2)} ${h}`;
    for (let y = horizon, step = 4; y < h; y += step, step *= 1.35) grid += `M0 ${n(y)}H${w}`;
    let city = "";
    for (let x = 0; x < w;) {
      const bw = 10 + rand() * 18;
      const bh = 8 + rand() * h * 0.22;
      city += `M${n(x)} ${n(horizon)}v${n(-bh)}h${n(bw)}v${n(bh)}Z`;
      x += bw + 2;
    }
    return (
      `<rect width='${w}' height='${h}' rx='${frame === "card" ? 16 : 0}' fill='url(#sky)'/>` +
      (frame === "card"
        ? ""
        : grain(w, horizon, rand, "#dfe8ff", Math.round((w * h) / 900), 0.8, 0.6)) +
      `<path d='${city}' fill='#1b2150' fill-opacity='.85'/><path d='${grid}' stroke='#7b3fe4' stroke-width='1' stroke-opacity='.55' fill='none'/>` +
      (bg === NIGHT ? "" : `<rect width='${w}' height='${h}' fill='${bg}' fill-opacity='.35'/>`)
    );
  },
  defs: () =>
    `<linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#070a20'/><stop offset='.62' stop-color='#2a1c5c'/><stop offset='.67' stop-color='#0c1030'/><stop offset='1' stop-color='#070a20'/></linearGradient>`,
  shape(o) {
    const c = neon(o.fill);
    if (o.flat) return pathTag(o.pts, true, `fill='${c}'`);
    return (
      pathTag(
        o.pts,
        true,
        `fill='none' stroke='${c}' stroke-width='9' stroke-opacity='.14' ${round}`,
      ) +
      pathTag(
        o.pts,
        true,
        `fill='none' stroke='${c}' stroke-width='5' stroke-opacity='.28' ${round}`,
      ) +
      pathTag(
        o.pts,
        true,
        `fill='${mix(o.fill, NIGHT, 0.5)}' fill-opacity='.94' stroke='${c}' stroke-width='2' ${round}`,
      )
    );
  },
  line(o) {
    const c = neon(o.color);
    return (
      pathTag(
        o.pts,
        false,
        `fill='none' stroke='${c}' stroke-width='${n(o.width * 2.6)}' stroke-opacity='.2' ${round}`,
      ) + pathTag(o.pts, false, `fill='none' stroke='${c}' stroke-width='${n(o.width)}' ${round}`)
    );
  },
  text(o) {
    const c = neon(o.color);
    return words(
      { ...o, color: c, bold: true },
      this.font,
      `stroke='${c}' stroke-opacity='.3' stroke-width='${n(o.size / 5)}' paint-order='stroke'`,
    );
  },
  over({ w, h, frame }) {
    if (frame === "bare") return "";
    let scan = "";
    for (let y = 2; y < h; y += 4) scan += `M0 ${y}H${w}`;
    const m = 7;
    const corners = `M${m} ${m + 18}V${m}H${m + 18}M${w - m - 18} ${m}H${w - m}V${m + 18}M${w - m} ${h - m - 18}V${h - m}H${w - m - 18}M${m + 18} ${h - m}H${m}V${h - m - 18}`;
    return (
      `<path d='${scan}' stroke='#000' stroke-opacity='.16' stroke-width='1'/>` +
      `<path d='${corners}' fill='none' stroke='#ff3d9a' stroke-width='4'/>` +
      `<rect x='3' y='3' width='${w - 6}' height='${h - 6}' rx='${frame === "card" ? 14 : 2}' fill='none' stroke='#21e6f0' stroke-width='2'/>`
    );
  },
};

const PAINTERS = { sketch, comic, storybook, noir, papercraft, cyber };

export function makeStudio(style) {
  const painter = PAINTERS[style];
  let count = 0;
  return {
    picture(w, h, { frame = "wall", title, bg, titleColor } = {}, draw) {
      const a = recorder();
      draw(a);
      count += 1;
      if (style === "pixel") return pixelPainter(w, h, { frame, title, bg, titleColor }, a.ops);
      if (title)
        a.text(
          w / 2,
          h - 16,
          title,
          14,
          titleColor ?? (style === "cyber" ? "#ffd23f" : painter.ink),
        );
      const rand = seeded(count * 7919 + w + h);
      let id = 0;
      const f = { w, h, frame, title, bg, rand, next: () => (id += 1) };
      const caption = title ? a.ops.pop() : undefined;
      const body = a.ops.map((o) => painter[o.kind](o, f)).join("");
      const ground = painter.ground(f);
      const over = painter.over(f);
      const last = caption ? painter.text(caption, f) : "";
      return (
        `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}'>` +
        defs(painter.defs?.(f) ?? "") +
        ground +
        body +
        over +
        last +
        `</svg>`
      );
    },
  };
}

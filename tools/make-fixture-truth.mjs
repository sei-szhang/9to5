#!/usr/bin/env node
// Generates fixtures/truth/<floor>.truth.json from the synthetic fixture SVGs.
// Truth coordinates are in the pixel space of the rendered PNG (after zoom and offset).
// Usage: node tools/make-fixture-truth.mjs   (run from the package root)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'fixtures', 'source');
const OUT = path.join(ROOT, 'fixtures', 'truth');

/** Render settings used to produce each PNG (must match fixtures/README.md). */
const RENDER = {
  floor1: { zoom: 1.0, offsetX: 0, offsetY: 0 },
  floor2: { zoom: 1.15, offsetX: 40, offsetY: 25 },
};

/** Hand-authored expectations that are hard to derive from SVG structure. */
const ANNOTATIONS = {
  floor1: {
    floorName: 'Floor 1',
    rooms: [
      { label: '101', labelAt: [155, 120], bookable: true, overlay: 'green', caption: 'CONF', restricted: false },
      { label: '102', labelAt: [418, 149], bookable: false, restricted: false },
      { label: '103', labelAt: [579, 161], bookable: false, restricted: false },
      { label: '104', labelAt: [158, 360], bookable: false, restricted: false, contains: ['elevator'] },
      { label: '105', labelAt: [375, 390], bookable: false, restricted: false, note: 'contains a raspberry bookable sub-area captioned "TEST SP..." labelled 1A' },
      { label: '106', labelAt: [607, 357], bookable: false, restricted: true, sublabel: 'IT' },
    ],
    bookableAreas: [
      { overlay: 'green', bbox: [38, 72, 262, 216], caption: 'CONF', kind: 'conference' },
      { overlay: 'raspberry', bbox: [441, 282, 510, 365], caption: 'TEST SP…', truncated: true, kind: 'unknown' },
    ],
    restricted: [{ bbox: [512, 280, 672, 404] }],
    legendSwatches: [{ bbox: [566, 446, 585, 465], note: 'restricted legend key; must NOT become a room or restricted area' }],
    openings: [],
    nonWalls: [
      { kind: 'dashed-divider', from: [395, 245], to: [472, 245] },
      { kind: 'secondary-exterior-contour', note: 'thin inner contour M42 212V76H258; treat as detail, not a separate wall' },
    ],
    obstacles: [
      { kind: 'column', bbox: [498, 153, 507, 162] },
      { kind: 'shaft', bbox: [78, 316, 111, 341] },
      { kind: 'stair-treads', bbox: [250, 230, 310, 260] },
    ],
    connectors: [
      { kind: 'stairs', badgeAt: [253, 245], direction: 'up' },
      { kind: 'elevator', badgeAt: [87, 317] },
    ],
    outsideDoor: 'door-entry',
  },
  floor2: {
    floorName: 'Floor 2',
    rooms: [
      { label: '201', labelAt: [93, 150], bookable: false, restricted: true, sublabel: 'SRV' },
      { label: '202', labelAt: [243, 182], bookable: true, overlay: 'raspberry', caption: 'CONF B', shape: 'L', restricted: false },
      { label: '203', labelAt: [417, 182], bookable: true, overlay: 'green', caption: 'HUDDLE', restricted: false },
      { label: '204', labelAt: [585, 190], bookable: false, restricted: false },
      { label: '205', labelAt: [140, 352], bookable: false, restricted: false, contains: ['elevator', 'restroom', 'restroom'] },
      { label: '206', labelAt: [372, 330], bookable: false, restricted: false, contains: ['workstation', 'workstation', 'workstation'] },
      { label: '207', labelAt: [592, 385], bookable: false, restricted: false, contains: ['food'] },
    ],
    bookableAreas: [
      { overlay: 'raspberry', bbox: [152, 34, 334, 216], caption: 'CONF B', kind: 'conference' },
      { overlay: 'green', bbox: [338, 34, 496, 216], caption: 'HUDDLE', kind: 'conference' },
    ],
    restricted: [{ bbox: [36, 70, 150, 218] }],
    legendSwatches: [{ bbox: [566, 446, 585, 465], note: 'restricted legend key; must NOT become a room or restricted area' }],
    openings: [{ id: 'opening-207', center: [588, 280], width: 24, wallAngleDeg: 0, note: 'gap without leaf' }],
    nonWalls: [],
    obstacles: [
      { kind: 'column', bbox: [327, 120, 336, 129] },
      { kind: 'shaft', bbox: [78, 316, 111, 341] },
      { kind: 'stair-treads', bbox: [250, 230, 310, 260] },
    ],
    connectors: [
      { kind: 'stairs', badgeAt: [253, 245], direction: 'down' },
      { kind: 'elevator', badgeAt: [87, 317] },
    ],
  },
};

/** Badge disk radius in SVG units before the symbol's own scale. */
const DISK_R = 18;
const RIM_W = 4;

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : undefined;
}

function rot(deg, [x, y]) {
  const r = (deg * Math.PI) / 180;
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
}

function parseTransform(t) {
  const tr = t.match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/);
  const ro = t.match(/rotate\(([-\d.]+)\)/);
  return { tx: tr ? +tr[1] : 0, ty: tr ? +tr[2] : 0, deg: ro ? +ro[1] : 0 };
}

/** Parses absolute M/L/H/V/Z path data into segments. */
function pathSegments(d) {
  const tokens = d.match(/[MLHVZ]|-?\d*\.?\d+/gi);
  const segs = [];
  let cmd = null, cur = [0, 0], start = [0, 0], i = 0;
  const num = () => +tokens[i++];
  while (i < tokens.length) {
    if (/[MLHVZ]/i.test(tokens[i])) cmd = tokens[i++].toUpperCase();
    if (cmd === 'M') { cur = [num(), num()]; start = cur; cmd = 'L'; continue; }
    if (cmd === 'L') { const p = [num(), num()]; segs.push([cur, p]); cur = p; continue; }
    if (cmd === 'H') { const p = [num(), cur[1]]; segs.push([cur, p]); cur = p; continue; }
    if (cmd === 'V') { const p = [cur[0], num()]; segs.push([cur, p]); cur = p; continue; }
    if (cmd === 'Z') { if (cur[0] !== start[0] || cur[1] !== start[1]) segs.push([cur, start]); cur = start; continue; }
    i++;
  }
  return segs;
}

function symbolScales(svg) {
  const scales = {};
  for (const m of svg.matchAll(/<g id="symbol-([\w-]+)"[^>]*>\s*<g[^>]*transform="scale\(([\d.]+)\)"/g)) scales[m[1]] = +m[2];
  return scales;
}

function makeTruth(name) {
  const svg = fs.readFileSync(path.join(SRC, `${name}.svg`), 'utf8');
  const { zoom, offsetX, offsetY } = RENDER[name];
  const P = ([x, y]) => [+(x * zoom + offsetX).toFixed(2), +(y * zoom + offsetY).toFixed(2)];
  const L = (v) => +(v * zoom).toFixed(2);
  const scales = symbolScales(svg);
  const ann = ANNOTATIONS[name];
  const body = svg.replace(/<defs[\s\S]*?<\/defs>/, '');

  const badges = [];
  for (const m of body.matchAll(/<use [^>]*class="icon icon-([\w-]+)"[^>]*>/g)) {
    const tag = m[0];
    const type = m[1];
    if (type === 'resource') continue; // overlay glyph without badge; reported under bookableAreas
    const s = scales[type] ?? 1;
    badges.push({
      id: attr(tag, 'id'),
      glyph: type,
      center: P([+attr(tag, 'x'), +attr(tag, 'y')]),
      diskDiameter: L(2 * DISK_R * s),
      outerDiameterWithRim: L(2 * (DISK_R + RIM_W / 2 + 2) * s),
      disk: type === 'workstation' ? 'green' : 'purple',
    });
  }

  const doors = [];
  for (const m of body.matchAll(/<g id="(door-[\w-]+)" class="door( door-double)?" transform="([^"]+)">/g)) {
    const { tx, ty, deg } = parseTransform(m[3]);
    const double = !!m[2];
    const width = double ? 36 : 24;
    const gapEnd = rot(deg, [width, 0]);
    const center = rot(deg, [width / 2, 0]);
    const leaves = double
      ? [[[0, 0], [12.728, -12.728]], [[36, 0], [23.272, -12.728]]]
      : [[[0, 0], [16.971, -16.971]]];
    const swing = rot(deg, [0, -1]);
    doors.push({
      id: m[1],
      kind: double ? 'double' : 'single',
      center: P([tx + center[0], ty + center[1]]),
      gap: [P([tx, ty]), P([tx + gapEnd[0], ty + gapEnd[1]])],
      width: L(width),
      wallAngleDeg: ((deg % 180) + 180) % 180,
      swingDirection: swing.map((v) => Math.round(v)),
      leaves: leaves.map(([a, b]) => {
        const ra = rot(deg, a), rb = rot(deg, b);
        return { hinge: P([tx + ra[0], ty + ra[1]]), tip: P([tx + rb[0], ty + rb[1]]), length: L(double ? 18 : 24) };
      }),
      leadsOutside: ann.outsideDoor === m[1],
    });
  }

  const walls = [];
  const wallGroup = body.match(/<g id="architectural-walls"[\s\S]*?<\/g>/)[0];
  for (const m of wallGroup.matchAll(/<path id="([\w-]+)" class="(wall|wall-exterior|detail)" d="([^"]+)"/g)) {
    for (const [a, b] of pathSegments(m[3])) {
      walls.push({ source: m[1], kind: m[2] === 'wall-exterior' ? 'exterior' : m[2] === 'wall' ? 'interior' : 'detail', a: P(a), b: P(b), strokePx: L(m[2] === 'wall-exterior' ? 6 : m[2] === 'wall' ? 2.4 : 1.2) });
    }
  }

  const bbox = ([x0, y0, x1, y1]) => [...P([x0, y0]), ...P([x1, y1])];
  return {
    $comment: 'Generated by tools/make-fixture-truth.mjs. Pixel coordinates in the rendered PNG. See fixtures/README.md for matching tolerances.',
    fixture: name,
    floorName: ann.floorName,
    image: { file: `png/${name}.png`, render: RENDER[name] },
    scale: { doorWidthInches: 36, pixelsPerFoot: +(8 * zoom).toFixed(3), singleDoorOpeningPx: L(24), singleLeafLengthPx: L(24) },
    alignmentToFloor1: { scale: zoom, translate: [offsetX, offsetY], rotationDeg: 0, note: 'pixel(floorN) = scale * pixel(floor1 SVG units) + translate' },
    walls,
    doors,
    openings: ann.openings.map((o) => ({ ...o, center: P(o.center), width: L(o.width) })),
    badges,
    rooms: ann.rooms.map((r) => ({ ...r, labelAt: P(r.labelAt) })),
    bookableAreas: ann.bookableAreas.map((a) => ({ ...a, bbox: bbox(a.bbox) })),
    restricted: ann.restricted.map((r) => ({ bbox: bbox(r.bbox) })),
    legendSwatches: ann.legendSwatches.map((r) => ({ ...r, bbox: bbox(r.bbox) })),
    nonWalls: ann.nonWalls.map((n) => (n.from ? { ...n, from: P(n.from), to: P(n.to) } : n)),
    obstacles: ann.obstacles.map((o) => ({ ...o, bbox: bbox(o.bbox) })),
    connectors: ann.connectors.map((c) => ({ ...c, badgeAt: P(c.badgeAt) })),
  };
}

fs.mkdirSync(OUT, { recursive: true });
for (const name of Object.keys(RENDER)) {
  const truth = makeTruth(name);
  fs.writeFileSync(path.join(OUT, `${name}.truth.json`), JSON.stringify(truth, null, 2) + '\n');
  console.log(`${name}: ${truth.walls.length} wall segments, ${truth.doors.length} doors, ${truth.badges.length} badges, ${truth.rooms.length} rooms`);
}

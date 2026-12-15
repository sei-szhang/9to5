import { describe, expect, it } from "vitest";
import { IMPORTER_CONFIG, polygonArea, polygonContains, type Vec2 } from "../../src/core";
import {
  ColorClass,
  DEFAULT_PROFILE,
  ImportSession,
  analyze,
  analysisWarnings,
  classifyColors,
  estimateScale,
  normalizeText,
  patternOf,
  stableIds,
  suggestRoomType,
  type Analysis,
  type DoorFound,
  type FloorDraft,
} from "../../src/importer";
import { TestCanvas } from "../helpers/raster";
import { testContext } from "../helpers/importer";

/** Stage tests on synthetic rasters (doc 05 §11). */

function run(canvas: TestCanvas): Analysis {
  const r = analyze({ raster: canvas, imageHash: "t", profile: DEFAULT_PROFILE });
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
}

function draft(canvas: TestCanvas): FloorDraft {
  const s = new ImportSession();
  const r = s.analyze(canvas, "t", DEFAULT_PROFILE);
  if (!r.ok) throw new Error(r.error.message);
  const a = s.assemble([], "f1");
  if (!a.ok) throw new Error(a.error.message);
  return a.value.draft;
}

const DOOR = 24;
const LEAF = DOOR;

describe("S1 colors", () => {
  it("maps every reference color to its class", () => {
    const cases: [string, number][] = [
      ["#000000", ColorClass.INK],
      ["#FFFFFF", ColorClass.WHITE],
      ["#DF0029", ColorClass.CRIMSON],
      ["#DC3363", ColorClass.RASPBERRY],
      ["#CC043C", ColorClass.INK], // dark overlay edge: ink in S1, removed as an edge in S5
      ["#A375CB", ColorClass.PURPLE],
      ["#599A69", ColorClass.GREEN],
      ["#C4C6C8", ColorClass.GRAY],
      ["#D1042E", ColorClass.CRIMSON], // crimson darkened by compression stays crimson
    ];
    const canvas = new TestCanvas(cases.length, 1);
    cases.forEach(([hex], i) => canvas.rect(i, 0, 1, 1, hex));
    const classes = classifyColors(canvas, DEFAULT_PROFILE, IMPORTER_CONFIG);
    expect(Array.from(classes.data)).toEqual(cases.map(([, c]) => c));
  });

  it("never turns anti-aliased black-on-white edges into a colored class", () => {
    const canvas = new TestCanvas(40, 40).line([5, 5], [35, 31], 2.3);
    const classes = classifyColors(canvas, DEFAULT_PROFILE, IMPORTER_CONFIG);
    const colored = [ColorClass.CRIMSON, ColorClass.RASPBERRY, ColorClass.PURPLE, ColorClass.GREEN];
    expect(Array.from(classes.data).some((c) => colored.includes(c as never))).toBe(false);
  });
});

describe("S2 badges", () => {
  it("finds single, touching and wall-overlapping badges, and tells a green badge from an overlay", () => {
    const c = new TestCanvas(400, 200)
      .line([0, 150], [400, 150], 3)
      .disk(60, 60, 18, "#A375CB")
      .disk(160, 60, 18, "#A375CB")
      .disk(196, 60, 18, "#A375CB")
      .disk(300, 150, 18, "#A375CB")
      .disk(60, 150, 18, "#3D864E")
      .rect(250, 10, 120, 90, "#599B67");
    const a = run(c);
    const centers = a.badges.badges.map((b) => b.center);
    for (const p of [
      [60, 60],
      [160, 60],
      [196, 60],
      [300, 150],
      [60, 150],
    ] as const) {
      expect(
        centers.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) <= 3),
        String(p),
      ).toBe(true);
    }
    expect(a.badges.badges).toHaveLength(5);
    expect(a.overlays.overlays).toHaveLength(1);
    expect(a.badges.badges.find((b) => b.disk === "green")).toBeDefined();
  });
});

describe("S3 overlays and restricted areas", () => {
  it("keeps a restricted outline, ignores a raspberry overlay edge and excludes a legend swatch", () => {
    const c = new TestCanvas(420, 260)
      .rect(20, 20, 150, 120, "#DC3363")
      .strokeRect(20, 20, 150, 120, 3, "#AF0336")
      .strokeRect(220, 20, 160, 120, 6, "#DF0029")
      .strokeRect(30, 200, 20, 20, 5, "#DF0029")
      .rect(62, 205, 3, 10, "#000000")
      .rect(68, 205, 3, 10, "#000000");
    const a = run(c);
    expect(a.overlays.restricted).toHaveLength(1);
    const r = a.overlays.restricted[0]?.polygon ?? [];
    expect(polygonContains(r, [300, 80])).toBe(true);
    expect(a.overlays.legendSwatches).toHaveLength(1);
    expect(a.overlays.overlays.map((o) => o.color)).toEqual(["raspberry"]);
  });
});

/** A long wall with a door gap at x 100..124 (horizontal) or the transposed layout. */
function doorCanvas(vertical: boolean, hingeAtStart: boolean, swing: 1 | -1): TestCanvas {
  const p = (x: number, y: number): [number, number] => (vertical ? [y, x] : [x, y]);
  const c = new TestCanvas(240, 240);
  c.line(p(10, 120), p(100, 120), 3).line(p(124, 120), p(230, 120), 3);
  const hx = hingeAtStart ? 100 : 124;
  const dx = hingeAtStart ? 1 : -1;
  const tip = [hx + (dx * LEAF) / Math.SQRT2, 120 + (swing * LEAF) / Math.SQRT2] as const;
  return c.line(p(hx, 120), p(tip[0], tip[1]), 1.5);
}

describe("S6 doors", () => {
  for (const vertical of [false, true]) {
    for (const hingeAtStart of [true, false]) {
      for (const swing of [1, -1] as const) {
        it(`single door: ${vertical ? "vertical" : "horizontal"}, hinge ${hingeAtStart ? "start" : "end"}, swing ${String(swing)}`, () => {
          const d = draft(doorCanvas(vertical, hingeAtStart, swing));
          expect(d.doors).toHaveLength(1);
          const door = d.doors[0];
          expect(door?.kind).toBe("single");
          expect(Math.abs((door?.widthPx ?? 0) - DOOR)).toBeLessThanOrEqual(3);
          // Swing direction in image space: +y (horizontal wall) or +x (vertical wall) for swing 1.
          const angle = door?.wallAngleRad ?? 0;
          const n: Vec2 = [
            -Math.sin(angle) * (door?.swingSide ?? 0),
            Math.cos(angle) * (door?.swingSide ?? 0),
          ];
          const expected: Vec2 = vertical ? [swing, 0] : [0, swing];
          expect(n[0] * expected[0] + n[1] * expected[1]).toBeGreaterThan(0.5);
          expect(door?.hostWallIds).toHaveLength(2);
        });
      }
    }
  }

  it("double door and opening", () => {
    const c = new TestCanvas(400, 240)
      .line([10, 120], [100, 120], 3)
      .line([140, 120], [220, 120], 3)
      .line([250, 120], [390, 120], 3)
      .line([100, 120], [114, 134], 1.5)
      .line([140, 120], [126, 134], 1.5);
    const d = draft(c);
    const kinds = d.doors.map((x) => x.kind).sort();
    expect(kinds).toEqual(["double", "opening"]);
    expect(d.doors.find((x) => x.kind === "double")?.widthPx).toBeCloseTo(40, -1);
  });

  it("does not take a diagonal wall end for a door", () => {
    const c = new TestCanvas(240, 240)
      .line([10, 120], [150, 120], 3)
      .line([150, 120], [170, 140], 3);
    expect(draft(c).doors).toHaveLength(0);
  });
});

describe("S5 ink structures", () => {
  it("rejects dashed lines, finds a column and keeps walls", () => {
    const c = new TestCanvas(300, 200).line([10, 40], [290, 40], 3);
    for (let x = 20; x < 280; x += 11) c.line([x, 120], [x + 6, 120], 1.5);
    c.strokeRect(140, 41, 10, 10, 2);
    const a = run(c);
    expect(a.ink.nonWalls.some((n) => n.kind === "dashed-divider")).toBe(true);
    expect(
      a.doors.walls.some((w) => Math.abs(w.a[1] - 120) < 3 && Math.abs(w.b[1] - 120) < 3),
    ).toBe(false);
    expect(
      a.doors.walls.some((w) => Math.abs(w.a[1] - 40) < 3 && Math.abs(w.a[0] - w.b[0]) > 200),
    ).toBe(true);
    expect(a.ink.obstacles.some((o) => o.kind === "column")).toBe(true);
  });

  it("finds stair treads", () => {
    const c = new TestCanvas(200, 200).strokeRect(50, 50, 60, 40, 2);
    for (let x = 58; x < 110; x += 8) c.line([x, 50], [x, 90], 1.5);
    const a = run(c);
    expect(a.ink.obstacles.some((o) => o.kind === "stair-treads")).toBe(true);
  });
});

function door(width: number, leaf: number): DoorFound {
  return {
    kind: "single",
    center: [0, 0],
    gap: [
      [0, 0],
      [width, 0],
    ],
    widthPx: width,
    wallAngleRad: 0,
    swingSide: 1,
    hinge: [0, 0],
    leafLengthPx: leaf,
    hosts: [],
    confidence: 0.9,
  };
}

describe("S7 scale", () => {
  it("estimates the scale from 5 doors with high confidence", () => {
    const ctx = testContext();
    const s = estimateScale(
      [24, 24.5, 23.5, 24, 24.2].map((w) => door(w, w)),
      0.9144,
      IMPORTER_CONFIG,
      ctx,
    );
    expect(s.metersPerPixel).toBeCloseTo(0.9144 / 24, 3);
    expect(s.confidence).toBeGreaterThan(0.8);
    expect(ctx.warnings).toHaveLength(0);
  });

  it("caps the confidence and warns with 2 doors, and falls back with none", () => {
    const ctx = testContext();
    const s = estimateScale([door(24, 24), door(24, 24)], 0.9144, IMPORTER_CONFIG, ctx);
    expect(s.confidence).toBeLessThanOrEqual(0.3);
    expect(ctx.warnings.map((w) => w.code)).toEqual(["W001"]);
    const none = estimateScale([], 0.9144, IMPORTER_CONFIG, testContext());
    expect(none.samples).toBe(0);
    expect(none.metersPerPixel).toBeGreaterThan(0);
  });
});

describe("S8 occupancy", () => {
  it("detects a leak through a missing exterior door", () => {
    const c = new TestCanvas(400, 300)
      .line([20, 20], [150, 20], 6)
      .line([280, 20], [380, 20], 6)
      .line([380, 20], [380, 280], 6)
      .line([380, 280], [20, 280], 6)
      .line([20, 280], [20, 20], 6);
    const a = run(c);
    expect(a.occupancy.leaking).toBe(true);
    expect(analysisWarnings(a).some((w) => w.code === "W002")).toBe(true);
  });

  it("marks thick walls and walls along the outside as exterior", () => {
    const c = new TestCanvas(300, 300)
      .strokeRect(20, 20, 260, 260, 6)
      .line([150, 20], [150, 280], 2.5);
    const d = draft(c);
    expect(d.walls.filter((w) => w.kind === "exterior").length).toBeGreaterThanOrEqual(4);
    expect(d.walls.some((w) => w.kind === "interior")).toBe(true);
  });
});

describe("S9 rooms", () => {
  it("finds an L-shaped room as one polygon", () => {
    const L: Vec2[] = [
      [20, 20],
      [220, 20],
      [220, 100],
      [120, 100],
      [120, 220],
      [20, 220],
    ];
    const c = new TestCanvas(260, 260);
    L.forEach((p, i) => c.line(p, L[(i + 1) % L.length] ?? p, 4));
    const d = draft(c);
    expect(d.rooms).toHaveLength(1);
    const area = polygonArea(d.rooms[0]?.polygon ?? []);
    expect(area / polygonArea(L)).toBeGreaterThan(0.85);
    expect(polygonContains(d.rooms[0]?.polygon ?? [], [180, 60])).toBe(true);
    expect(polygonContains(d.rooms[0]?.polygon ?? [], [70, 180])).toBe(true);
  });

  it("flags a restricted room and attaches a sub-area overlay without making the room bookable", () => {
    const c = new TestCanvas(420, 220)
      .rect(40, 40, 50, 60, "#599B67")
      .strokeRect(20, 20, 180, 180, 4)
      .strokeRect(200, 20, 180, 180, 4)
      .strokeRect(200, 20, 180, 180, 7, "#DF0029");
    const d = draft(c);
    const left = d.rooms.find((r) => polygonContains(r.polygon, [110, 110]));
    const right = d.rooms.find((r) => polygonContains(r.polygon, [290, 110]));
    expect(left?.bookable).toBe(false);
    expect(left?.restricted).toBe(false);
    expect(right?.restricted).toBe(true);
    expect(d.bookableAreas).toHaveLength(1);
    expect(d.bookableAreas[0]?.roomId).toBe(left?.id);
    expect(d.diagnostics.warnings.some((w) => w.code === "W004")).toBe(true);
  });

  it("suggests room types in rule order", () => {
    const base = {
      bookable: false,
      kinds: [],
      areaM2: 30,
      doorCount: 1,
      elongation: 1,
      stairShare: 0,
    };
    expect(suggestRoomType(base, ["HUDDLE"])).toBe("conference");
    expect(suggestRoomType({ ...base, bookable: true, kinds: ["workstation"] }, [])).toBe(
      "hoteling",
    );
    expect(suggestRoomType({ ...base, bookable: true }, [])).toBe("conference");
    expect(suggestRoomType({ ...base, kinds: ["restroom"] }, [])).toBe("restroom");
    expect(suggestRoomType({ ...base, kinds: ["appliance"] }, [])).toBe("kitchen");
    expect(suggestRoomType({ ...base, kinds: ["printer"] }, [])).toBe("copy");
    expect(suggestRoomType({ ...base, kinds: ["mail"] }, [])).toBe("mail");
    expect(suggestRoomType(base, ["SRV"])).toBe("it");
    expect(suggestRoomType({ ...base, stairShare: 0.5 }, [])).toBe("stair");
    expect(suggestRoomType({ ...base, kinds: ["workstation", "workstation"] }, [])).toBe(
      "open-work",
    );
    expect(suggestRoomType({ ...base, doorCount: 4, elongation: 5 }, [])).toBe("corridor");
    expect(suggestRoomType({ ...base, areaM2: 10 }, [])).toBe("office");
    expect(suggestRoomType(base, [])).toBe("unknown");
  });
});

describe("S10 OCR normalization", () => {
  const patterns = DEFAULT_PROFILE.ocr.labelPatterns.map((p) => new RegExp(p));
  it("normalizes case, spaces, ellipsis and look-alikes", () => {
    expect(normalizeText("a", "  conf   b ", 0.9, patterns).text).toBe("CONF B");
    expect(normalizeText("a", "test sp...", 0.9, patterns).text).toBe("TEST SP…");
    const sub = normalizeText("a", "1O2", 0.9, patterns);
    expect(sub.text).toBe("102");
    expect(sub.confidence).toBeCloseTo(0.8);
    expect(sub.pattern).toBe("room-number");
    expect(normalizeText("a", "A1O2", 0.9, patterns).text).toBe("A102");
    expect(normalizeText("a", "SRV", 0.9, patterns).text).toBe("SRV");
  });

  it("tags patterns", () => {
    expect(patternOf("4102A", patterns)).toBe("room-number");
    expect(patternOf("A102", patterns)).toBe("prefixed-number");
    expect(patternOf("120 SF", patterns)).toBe("area");
    expect(patternOf("HUDDLE", patterns)).toBe("word");
    expect(patternOf("12/4?", patterns)).toBe("other");
    expect(patternOf("", patterns)).toBe("other");
  });
});

describe("S11 ids", () => {
  it("numbers elements by (y, x)", () => {
    const pts: Vec2[] = [
      [50, 10],
      [10, 10],
      [0, 5],
    ];
    expect(stableIds(pts, (p) => p, "f1-door")).toEqual([
      "f1-door-0003",
      "f1-door-0002",
      "f1-door-0001",
    ]);
  });
});

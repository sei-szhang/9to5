import { describe, expect, it } from "vitest";
import { signedArea, type Vec2 } from "../../src/core";
import {
  CommandStack,
  addPoi,
  addWall,
  alignByPoints,
  alignFloors,
  applyCommand,
  constrainAngle,
  countUserElements,
  deleteElements,
  draftToSpec,
  flipDoor,
  insertDoor,
  isRefusal,
  labelRoom,
  mergePolygons,
  mergeRooms,
  moveElements,
  readiness,
  snapPoint,
  specToDraft,
  splitPolygon,
  splitRoom,
  suggestConnectors,
  updateElement,
  validateDraft,
  type BuildingDraft,
  type Command,
  type EditResult,
} from "../../src/editor";
import { loadPreset } from "../helpers/presets";

const OPTIONS = { now: "2026-12-16T00:00:00.000Z", appVersion: "test" };

function demo(): BuildingDraft {
  return specToDraft(loadPreset("preset-demo-office"), "copy-1", "Copy", OPTIONS.now);
}

function cmd(r: EditResult): Command {
  if (isRefusal(r)) throw new Error(r.refused);
  return r;
}

function roundTrip(draft: BuildingDraft, command: Command): BuildingDraft {
  const done = applyCommand(draft, command);
  expect(done.draft).not.toEqual(draft);
  const undone = applyCommand(done.draft, done.inverse);
  expect(undone.draft).toEqual(draft);
  return done.draft;
}

const square: Vec2[] = [
  [100, 0],
  [100, 100],
  [0, 100],
  [0, 0],
];

describe("copy preset into the editor (FR-EDT-11)", () => {
  it("keeps the building, marks elements auto and converts back to a valid spec", () => {
    const d = demo();
    expect(d.id).toBe("copy-1");
    expect(countUserElements(d.floors[0]!)).toBe(0);
    expect(d.floors[1]?.connectorCandidates.length).toBe(2);
    const spec = draftToSpec(d, OPTIONS);
    expect(spec.floors.map((f) => f.elevationM)).toEqual([0, 4]);
    expect(validateDraft(d, OPTIONS)).toEqual([]);
    expect(validateDraft({ ...d, floors: [] }, OPTIONS)[0]?.code).toBe("EDT_NO_FLOORS");
    expect(validateDraft({ ...d, name: "" }, OPTIONS)[0]?.code).toBe("EDT_SCHEMA");
  });
});

describe("commands: do → undo equals the original (doc 06 §5)", () => {
  it("covers every edit tool", () => {
    const d = demo();
    const f = d.floors[0]!;
    const room = f.rooms.find((r) => r.label === "101") ?? f.rooms[0]!;
    const wall = f.walls[0]!;
    const door = f.doors.find((x) => x.kind !== "opening")!;
    const mid: Vec2 = [(wall.a[0] + wall.b[0]) / 2, (wall.a[1] + wall.b[1]) / 2];
    const commands: Command[] = [
      cmd(addWall(f, [10, 10], [50, 10], 4)),
      cmd(insertDoor(d, f, mid, "single")),
      cmd(insertDoor(d, f, mid, "opening")),
      cmd(flipDoor(f, door.id, "swing")),
      cmd(flipDoor(f, door.id, "hinge")),
      cmd(labelRoom(f, room.id, { label: "X1", name: "", type: "kitchen" })),
      cmd(updateElement(f, "walls", wall.id, { kind: "interior" })),
      moveElements(f, "rooms", [room.id], [1, 2]),
      moveElements(f, "doors", [door.id], [1, 2]),
      moveElements(f, "walls", [wall.id], [1, 2]),
      moveElements(f, "pois", [f.pois[0]!.id], [1, 2]),
      addPoi(f, "water", [room.polygon[0]![0] + 2, room.polygon[0]![1] + 2]),
      deleteElements(d, f, "walls", [door.hostWallIds[0]!]),
      deleteElements(d, f, "pois", [f.pois[0]!.id]),
      deleteElements(d, d.floors[1]!, "pois", [d.markers.startDesks[0]!.poiId!]),
      deleteElements(d, f, "rooms", [d.markers.itRoom!.roomId]),
      { type: "building", patch: { name: "Renamed" } },
      { type: "floors", floors: [...d.floors].reverse() },
    ];
    commands.forEach((c, i) => {
      if (JSON.stringify(applyCommand(d, c).draft) === JSON.stringify(d))
        throw new Error(`no-op ${i}`);
      roundTrip(d, c);
    });
    expect(isRefusal(insertDoor(d, f, [-500, -500], "single"))).toBe(true);
    expect(isRefusal(addWall(f, [0, 0], [1, 0], 4))).toBe(true);
    expect(isRefusal(flipDoor(f, "nope", "swing"))).toBe(true);
    expect(isRefusal(updateElement(f, "walls", "nope", {}))).toBe(true);
    expect(isRefusal(labelRoom(f, "nope", {}))).toBe(true);
    expect(() =>
      applyCommand(d, { type: "remove", floorId: f.id, collection: "walls", ids: ["x"] }),
    ).toThrow();
    expect(() => applyCommand(d, { type: "floor", floorId: "x", patch: {} })).toThrow();
  });

  it("splits and merges rooms", () => {
    const d = demo();
    const f = d.floors[0]!;
    const room = f.rooms.reduce((a, b) => (signedArea(a.polygon) > signedArea(b.polygon) ? a : b));
    const xs = room.polygon.map((p) => p[0]);
    const ys = room.polygon.map((p) => p[1]);
    const x = (Math.min(...xs) + Math.max(...xs)) / 2;
    const split = cmd(splitRoom(f, room.id, [x, Math.min(...ys) - 5], [x, Math.max(...ys) + 5]));
    const after = roundTrip(d, split);
    const halves = after.floors[0]!.rooms.filter((r) => r.origin === "manual");
    expect(halves).toHaveLength(2);
    const merged = cmd(mergeRooms(after.floors[0]!, halves[0]!.id, halves[1]!.id));
    roundTrip(after, merged);
    expect(isRefusal(splitRoom(f, room.id, [x, -1000], [x, -999]))).toBe(true);
    expect(isRefusal(mergeRooms(f, room.id, room.id))).toBe(true);
  });
});

describe("CommandStack", () => {
  it("undoes and redoes with labels, keeping at most the limit", () => {
    const d = demo();
    const stack = new CommandStack(3);
    let cur = d;
    for (let i = 0; i < 5; i += 1)
      cur = stack.execute(cur, { type: "building", patch: { name: `N${i}` } });
    expect(stack.depth).toBe(3);
    expect(stack.undoLabel).toBe("Edit building");
    cur = stack.undo(cur)!;
    expect(cur.name).toBe("N3");
    expect(stack.redoLabel).toBe("Edit building");
    cur = stack.redo(cur)!;
    expect(cur.name).toBe("N4");
    stack.clear();
    expect(stack.undo(cur)).toBeUndefined();
    expect(stack.redo(cur)).toBeUndefined();
  });
});

describe("geometry helpers", () => {
  it("splits, merges, snaps and constrains", () => {
    const parts = splitPolygon(square, [50, -10], [50, 110]);
    expect(parts?.map((p) => Math.round(signedArea(p)))).toEqual([5000, 5000]);
    expect(splitPolygon(square, [50, -10], [50, 50])).toBeUndefined();
    const right = square.map(([x, y]) => [x + 106, y] as Vec2);
    const merged = mergePolygons(square, right, 8);
    expect(merged && signedArea(merged)).toBeGreaterThan(20_000);
    expect(
      mergePolygons(
        square,
        square.map(([x, y]) => [x + 300, y] as Vec2),
        8,
      ),
    ).toBeUndefined();
    expect(snapPoint([3, 4], [[0, 0]], 8)).toEqual([0, 0]);
    expect(snapPoint([30, 4], [[0, 0]], 8)).toEqual([30, 4]);
    const c = constrainAngle([0, 0], [10, 9]);
    expect(c[0]).toBeCloseTo(c[1]);
  });
});

describe("align and link", () => {
  it("recovers the preset alignment and connectors from badges", () => {
    const d = demo();
    const reset = {
      ...d,
      floors: d.floors.map((f) => ({
        ...f,
        transform: { ...f.transform, translateM: [0, 0] as [number, number] },
      })),
    };
    const [a] = alignFloors(reset);
    const want = d.floors[1]!.transform;
    expect(a?.transform?.metersPerPixel).toBeCloseTo(want.metersPerPixel, 4);
    expect(a?.transform?.translateM[0]).toBeCloseTo(want.translateM[0], 1);
    const manual = alignByPoints(d.floors[0]!, [0, 0], [10, 0], [5, 5], [15, 5]);
    expect(manual?.metersPerPixel).toBeCloseTo(d.floors[0]!.transform.metersPerPixel);
    expect(suggestConnectors(d).map((c) => c.name)).toEqual(["Stair A", "Elevator 1"]);
    expect(alignFloors({ ...d, floors: [] })).toEqual([]);
  });

  it("reports gameplay readiness", () => {
    const items = readiness(demo());
    expect(items.find((i) => i.check === "start-desks")?.ok).toBe(true);
    expect(items.filter((i) => i.floorId === "f1")).toHaveLength(3);
  });
});

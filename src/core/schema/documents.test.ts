import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { clone, makeBuilding, makeProfile, rect } from "../../../test/helpers/building";
import {
  BUILDING_MIGRATIONS,
  buildingSchema,
  checkBuildingInvariants,
  migrate,
  parseBuilding,
  parseBuildingExport,
  parseDocument,
  parseProfile,
  parseSaveGame,
  serializeBuildingExport,
  summarizeBuilding,
  type BuildingSpec,
} from "./index";

const codes = (spec: BuildingSpec) => checkBuildingInvariants(spec).map((i) => i.code);

describe("BuildingSpec schema (doc 03 §3, FR-BLD-03)", () => {
  it("accepts a valid building and fills doorWidthM", () => {
    const data = clone(makeBuilding()) as Partial<BuildingSpec>;
    delete data.doorWidthM;
    const result = parseBuilding(data);
    expect(result.ok).toBe(true);
    expect(result.ok && result.value.doorWidthM).toBe(0.9144);
  });

  it("rejects unknown fields except inside markers.extra", () => {
    const withExtra = { ...clone(makeBuilding()), surprise: true };
    const result = parseBuilding(withExtra);
    expect(result).toMatchObject({ ok: false, error: { code: "SCHEMA_INVALID" } });
    expect(!result.ok && result.error.issues[0]?.message).toContain("surprise");
    const nested = clone(makeBuilding()) as unknown as {
      floors: { walls: Record<string, unknown>[] }[];
    };
    nested.floors[0]!.walls[0]!.color = "red";
    expect(parseBuilding(nested).ok).toBe(false);
  });

  it("NFR-SEC-01 rejects non-finite numbers and bad enums", () => {
    const b = clone(makeBuilding());
    b.floors[0]!.walls[0]!.thicknessPx = Number.NaN;
    expect(buildingSchema.safeParse(b).success).toBe(false);
    const c = clone(makeBuilding()) as unknown as { floors: { rooms: { type: string }[] }[] };
    c.floors[0]!.rooms[0]!.type = "ballroom";
    expect(buildingSchema.safeParse(c).success).toBe(false);
  });

  it("round-trips through JSON unchanged (property over names)", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 120 }), (name) => {
        const b = { ...clone(makeBuilding()), name };
        const back = parseBuilding(JSON.parse(JSON.stringify(b)));
        expect(back.ok && back.value).toEqual(b);
      }),
      { numRuns: 50 },
    );
  });

  it("summarizes buildings for lists", () => {
    expect(summarizeBuilding(makeBuilding())).toEqual({
      id: makeBuilding().id,
      name: "Test Building",
      floorCount: 2,
      updatedAt: "2026-12-14T15:00:00.000Z",
    });
  });
});

describe("migrations (doc 03 §7)", () => {
  it("rejects non-objects, missing versions and newer versions", () => {
    expect(migrate([], BUILDING_MIGRATIONS)).toMatchObject({
      ok: false,
      error: { code: "MIGRATION_NOT_OBJECT" },
    });
    expect(migrate({}, BUILDING_MIGRATIONS)).toMatchObject({
      ok: false,
      error: { code: "MIGRATION_NO_VERSION" },
    });
    expect(migrate({ schemaVersion: 4 }, BUILDING_MIGRATIONS)).toMatchObject({
      ok: false,
      error: { code: "MIGRATION_TOO_NEW" },
    });
  });

  it("drops secure doors and restricted rooms from version 2 buildings (SCR-200)", () => {
    const b = clone(makeBuilding());
    const old = {
      ...b,
      schemaVersion: 2,
      floors: b.floors.map((f) => ({
        ...f,
        restrictedAreas: [],
        rooms: f.rooms.map((r) => ({ ...r, restricted: true })),
        doors: f.doors.map((d) => ({ ...d, secure: true })),
      })),
    };
    const back = parseBuilding(old);
    expect(back.ok && back.value).toEqual(b);
  });

  it("applies steps in order and stamps the new version", () => {
    const chain = {
      kind: "demo",
      current: 3,
      steps: {
        1: (d: Record<string, unknown>) => ({ ...d, a: 1 }),
        2: (d: Record<string, unknown>) => ({ ...d, b: Number(d.a) + 1 }),
      },
    };
    expect(migrate({ schemaVersion: 1 }, chain)).toEqual({
      ok: true,
      value: { schemaVersion: 3, a: 1, b: 2 },
    });
    expect(migrate({ schemaVersion: 2, a: 5 }, chain)).toEqual({
      ok: true,
      value: { schemaVersion: 3, a: 5, b: 6 },
    });
    expect(migrate({ schemaVersion: 1 }, { kind: "gap", current: 2, steps: {} })).toMatchObject({
      ok: false,
      error: { code: "MIGRATION_MISSING" },
    });
  });

  it("surfaces migration failures through parseDocument", () => {
    expect(parseDocument({ schemaVersion: 9 }, BUILDING_MIGRATIONS, buildingSchema)).toMatchObject({
      ok: false,
      error: { code: "MIGRATION_TOO_NEW", issues: [] },
    });
  });
});

describe("building invariants (doc 03 §7)", () => {
  it("passes for the valid fixture", () => {
    expect(checkBuildingInvariants(makeBuilding())).toEqual([]);
  });

  it("1. flags self-intersecting, clockwise and empty rooms", () => {
    const b = clone(makeBuilding());
    b.floors[0]!.rooms[0]!.polygon = [
      [0, 0],
      [10, 10],
      [10, 0],
      [0, 10],
    ];
    b.floors[0]!.rooms[1]!.polygon = rect(200, 20, 380, 280).reverse();
    b.floors[1]!.rooms[0]!.polygon = [
      [0, 0],
      [5, 0],
      [10, 0],
    ];
    expect(codes(b)).toEqual(
      expect.arrayContaining([
        "INV_ROOM_NOT_SIMPLE",
        "INV_ROOM_ORIENTATION",
        "INV_ROOM_NOT_SIMPLE",
      ]),
    );
  });

  it("2. flags doors far from or missing their host wall", () => {
    const b = clone(makeBuilding());
    b.floors[0]!.doors[0]!.center = [250, 150];
    b.floors[1]!.doors[0]!.hostWallIds = ["f2-wall-9999"];
    expect(codes(b)).toEqual(["INV_DOOR_HOST_DISTANCE", "INV_DOOR_HOST_MISSING"]);
  });

  it("3. flags connector stops on missing or repeated floors and missing POIs", () => {
    const b = clone(makeBuilding());
    b.connectors[0]!.stops.push(
      { floorId: "f9", position: [0, 0] },
      { floorId: "f1", position: [1, 1] },
    );
    b.connectors[1]!.stops[0]!.poiId = "f1-poi-9999";
    expect(codes(b)).toEqual([
      "INV_CONNECTOR_FLOOR",
      "INV_CONNECTOR_DUPLICATE_FLOOR",
      "INV_POI_REF",
    ]);
  });

  it("4. flags bad marker references and unwalkable desks", () => {
    const b = clone(makeBuilding());
    b.markers.startDesks.push({ floorId: "f1", position: [155, 205] });
    b.markers.startDesks.push({ floorId: "f1", position: [100, 100], poiId: "f1-poi-9999" });
    b.markers.vendors.push({ floorId: "f7", position: [1, 1], kind: "cafe" });
    b.markers.trainingRoom = { floorId: "f2", roomId: "f2-room-9999" };
    b.markers.spawn = { floorId: "f1", position: [-5, 10] };
    expect(codes(b)).toEqual([
      "INV_MARKER_NOT_WALKABLE",
      "INV_MARKER_NOT_WALKABLE",
      "INV_POI_REF",
      "INV_MARKER_FLOOR",
      "INV_ROOM_REF",
    ]);
  });

  it("4. uses the injected walkability test when given", () => {
    const b = makeBuilding();
    const issues = checkBuildingInvariants(b, { isWalkable: () => false });
    expect(issues.map((i) => i.code)).toEqual([
      "INV_MARKER_NOT_WALKABLE",
      "INV_MARKER_NOT_WALKABLE",
    ]);
  });

  it("5. flags duplicate levels, wrong order and non-increasing elevation", () => {
    const b = clone(makeBuilding());
    b.floors[1]!.elevationM = 0;
    expect(codes(b)).toEqual(["INV_FLOOR_ELEVATION"]);
    const c = clone(makeBuilding());
    c.floors[1]!.level = 1;
    expect(codes(c)).toContain("INV_FLOOR_LEVEL_DUPLICATE");
    const d = clone(makeBuilding());
    d.floors.reverse();
    expect(codes(d)).toContain("INV_FLOOR_ORDER");
  });

  it("flags duplicate IDs and dangling room references", () => {
    const b = clone(makeBuilding());
    b.floors[0]!.walls[1]!.id = "f1-wall-0001";
    b.floors[0]!.doors[0]!.hostWallIds = ["f1-wall-0001"];
    b.floors[0]!.pois[0]!.roomId = "f1-room-9999";
    expect(codes(b)).toEqual(expect.arrayContaining(["INV_DUPLICATE_ID", "INV_ROOM_REF"]));
  });

  it("parseBuilding reports invariant failures with element IDs", () => {
    const b = clone(makeBuilding());
    b.floors[0]!.doors[0]!.center = [250, 150];
    const result = parseBuilding(b);
    expect(result).toMatchObject({ ok: false, error: { code: "INVARIANT_VIOLATED" } });
    expect(!result.ok && result.error.issues[0]?.elementId).toBe("f1-door-0001");
  });
});

describe("ImportProfile and SaveGame schemas", () => {
  it("accepts a valid profile and rejects bad regex and icon sizes", () => {
    expect(parseProfile(makeProfile()).ok).toBe(true);
    const badRegex = { ...makeProfile(), ocr: { whitelist: "", labelPatterns: ["("] } };
    expect(parseProfile(badRegex).ok).toBe(false);
    const badIcon = clone(makeProfile());
    badIcon.icons[0]!.bits = "AAAA";
    expect(parseProfile(badIcon).ok).toBe(false);
  });

  it("validates a save game", () => {
    const save = {
      schemaVersion: 1,
      slot: "auto",
      savedAt: "2026-12-14T15:00:00.000Z",
      label: "Wed 13:55 — 142 PP",
      buildingId: "b1",
      buildingUpdatedAt: "2026-12-14T15:00:00.000Z",
      pack: { id: "sample-engineering", version: "1.0.0" },
      seed: 42,
      rngState: [123],
      day: 3,
      gameMinute: 295,
      player: { floorId: "f1", pos: [1, 2], facing: 0, startDeskIndex: 0 },
      ep: 10,
      pp: 142,
      skills: [],
      items: {},
      buffs: [],
      talkingPoints: [],
      quests: { "q-a": { state: "active", objectiveIndex: 0, boundRooms: {} } },
      flags: [],
      trainings: {},
      inbox: [],
      npcs: {},
      history: [],
      dailyOffers: {},
    };
    expect(parseSaveGame(save).ok).toBe(true);
    expect(parseSaveGame({ ...save, day: 6 }).ok).toBe(false);
  });
});

describe(".9to5.json export (doc 03 §6, FR-BLD-02, NFR-PRIV-01)", () => {
  const image = "data:image/png;base64,iVBORw0KGgo=";

  it("excludes images by default and round-trips", () => {
    const text = serializeBuildingExport({ building: makeBuilding(), profile: makeProfile() });
    expect(text).not.toContain('"images"');
    const back = parseBuildingExport(text);
    expect(back.ok && back.value.building).toEqual(makeBuilding());
    expect(back.ok && back.value.images).toBeUndefined();
  });

  it("includes images when the user opts in", () => {
    const text = serializeBuildingExport({
      building: makeBuilding(),
      profile: makeProfile(),
      images: { "sha256:f1": image },
    });
    const back = parseBuildingExport(text);
    expect(back.ok && back.value.images).toEqual({ "sha256:f1": image });
    const empty = serializeBuildingExport({
      building: makeBuilding(),
      profile: makeProfile(),
      images: {},
    });
    expect(empty).not.toContain('"images"');
  });

  it("NFR-SEC-01 rejects bad JSON, wrong format, unsafe images and invalid contents", () => {
    expect(parseBuildingExport("{")).toMatchObject({
      ok: false,
      error: { code: "EXPORT_NOT_JSON" },
    });
    expect(parseBuildingExport(JSON.stringify({ format: "other" }))).toMatchObject({
      ok: false,
      error: { code: "EXPORT_FORMAT" },
    });
    const svg = {
      format: "9to5-building",
      formatVersion: 1,
      building: makeBuilding(),
      profile: makeProfile(),
      images: { h: "data:image/svg+xml;base64,PHN2Zz4=" },
    };
    expect(parseBuildingExport(JSON.stringify(svg))).toMatchObject({
      ok: false,
      error: { code: "EXPORT_FORMAT" },
    });
    const badBuilding = {
      format: "9to5-building",
      formatVersion: 1,
      building: { schemaVersion: 1 },
      profile: makeProfile(),
    };
    expect(parseBuildingExport(JSON.stringify(badBuilding))).toMatchObject({
      ok: false,
      error: { code: "SCHEMA_INVALID" },
    });
    const badProfile = {
      format: "9to5-building",
      formatVersion: 1,
      building: makeBuilding(),
      profile: {},
    };
    expect(parseBuildingExport(JSON.stringify(badProfile))).toMatchObject({
      ok: false,
      error: { code: "MIGRATION_NO_VERSION" },
    });
    expect(parseBuildingExport(" ".repeat(60_000_001))).toMatchObject({
      ok: false,
      error: { code: "EXPORT_TOO_LARGE" },
    });
  });
});

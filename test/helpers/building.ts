import type { BuildingSpec, FloorSpec, ImportProfile } from "../../src/core";

/** A rectangular room polygon with positive signed area. */
export function rect(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

/** A small valid floor: two rooms split by an interior wall with a door. */
export function makeFloor(id: string, level: number, elevationM: number): FloorSpec {
  return {
    id,
    name: `Floor ${level}`,
    level,
    elevationM,
    wallHeightM: 2.75,
    source: { imageHash: `sha256:${id}`, widthPx: 400, heightPx: 300 },
    transform: { metersPerPixel: 0.0381, rotationRad: 0, translateM: [0, 0] },
    scaleEstimate: { method: "door-leaf", metersPerPixel: 0.0381, confidence: 0.9, samples: 3 },
    walls: [
      {
        id: `${id}-wall-0001`,
        origin: "auto",
        confidence: 0.98,
        a: [20, 20],
        b: [380, 20],
        thicknessPx: 6,
        kind: "exterior",
      },
      {
        id: `${id}-wall-0002`,
        origin: "auto",
        confidence: 0.95,
        a: [200, 20],
        b: [200, 280],
        thicknessPx: 4,
        kind: "interior",
      },
    ],
    doors: [
      {
        id: `${id}-door-0001`,
        origin: "auto",
        confidence: 0.9,
        kind: "single",
        center: [200, 150],
        widthPx: 24,
        wallAngleRad: Math.PI / 2,
        swingSide: 1,
        hinge: "start",
        leafLengthPx: 24,
        hostWallIds: [`${id}-wall-0002`],
        leadsOutside: false,
      },
    ],
    rooms: [
      {
        id: `${id}-room-0001`,
        origin: "auto",
        confidence: 0.9,
        polygon: rect(20, 20, 200, 280),
        label: `${level}01`,
        type: "office",
        bookable: false,
        restricted: false,
        labelSource: "ocr",
      },
      {
        id: `${id}-room-0002`,
        origin: "edited",
        confidence: 1,
        polygon: rect(200, 20, 380, 280),
        label: `${level}02`,
        name: "CONF",
        type: "conference",
        bookable: true,
        restricted: false,
        labelSource: "user",
      },
    ],
    pois: [
      {
        id: `${id}-poi-0001`,
        origin: "auto",
        confidence: 0.97,
        kind: "workstation",
        position: [100, 100],
        roomId: `${id}-room-0001`,
      },
      {
        id: `${id}-poi-0002`,
        origin: "auto",
        confidence: 0.97,
        kind: "elevator",
        position: [300, 250],
      },
    ],
    obstacles: [
      {
        id: `${id}-obstacle-0001`,
        origin: "auto",
        confidence: 0.8,
        kind: "column",
        polygon: rect(150, 200, 160, 210),
      },
    ],
    bookableAreas: [
      {
        id: `${id}-bookable-0001`,
        origin: "auto",
        confidence: 0.9,
        polygon: rect(210, 30, 370, 270),
        statusAtCapture: "available",
        caption: "CONF",
        captionTruncated: false,
        roomId: `${id}-room-0002`,
      },
    ],
    restrictedAreas: [],
    texts: [
      {
        id: `${id}-text-0001`,
        origin: "auto",
        confidence: 0.9,
        bbox: { x: 90, y: 140, width: 30, height: 12 },
        style: "base",
        text: `${level}01`,
        rawText: `${level}01`,
        ocrConfidence: 0.93,
        pattern: "room-number",
      },
    ],
  };
}

/** A valid two-floor building with a stair, an elevator and markers. */
export function makeBuilding(): BuildingSpec {
  return {
    schemaVersion: 2,
    id: "6f1d2c3b-0000-4000-8000-000000000001",
    name: "Test Building",
    createdAt: "2026-12-14T15:00:00.000Z",
    updatedAt: "2026-12-14T15:00:00.000Z",
    generator: { app: "9to5", version: "0.1.0" },
    profileId: "default",
    doorWidthM: 0.9144,
    defaults: { wallHeightM: 2.75, floorToFloorM: 4 },
    floors: [makeFloor("f1", 1, 0), makeFloor("f2", 2, 4)],
    connectors: [
      {
        id: "stair-a",
        kind: "stairs",
        name: "Stair A",
        stops: [
          { floorId: "f1", position: [60, 260] },
          { floorId: "f2", position: [60, 260] },
        ],
      },
      {
        id: "elevator-1",
        kind: "elevator",
        name: "Elevator",
        stops: [
          { floorId: "f1", position: [300, 250], poiId: "f1-poi-0002" },
          { floorId: "f2", position: [300, 250], poiId: "f2-poi-0002" },
        ],
      },
    ],
    markers: {
      startDesks: [{ floorId: "f1", poiId: "f1-poi-0001", position: [100, 110] }],
      npcHomes: { "npc-dana": { floorId: "f2", position: [100, 100] } },
      vendors: [{ floorId: "f1", position: [300, 100], kind: "vending" }],
      trainingRoom: { floorId: "f2", roomId: "f2-room-0002" },
      extra: { trainingRoom: { floorId: "f2", roomId: "f2-room-0002", note: "free-form" } },
    },
  };
}

/** A minimal valid import profile. */
export function makeProfile(): ImportProfile {
  const rule = { samples: [[0, 0, 0]] as [number, number, number][], maxDeltaE: 14 };
  return {
    schemaVersion: 1,
    id: "default",
    name: "Zoom Workplace (default)",
    layers: {
      ink: { ...rule, maxLightness: 42 },
      badgePurple: rule,
      badgeGreen: rule,
      overlayGreen: rule,
      overlayRaspberry: rule,
      restricted: rule,
      baseGray: rule,
      white: rule,
    },
    icons: [{ kind: "printer", size: 24, bits: "A".repeat(96), source: "default" }],
    doorWidthM: 0.9144,
    ocr: {
      whitelist: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-",
      labelPatterns: ["^\\d{3,4}[A-Z]?$"],
    },
    overrides: { s1InkMaxLightness: 42 },
  };
}

/** Deep copy helper for mutation tests. */
export function clone<T>(value: T): T {
  return structuredClone(value);
}

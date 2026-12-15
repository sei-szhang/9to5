import { distance, pixelToPlan, type BuildingSpec, type PoiKind, type Vec2 } from "../core";
import { toGameSpec, type FloorModel, type RoomInfo } from "../world";

/** An entry of an object's info menu. More actions (open door, buy) can be added later. */
export interface ObjectAction {
  readonly id: "use" | "go";
  readonly label: string;
}

/** What the info menu shows for a clicked object (issue #11, SCR-020). */
export interface ObjectInfo {
  readonly key: string;
  readonly title: string;
  readonly lines: readonly string[];
  /** Where "Go here" walks to (plan meters). */
  readonly position: Vec2;
  readonly connectorId?: string;
  readonly actions: readonly ObjectAction[];
}

/** How far from an object's center a click still selects it, meters. */
export const PICK_RADIUS_M = 0.75;

const POI_TITLES: Record<PoiKind, string> = {
  restroom: "Restroom",
  water: "Water fountain",
  food: "Food service",
  appliance: "Refrigerator",
  printer: "Printer",
  mail: "Mail",
  recycling: "Recycling",
  seating: "Seating",
  workstation: "Hoteling desk",
  elevator: "Elevator",
  "stairs-up": "Stairs up",
  "stairs-down": "Stairs down",
  exit: "Exit",
  information: "Information",
  security: "Security",
  credential: "Badge reader",
  warning: "Warning sign",
  bicycle: "Bike parking",
  service: "Service point",
  path: "Path marker",
  unknown: "Object",
};

const DOOR_TITLES = { single: "Door", double: "Double door", opening: "Opening" } as const;

/** "1121 · Main lobby", or the room type when it has neither label nor name. */
export function roomTitle(room: RoomInfo | undefined): string {
  if (!room) return "Outside";
  const text = [room.label, room.name].filter(Boolean).join(" · ");
  return text || room.type.charAt(0).toUpperCase() + room.type.slice(1);
}

/** The object nearest to plan point `p` within its pick radius, with its menu. */
export function objectAt(spec: BuildingSpec, model: FloorModel, p: Vec2): ObjectInfo | undefined {
  const candidates = [
    ...connectorInfos(spec, model),
    ...poiInfos(spec, model),
    ...doorMenuInfos(model),
  ];
  let best: { info: ObjectInfo; d: number } | undefined;
  for (const c of candidates) {
    const d = distance(c.info.position, p);
    if (d <= c.radius && (!best || d < best.d)) best = { info: c.info, d };
  }
  return best?.info;
}

interface Candidate {
  readonly info: ObjectInfo;
  readonly radius: number;
}

function roomById(model: FloorModel, id: string | undefined): RoomInfo | undefined {
  return id === undefined ? undefined : model.rooms.find((r) => r.id === id);
}

function connectorInfos(spec: BuildingSpec, model: FloorModel): Candidate[] {
  return model.connectors.map((zone) => {
    const connector = spec.connectors.find((c) => c.id === zone.connectorId);
    const floors = (connector?.stops ?? [])
      .map((s) => spec.floors.find((f) => f.id === s.floorId))
      .filter((f) => f !== undefined)
      .sort((a, b) => a.level - b.level)
      .map((f) => f.name);
    const elevator = zone.kind === "elevator";
    return {
      radius: PICK_RADIUS_M,
      info: {
        key: `connector:${zone.connectorId}`,
        title: zone.name,
        lines: [elevator ? "Elevator" : "Stairs", `Serves ${floors.join(", ")}`],
        position: zone.position,
        connectorId: zone.connectorId,
        actions: [
          { id: "use", label: elevator ? "Call the elevator" : `Take ${zone.name}` },
          { id: "go", label: "Go here" },
        ],
      },
    };
  });
}

function poiInfos(building: BuildingSpec, model: FloorModel): Candidate[] {
  const spec = toGameSpec(building, model.config);
  const floor = spec.floors.find((f) => f.id === model.floorId);
  const vendors = floor
    ? spec.markers.vendors
        .filter((v) => v.floorId === floor.id)
        .map((v) => ({ kind: v.kind, at: pixelToPlan(floor.transform, v.position) }))
    : [];
  const startDesks = new Set(spec.markers.startDesks.map((d) => d.poiId));
  const connectorKinds = new Set<PoiKind>(["elevator", "stairs-up", "stairs-down"]);
  return model.pois
    .filter((poi) => !connectorKinds.has(poi.kind))
    .map((poi) => {
      const vendor = vendors.find((v) => distance(v.at, poi.position) < 0.05)?.kind;
      const title =
        vendor === "vending"
          ? "Vending machine"
          : vendor === "cafe"
            ? "Cafe"
            : POI_TITLES[poi.kind];
      const lines = [`In ${roomTitle(roomById(model, poi.roomId))}`];
      if (startDesks.has(poi.id)) lines.push("Start desk");
      return {
        radius: PICK_RADIUS_M,
        info: {
          key: `poi:${poi.id}`,
          title,
          lines,
          position: poi.position,
          actions: [{ id: "go", label: "Go here" }],
        },
      };
    });
}

function doorMenuInfos(model: FloorModel): Candidate[] {
  return model.doors.map((door) => {
    const rooms = door.roomIds.map((id) => roomTitle(roomById(model, id)));
    if (door.leadsOutside) rooms.push("Outside");
    const lines = [
      rooms.length > 1 ? `Between ${rooms.join(" and ")}` : `In ${rooms[0] ?? "Outside"}`,
    ];
    if (door.kind !== "opening") lines.push(door.closed ? "Closed: restricted area" : "Open");
    return {
      radius: Math.max(door.widthM / 2, 0.4),
      info: {
        key: `door:${door.id}`,
        title: door.leadsOutside ? `${DOOR_TITLES[door.kind]} to outside` : DOOR_TITLES[door.kind],
        lines,
        position: door.position,
        actions: [{ id: "go", label: "Go here" }],
      },
    };
  });
}

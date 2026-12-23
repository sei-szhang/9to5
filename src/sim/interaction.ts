import type { BuildingSpec, ConnectorSpec, Vec2 } from "../core";
import type { ConnectorZone } from "../world";

/** How far `p` is from a connector: from its badge or its floor icon, whichever is nearer. */
export function connectorDistance(z: ConnectorZone, p: Vec2): number {
  return Math.min(
    Math.hypot(z.position[0] - p[0], z.position[1] - p[1]),
    Math.hypot(z.spot[0] - p[0], z.spot[1] - p[1]),
  );
}

/** One destination offered by a connector. */
export interface FloorOption {
  readonly floorId: string;
  readonly name: string;
  readonly level: number;
  /** "up" or "down" for stairs; undefined for elevators. */
  readonly direction: "up" | "down" | undefined;
  /** Why the floor cannot be entered now (SCR-201); undefined when it can. */
  readonly locked?: string | undefined;
}

/** What using a connector from a floor leads to (doc 08 §6). */
export type ConnectorUse =
  | { readonly t: "go"; readonly option: FloorOption }
  | { readonly t: "choose"; readonly options: readonly FloorOption[] }
  | { readonly t: "nowhere" };

/**
 * Stairs connect adjacent stops by level: one neighbor goes directly, two ask Up/Down. Elevators
 * offer every other stop as a floor picker (doc 03 §3, doc 08 §6).
 */
export function connectorUse(
  spec: BuildingSpec,
  connector: ConnectorSpec,
  fromFloorId: string,
): ConnectorUse {
  const level = (id: string) => spec.floors.find((f) => f.id === id)?.level ?? 0;
  const stops = [...connector.stops].sort((a, b) => level(a.floorId) - level(b.floorId));
  const here = stops.findIndex((s) => s.floorId === fromFloorId);
  if (here < 0) return { t: "nowhere" };
  const option = (floorId: string, direction: FloorOption["direction"]): FloorOption => {
    const f = spec.floors.find((x) => x.id === floorId);
    return { floorId, name: f?.name ?? floorId, level: f?.level ?? 0, direction };
  };
  if (connector.kind === "elevator") {
    const options = stops.filter((_, i) => i !== here).map((s) => option(s.floorId, undefined));
    return options.length === 0 ? { t: "nowhere" } : { t: "choose", options };
  }
  const options: FloorOption[] = [];
  const up = stops[here + 1];
  const down = stops[here - 1];
  if (up) options.push(option(up.floorId, "up"));
  if (down) options.push(option(down.floorId, "down"));
  if (options.length === 0) return { t: "nowhere" };
  const only = options[0];
  return options.length === 1 && only ? { t: "go", option: only } : { t: "choose", options };
}

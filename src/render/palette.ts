import type { FloorMaterial, PropKind } from "../world";

/** Scene colors (doc 07 §4), mirrored as CSS tokens in ui/theme.css. */
export const PALETTE = {
  floor: {
    base: "#D9D6CF",
    office: "#C9CED6",
    conference: "#C6D3CB",
    kitchen: "#E3D7C1",
    restroom: "#DDE3E6",
  } satisfies Record<FloorMaterial, string>,
  footprint: "#BEBAB1",
  wall: "#F2F1ED",
  wallCap: "#3A3F47",
  /** Rooms in first person. */
  ceiling: "#DDDAD2",
  accent: "#2F80ED",
  decal: "#2A9D8F",
  door: "#B8875A",
  doorClosed: "#8A8F98",
  /** Elevator assembly frame and car door panels (SCR-031). */
  elevatorFrame: "#5F6670",
  elevatorPanel: "#B9C0C8",
  /** Overlay on the floor of a closed room whose contents are hidden (SCR-031). */
  hiddenRoom: "#2B3038",
  column: "#E4E2DC",
  shaft: "#A7ABB2",
  stair: "#CFCBC2",
  /** Treads that lead down: darker, so up and down read apart at a glance (D-106). */
  stairDown: "#8E8A82",
  background: "#1E2226",
  ground: "#2A2F35",
  /** What first person sees through a window (SCR-270). */
  sky: "#A9CBE6",
  outdoorGround: "#7E9A6C",
} as const;

/** Base colors of the procedural props (doc 07 §3). */
export const PROP_COLORS: Record<PropKind, string> = {
  desk: "#B08A62",
  computer: "#2F6F8F",
  printer: "#D7D9DC",
  water: "#7FB3D5",
  counter: "#C9B79C",
  fridge: "#E9ECEF",
  "restroom-sign": "#2F80ED",
  mail: "#9C8C74",
  recycling: "#3C8D5A",
  sofa: "#6C7A89",
  "elevator-doors": "#AEB4BB",
  "stairs-arrow": "#2F80ED",
  "exit-sign": "#2EAD5B",
  vending: "#C0392B",
  cafe: "#8E6E53",
  marker: "#2A9D8F",
};

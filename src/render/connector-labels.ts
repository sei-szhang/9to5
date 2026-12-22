import * as THREE from "three";
import type { Vec2 } from "../core";
import type { BoxInstance, ConnectorZone } from "../world";

/** Colors of the entry labels: dark disc and white ring, so one of them contrasts with any floor. */
export const CONNECTOR_LABEL_COLORS = { fill: "#14213D", ink: "#FFFFFF" } as const;

/** Radius in meters: inside the blue "nearby" ring (0.9 m) that shows around it. */
export const CONNECTOR_LABEL_RADIUS_M = 0.75;

const TEXT: Record<ConnectorZone["kind"], string> = { stairs: "STAIRS", elevator: "ELEVATOR" };

function labelTexture(icon: string, text: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const disc = (r: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.fill();
    };
    // Dark rim, white ring, dark center.
    disc(127, CONNECTOR_LABEL_COLORS.fill);
    disc(119, CONNECTOR_LABEL_COLORS.ink);
    disc(105, CONNECTOR_LABEL_COLORS.fill);
    ctx.fillStyle = CONNECTOR_LABEL_COLORS.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 76px sans-serif";
    ctx.fillText(icon, 128, 84);
    ctx.font = "700 44px sans-serif";
    ctx.fillText(text, 128, 160, 190);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** True when a disc of radius `r` at `p` reaches under or over one of the (unturned) boxes. */
function covered(p: Vec2, r: number, boxes: readonly BoxInstance[]): boolean {
  return boxes.some((b) => {
    const dx = Math.max(Math.abs(p[0] - b.position[0]) - b.size[0] / 2, 0);
    const dz = Math.max(Math.abs(p[1] - b.position[2]) - b.size[2] / 2, 0);
    return Math.hypot(dx, dz) < r - 0.01;
  });
}

/**
 * Where a connector's label goes: on its badge, unless stair steps would bury it, then as far
 * toward the arrival point as it takes to lie clear on the floor in front of them.
 */
export function labelSpot(
  zone: Pick<ConnectorZone, "position" | "arrival">,
  steps: readonly BoxInstance[],
  radius: number = CONNECTOR_LABEL_RADIUS_M,
): Vec2 {
  const [x, z] = zone.position;
  const dx = zone.arrival[0] - x;
  const dz = zone.arrival[1] - z;
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return zone.position;
  for (let d = 0; d <= 2.5; d += 0.05) {
    const p: Vec2 = [x + (dx / len) * d, z + (dz / len) * d];
    if (!covered(p, radius, steps)) return p;
  }
  return zone.position;
}

/**
 * A permanent label on the floor at every stair and elevator entry point of one floor. `face`
 * turns them so their text reads upright from the camera. A click on a label counts as a click
 * on its connector.
 */
export class ConnectorLabels {
  readonly group = new THREE.Group();
  private readonly geometry: THREE.BufferGeometry;
  private readonly materials = new Map<ConnectorZone["kind"], THREE.MeshBasicMaterial>();

  private readonly spots: { badge: Vec2; at: Vec2 }[] = [];

  constructor(
    zones: readonly ConnectorZone[],
    elevation: number,
    steps: readonly BoxInstance[] = [],
  ) {
    this.group.name = "connector-labels";
    const r = CONNECTOR_LABEL_RADIUS_M;
    // Lying flat with the texture's top toward −z, which is "up" at yaw 0.
    this.geometry = new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2);
    for (const z of zones) {
      let material = this.materials.get(z.kind);
      if (!material) {
        material = new THREE.MeshBasicMaterial({
          map: labelTexture(z.kind === "stairs" ? "⇅" : "▲▼", TEXT[z.kind]),
          transparent: true,
          depthWrite: false,
        });
        this.materials.set(z.kind, material);
      }
      const mesh = new THREE.Mesh(this.geometry, material);
      mesh.name = `connector-label:${z.connectorId}`;
      const at = labelSpot(z, steps);
      this.spots.push({ badge: z.position, at });
      mesh.position.set(at[0], elevation + 0.018, at[1]);
      mesh.userData.pick = "label";
      mesh.userData.anchor = z.position;
      // Over the shading of rooms not yet opened.
      mesh.renderOrder = 1.5;
      this.group.add(mesh);
    }
  }

  /** Where to draw a ring around `p`: a connector badge's ring goes around its label. */
  ringAt(p: Vec2 | undefined): Vec2 | undefined {
    const s = p && this.spots.find((q) => q.badge[0] === p[0] && q.badge[1] === p[1]);
    return s ? s.at : p;
  }

  /** `view` is the plan direction the camera looks in. */
  face(view: readonly [number, number]): void {
    const yaw = Math.atan2(-view[0], -view[1]);
    for (const mesh of this.group.children) mesh.rotation.y = yaw;
  }

  dispose(): void {
    this.geometry.dispose();
    for (const m of this.materials.values()) {
      m.map?.dispose();
      m.dispose();
    }
  }
}

/** Radius of the label in front of a usable item: smaller, so it fits between furniture. */
export const USE_LABEL_RADIUS_M = 0.55;

/** An item the player can walk up to and use: a shelf, a parcel, their computer. */
export interface Usable {
  readonly id: string;
  readonly floorId: string;
  readonly roomId: string;
  /** Plan center of the item. */
  readonly position: Vec2;
  /** Where the player stands to use it. */
  readonly approach: Vec2;
  /** Width and depth (m) of the item's footprint along the plan axes. */
  readonly footprint: readonly [number, number];
}

/** Where an item's label goes: clear of the item, toward where the player stands to use it. */
export function useLabelSpot(item: Usable): Vec2 {
  const box: BoxInstance = {
    position: [item.position[0], 0, item.position[1]],
    size: [item.footprint[0], 0, item.footprint[1]],
    rotationY: 0,
  };
  const zone = { position: item.position, arrival: item.approach };
  return labelSpot(zone, [box], USE_LABEL_RADIUS_M);
}

/**
 * A "USE" label on the floor in front of every usable item of one floor, in the style of the
 * stair and elevator labels. A click on one counts as a click on its item; a label hides with
 * its room's contents.
 */
export class UseLabels {
  readonly group = new THREE.Group();
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.MeshBasicMaterial | undefined;
  private readonly rooms: string[] = [];

  constructor(items: readonly Usable[], elevation: number) {
    this.group.name = "use-labels";
    const r = USE_LABEL_RADIUS_M;
    this.geometry = new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2);
    if (items.length === 0) return;
    this.material = new THREE.MeshBasicMaterial({
      map: labelTexture("▼", "USE"),
      transparent: true,
      depthWrite: false,
    });
    for (const item of items) {
      const mesh = new THREE.Mesh(this.geometry, this.material);
      mesh.name = `use-label:${item.id}`;
      const at = useLabelSpot(item);
      mesh.position.set(at[0], elevation + 0.019, at[1]);
      mesh.userData.pick = "label";
      mesh.userData.anchor = item.position;
      mesh.renderOrder = 1.5;
      this.rooms.push(item.roomId);
      this.group.add(mesh);
    }
  }

  setHidden(hidden: ReadonlySet<string>): void {
    this.group.children.forEach((mesh, i) => {
      mesh.visible = !hidden.has(this.rooms[i] ?? "");
    });
  }

  /** `view` is the plan direction the camera looks in. */
  face(view: readonly [number, number]): void {
    const yaw = Math.atan2(-view[0], -view[1]);
    for (const mesh of this.group.children) mesh.rotation.y = yaw;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material?.map?.dispose();
    this.material?.dispose();
  }
}

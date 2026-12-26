import { skin } from "./styles/current";
import * as THREE from "three";
import type { Vec2 } from "../core";
import { CONNECTOR_LABEL_RADIUS_M, type ConnectorZone } from "../world";

/**
 * The entry labels are a dark plate with a light ring, so one of them contrasts with any floor.
 * Once the player knows whether the stairs or elevator lead anywhere open to them, the ring turns
 * green or red.
 */
export const CONNECTOR_LABEL_COLORS = {
  open: "#43A047",
  shut: "#E53935",
} as const;

/** What the player knows of where a connector leads; undefined until they have found out. */
export type ConnectorState = "open" | "shut" | undefined;

const TEXT: Record<ConnectorZone["kind"], string> = { stairs: "STAIRS", elevator: "ELEVATOR" };

function labelTexture(kind: ConnectorZone["kind"], state: ConnectorState): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const { font, connector } = skin();
    const disc = (r: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.beginPath();
      if (connector.square) ctx.roundRect(128 - r, 128 - r, 2 * r, 2 * r, r * 0.32);
      else ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.fill();
    };
    // Dark rim, white ring, dark center.
    disc(127, connector.fill);
    // A colored ring is wider, so it reads from the camera.
    disc(state ? 122 : 119, state ? CONNECTOR_LABEL_COLORS[state] : connector.ink);
    disc(state ? 101 : 105, connector.fill);
    ctx.fillStyle = connector.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 76px ${font}`;
    ctx.fillText(kind === "stairs" ? "⇅" : "▲▼", 128, 84);
    ctx.font = `700 ${String(Math.round(44 * skin().textScale))}px ${font}`;
    ctx.fillText(TEXT[kind], 128, 160, 190);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * A permanent label on the floor at every stair and elevator entry point of one floor. `face`
 * turns them so their text reads upright from the camera. A click on a label counts as a click
 * on its connector.
 */
export class ConnectorLabels {
  readonly group = new THREE.Group();
  private readonly geometry: THREE.BufferGeometry;
  private readonly materials = new Map<string, THREE.MeshBasicMaterial>();
  private readonly labels: { mesh: THREE.Mesh; zone: ConnectorZone }[] = [];

  private readonly spots: { badge: Vec2; at: Vec2 }[] = [];

  constructor(zones: readonly ConnectorZone[], elevation: number) {
    this.group.name = "connector-labels";
    const r = CONNECTOR_LABEL_RADIUS_M;
    // Lying flat with the texture's top toward −z, which is "up" at yaw 0.
    this.geometry = new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2);
    for (const z of zones) {
      const mesh = new THREE.Mesh(this.geometry, this.material(z.kind, undefined));
      mesh.name = `connector-label:${z.connectorId}`;
      const at = z.spot;
      this.spots.push({ badge: z.position, at });
      this.labels.push({ mesh, zone: z });
      mesh.position.set(at[0], elevation + 0.018, at[1]);
      mesh.userData.pick = "label";
      mesh.userData.anchor = z.position;
      // Over the shading of rooms not yet opened.
      mesh.renderOrder = 1.5;
      this.group.add(mesh);
    }
  }

  private material(kind: ConnectorZone["kind"], state: ConnectorState): THREE.MeshBasicMaterial {
    const key = `${kind}:${state ?? ""}`;
    let material = this.materials.get(key);
    if (!material) {
      material = new THREE.MeshBasicMaterial({
        map: labelTexture(kind, state),
        transparent: true,
        depthWrite: false,
      });
      this.materials.set(key, material);
    }
    return material;
  }

  /** Colors the rings, by connector id (SCR-972). */
  setStates(states: ReadonlyMap<string, ConnectorState>): void {
    for (const { mesh, zone } of this.labels)
      mesh.material = this.material(zone.kind, states.get(zone.connectorId));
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

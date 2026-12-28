/**
 * The ceiling first person sees (SCR-2191, SCR-2260): each room's in a light shade of its own
 * floor and walls, drawn and lit the way of the rendering style in force (`styles/ceilings.ts`).
 * It is one unlit mesh with vertex colors per floor; which room gets what follows its id, so a
 * room looks the same every visit.
 */
import * as THREE from "three";
import type { PlanMesh } from "../world";
import type { StyleId, Vec2 } from "../core";
import { boundsOf, clear, Paint, spread, trianglesOf } from "./ceiling-paint";
import { CEILING_REACH_M, CEILING_STYLES, type Ceiling, type Tones } from "./styles/ceilings";

export { CEILING_DROP_M } from "./styles/ceilings";

/** A room to roof over, with the colors of its floor and walls. */
export interface CeilingRoom {
  readonly slab: PlanMesh & { readonly roomId: string };
  readonly floor: string;
  readonly wall: string;
}

const WHITE = "#ECE9E2";
const LAMP = "#FFF6DC";
const METAL = "#7C818A";

/** A small repeatable random source seeded by a room's id. */
function seeded(id: string): () => number {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 2 ** 32;
  };
}

/** The colors of one room's ceiling under a style. */
function tonesFor(room: CeilingRoom, style: StyleId): Tones {
  const { shade, gray } = CEILING_STYLES[style];
  const styled = (c: THREE.Color): THREE.Color => {
    if (gray) c.setScalar(c.r * 0.3 + c.g * 0.6 + c.b * 0.1);
    return shade ? c.lerp(new THREE.Color(shade[0]), shade[1]) : c;
  };
  const floor = new THREE.Color(room.floor);
  // Mostly the walls' hue, a touch darker; the trim takes the floor's.
  const base = new THREE.Color(WHITE).lerp(new THREE.Color(room.wall), 0.7).multiplyScalar(0.94);
  return {
    base: styled(base.clone()),
    line: styled(base.clone().lerp(floor, 0.65).multiplyScalar(0.88)),
    lamp: new THREE.Color(gray ? "#D8D8D8" : LAMP),
    metal: styled(new THREE.Color(METAL)),
    // Fittings keep their own color: only Noir grays them.
    cast: (color) => {
      const c = new THREE.Color(color);
      if (gray) c.setScalar(c.r * 0.3 + c.g * 0.6 + c.b * 0.1);
      return c;
    },
  };
}

/** Lamps about every 3.6 m, and where one is to spare sometimes something else. */
function fittings(c: Ceiling, style: StyleId): void {
  const { lamps, odd } = CEILING_STYLES[style];
  const { min, max } = c.bounds;
  const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(c.rnd() * list.length)];
  const lamp = pick(lamps);
  const spots = spread(min[0], max[0], 3.6)
    .flatMap((x) => spread(min[1], max[1], 3.6).map((z): Vec2 => [x, z]))
    .filter((p) => clear(p, CEILING_REACH_M, c.tris));
  // At most one odd piece to a room, and only where lamps are left over.
  const odds = spots.length > 1 && c.rnd() < 0.5 ? Math.floor(c.rnd() * spots.length) : -1;
  const extra = pick(odd);
  spots.forEach((p, i) => {
    (i === odds ? extra : lamp)?.(c.paint, p, c.y, c.tones);
  });
}

/** Where one room's triangles lie among a ceiling mesh's vertices. */
interface Span {
  readonly roomId: string;
  readonly start: number;
  readonly end: number;
}

/** Draws only the rooms `shown` picks. The floor stays one mesh, so one draw call. */
export function showCeilings(mesh: THREE.Mesh, shown: (roomId: string) => boolean): void {
  const spans = mesh.userData.rooms as readonly Span[];
  const picked = spans.filter((s) => shown(s.roomId));
  const key = picked.map((s) => s.start).join();
  if (key === mesh.userData.shownKey) return;
  mesh.userData.shownKey = key;
  const index = new Uint32Array(picked.reduce((n, s) => n + s.end - s.start, 0));
  let at = 0;
  for (const s of picked) for (let v = s.start; v < s.end; v += 1) index[at++] = v;
  mesh.geometry.setIndex(new THREE.BufferAttribute(index, 1));
}

/** The ceiling of one floor at height `y`. */
export function ceilingMesh(rooms: readonly CeilingRoom[], y: number, style: StyleId): THREE.Mesh {
  const paint = new Paint();
  const spans: Span[] = [];
  for (const room of rooms) {
    const tris = trianglesOf(room.slab);
    if (tris.length === 0) continue;
    const start = paint.positions.length / 3;
    const tones = tonesFor(room, style);
    const c: Ceiling = {
      paint,
      tris,
      bounds: boundsOf(tris),
      y,
      floor: room.floor,
      tones,
      rnd: seeded(room.slab.roomId),
    };
    for (const tri of tris) paint.flat(tri, y, tones.base);
    CEILING_STYLES[style].surface(c);
    fittings(c, style);
    spans.push({ roomId: room.slab.roomId, start, end: paint.positions.length / 3 });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(paint.positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(paint.colors, 3));
  // Unlit: a ceiling faces away from the sun and would otherwise come out near black.
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  mesh.name = "ceiling";
  mesh.userData.rooms = spans;
  return mesh;
}

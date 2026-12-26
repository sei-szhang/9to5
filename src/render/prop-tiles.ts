import type { GeometryDescription, PropKind } from "../world";

type Prop = GeometryDescription["props"][number];

/** Side of a floor tile (m). */
export const PROP_TILE_M = 16;
/** Up to this many of a kind are one draw call; more are split by tile. */
export const PROP_TILE_MIN = 48;

/**
 * The floor's built-in props, grouped into the instanced meshes to draw. A kind with many copies
 * is split by floor tile, so a big floor only draws what the camera can see (tracker 769).
 */
export function propTiles(props: readonly Prop[]): { kind: PropKind; list: Prop[] }[] {
  const byKind = new Map<PropKind, Prop[]>();
  for (const p of props) {
    const list = byKind.get(p.kind);
    if (list) list.push(p);
    else byKind.set(p.kind, [p]);
  }
  return [...byKind].flatMap(([kind, list]) => {
    if (list.length <= PROP_TILE_MIN) return [{ kind, list }];
    const tiles = new Map<string, Prop[]>();
    for (const p of list) {
      const key = p.position.map((v) => Math.floor(v / PROP_TILE_M)).join(",");
      const tile = tiles.get(key);
      if (tile) tile.push(p);
      else tiles.set(key, [p]);
    }
    return [...tiles.values()].map((l) => ({ kind, list: l }));
  });
}

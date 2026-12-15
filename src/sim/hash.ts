import type { EntitySnapshot } from "./simulation";

/** FNV-1a hash of snapshots (positions to 1 µm), for determinism tests (doc 08 §9). */
export function snapshotHash(snapshots: readonly EntitySnapshot[]): string {
  let h = 0x811c9dc5;
  const text = snapshots
    .map((s) =>
      [
        s.id,
        s.floorId,
        Math.round(s.position[0] * 1e6),
        Math.round(s.position[1] * 1e6),
        Math.round(s.facing * 1e6),
        s.anim.state,
      ].join(","),
    )
    .join(";");
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

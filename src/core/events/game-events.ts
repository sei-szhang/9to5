import type { Vec2 } from "../geometry/vec2";

/** Events emitted in Phase 1 (FR-EXT-02). Phase 2 adds more by extending this map. */
export interface CoreEvents {
  /** A locked door or floor turned the player away (`id` of the door or floor). */
  AccessRefused: { readonly id: string };
  /** The player tried a way out that is open to them (SCR-2591). */
  ExitReached: { readonly id: string };
  /** The player moved to another floor (doc 08 §6). */
  FloorChanged: { readonly from: string; readonly to: string; readonly via: string };
  /** The player interacted with something (`kind` comes from the open interactable registry). */
  PlayerInteracted: { readonly kind: string; readonly ref: string; readonly floorId: string };
  /** The player entered a room. `roomId` is undefined in corridors without a room. */
  RoomEntered: {
    readonly floorId: string;
    readonly roomId: string | undefined;
    readonly position: Vec2;
  };
}

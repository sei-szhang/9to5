import { roomLine, type RoomInfo } from "../world";

/** "1121 · Main lobby", or the room type when it has neither label nor name. */
export function roomTitle(room: RoomInfo | undefined): string {
  if (!room) return "Outside";
  const text = roomLine(room.label, room.name);
  return text || room.type.charAt(0).toUpperCase() + room.type.slice(1);
}

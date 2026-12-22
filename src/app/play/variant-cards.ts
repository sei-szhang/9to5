import type { ScenarioPackage, ScenarioVariant } from "../../workweek";

/** What the variant popup shows about one variant (SCR-540). */
export interface VariantCard {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly look: ScenarioVariant["player"]["person"];
  /** "Floor 1, West office": where the run starts; undefined when the variant names no room. */
  readonly startsIn: string | undefined;
  readonly role: string | undefined;
  readonly background: string | undefined;
  readonly level: string | undefined;
  readonly goal: string | undefined;
  /** Game hours between Help requests (difficulty). */
  readonly helpHours: number;
}

/** The names the blueprint gives a floor and a room, else their ids. */
function roomName(
  blueprint: unknown,
  room: { readonly floorId: string; readonly spaceId: string },
): string {
  interface Named {
    readonly id?: unknown;
    readonly name?: unknown;
    readonly spaces?: readonly Named[];
  }
  const floors = (blueprint as { floors?: readonly Named[] } | undefined)?.floors;
  const floor = floors?.find((f) => f.id === room.floorId);
  const space = floor?.spaces?.find((s) => s.id === room.spaceId);
  const nameOf = (item: Named | undefined, id: string): string =>
    typeof item?.name === "string" ? item.name : id;
  return `${nameOf(floor, room.floorId)}, ${nameOf(space, room.spaceId)}`;
}

/** One card per variant, in file order. */
export function variantCards(pkg: ScenarioPackage, blueprint: unknown): readonly VariantCard[] {
  return pkg.variants.map((v) => ({
    id: v.id,
    name: v.player.name,
    title: v.player.title,
    look: v.player.person,
    startsIn: v.player.startRoom ? roomName(blueprint, v.player.startRoom) : undefined,
    role: v.intro?.role,
    background: v.intro?.background,
    level: v.intro?.level,
    goal: v.intro?.goal,
    helpHours: v.helpCooldownHours,
  }));
}

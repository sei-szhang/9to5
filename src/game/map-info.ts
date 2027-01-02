import { assertNever } from "../core";
import { type StationWords } from "../workweek";
import { computerTeleport } from "./computer-teleport";
import { distance, type BuildingSpec, type Vec2 } from "../core";
import type { AccessState, PerkId, WorkWeekRun } from "../workweek";
import {
  roomAt,
  type ConnectorZone,
  type DoorInfo,
  type FloorModel,
  type RoomInfo,
} from "../world";
import { accessMarkers, knownFloorAccess } from "./access-map";
import type { Discovery, MapMarker } from "./discovery";
import { roomTitle } from "./room-title";

/**
 * The full-floor map's info popups (SCR-230): which point of interest a click or tap picks, what
 * its popup says and which commands it offers. Pure, so the map and the headless playtest harness
 * share it. A selection is kept by id and described again on every refresh, so the popup of a
 * walking NPC follows them.
 */

/** What the session and the maps read from the run's perks (SCR-1300). */
export type SessionPerks = Pick<
  WorkWeekRun,
  "hasPerk" | "perkLock" | "walkPace" | "teleportWait" | "useTeleport" | "hasEntered"
>;

/** What a popup is about. */
export interface MapPoi {
  readonly kind: "room" | "door" | "link" | "person" | "computer" | "item";
  readonly id: string;
  readonly floorId: string;
}

/** A command of a popup: walk somewhere, possibly on another floor. */
export interface MapCommand {
  readonly id: string;
  readonly label: string;
  readonly floorId: string;
  readonly target: Vec2;
  /** The stairs or elevator to take, when the command names one. */
  readonly via?: string;
  /** The teleport perk the command uses (SCR-1300); unset for a walk. */
  readonly teleport?: PerkId;
  /** A blueprint test's teleport: no perk and no wait. */
  readonly jump?: boolean;
  /** Why the button is locked, as its tooltip. */
  readonly title?: string;
  /** The destination floor is known to be locked (SCR-204), or a teleport cannot be used. */
  readonly disabled: boolean;
  /** Why it is disabled. */
  readonly why?: string | undefined;
  /** `why` counts down. */
  readonly ticks?: boolean;
}

/** The content of a popup. */
export interface MapInfo {
  readonly poi: MapPoi;
  readonly title: string;
  readonly lines: readonly string[];
  /** Plan point the popup belongs to. */
  readonly position: Vec2;
  readonly commands: readonly MapCommand[];
}

/** What the popups read about one floor, as the player knows it now. */
export interface MapSources {
  readonly spec: BuildingSpec;
  /** The model of any floor. */
  readonly model: (floorId: string) => FloorModel;
  /** The floor shown on the map. */
  readonly floorId: string;
  readonly playerFloorId: string;
  /** The player has been on the shown floor, so its map is drawn (SCR-350). */
  readonly discovered: boolean;
  /** The symbols the map shows on this floor (explored rooms, known locks, meeting rooms). */
  readonly markers: readonly MapMarker[];
  /** The player has been in the room, so it is discovered (SCR-1770). */
  readonly known: (roomId: string) => boolean;
  /** Its name may be shown: discovered, or every name with Insider's Map. */
  readonly named: (roomId: string) => boolean;
  /** Live state of a floor the player knows has a lock (SCR-204). */
  readonly floorAccess: (
    floorId: string,
  ) => { readonly locked: boolean; readonly text: string } | undefined;
  /** The world's starting point words (SCR-2000). */
  readonly words?: StationWords | undefined;
  /** The run's perks, for the Teleport buttons. */
  readonly perks?: SessionPerks | undefined;
  /** A blueprint test: every room offers a teleport. */
  readonly testing?: boolean | undefined;
  readonly person: (id: string) =>
    | {
        readonly name: string;
        readonly title?: string | undefined;
        readonly moving?: boolean | undefined;
      }
    | undefined;
}

/** The ids flagged overhead, so the maps and the overhead marks always agree (SCR-1040). */
export function goalIds(
  badges: ReadonlyMap<string, { readonly mark?: string | undefined } | undefined>,
  marks: ReadonlyMap<string, string>,
): string[] {
  return [
    ...[...badges].flatMap(([id, b]) => (b?.mark === "flag" ? [id] : [])),
    ...[...marks].flatMap(([id, m]) => (m === "flag" ? [id] : [])),
  ];
}

/** A room a delivery or a meeting can end in. */
export interface GoalRoom {
  readonly id: string;
  readonly floorId: string;
  readonly roomId: string;
  readonly position: Vec2;
}

/**
 * The goal symbols for `ids`, wherever they are now, explored or not. An NPC or item keeps its
 * id and label, and a meeting room its meeting symbol's, so their popups still work.
 */
export function goalMarkers(
  ids: readonly string[],
  scene: readonly MapMarker[],
  rooms: readonly GoalRoom[],
): MapMarker[] {
  return ids.flatMap((id): MapMarker[] => {
    const room = rooms.find((r) => r.id === id);
    const marker = room
      ? scene.find(
          (m) => m.kind === "meeting" && m.floorId === room.floorId && m.roomId === room.roomId,
        )
      : scene.find((m) => m.id === id);
    const found: MapMarker | undefined =
      marker ??
      (room && {
        id,
        floorId: room.floorId,
        roomId: room.roomId,
        position: room.position,
        kind: "goal",
        label: "Task goal",
      });
    return found ? [{ ...found, always: true, goal: true }] : [];
  });
}

/** The symbols a floor's map shows: the locks the player knows and what they have explored. */
export function mapMarkers(
  discovery: Discovery,
  access: AccessState | undefined,
  scene: readonly MapMarker[],
  model: FloorModel,
  day: number,
  goals: readonly MapMarker[] = [],
  /** Where the player stands, when on this floor. */
  at?: Vec2,
): MapMarker[] {
  const here = goals.filter((g) => g.floorId === model.floorId);
  return [
    ...accessMarkers(discovery, access, model, at),
    ...discovery.visible(scene, model.floorId, day).filter((m) => !here.some((g) => g.id === m.id)),
    // Last, so a goal is drawn over any other symbol beside it.
    ...here,
  ];
}

/**
 * A room not yet discovered still shows its task goals, locks and collectible stars, and the
 * player always knows where their own computer is.
 */
const shownWhileUndiscovered = (m: MapMarker): boolean =>
  m.goal === true ||
  m.kind === "computer" ||
  m.kind === "locked" ||
  m.kind === "unlocked" ||
  m.kind === "treasure";

/** A room's title as far as the player knows it. */
const knownTitle = (s: MapSources, room: RoomInfo | undefined): string =>
  room && s.named(room.id) ? roomTitle(room) : "Undiscovered";

/** {@link MapSources} of one floor, from the game's state. */
export function mapSources(game: {
  readonly spec: BuildingSpec;
  readonly model: (floorId: string) => FloorModel;
  readonly floorId: string;
  readonly playerFloorId: string;
  readonly discovery: Discovery;
  readonly access: AccessState | undefined;
  readonly markers: readonly MapMarker[];
  /** Today, 0 = Monday. */
  readonly day: number;
  /** Task goals on every floor (SCR-1040). */
  readonly goals?: readonly MapMarker[];
  readonly person: MapSources["person"];
  readonly perks?: SessionPerks | undefined;
  readonly words?: StationWords | undefined;
  /** Where the player stands, when `floorId` is their floor. */
  readonly playerPos?: Vec2 | undefined;
  /** A blueprint test, where nothing is left to discover. */
  readonly testing?: boolean | undefined;
}): MapSources {
  const { floorId, discovery, access, perks } = game;
  // A building with no run has nothing to discover.
  const known = (roomId: string): boolean =>
    game.testing === true || (perks?.hasEntered(floorId, roomId) ?? true);
  return {
    spec: game.spec,
    model: game.model,
    floorId,
    playerFloorId: game.playerFloorId,
    discovered:
      game.testing === true || floorId === game.playerFloorId || discovery.visitedFloor(floorId),
    markers: mapMarkers(
      discovery,
      access,
      game.markers,
      game.model(floorId),
      game.day,
      game.goals,
      game.playerPos,
    ).filter((m) => shownWhileUndiscovered(m) || known(m.roomId)),
    known,
    named: (roomId) => known(roomId) || perks?.hasPerk("insiders-map") === true,
    floorAccess: (id) => knownFloorAccess(discovery, access, id),
    person: game.person,
    perks: game.perks,
    words: game.words,
    testing: game.testing,
  };
}

/**
 * A map popup's Teleport button for a teleport perk: ready, recharging, or locked with what
 * unlocks it. Undefined when the run has no such perk to show.
 */
function teleportCommand(
  perks: SessionPerks | undefined,
  perk: PerkId,
  floorId: string,
  target: Vec2,
): MapCommand | undefined {
  const lock = perks?.perkLock(perk);
  const has = perks?.hasPerk(perk) === true;
  if (!perks || (!has && lock === undefined)) return undefined;
  const wait = has ? Math.ceil(perks.teleportWait(perk)) : 0;
  return {
    id: `teleport:${perk}`,
    label: wait > 0 ? `Teleport (${String(wait)} min)` : "Teleport",
    floorId,
    target,
    teleport: perk,
    ...(lock === undefined ? {} : { title: lock }),
    disabled: !has || wait > 0,
    why: lock ?? (wait > 0 ? `Teleport is ready in ${String(wait)} min.` : undefined),
    ticks: wait > 0,
  };
}

/** The computer's Teleport button: Back to Work, or Room Hop on this floor (SCR-1910). */
function computerCommand(s: MapSources, target: Vec2): MapCommand | undefined {
  const t = s.perks && computerTeleport(s.perks, s.floorId === s.playerFloorId);
  if (!t) return undefined;
  return {
    id: `teleport:${t.perk}`,
    label: t.wait > 0 ? `Teleport (${String(t.wait)} min)` : "Teleport",
    floorId: s.floorId,
    target,
    teleport: t.perk,
    ...(t.lock === undefined ? {} : { title: t.lock }),
    disabled: t.why !== undefined,
    why: t.why,
    ticks: t.wait > 0,
  };
}

/** The largest pick distance of a door, meters, so doors don't swallow taps on small rooms. */
const DOOR_PICK_MAX_M = 1;

/** The point of interest at plan point `p`: a symbol, stairs or elevator, door, else the room. */
export function mapPoiAt(s: MapSources, p: Vec2, radiusM: number): MapPoi | undefined {
  if (!s.discovered) return undefined;
  const model = s.model(s.floorId);
  const at = (kind: MapPoi["kind"], id: string): MapPoi => ({ kind, id, floorId: s.floorId });
  const marker = nearest(s.markers, p, () => radiusM);
  if (marker) {
    if (marker.kind === "person") return at("person", marker.id);
    if (marker.kind === "computer") return at("computer", marker.id);
    if (marker.kind === "item") return at("item", marker.id);
    if (marker.kind === "meeting" || marker.kind === "goal" || marker.kind === "treasure")
      return at("room", marker.roomId);
    return at("door", marker.id.slice("access:".length));
  }
  const shown = model.connectors.filter((c) => s.known(roomAt(model, c.position)?.id ?? ""));
  const link = nearest(shown, p, () => radiusM);
  if (link) return at("link", link.connectorId);
  const door = nearest(model.doors, p, (d) =>
    Math.min(Math.max(radiusM, d.widthM / 2), DOOR_PICK_MAX_M),
  );
  if (door) return at("door", door.id);
  const room = roomAt(model, p);
  return room ? at("room", room.id) : undefined;
}

/** The popup of a point of interest; undefined once a symbol is no longer on the map. */
export function mapInfo(s: MapSources, poi: MapPoi): MapInfo | undefined {
  if (poi.floorId !== s.floorId || !s.discovered) return undefined;
  const model = s.model(s.floorId);
  switch (poi.kind) {
    case "room": {
      const room = model.rooms.find((r) => r.id === poi.id);
      return room && roomInfo(s, model, poi, room);
    }
    case "door": {
      const door = model.doors.find((d) => d.id === poi.id);
      return door && doorInfo(s, model, poi, door);
    }
    case "link": {
      const zone = model.connectors.find((c) => c.connectorId === poi.id);
      return zone && linkInfo(s, poi, zone);
    }
    case "person":
    case "computer":
    case "item":
      return symbolInfo(s, model, poi);
  }
  return assertNever(poi.kind);
}

function nearest<T extends { readonly position: Vec2 }>(
  items: readonly T[],
  p: Vec2,
  radius: (item: T) => number,
): T | undefined {
  let best: { item: T; d: number } | undefined;
  for (const item of items) {
    const d = distance(item.position, p);
    if (d <= radius(item) && (!best || d < best.d)) best = { item, d };
  }
  return best?.item;
}

const floorName = (s: MapSources, floorId: string): string =>
  s.spec.floors.find((f) => f.id === floorId)?.name ?? floorId;

function command(
  s: MapSources,
  floorId: string,
  target: Vec2,
  label?: string,
  via?: string,
): MapCommand {
  const away = floorId !== s.playerFloorId;
  const access = away ? s.floorAccess(floorId) : undefined;
  return {
    id: label === undefined ? "go" : `floor:${floorId}`,
    label: label ?? (away ? `Go to ${floorName(s, floorId)}` : "Go here"),
    floorId,
    target,
    ...(via === undefined ? {} : { via }),
    disabled: access?.locked === true,
    why: access?.locked === true ? access.text : undefined,
  };
}

/** The floor's lock line, when the player knows of one. */
function floorLines(s: MapSources): string[] {
  const access = s.floorAccess(s.floorId);
  return access ? [access.text] : [];
}

/** One "Go to <floor>" command per other floor a stairs or elevator serves, bottom floor first. */
function floorCommands(s: MapSources, zone: ConnectorZone): MapCommand[] {
  const connector = s.spec.connectors.find((c) => c.id === zone.connectorId);
  const stops = new Set((connector?.stops ?? []).map((x) => x.floorId));
  return [...s.spec.floors]
    .filter((f) => f.id !== s.floorId && stops.has(f.id))
    .sort((a, b) => a.level - b.level)
    .flatMap((f) => {
      const there = s.model(f.id).connectors.find((c) => c.connectorId === zone.connectorId);
      return there ? [command(s, f.id, there.arrival, `Go to ${f.name}`, zone.connectorId)] : [];
    });
}

/** What is known about the other floors a stairs or elevator leads to. */
function servedLines(s: MapSources, commands: readonly MapCommand[]): string[] {
  return commands.flatMap((c) => s.floorAccess(c.floorId)?.text ?? []);
}

function roomInfo(
  s: MapSources,
  model: FloorModel,
  poi: MapPoi,
  room: RoomInfo,
): MapInfo | undefined {
  const position = room.interiorPoint ?? room.polygon[0];
  if (!position) return undefined;
  const title = knownTitle(s, room);
  const inside = s.markers.filter((m) => m.roomId === room.id);
  const zones = model.connectors.filter((c) => roomAt(model, c.position)?.id === room.id);
  const links = zones.flatMap((z) => floorCommands(s, z));
  const here = inside.flatMap((m) => (m.kind === "person" ? [m.label] : []));
  const items = inside.flatMap((m) => (m.kind === "item" ? [m.label] : []));
  const locks = inside.flatMap((m) =>
    m.kind === "locked" || m.kind === "unlocked" ? [m.label] : [],
  );
  const lines = [
    floorName(s, s.floorId),
    ...(inside.some((m) => m.goal === true) ? ["Task goal"] : []),
    ...(inside.some((m) => m.kind === "meeting") ? ["Meeting room"] : []),
    ...(inside.some((m) => m.kind === "computer")
      ? [`Your ${s.words?.name ?? "computer"} is here.`]
      : []),
    ...(!s.known(room.id)
      ? ["Not discovered yet."]
      : here.length > 0
        ? [`Here now: ${here.join(", ")}`]
        : []),
    ...(items.length > 0 ? [`Usable: ${items.join(", ")}`] : []),
    ...floorLines(s),
    ...locks,
    ...servedLines(s, links),
  ];
  return {
    poi,
    title,
    lines: [...new Set(lines)],
    position,
    commands: [command(s, s.floorId, position), ...links, ...roomTeleports(s, room, position)],
  };
}

/** The computer's teleport for its room, else Room Hop for this floor's rooms. */
function roomTeleports(s: MapSources, room: RoomInfo, position: Vec2): MapCommand[] {
  if (s.testing === true) {
    const floorId = s.floorId;
    return [
      { id: "jump", label: "Teleport", floorId, target: position, jump: true, disabled: false },
    ];
  }
  if (s.markers.some((m) => m.kind === "computer" && m.roomId === room.id))
    return teleports(computerCommand(s, position));
  if (s.floorId !== s.playerFloorId) return [];
  // With the perk, only rooms the player has been in.
  if (s.perks?.hasPerk("room-hop") === true && !s.perks.hasEntered(s.floorId, room.id)) return [];
  return teleports(teleportCommand(s.perks, "room-hop", s.floorId, position));
}

/** Express Pass: to this stairs or elevator, on a visited floor that is not locked. */
function linkTeleports(s: MapSources, zone: ConnectorZone): MapCommand[] {
  if (s.floorAccess(s.floorId)?.locked === true) return [];
  return teleports(teleportCommand(s.perks, "express-pass", s.floorId, zone.arrival));
}

const teleports = (c: MapCommand | undefined): MapCommand[] => (c ? [c] : []);

function doorInfo(s: MapSources, model: FloorModel, poi: MapPoi, door: DoorInfo): MapInfo {
  const rooms = door.roomIds.flatMap((id) => model.rooms.filter((r) => r.id === id));
  const names = rooms.map((r) => knownTitle(s, r));
  if (door.leadsOutside) names.push("Outside");
  const lock = s.markers.find((m) => m.id === `access:${door.id}`);
  const title = rooms.some((r) => r.type === "elevator")
    ? "Elevator door"
    : door.kind === "opening"
      ? "Opening"
      : door.kind === "double"
        ? "Double door"
        : "Door";
  return {
    poi,
    title,
    lines: [
      names.length > 1 ? `Between ${names.join(" and ")}` : `To ${names[0] ?? "Outside"}`,
      ...floorLines(s),
      ...(lock ? [lock.label] : []),
    ],
    position: door.position,
    commands: [command(s, s.floorId, door.position)],
  };
}

function linkInfo(s: MapSources, poi: MapPoi, zone: ConnectorZone): MapInfo {
  const links = floorCommands(s, zone);
  return {
    poi,
    title: zone.name,
    lines: [
      // Only when the name does not already say what it is.
      ...(zone.name.toLowerCase().startsWith(zone.kind)
        ? []
        : [zone.kind === "elevator" ? "Elevator" : "Stairs"]),
      `On ${floorName(s, s.floorId)}`,
      ...floorLines(s),
      ...servedLines(s, links),
    ],
    position: zone.position,
    commands: [...links, command(s, s.floorId, zone.position), ...linkTeleports(s, zone)],
  };
}

/** An NPC, where they are now, the start computer or a usable item. */
function symbolInfo(s: MapSources, model: FloorModel, poi: MapPoi): MapInfo | undefined {
  const marker = s.markers.find((m) => m.id === poi.id);
  if (!marker) return undefined;
  const room = model.rooms.find((r) => r.id === marker.roomId);
  const person = poi.kind === "person" ? s.person(poi.id) : undefined;
  return {
    poi,
    title: marker.label,
    lines: [
      ...(marker.goal === true ? ["Task goal"] : []),
      ...(person?.title ? [person.title] : []),
      `In ${knownTitle(s, room)}, ${floorName(s, s.floorId)}`,
      ...(person?.moving ? ["Walking"] : []),
      ...(poi.kind === "person" ? [] : ["To use it, walk up to it and click it."]),
      ...floorLines(s),
    ],
    position: marker.position,
    commands: [
      command(s, s.floorId, marker.position),
      ...(poi.kind === "computer" ? teleports(computerCommand(s, marker.position)) : []),
    ],
  };
}

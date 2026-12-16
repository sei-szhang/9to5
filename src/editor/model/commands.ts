import type { ConnectorSpec, GameplayMarkers } from "../../core";
import type { BuildingDraft, CollectionName, EditorFloor, ElementOf } from "./draft";

/** Any element of a floor collection. */
export type AnyElement = ElementOf<CollectionName>;

/** Floor fields that commands may change (not the element collections). */
export type FloorPatch = Partial<
  Pick<
    EditorFloor,
    "name" | "level" | "floorToFloorM" | "wallHeightM" | "source" | "transform" | "scaleEstimate"
  >
>;

/** Building fields that commands may change. */
export type BuildingPatch = Partial<
  Pick<BuildingDraft, "name" | "profileId" | "doorWidthM" | "defaults">
>;

/**
 * An edit of the draft (doc 06 §4 `CommandStack`). Plain data, so a command (and its inverse) can
 * be serialized for tests and logs; {@link applyCommand} interprets it.
 */
export type Command =
  | {
      readonly type: "insert";
      readonly floorId: string;
      readonly collection: CollectionName;
      /** Elements with the index they take in the resulting list (ascending). */
      readonly items: readonly { readonly index: number; readonly element: AnyElement }[];
    }
  | {
      readonly type: "remove";
      readonly floorId: string;
      readonly collection: CollectionName;
      readonly ids: readonly string[];
    }
  | {
      readonly type: "replace";
      readonly floorId: string;
      readonly collection: CollectionName;
      readonly elements: readonly AnyElement[];
    }
  | { readonly type: "floor"; readonly floorId: string; readonly patch: FloorPatch }
  | { readonly type: "building"; readonly patch: BuildingPatch }
  | { readonly type: "floors"; readonly floors: readonly EditorFloor[] }
  | { readonly type: "connectors"; readonly connectors: readonly ConnectorSpec[] }
  | { readonly type: "markers"; readonly markers: GameplayMarkers }
  | { readonly type: "batch"; readonly label: string; readonly commands: readonly Command[] };

/** Result of applying a command: the new draft and the command that undoes it. */
export interface Applied {
  readonly draft: BuildingDraft;
  readonly inverse: Command;
}

/** A command refers to something that does not exist. */
export class CommandError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CommandError";
  }
}

/** Applies a command; the draft is never mutated. Throws {@link CommandError} on a bad reference. */
export function applyCommand(draft: BuildingDraft, cmd: Command): Applied {
  switch (cmd.type) {
    case "insert":
      return applyInsert(draft, cmd);
    case "remove":
      return applyRemove(draft, cmd);
    case "replace":
      return applyReplace(draft, cmd);
    case "floor":
      return applyFloorPatch(draft, cmd.floorId, cmd.patch);
    case "building":
      return applyBuildingPatch(draft, cmd.patch);
    case "floors":
      return {
        draft: { ...draft, floors: cmd.floors },
        inverse: { type: "floors", floors: draft.floors },
      };
    case "connectors":
      return {
        draft: { ...draft, connectors: cmd.connectors },
        inverse: { type: "connectors", connectors: draft.connectors },
      };
    case "markers":
      return {
        draft: { ...draft, markers: cmd.markers },
        inverse: { type: "markers", markers: draft.markers },
      };
    case "batch":
      return applyBatch(draft, cmd.label, cmd.commands);
  }
}

function floorOf(draft: BuildingDraft, floorId: string): EditorFloor {
  const floor = draft.floors.find((f) => f.id === floorId);
  if (!floor) throw new CommandError(`There is no floor "${floorId}".`);
  return floor;
}

function withFloor(draft: BuildingDraft, floor: EditorFloor): BuildingDraft {
  return { ...draft, floors: draft.floors.map((f) => (f.id === floor.id ? floor : f)) };
}

function list(floor: EditorFloor, c: CollectionName): readonly AnyElement[] {
  return floor[c];
}

function applyInsert(draft: BuildingDraft, cmd: Extract<Command, { type: "insert" }>): Applied {
  const floor = floorOf(draft, cmd.floorId);
  const next = [...list(floor, cmd.collection)];
  const existing = new Set(next.map((e) => e.id));
  for (const { index, element } of cmd.items) {
    if (existing.has(element.id)) throw new CommandError(`ID ${element.id} already exists.`);
    next.splice(Math.min(index, next.length), 0, element);
  }
  return {
    draft: withFloor(draft, { ...floor, [cmd.collection]: next }),
    inverse: {
      type: "remove",
      floorId: cmd.floorId,
      collection: cmd.collection,
      ids: cmd.items.map((i) => i.element.id),
    },
  };
}

function applyRemove(draft: BuildingDraft, cmd: Extract<Command, { type: "remove" }>): Applied {
  const floor = floorOf(draft, cmd.floorId);
  const current = list(floor, cmd.collection);
  const ids = new Set(cmd.ids);
  const items = current.flatMap((element, index) =>
    ids.has(element.id) ? [{ index, element }] : [],
  );
  if (items.length !== ids.size) throw new CommandError("Some elements to remove do not exist.");
  return {
    draft: withFloor(draft, {
      ...floor,
      [cmd.collection]: current.filter((e) => !ids.has(e.id)),
    }),
    inverse: { type: "insert", floorId: cmd.floorId, collection: cmd.collection, items },
  };
}

function applyReplace(draft: BuildingDraft, cmd: Extract<Command, { type: "replace" }>): Applied {
  const floor = floorOf(draft, cmd.floorId);
  const current = list(floor, cmd.collection);
  const byId = new Map(cmd.elements.map((e) => [e.id, e]));
  const previous: AnyElement[] = [];
  const next = current.map((e) => {
    const replacement = byId.get(e.id);
    if (!replacement) return e;
    previous.push(e);
    return replacement;
  });
  if (previous.length !== byId.size)
    throw new CommandError("Some elements to change do not exist.");
  return {
    draft: withFloor(draft, { ...floor, [cmd.collection]: next }),
    inverse: {
      type: "replace",
      floorId: cmd.floorId,
      collection: cmd.collection,
      elements: previous,
    },
  };
}

function applyFloorPatch(draft: BuildingDraft, floorId: string, patch: FloorPatch): Applied {
  const floor = floorOf(draft, floorId);
  const before = Object.fromEntries(
    Object.keys(patch).map((k) => [k, floor[k as keyof FloorPatch]]),
  ) as FloorPatch;
  return {
    draft: withFloor(draft, { ...floor, ...patch }),
    inverse: { type: "floor", floorId, patch: before },
  };
}

function applyBuildingPatch(draft: BuildingDraft, patch: BuildingPatch): Applied {
  const before = Object.fromEntries(
    Object.keys(patch).map((k) => [k, draft[k as keyof BuildingPatch]]),
  ) as BuildingPatch;
  return { draft: { ...draft, ...patch }, inverse: { type: "building", patch: before } };
}

function applyBatch(draft: BuildingDraft, label: string, commands: readonly Command[]): Applied {
  let current = draft;
  const inverses: Command[] = [];
  for (const c of commands) {
    const r = applyCommand(current, c);
    current = r.draft;
    inverses.unshift(r.inverse);
  }
  return { draft: current, inverse: { type: "batch", label, commands: inverses } };
}

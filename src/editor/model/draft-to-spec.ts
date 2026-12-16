import {
  BUILDING_SCHEMA_VERSION,
  buildingSchema,
  checkBuildingInvariants,
  type BuildingIssue,
  type BuildingSpec,
  type FloorSpec,
  type InvariantOptions,
} from "../../core";
import type { BuildingDraft, EditorFloor } from "./draft";

/** Options for {@link draftToSpec}. */
export interface DraftToSpecOptions {
  /** ISO time stamped as `updatedAt`. */
  readonly now: string;
  /** App version stamped into `generator`. */
  readonly appVersion: string;
}

/**
 * Converts the editor draft into a `BuildingSpec` (doc 06 §4). Pure: floors are ordered by level
 * and `elevationM` accumulates the floor-to-floor heights from the lowest floor (elevation 0).
 */
export function draftToSpec(draft: BuildingDraft, options: DraftToSpecOptions): BuildingSpec {
  const floors = [...draft.floors].sort((a, b) => a.level - b.level);
  let elevation = 0;
  const specFloors = floors.map((f) => {
    const spec = floorToSpec(f, elevation);
    elevation += f.floorToFloorM;
    return spec;
  });
  return {
    schemaVersion: BUILDING_SCHEMA_VERSION,
    id: draft.id,
    name: draft.name,
    createdAt: draft.createdAt,
    updatedAt: options.now,
    generator: { app: "9to5", version: options.appVersion },
    profileId: draft.profileId,
    doorWidthM: draft.doorWidthM,
    defaults: draft.defaults,
    floors: specFloors,
    connectors: [...draft.connectors],
    markers: draft.markers,
  };
}

function floorToSpec(f: EditorFloor, elevationM: number): FloorSpec {
  return {
    id: f.id,
    name: f.name,
    level: f.level,
    elevationM: round(elevationM),
    wallHeightM: f.wallHeightM,
    source: f.source,
    transform: f.transform,
    scaleEstimate: f.scaleEstimate,
    walls: [...f.walls],
    doors: [...f.doors],
    rooms: [...f.rooms],
    pois: [...f.pois],
    obstacles: [...f.obstacles],
    bookableAreas: [...f.bookableAreas],
    restrictedAreas: [...f.restrictedAreas],
    texts: [...f.texts],
  };
}

function round(v: number): number {
  return Math.round(v * 1e6) / 1e6;
}

/** A problem found by {@link validateDraft}. Errors block saving; warnings don't (doc 06 step 7). */
export interface DraftIssue extends BuildingIssue {
  readonly severity: "error" | "warning";
  /** Floor of the offending element, so the warnings list can jump to it. */
  readonly floorId?: string;
}

/** Schema and invariant check of the draft (`DraftValidator`, doc 06 §4; doc 03 §7). */
export function validateDraft(
  draft: BuildingDraft,
  options: DraftToSpecOptions,
  invariants: InvariantOptions = {},
): DraftIssue[] {
  if (draft.floors.length === 0) {
    return [{ severity: "error", code: "EDT_NO_FLOORS", message: "Add at least one floor." }];
  }
  const spec = draftToSpec(draft, options);
  const parsed = buildingSchema.safeParse(spec);
  const issues: DraftIssue[] = parsed.success
    ? []
    : parsed.error.issues.map((i) => ({
        severity: "error",
        code: "EDT_SCHEMA",
        message: `${i.path.join(".")}: ${i.message}`,
      }));
  const owner = elementFloors(draft);
  for (const issue of checkBuildingInvariants(spec, invariants)) {
    const floorId = issue.elementId === undefined ? undefined : owner.get(issue.elementId);
    issues.push({ ...issue, severity: "error", ...(floorId ? { floorId } : {}) });
  }
  return issues;
}

function elementFloors(draft: BuildingDraft): Map<string, string> {
  const owner = new Map<string, string>();
  for (const f of draft.floors) {
    owner.set(f.id, f.id);
    for (const list of [f.walls, f.doors, f.rooms, f.pois, f.obstacles, f.bookableAreas]) {
      for (const e of list) owner.set(e.id, f.id);
    }
  }
  return owner;
}

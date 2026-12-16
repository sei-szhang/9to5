import { computed, signal, type ReadonlySignal } from "@preact/signals";
import {
  serializeBuildingExport,
  type BuildingSpec,
  type ImportProfile,
  type RoomSpec,
  type StoragePort,
  type Vec2,
} from "../core";
import type { RasterRGBA } from "../importer";
import { ImportFailure, type ImportProgress, type ImportService } from "./import/import-service";
import { CommandStack } from "./model/command-stack";
import type { Command } from "./model/commands";
import {
  applyExtraction,
  countUserElements,
  createDraft,
  newFloor,
  specToDraft,
  type BuildingDraft,
  type EditorFloor,
} from "./model/draft";
import { draftToSpec, validateDraft, type DraftIssue } from "./model/draft-to-spec";
import { isRefusal, labelRoom, type EditResult } from "./model/edits";
import { fillRoom } from "./model/fill-room";
import { repairDoors } from "./model/door-repair";
import { sanitizedExport } from "./model/sanitize";
import { alignFloors, prefillStartDesks, readiness, suggestConnectors } from "./model/link";
import {
  insideBuilding,
  linkPicks,
  nextConnectorName,
  PICK_RADIUS_PX,
  pickConnector,
  toggleStartPoint,
  type ConnectorPick,
} from "./model/plan-picks";

/** Wizard steps of the minimal editor (doc 06 §3, scoped for M4). */
export const STEPS = ["floors", "extract", "rooms", "link", "save"] as const;
/** A wizard step. */
export type Step = (typeof STEPS)[number];

/** What the store needs from the app. */
export interface EditorDeps {
  readonly storage: StoragePort;
  readonly importer: ImportService;
  readonly profile: ImportProfile;
  readonly appVersion: string;
  readonly now: () => string;
  readonly newId: () => string;
  readonly notify: (kind: "info" | "error", text: string) => void;
}

/** Progress of the floor being extracted. */
export interface ExtractProgress {
  readonly floorId: string;
  readonly fraction: number;
  readonly label: string;
}

const FOOT_M = 0.3048;

/** Editor state (`EditorStore`, doc 06 §4): the draft, undo stack, current step and floor. */
export class EditorStore {
  readonly draft = signal<BuildingDraft | undefined>(undefined);
  readonly step = signal<Step>("floors");
  readonly floorId = signal<string | undefined>(undefined);
  readonly progress = signal<ExtractProgress | undefined>(undefined);
  /** Diagnostics overlay per floor, from the last extraction in this session. */
  readonly overlays = signal<ReadonlyMap<string, RasterRGBA>>(new Map());
  readonly savedId = signal<string | undefined>(undefined);
  /** Labels of the next undo and redo, for the buttons. */
  readonly history = signal<{ undo?: string | undefined; redo?: string | undefined }>({});
  readonly floor: ReadonlySignal<EditorFloor | undefined>;
  readonly issues: ReadonlySignal<DraftIssue[]>;
  readonly ready: ReadonlySignal<ReturnType<typeof readiness>>;
  private readonly stack = new CommandStack();
  /** Source images of floors added in this session (not yet stored). */
  private readonly files = new Map<string, Blob>();

  constructor(private readonly deps: EditorDeps) {
    this.floor = computed(() => {
      const d = this.draft.value;
      return d?.floors.find((f) => f.id === this.floorId.value) ?? d?.floors[0];
    });
    this.issues = computed(() => {
      const d = this.draft.value;
      return d ? validateDraft(d, this.specOptions()) : [];
    });
    this.ready = computed(() => (this.draft.value ? readiness(this.draft.value) : []));
  }

  /** Starts a new, empty building. */
  start(name: string): void {
    this.load(createDraft(this.deps.newId(), name.trim() || "New building", this.deps.now()));
    this.step.value = "floors";
  }

  /** "Copy preset into the editor" (FR-EDT-11): saves a copy with a new id, opens Rooms. */
  async copyPreset(preset: BuildingSpec): Promise<void> {
    const draft = specToDraft(preset, this.deps.newId(), `${preset.name} (copy)`, this.deps.now());
    this.load(draft);
    this.step.value = "rooms";
    await this.save();
  }

  /** Opens a saved building for editing (same id: saving overwrites it). */
  open(spec: BuildingSpec): void {
    this.load(specToDraft(spec, spec.id, spec.name, spec.createdAt));
    this.savedId.value = spec.id;
    this.step.value = "rooms";
  }

  private load(draft: BuildingDraft): void {
    this.stack.clear();
    this.files.clear();
    this.overlays.value = new Map();
    this.savedId.value = undefined;
    this.draft.value = draft;
    this.floorId.value = draft.floors[0]?.id;
    this.touch();
  }

  /** Applies an edit with undo. Refusals are shown to the user. */
  run(edit: EditResult | Command, label?: string): void {
    const d = this.draft.value;
    if (!d) return;
    if ("refused" in edit) {
      this.deps.notify("info", edit.refused);
      return;
    }
    this.draft.value = this.stack.execute(d, edit, label);
    this.touch();
  }

  /** Undo (Ctrl+Z). */
  undo(): void {
    const d = this.draft.value;
    const next = d && this.stack.undo(d);
    if (next) this.draft.value = next;
    this.touch();
  }

  /** Redo (Ctrl+Y). */
  redo(): void {
    const d = this.draft.value;
    const next = d && this.stack.redo(d);
    if (next) this.draft.value = next;
    this.touch();
  }

  private touch(): void {
    this.history.value = { undo: this.stack.undoLabel, redo: this.stack.redoLabel };
  }

  /** Floors step: one new floor per screenshot, in the given order. */
  addFiles(files: readonly File[]): void {
    const d = this.draft.value;
    if (!d) return;
    const floors = [...d.floors];
    for (const file of files) {
      const id = nextFloorId(floors);
      const floor = newFloor({ ...d, floors }, id, {
        imageHash: `pending:${id}`,
        widthPx: 1,
        heightPx: 1,
        fileName: file.name.slice(0, 260),
      });
      floors.push(floor);
      this.files.set(id, file);
    }
    this.run({ type: "floors", floors }, "Add floors");
    this.floorId.value ??= floors[0]?.id;
  }

  /** Removes a floor. */
  removeFloor(floorId: string): void {
    const d = this.draft.value;
    if (!d) return;
    this.run({ type: "floors", floors: d.floors.filter((f) => f.id !== floorId) }, "Remove floor");
    if (this.floorId.value === floorId) this.floorId.value = this.draft.value?.floors[0]?.id;
  }

  /** Moves a floor up or down; levels are renumbered from the order (doc 06 step 1). */
  moveFloor(floorId: string, delta: -1 | 1): void {
    const d = this.draft.value;
    if (!d) return;
    const floors = [...d.floors];
    const i = floors.findIndex((f) => f.id === floorId);
    const j = i + delta;
    const a = floors[i];
    const b = floors[j];
    if (!a || !b) return;
    floors[i] = b;
    floors[j] = a;
    this.run({ type: "floors", floors: renumber(floors) }, "Reorder floors");
  }

  /** True when the floor has a screenshot to (re-)extract. */
  hasImage(floorId: string): boolean {
    return this.files.has(floorId);
  }

  /** Number of floors whose screenshot has not been extracted yet. */
  pendingCount(): number {
    return this.draft.value?.floors.filter((f) => !f.extracted && this.files.has(f.id)).length ?? 0;
  }

  /**
   * Extract step: runs the importer on every floor with a screenshot. Re-running keeps edited
   * elements unless `discardEdits` (FR-EDT-09).
   */
  async extractAll(discardEdits = false): Promise<void> {
    if (this.progress.value) return;
    const floors = this.draft.value?.floors.filter((f) => this.files.has(f.id)) ?? [];
    this.progress.value = { floorId: "", fraction: 0, label: "Starting…" };
    for (const [i, floor] of floors.entries()) {
      await this.extractFloor(floor.id, i, floors.length, discardEdits);
    }
    this.progress.value = undefined;
  }

  private async extractFloor(
    floorId: string,
    index: number,
    total: number,
    discardEdits: boolean,
  ): Promise<void> {
    const file = this.files.get(floorId);
    if (!file) return;
    const onProgress: ImportProgress = (fraction, stage) => {
      this.progress.value = {
        floorId,
        fraction: (index + fraction) / total,
        label: `Floor ${index + 1} of ${total}: ${stage === "ocr" ? "reading labels" : stage}`,
      };
    };
    try {
      const result = await this.deps.importer.importFloor(file, floorId, this.deps.profile, {
        onProgress,
      });
      await this.deps.storage.putImage(result.draft.source.imageHash, file).catch(() => undefined);
      const current = this.draft.value?.floors.find((f) => f.id === floorId);
      if (!current) return;
      const next = applyExtraction(current, result.draft, discardEdits);
      this.run({ type: "floors", floors: this.floorsWith(next) }, "Extract floor");
      this.overlays.value = new Map([...this.overlays.value, [floorId, result.overlay]]);
    } catch (error) {
      if (error instanceof ImportFailure && error.error.code === "IMP_E_ABORTED") return;
      const message = error instanceof ImportFailure ? error.message : String(error);
      this.deps.notify(
        "error",
        `Extraction failed for ${file instanceof File ? file.name : floorId}: ${message}`,
      );
    }
  }

  private floorsWith(floor: EditorFloor): EditorFloor[] {
    return (this.draft.value?.floors ?? []).map((f) => (f.id === floor.id ? floor : f));
  }

  /** User-edited elements that a re-run would keep (shown before re-running). */
  editedCount(): number {
    return this.draft.value?.floors.reduce((n, f) => n + countUserElements(f), 0) ?? 0;
  }

  /** Scale override: pixels per foot typed by the user (doc 06 step 3, manual). */
  setPixelsPerFoot(floorId: string, pixelsPerFoot: number, allFloors = false): void {
    const d = this.draft.value;
    if (!d || !(pixelsPerFoot > 0)) return;
    const mpp = FOOT_M / pixelsPerFoot;
    const targets = allFloors ? d.floors : d.floors.filter((f) => f.id === floorId);
    const commands: Command[] = targets.map((f) => ({
      type: "floor",
      floorId: f.id,
      patch: {
        scaleEstimate: { ...f.scaleEstimate, method: "manual", metersPerPixel: mpp, confidence: 1 },
        transform: { ...f.transform, metersPerPixel: mpp },
      },
    }));
    this.run({ type: "batch", label: "Set scale", commands });
  }

  /**
   * Click-to-fill a missed room (issue #2 feedback 4). Returns the new room's id, or the reason
   * it was refused.
   */
  fillRoom(
    floorId: string,
    p: Vec2,
  ): { readonly roomId?: string | undefined; readonly refused?: string } {
    const floor = this.draft.value?.floors.find((f) => f.id === floorId);
    if (!floor) return {};
    const edit = fillRoom(floor, p);
    if (isRefusal(edit)) return { refused: edit.refused };
    this.run(edit, "Add room");
    return { roomId: this.draft.value?.floors.find((f) => f.id === floorId)?.rooms.at(-1)?.id };
  }

  /** Room list inline editing (doc 06 step 5). */
  editRoom(
    floorId: string,
    roomId: string,
    patch: Partial<Pick<RoomSpec, "label" | "name" | "type" | "bookable" | "restricted">>,
  ): void {
    const floor = this.draft.value?.floors.find((f) => f.id === floorId);
    if (floor) this.run(labelRoom(floor, roomId, patch), "Edit room");
  }

  /**
   * Align & Link (doc 06 step 6), automatic: aligns floors from connector badges, replaces the
   * connectors with the suggestions and pre-fills start desks. Returns floors left unaligned.
   */
  autoLink(): string[] {
    const d = this.draft.value;
    if (!d) return [];
    const alignments = alignFloors(d);
    const commands: Command[] = alignments.flatMap((a) =>
      a.transform ? [{ type: "floor", floorId: a.floorId, patch: { transform: a.transform } }] : [],
    );
    const aligned = commands.reduce<BuildingDraft>(
      (acc, c) =>
        c.type === "floor"
          ? {
              ...acc,
              floors: acc.floors.map((f) => (f.id === c.floorId ? { ...f, ...c.patch } : f)),
            }
          : acc,
      d,
    );
    commands.push({ type: "connectors", connectors: suggestConnectors(aligned) });
    commands.push({ type: "markers", markers: prefillStartDesks(aligned) });
    this.run({ type: "batch", label: "Align and link", commands });
    return alignments.filter((a) => !a.transform).map((a) => a.floorId);
  }

  /** Stairs or elevator picked first on the plan, waiting for its match on another floor (#36). */
  readonly pendingLink = signal<ConnectorPick | undefined>(undefined);

  /**
   * Adds a start point at a plan click, or removes the one clicked (issue #36). A click outside
   * the building adds nothing. Returns a short status for the user.
   */
  toggleStartPoint(floorId: string, position: Vec2): string {
    const d = this.draft.value;
    const floor = d?.floors.find((f) => f.id === floorId);
    if (!d || !floor) return "";
    const markers = toggleStartPoint(d, floorId, position);
    if (markers.startDesks.length > d.markers.startDesks.length && !insideBuilding(floor, position))
      return "That spot is outside the building. Click inside a room or corridor.";
    this.run({ type: "markers", markers }, "Start point");
    return "";
  }

  /**
   * A plan click in link mode (issue #36): the first click picks a stairs or elevator mark, a click
   * on a mark on another floor links the two. Returns a short status for the user.
   */
  linkClick(floorId: string, position: Vec2, radiusPx = PICK_RADIUS_PX): string {
    const d = this.draft.value;
    const floor = d?.floors.find((f) => f.id === floorId);
    if (!d || !floor) return "";
    // No detected mark nearby: a click inside the building places a stairs stop there.
    const pick =
      pickConnector(floor, position, radiusPx) ??
      (insideBuilding(floor, position)
        ? { floorId, kind: "stairs" as const, position: [position[0], position[1]] as Vec2 }
        : undefined);
    if (!pick) return "Click a stairs or elevator inside the building.";
    const first = this.pendingLink.value;
    if (!first || first.floorId === floorId) {
      this.pendingLink.value = pick;
      const name = nextConnectorName(pick.kind, d.connectors);
      return `${name} picked on ${floor.name}. Now pick another floor above and click where ${name} lands.`;
    }
    const connectors = linkPicks(d, first, pick);
    this.pendingLink.value = undefined;
    if (!connectors) return "";
    this.run({ type: "connectors", connectors }, "Link floors");
    const linked = connectors.find((c) =>
      c.stops.some(
        (s) =>
          s.floorId === floorId &&
          s.position[0] === pick.position[0] &&
          s.position[1] === pick.position[1],
      ),
    );
    return `Linked ${linked?.name ?? first.kind} to ${floor.name}.`;
  }

  /** Renames a connector. */
  renameConnector(id: string, name: string): void {
    const d = this.draft.value;
    if (!d || !name.trim()) return;
    const connectors = d.connectors.map((c) =>
      c.id === id ? { ...c, name: name.trim().slice(0, 80) } : c,
    );
    this.run({ type: "connectors", connectors }, "Rename connector");
  }

  /** Deletes a connector. */
  removeConnector(id: string): void {
    const d = this.draft.value;
    if (d) this.run({ type: "connectors", connectors: d.connectors.filter((c) => c.id !== id) });
  }

  /** Save (doc 06 step 7): blocked by errors; returns the saved id. */
  async save(): Promise<string | undefined> {
    const d = this.draft.value;
    if (!d) return undefined;
    this.repairDoorsBeforeSave(d);
    const fixed = this.draft.value ?? d;
    const errors = validateDraft(fixed, this.specOptions()).filter((i) => i.severity === "error");
    if (errors.length > 0) {
      this.deps.notify("error", `Fix ${errors.length} problems before saving.`);
      return undefined;
    }
    await this.deps.storage.saveBuilding(draftToSpec(fixed, this.specOptions()));
    this.savedId.value = fixed.id;
    this.deps.notify("info", `Saved "${fixed.name}".`);
    return fixed.id;
  }

  /** Moves doors that are off their walls back onto them (issue #2 feedback 6); undoable. */
  private repairDoorsBeforeSave(d: BuildingDraft): void {
    const { floors, moved, removed } = repairDoors(d);
    if (moved + removed === 0) return;
    this.run({ type: "floors", floors }, "Fix doors");
    const parts = [
      moved > 0 ? `moved ${String(moved)} door${moved === 1 ? "" : "s"} onto the nearest wall` : "",
      removed > 0
        ? `removed ${String(removed)} door${removed === 1 ? "" : "s"} with no wall nearby`
        : "",
    ].filter(Boolean);
    this.deps.notify("info", `Before saving, the editor ${parts.join(" and ")}. Undo to revert.`);
  }

  /** The draft as a `.9to5.json` export (images not included), with its file name. */
  exportFile(): { name: string; text: string } | undefined {
    const d = this.draft.value;
    if (!d) return undefined;
    const building = draftToSpec(d, this.specOptions());
    return {
      name: `${d.name.replace(/[^\w-]+/g, "_")}.9to5.json`,
      text: serializeBuildingExport({ building, profile: this.deps.profile }),
    };
  }

  /** Geometry-only export for diagnosing extraction, with no names or text (issue #2 feedback). */
  sanitizedFile(): { name: string; text: string } | undefined {
    const d = this.draft.value;
    if (!d) return undefined;
    return { name: "plan-geometry.sanitized.json", text: sanitizedExport(d, this.deps.appVersion) };
  }

  private specOptions(): { now: string; appVersion: string } {
    return { now: this.deps.now(), appVersion: this.deps.appVersion };
  }
}

function nextFloorId(floors: readonly EditorFloor[]): string {
  for (let n = floors.length + 1; ; n += 1) {
    const id = `f${n}`;
    if (!floors.some((f) => f.id === id)) return id;
  }
}

function renumber(floors: readonly EditorFloor[]): EditorFloor[] {
  return floors.map((f, i) => ({
    ...f,
    level: i + 1,
    name: /^Floor \d+$/.test(f.name) ? `Floor ${i + 1}` : f.name,
  }));
}

/** Rooms sorted "needs attention" first: no label, then unknown type (doc 06 step 5). */
export function roomsByAttention(rooms: readonly RoomSpec[]): RoomSpec[] {
  const score = (r: RoomSpec): number => (r.label ? 0 : 2) + (r.type === "unknown" ? 1 : 0);
  return [...rooms].sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
}

/** Pixels per foot of a floor's current scale. */
export function pixelsPerFoot(floor: EditorFloor): number {
  return FOOT_M / floor.transform.metersPerPixel;
}

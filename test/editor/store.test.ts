import { describe, expect, it } from "vitest";
import { parseBuildingExport } from "../../src/core";
import { EditorStore, ImportService, type WorkerLike } from "../../src/editor";
import {
  DEFAULT_PROFILE,
  ImportSession,
  type ImporterRequest,
  type ImporterResponse,
  type RasterRGBA,
} from "../../src/importer";
import { MemoryStorage } from "../../src/platform";
import { loadFixtureRaster } from "../helpers/importer";
import { loadPreset } from "../helpers/presets";

/** Runs the importer in-process; the "file" bytes name the fixture to use. */
function fakeWorker(rasters: Map<string, RasterRGBA>): () => WorkerLike {
  return () => {
    const session = new ImportSession();
    const worker: WorkerLike = {
      onmessage: null,
      onerror: null,
      terminate: () => undefined,
      postMessage(req: ImporterRequest) {
        const reply = (m: ImporterResponse): void => {
          queueMicrotask(() => worker.onmessage?.({ data: m } as MessageEvent<ImporterResponse>));
        };
        if (req.type === "analyze") {
          const name = new TextDecoder().decode(req.file);
          const raster = rasters.get(name);
          if (!raster) {
            reply({ type: "error", id: req.id, error: { code: "IMP_E_DECODE", message: "bad" } });
            return;
          }
          reply({ type: "progress", id: req.id, fraction: 0.5, stage: "s05-ink" });
          const r = session.analyze(raster, `hash-${name}`, req.profile);
          reply(
            r.ok
              ? { type: "analyzed", id: req.id, summary: r.value }
              : { type: "error", id: req.id, error: r.error },
          );
        } else if (req.type === "assemble") {
          const r = session.assemble(req.ocr, req.floorId);
          reply(
            r.ok
              ? { type: "assembled", id: req.id, floor: r.value }
              : { type: "error", id: req.id, error: r.error },
          );
        }
      },
    };
    return worker;
  };
}

async function setup(): Promise<{ store: EditorStore; storage: MemoryStorage; notes: string[] }> {
  const rasters = new Map([
    ["floor1", await loadFixtureRaster("floor1")],
    ["floor2", await loadFixtureRaster("floor2")],
  ]);
  const storage = new MemoryStorage();
  const notes: string[] = [];
  let n = 0;
  const importer = new ImportService(fakeWorker(rasters), () => Promise.resolve(undefined));
  const store = new EditorStore({
    storage,
    importer,
    profile: DEFAULT_PROFILE,
    appVersion: "test",
    now: () => "2026-12-16T00:00:00.000Z",
    newId: () => `b-${++n}`,
    notify: (_kind, text) => notes.push(text),
  });
  return { store, storage, notes };
}

const file = (name: string): File => new File([name], `${name}.png`, { type: "image/png" });

describe("EditorStore", () => {
  it("goes from screenshots to a saved, playable building", async () => {
    const { store, storage, notes } = await setup();
    store.start("HQ");
    store.addFiles([file("floor2"), file("floor1"), file("broken")]);
    expect(store.draft.value?.floors.map((f) => f.name)).toEqual(["Floor 1", "Floor 2", "Floor 3"]);
    store.moveFloor("f1", 1);
    expect(store.draft.value?.floors.map((f) => f.id)).toEqual(["f2", "f1", "f3"]);
    expect(store.draft.value?.floors[0]?.level).toBe(1);
    expect(store.pendingCount()).toBe(3);
    await store.extractAll();
    expect(notes.some((t) => t.includes("Extraction failed for broken.png"))).toBe(true);
    store.removeFloor("f3");
    expect(store.pendingCount()).toBe(0);
    expect(store.overlays.value.size).toBe(2);

    const f2 = store.draft.value?.floors[0];
    const room = f2?.rooms[0];
    if (!f2 || !room) throw new Error("no rooms");
    store.editRoom(f2.id, room.id, { label: "101", type: "office" });
    expect(store.draft.value?.floors[0]?.rooms[0]?.label).toBe("101");
    store.undo();
    expect(store.draft.value?.floors[0]?.rooms[0]?.label).not.toBe("101");
    store.redo();
    expect(store.history.value.undo).toBe("Edit room");

    expect(store.autoLink()).toEqual([]);
    expect(store.draft.value?.connectors.length).toBe(2);
    store.renameConnector("stairs-1", "Main stair");
    store.removeConnector("elevator-1");
    expect(store.draft.value?.connectors.map((c) => c.name)).toEqual(["Main stair"]);

    store.setPixelsPerFoot("f1", 9.2);
    expect(store.draft.value?.floors[1]?.scaleEstimate.method).toBe("manual");
    expect(store.editedCount()).toBeGreaterThan(0);
    await store.extractAll();
    expect(store.draft.value?.floors[0]?.rooms.some((r) => r.label === "101")).toBe(true);

    expect(await store.save()).toBe("b-1");
    expect((await storage.listBuildings()).map((b) => b.name)).toEqual(["HQ"]);
    const exported = store.exportFile();
    expect(exported?.name).toBe("HQ.9to5.json");
    expect(parseBuildingExport(exported?.text ?? "").ok).toBe(true);
  }, 60_000);

  it("copies a preset as a new saved building and reopens saved ones", async () => {
    const { store, storage } = await setup();
    await store.copyPreset(loadPreset("preset-demo-office"));
    expect(store.step.value).toBe("rooms");
    const saved = await storage.listBuildings();
    expect(saved.map((b) => [b.id, b.name])).toEqual([["b-1", "Demo office (2 floors) (copy)"]]);
    store.open(await storage.loadBuilding("b-1"));
    expect(store.savedId.value).toBe("b-1");
    store.run({ type: "building", patch: { name: "" } });
    expect(await store.save()).toBeUndefined();
    store.run({ refused: "nope" });
  });
});

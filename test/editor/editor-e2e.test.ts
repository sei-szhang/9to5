import { describe, expect, it } from "vitest";
import { parseBuilding, polygonContains } from "../../src/core";
import {
  CommandStack,
  alignFloors,
  applyExtraction,
  createDraft,
  draftToSpec,
  isRefusal,
  labelRoom,
  newFloor,
  prefillStartDesks,
  suggestConnectors,
  validateDraft,
  type BuildingDraft,
} from "../../src/editor";
import { DEFAULT_PROFILE, ImportSession, type FloorDraft } from "../../src/importer";
import { MemoryStorage } from "../../src/platform";
import { loadFixtureRaster, loadTruth } from "../helpers/importer";

const OPTIONS = { now: "2026-12-16T00:00:00.000Z", appVersion: "test" };

async function extract(name: string, floorId: string): Promise<FloorDraft> {
  const session = new ImportSession();
  const analyzed = session.analyze(await loadFixtureRaster(name), `hash-${name}`, DEFAULT_PROFILE);
  if (!analyzed.ok) throw new Error(analyzed.error.message);
  // No OCR engine in Node: the truth labels are typed in afterwards, as a user would.
  const assembled = session.assemble([], floorId);
  if (!assembled.ok) throw new Error(assembled.error.message);
  return assembled.value.draft;
}

function addFloor(
  draft: BuildingDraft,
  id: string,
  fileName: string,
  extracted: FloorDraft,
): BuildingDraft {
  const floor = newFloor(draft, id, { ...extracted.source, fileName });
  return { ...draft, floors: [...draft.floors, applyExtraction(floor, extracted, false)] };
}

function applyTruthLabels(
  draft: BuildingDraft,
  stack: CommandStack,
  name: string,
  floorId: string,
): BuildingDraft {
  let d = draft;
  for (const truth of loadTruth(name).rooms) {
    const floor = d.floors.find((f) => f.id === floorId);
    const room = floor?.rooms.find((r) =>
      polygonContains(r.polygon, [truth.labelAt[0], truth.labelAt[1] - 4]),
    );
    if (!floor || !room) continue;
    const cmd = labelRoom(floor, room.id, { label: truth.label });
    if (!isRefusal(cmd)) d = stack.execute(d, cmd);
  }
  return d;
}

describe("editor end to end (doc 06 §5)", () => {
  it("imports both fixtures, labels, aligns, links, saves, reloads and validates", async () => {
    const stack = new CommandStack();
    let draft = createDraft("b-test", "Fixture HQ", OPTIONS.now);
    draft = addFloor(draft, "f1", "floor1.png", await extract("floor1", "f1"));
    draft = addFloor(draft, "f2", "floor2.png", await extract("floor2", "f2"));
    draft = applyTruthLabels(draft, stack, "floor1", "f1");
    draft = applyTruthLabels(draft, stack, "floor2", "f2");
    expect(stack.depth).toBeGreaterThan(5);

    const [alignment] = alignFloors(draft);
    expect(alignment?.transform).toBeDefined();
    const f1 = draft.floors[0];
    const t = alignment?.transform;
    if (!f1 || !t) return;
    // Fixture truth: pixel(floor2) = 1.15 · pixel(floor1) + (40, 25).
    expect(f1.transform.metersPerPixel / t.metersPerPixel / 1.15).toBeCloseTo(1, 1);
    expect(Math.abs(f1.transform.metersPerPixel / t.metersPerPixel - 1.15) / 1.15).toBeLessThan(
      0.02,
    );
    const offsetPx = t.translateM.map((v) => -v / f1.transform.metersPerPixel);
    expect(Math.hypot((offsetPx[0] ?? 0) - 40 / 1.15, (offsetPx[1] ?? 0) - 25 / 1.15)).toBeLessThan(
      4,
    );
    draft = stack.execute(draft, { type: "floor", floorId: "f2", patch: { transform: t } });

    const connectors = suggestConnectors(draft);
    expect(connectors.map((c) => [c.kind, c.stops.length]).sort()).toEqual([
      ["elevator", 2],
      ["stairs", 2],
    ]);
    draft = stack.execute(draft, { type: "connectors", connectors });
    draft = stack.execute(draft, { type: "markers", markers: prefillStartDesks(draft) });
    expect(draft.markers.startDesks.length).toBeGreaterThanOrEqual(3);

    expect(validateDraft(draft, OPTIONS)).toEqual([]);
    const storage = new MemoryStorage();
    await storage.saveBuilding(draftToSpec(draft, OPTIONS));
    const reloaded = parseBuilding(
      JSON.parse(JSON.stringify(await storage.loadBuilding("b-test"))),
    );
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(reloaded.value.floors.map((f) => [f.id, f.elevationM])).toEqual([
      ["f1", 0],
      ["f2", 3.9624],
    ]);
    expect(
      reloaded.value.floors[0]?.rooms.some((r) => r.label === "101" && r.origin === "edited"),
    ).toBe(true);
  }, 60_000);
});

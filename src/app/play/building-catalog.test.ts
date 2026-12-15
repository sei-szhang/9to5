import { describe, expect, it } from "vitest";
import { MemoryStorage } from "../../platform";
import { listPlayable, loadPlayable, loadPreset, PRESETS } from "./building-catalog";

describe("building catalog (SCR-014)", () => {
  it("embeds every catalog preset and each one validates", () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(3);
    for (const p of PRESETS) {
      const spec = loadPreset(p.id);
      expect(spec.id).toBe(p.id);
      expect(spec.floors).toHaveLength(p.floors);
    }
    expect(() => loadPreset("nope")).toThrow(/no preset/);
  });

  it("lists presets first, then saved buildings, and loads either", async () => {
    const storage = new MemoryStorage();
    const saved = { ...loadPreset("preset-floor-1"), id: "mine", name: "My office" };
    await storage.saveBuilding(saved);
    const list = await listPlayable(storage);
    expect(list.map((b) => b.source)).toEqual([...PRESETS.map(() => "preset"), "saved"]);
    expect(list.at(-1)?.name).toBe("My office");
    expect((await loadPlayable(storage, "mine")).name).toBe("My office");
    expect((await loadPlayable(storage, "preset-floor-2")).id).toBe("preset-floor-2");
  });
});

import { describe, expect, it } from "vitest";
import { compileBlueprint, validateBlueprintText } from "../../plan";
import { MemoryStorage } from "../../platform";
import { loadSpecText, saveSpec } from "../plans/spec-store";
import { loadBrowserFolders, putBrowserFolder } from "./browser";
import { moveSavedPlans, PLANS_MOVED_KEY } from "./saved-plans";
import { copyWorld, copyTitle } from "./store";
import { newBlueprintText } from "./template";
import { allFolders, folderById, listWorlds } from "./useWorlds";

describe("copying a world", () => {
  it("gives a title no world has", () => {
    expect(copyTitle("Office", new Set(["Office"]))).toBe("Office (copy)");
    expect(copyTitle("Office", new Set(["Office (copy)"]))).toBe("Office (copy 2)");
    expect(copyTitle("Office (copy 2)", new Set(["Office (copy)", "Office (copy 2)"]))).toBe(
      "Office (copy 3)",
    );
  });

  it("copies every file of a built-in world into a new one with its own name", async () => {
    const storage = new MemoryStorage();
    const rows = await listWorlds(storage);
    const from = rows.find((r) => r.id === "preset/topple-and-co");
    if (!from) throw new Error("no Topple & Co.");
    const first = await copyWorld(storage, from);
    const second = await copyWorld(storage, from);
    expect([first.title, second.title]).toEqual([`${from.name} (copy)`, `${from.name} (copy 2)`]);
    const copy = (await listWorlds(storage)).find((r) => r.id === first.id);
    expect(copy).toMatchObject({ name: first.title, source: "user", location: "browser" });
    expect(copy?.metaProblems).toEqual([]);
    expect(copy?.size?.lines).toBeGreaterThan(1000);
    const source = folderById(from.id);
    const made = folderById(first.id);
    expect(made?.assets.size).toBe(source?.assets.size);
    expect(made?.files.size).toBe(source?.files.size);
  });
});

describe("floor plans an older version saved on their own", () => {
  const spec = (text: string) => {
    const plan = validateBlueprintText(text).plan;
    if (!plan) throw new Error("bad plan");
    return compileBlueprint(plan, { now: "2026-12-22T00:00:00.000Z", appVersion: "test" });
  };

  it("become ordinary worlds, except ones a world already holds", async () => {
    const storage = new MemoryStorage();
    await loadBrowserFolders(storage);
    const held = newBlueprintText("Held");
    await putBrowserFolder(storage, "user/held", {
      files: { "held.world": "{}", "bp/blueprint.json": held },
      assets: {},
    });
    await saveSpec(storage, spec(held), held);
    await moveSavedPlans(storage, allFolders());
    expect(await storage.listBuildings()).toEqual([]);
    expect(allFolders().filter((f) => f.id.startsWith("user/"))).toHaveLength(1);

    const fresh = new MemoryStorage();
    await loadBrowserFolders(fresh);
    const lone = newBlueprintText("Lone Office");
    const built = spec(lone);
    await saveSpec(fresh, built, lone);
    const rows = await listWorlds(fresh);
    const moved = rows.filter((r) => r.source === "user");
    expect(moved).toMatchObject([{ id: "user/lone-office", location: "browser" }]);
    expect(moved[0]?.elements.blueprint.present).toBe(true);
    expect(await fresh.listBuildings()).toEqual([]);
    expect(await loadSpecText(fresh, built.id)).toBeUndefined();
    expect(await fresh.getImage(PLANS_MOVED_KEY)).toBeDefined();
  });
});

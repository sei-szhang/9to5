import { describe, expect, it } from "vitest";
import { Logger } from "../core";
import { MemoryStorage, NodeCodeRunner } from "../../test/fakes";
import { samplePack } from "../../test/helpers/packs";
import { PackCatalog } from "./pack-catalog";

const NOW = "2026-12-14T15:00:00.000Z";
const make = () =>
  new PackCatalog(new MemoryStorage(), new NodeCodeRunner(), new Logger({ now: () => 0 }, 50));

describe("PackCatalog (FR-CNT-02)", () => {
  it("lists nothing when no pack is imported", async () => {
    const catalog = make();
    await catalog.refresh();
    expect(catalog.packs.value).toEqual([]);
    expect(await catalog.get("missing")).toBeUndefined();
  });

  it("imports a valid pack, lists it, and removes it", async () => {
    const catalog = make();
    const pack = { ...samplePack(), id: "acme-onboarding", title: "Acme onboarding" };
    const result = await catalog.importText(JSON.stringify(pack), NOW);
    expect(result).toMatchObject({ stored: true });
    expect(catalog.packs.value.map((p) => p.id)).toEqual(["acme-onboarding"]);
    expect((await catalog.get("acme-onboarding"))?.title).toBe("Acme onboarding");
    await catalog.remove("acme-onboarding");
    expect(catalog.packs.value).toEqual([]);
  });

  it("rejects invalid packs without storing them", async () => {
    const catalog = make();
    const broken = samplePack();
    broken.grades = [...broken.grades].reverse();
    const invalid = await catalog.importText(JSON.stringify({ ...broken, id: "broken" }), NOW);
    expect(invalid.stored).toBe(false);
    expect(invalid.validation.errors.length).toBeGreaterThan(0);
  });
});
